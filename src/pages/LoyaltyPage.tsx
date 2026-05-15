import { useState } from 'react';

type CustomerOption = {
  id: number;
  firstName: string;
  lastName: string;
};

type LoyaltyCardView = {
  customerId: number;
  currentStamps: number;
  totalStampsEarned: number;
  freeVisitCount: number;
  updatedAt: string;
};

type LoyaltyHistoryRow = {
  id: number;
  attendanceId: number | null;
  type: string;
  stampsChange: number;
  remarks: string;
  createdAt: string;
};

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' ? value : Number(value ?? fallback);
}

function toString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function LoyaltyPage() {
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerResults, setCustomerResults] = useState<CustomerOption[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null);

  const [card, setCard] = useState<LoyaltyCardView | null>(null);
  const [history, setHistory] = useState<LoyaltyHistoryRow[]>([]);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function searchCustomer(): Promise<void> {
    try {
      setError('');
      setMessage('');
      const results = (await window.gymApi.customers.list(
        customerQuery.trim()
      )) as CustomerOption[];
      setCustomerResults(results);
      if (results.length === 0) {
        setMessage('No customer found for this search.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Customer search failed.');
    }
  }

  async function loadLoyaltyData(customerId: number): Promise<void> {
    try {
      setLoading(true);
      setError('');
      setMessage('');

      const cardRaw = await window.gymApi.loyalty.getCard(customerId);
      const historyRaw = await window.gymApi.loyalty.history(customerId);

      if (cardRaw) {
        setCard({
          customerId: toNumber(cardRaw.customer_id),
          currentStamps: toNumber(cardRaw.current_stamps),
          totalStampsEarned: toNumber(cardRaw.total_stamps_earned),
          freeVisitCount: toNumber(cardRaw.free_visit_count),
          updatedAt: toString(cardRaw.updated_at)
        });
      } else {
        setCard(null);
      }

      const normalizedHistory = historyRaw.map((row) => ({
        id: toNumber(row.id),
        attendanceId: row.attendance_id == null ? null : toNumber(row.attendance_id),
        type: toString(row.type),
        stampsChange: toNumber(row.stamps_change),
        remarks: toString(row.remarks, '-'),
        createdAt: toString(row.created_at)
      }));

      setHistory(normalizedHistory);
      if (!cardRaw && normalizedHistory.length === 0) {
        setMessage('No loyalty activity yet for this customer.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load loyalty data.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Loyalty</h1>
        <p className="mt-1 text-sm text-slate-600">
          View stamp progress and free-visit history per customer.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Find Customer
        </h2>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={customerQuery}
            onChange={(e) => setCustomerQuery(e.target.value)}
            placeholder="Search customer name"
            className="w-full rounded border border-slate-300 px-3 py-2"
          />
          <button type="button" onClick={searchCustomer} className="btn-secondary">
            Search
          </button>
        </div>

        {customerResults.length > 0 && (
          <div className="mt-3 max-h-44 table-wrap overflow-auto rounded border border-slate-200">
            <ul>
              {customerResults.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustomer(c);
                      loadLoyaltyData(c.id);
                    }}
                    className={`flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-sm ${
                      selectedCustomer?.id === c.id
                        ? 'bg-brand-50 text-brand-700'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      {c.lastName}, {c.firstName}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Current Stamps</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{card?.currentStamps ?? 0}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Total Stamps Earned</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {card?.totalStampsEarned ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Free Visits Used</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{card?.freeVisitCount ?? 0}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Stamps To Reward</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {Math.max(0, 10 - (card?.currentStamps ?? 0))}
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Loyalty History
          </h2>
          <span className="text-xs text-slate-500">
            {loading ? 'Loading...' : `${history.length} record(s)`}
          </span>
        </div>

        <div className="mt-3 table-wrap overflow-auto rounded border border-slate-200">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Date/Time</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Stamp Change</th>
                <th className="px-3 py-2">Attendance ID</th>
                <th className="px-3 py-2">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-3 text-slate-500">
                    No loyalty history for selected customer.
                  </td>
                </tr>
              ) : (
                history.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">
                      {row.createdAt ? new Date(row.createdAt).toLocaleString() : '-'}
                    </td>
                    <td className="px-3 py-2">{row.type}</td>
                    <td
                      className={`px-3 py-2 ${row.stampsChange > 0 ? 'text-green-700' : row.stampsChange < 0 ? 'text-red-700' : 'text-slate-700'}`}
                    >
                      {row.stampsChange > 0 ? `+${row.stampsChange}` : row.stampsChange}
                    </td>
                    <td className="px-3 py-2">{row.attendanceId ?? '-'}</td>
                    <td className="px-3 py-2">{row.remarks}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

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
