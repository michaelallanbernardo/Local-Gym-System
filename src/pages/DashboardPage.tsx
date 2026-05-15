import { useEffect, useState } from 'react';
import type { DashboardSnapshot } from '../../shared/types/ipc-contracts';

const defaultSnapshot: DashboardSnapshot = {
  todayCheckins: 0,
  todayCustomers: 0,
  todayDaily: 0,
  todayMonthly: 0,
  todayRevenue: 0,
  activeMonthlyMembers: 0,
  expiringIn7Days: 0,
  productsSoldToday: 0,
  freeLoyaltyClaimsToday: 0
};

function KpiCard(props: {
  label: string;
  value: string | number;
  tone?: 'base' | 'good' | 'warn';
}) {
  const toneClass =
    props.tone === 'good'
      ? 'border-green-200 bg-green-50 text-green-800'
      : props.tone === 'warn'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-slate-200 bg-white text-slate-800';

  return (
    <div className={`rounded-lg border p-4 ${toneClass}`}>
      <p className="text-xs uppercase tracking-wide opacity-80">{props.label}</p>
      <p className="mt-2 text-2xl font-semibold">{props.value}</p>
    </div>
  );
}

export function DashboardPage() {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(defaultSnapshot);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadSnapshot(): Promise<void> {
    if (!window.gymApi?.dashboard) {
      setError(
        'Desktop API not found. Please open this inside the AFG Gym Desktop app (Electron), not in a browser tab.'
      );
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');
      const data = await window.gymApi.dashboard.snapshot();
      setSnapshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSnapshot();
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Today&apos;s gym activity and revenue snapshot.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSnapshot}
          disabled={loading}
          className="btn-primary disabled:opacity-40"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          label="Today Income"
          value={`PHP ${snapshot.todayRevenue.toFixed(2)}`}
          tone="good"
        />
        <KpiCard label="Customers Today" value={snapshot.todayCustomers} />
        <KpiCard label="Active Monthly Users" value={snapshot.activeMonthlyMembers} />
        <KpiCard label="Products Sold Today" value={snapshot.productsSoldToday} />
        <KpiCard
          label="Expiring Monthly Customers"
          value={snapshot.expiringIn7Days}
          tone={snapshot.expiringIn7Days > 0 ? 'warn' : 'base'}
        />
        <KpiCard label="Free Loyalty Claims Today" value={snapshot.freeLoyaltyClaimsToday} />
        <KpiCard
          label="Today Revenue"
          value={`PHP ${snapshot.todayRevenue.toFixed(2)}`}
          tone="good"
        />
        <KpiCard label="Today Check-Ins" value={snapshot.todayCheckins} />
        <KpiCard label="Daily Users" value={snapshot.todayDaily} />
        <KpiCard label="Monthly Users" value={snapshot.todayMonthly} />
      </section>
    </div>
  );
}
