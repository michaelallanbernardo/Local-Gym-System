const { spawn } = require('node:child_process');
const path = require('node:path');

const electronBinary = require('electron');
const appRoot = path.resolve(__dirname, '..', '..');

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
env.ELECTRON_RENDERER_URL = env.ELECTRON_RENDERER_URL || 'http://localhost:5173';

const child = spawn(electronBinary, ['.'], {
  cwd: appRoot,
  env,
  stdio: 'inherit',
  windowsHide: true
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
