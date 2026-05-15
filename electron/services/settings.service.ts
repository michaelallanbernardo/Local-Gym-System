import { db } from '../db/connection';

export type SettingsMap = Record<string, string>;

export function getAllSettings(): SettingsMap {
  const rows = db.prepare('SELECT key, value FROM app_settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const out: SettingsMap = {};
  for (const row of rows) {
    out[row.key] = row.value;
  }
  return out;
}

export function setManySettings(payload: SettingsMap): { updated: number } {
  const entries = Object.entries(payload);

  const txn = db.transaction(() => {
    const stmt = db.prepare(
      'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
    );
    for (const [key, value] of entries) {
      stmt.run(key, value);
    }
  });

  txn();
  return { updated: entries.length };
}

export function getSettingValue(key: string): string | null {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ? LIMIT 1').get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}

export function getSettingNumber(key: string, fallback: number): number {
  const value = getSettingValue(key);
  if (value == null || value.trim() === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
