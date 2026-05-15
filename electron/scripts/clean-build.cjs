const fs = require('node:fs/promises');
const path = require('node:path');

const targets = [
  { dir: 'dist', required: false },
  { dir: 'dist-electron', required: true }
];
const maxRetries = 6;
const retryDelayMs = 500;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function removeDirWithRetry(targetPath) {
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      await fs.rm(targetPath, { recursive: true, force: true });
      return;
    } catch (error) {
      const code = error && typeof error === 'object' ? error.code : 'UNKNOWN';
      const isLast = attempt === maxRetries;

      if (isLast) {
        throw new Error(
          `Failed to clean ${targetPath} after ${maxRetries} attempts (last error: ${code}). ` +
            'Close running app/dev server and retry build.'
        );
      }

      await sleep(retryDelayMs * attempt);
    }
  }
}

async function main() {
  for (const target of targets) {
    const absolute = path.resolve(process.cwd(), target.dir);
    try {
      await removeDirWithRetry(absolute);
    } catch (error) {
      if (!target.required) {
        console.warn(`Warning: ${error.message} Proceeding without cleaning ${target.dir}.`);
        continue;
      }
      throw error;
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
