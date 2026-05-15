import { useEffect, useState } from 'react';

type ExpiringMembership = {
  id: number;
  customer_id: number;
  plan_id: number;
  end_date: string;
  first_name: string;
  last_name: string;
  plan_name: string;
};

type CustomerOption = {
  id: number;
  firstName: string;
  lastName: string;
};

const monthlyPlans = [
  { id: 2, label: 'Monthly Regular' },
  { id: 3, label: 'Monthly + Instructor' }
];

export function MembershipsPage() {
  const [expiringRows, setExpiringRows] = useState<ExpiringMembership[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [customerQuery, setCustomerQuery] = useState('');
  const [customerResults, setCustomerResults] = useState<CustomerOption[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null);
  const [planId, setPlanId] = useState<number>(2);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  async function loadExpiring(): Promise<void> {
    try {
      setLoading(true);
      setError('');
      const rows = (await window.gymApi.memberships.listExpiring(7)) as ExpiringMembership[];
      setExpiringRows(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expiring memberships.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExpiring();
  }, []);

  async function searchCustomer(): Promise<void> {
    try {
      setError('');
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

  async function renewMembership(): Promise<void> {
    if (!selectedCustomer) {
      setError('Please select a customer first.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');
      const result = await window.gymApi.memberships.renew({
        customerId: selectedCustomer.id,
        planId,
        startDate
      });

      setMessage(
        `Monthly plan saved. Ends on ${result.endDate}. Amount due: PHP ${result.amountDue.toFixed(2)}.`
      );
      await loadExpiring();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Monthly plan save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Plans</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage monthly plans and monitor expiring customers.
          </p>
        </div>
        <button
          type="button"
          onClick={loadExpiring}
          disabled={loading}
          className="btn-primary disabled:opacity-40"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Save Monthly Plan
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Amount source: Settings / Pricing Reference (monthly regular or monthly + instructor).
        </p>

        <div className="mt-3 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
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
          <p className="field-help">Search and pick the customer before choosing a monthly plan.</p>

          {customerResults.length > 0 && (
            <div className="max-h-40 table-wrap overflow-auto rounded border border-slate-200">
              <ul>
                {customerResults.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(c)}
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

          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-sm text-slate-700">
              Selected Customer
              <input
                value={
                  selectedCustomer
                    ? `${selectedCustomer.lastName}, ${selectedCustomer.firstName}`
                    : ''
                }
                readOnly
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2"
              />
            </label>

            <label className="text-sm text-slate-700">
              Plan
              <select
                value={planId}
                onChange={(e) => setPlanId(Number(e.target.value))}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              >
                {monthlyPlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="field-help">
                Plan price is pulled from Settings at the time of saving.
              </p>
            </label>

            <label className="text-sm text-slate-700">
              Start Date
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              />
              <p className="field-help">
                Membership end date is computed automatically from this date.
              </p>
            </label>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={renewMembership}
              disabled={saving}
              className="btn-primary disabled:opacity-40"
            >
              {saving ? 'Saving...' : 'Save Monthly Plan'}
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Expiring In 7 Days
        </h2>
        <div className="mt-3 table-wrap overflow-auto rounded border border-slate-200">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">End Date</th>
              </tr>
            </thead>
            <tbody>
              {expiringRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-3 text-slate-500">
                    No expiring monthly plans in the next 7 days.
                  </td>
                </tr>
              ) : (
                expiringRows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">
                      {row.last_name}, {row.first_name}
                    </td>
                    <td className="px-3 py-2">{row.plan_name}</td>
                    <td className="px-3 py-2">{row.end_date}</td>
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
