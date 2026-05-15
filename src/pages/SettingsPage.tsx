import { useEffect, useState } from 'react';

type AppSettings = {
  gymName: string;
  gymAddress: string;
  defaultDailyRate: string;
  dailyInstructorRate: string;
  monthlyRegularRate: string;
  monthlyInstructorRate: string;
  loyaltyRequiredStamps: string;
  loyaltyFreeVisitNth: string;
  backupFolder: string;
};

const defaultSettings: AppSettings = {
  gymName: 'AFG Gym',
  gymAddress: '',
  defaultDailyRate: '100',
  dailyInstructorRate: '150',
  monthlyRegularRate: '1000',
  monthlyInstructorRate: '1500',
  loyaltyRequiredStamps: '10',
  loyaltyFreeVisitNth: '11',
  // Use a relative default so the project is portable across machines and
  // doesn't hardcode local drive paths. The app/service should resolve this
  // relative path to an absolute location at runtime.
  backupFolder: './data'
};

const settingsKeyMap: Record<keyof AppSettings, string> = {
  gymName: 'gym.name',
  gymAddress: 'gym.address',
  defaultDailyRate: 'pricing.daily_rate',
  dailyInstructorRate: 'pricing.daily_instructor',
  monthlyRegularRate: 'pricing.monthly_regular',
  monthlyInstructorRate: 'pricing.monthly_instructor',
  loyaltyRequiredStamps: 'loyalty.required_stamps',
  loyaltyFreeVisitNth: 'loyalty.free_visit_on_nth',
  backupFolder: 'backup.folder'
};

function fromDbMap(dbMap: Record<string, string>): AppSettings {
  const next = { ...defaultSettings };
  (Object.keys(settingsKeyMap) as Array<keyof AppSettings>).forEach((field) => {
    const key = settingsKeyMap[field];
    if (typeof dbMap[key] === 'string' && dbMap[key].length > 0) {
      next[field] = dbMap[key];
    }
  });
  return next;
}

function toDbMap(settings: AppSettings): Record<string, string> {
  const out: Record<string, string> = {};
  (Object.keys(settingsKeyMap) as Array<keyof AppSettings>).forEach((field) => {
    out[settingsKeyMap[field]] = settings[field];
  });
  return out;
}

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings(): Promise<void> {
    try {
      setLoading(true);
      setError('');
      const dbMap = await window.gymApi.settings.getAll();
      setSettings(fromDbMap(dbMap));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings from database.');
    } finally {
      setLoading(false);
    }
  }

  function updateField<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function saveSettings(): Promise<void> {
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const payload = toDbMap(settings);
      await window.gymApi.settings.setMany(payload);
      setMessage('Settings saved to local SQLite database.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings to database.');
    } finally {
      setSaving(false);
    }
  }

  function restoreDefaults(): void {
    setSettings(defaultSettings);
    setMessage('Defaults restored in form. Click Save Settings to persist.');
    setError('');
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure gym profile, price references, loyalty rules, and backup notes.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSettings}
          disabled={loading}
          className="btn-secondary disabled:opacity-40"
        >
          {loading ? 'Loading...' : 'Reload'}
        </button>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Pricing Reference
        </h2>
        <p className="field-help">
          These values are used as defaults in check-in, memberships, and cashier flows.
        </p>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          <label className="text-sm text-slate-700">
            Daily Rate (PHP)
            <input
              type="number"
              value={settings.defaultDailyRate}
              onChange={(e) => updateField('defaultDailyRate', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-700">
            Daily + Instructor (PHP)
            <input
              type="number"
              value={settings.dailyInstructorRate}
              onChange={(e) => updateField('dailyInstructorRate', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-700">
            Monthly Regular (PHP)
            <input
              type="number"
              value={settings.monthlyRegularRate}
              onChange={(e) => updateField('monthlyRegularRate', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-700">
            Monthly + Instructor (PHP)
            <input
              type="number"
              value={settings.monthlyInstructorRate}
              onChange={(e) => updateField('monthlyInstructorRate', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Loyalty Rules
        </h2>
        <p className="field-help">
          Adjust reward thresholds carefully; changes affect future visits immediately.
        </p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            Required Stamps
            <input
              type="number"
              value={settings.loyaltyRequiredStamps}
              onChange={(e) => updateField('loyaltyRequiredStamps', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-700">
            Free Visit On Nth Visit
            <input
              type="number"
              value={settings.loyaltyFreeVisitNth}
              onChange={(e) => updateField('loyaltyFreeVisitNth', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
      </section>

      <div className="form-actions">
        <button
          type="button"
          onClick={saveSettings}
          disabled={saving}
          className="btn-primary disabled:opacity-40"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
        <button type="button" onClick={restoreDefaults} className="btn-secondary">
          Restore Defaults
        </button>
      </div>

      {message && (
        <div className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
