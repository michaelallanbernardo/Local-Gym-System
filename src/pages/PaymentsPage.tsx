import { useState } from 'react';
import type { PaymentMethod, PaymentType } from '../../shared/types/ipc-contracts';

type CustomerOption = {
  id: number;
  firstName: string;
  lastName: string;
};

type PaymentRow = {
  id: number;
  amount: number;
  payment_type: PaymentType;
  method: PaymentMethod;
  paid_at: string;
  first_name?: string;
  last_name?: string;
};

export function PaymentsPage() {
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(false);

  const [customerQuery, setCustomerQuery] = useState('');
  const [customerResults, setCustomerResults] = useState<CustomerOption[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null);

  const [amount, setAmount] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('other');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadDailyPayments(): Promise<void> {
    try {
      setLoading(true);
      setError('');
      const data = (await window.gymApi.payments.listByDate(dateFilter)) as PaymentRow[];
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payments by date.');
    } finally {
      setLoading(false);
    }
  }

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

  async function savePayment(): Promise<void> {
    if (!selectedCustomer) {
      setError('Please select a customer first.');
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    try {
      setSaving(true);
      setMessage('');
      setError('');

      await window.gymApi.payments.create({
        customerId: selectedCustomer.id,
        amount: numericAmount,
        paymentType,
        method,
        paidAtIso: new Date().toISOString()
      });

      setMessage('Payment recorded successfully.');
      setAmount('');
      await loadDailyPayments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save payment.');
    } finally {
      setSaving(false);
    }
  }

  const totalToday = rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Payments</h1>
        <p className="mt-1 text-sm text-slate-600">
          Log manual payments and review daily collections.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Add Payment
        </h2>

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
          <p className="field-help">Find and select a customer before entering payment details.</p>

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

          <div className="grid gap-3 md:grid-cols-2">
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
              Amount (PHP)
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="0"
                step="0.01"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              />
              <p className="field-help">
                Enter the exact collected amount, e.g. `150` or `150.50`.
              </p>
            </label>

            <label className="text-sm text-slate-700">
              Payment Type
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as PaymentType)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              >
                <option value="daily_fee">daily_fee</option>
                <option value="monthly_fee">monthly_fee</option>
                <option value="instructor_fee">instructor_fee</option>
                <option value="other">other</option>
              </select>
              <p className="field-help">
                Use `other` only when it does not match standard fee types.
              </p>
            </label>

            <label className="text-sm text-slate-700">
              Method
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              >
                <option value="cash">cash</option>
                <option value="gcash">gcash</option>
                <option value="bank">bank</option>
              </select>
              <p className="field-help">Select how payment was received for reporting accuracy.</p>
            </label>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={savePayment}
              disabled={saving}
              className="btn-primary disabled:opacity-40"
            >
              {saving ? 'Saving...' : 'Save Payment'}
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Daily Cash Log
          </h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded border border-slate-300 px-3 py-2 text-sm text-slate-700"
            />
            <button
              type="button"
              onClick={loadDailyPayments}
              disabled={loading}
              className="btn-secondary disabled:opacity-40"
            >
              {loading ? 'Loading...' : 'Load'}
            </button>
          </div>
        </div>

        <p className="mt-2 text-sm text-slate-600">
          Total: <span className="font-semibold text-slate-900">PHP {totalToday.toFixed(2)}</span>
        </p>

        <div className="mt-3 table-wrap overflow-auto rounded border border-slate-200">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Customer</th>
                <th className="hidden px-3 py-2 sm:table-cell">Type</th>
                <th className="hidden px-3 py-2 md:table-cell">Method</th>
                <th className="px-3 py-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-3 text-slate-500">
                    No payments loaded for this date.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{new Date(row.paid_at).toLocaleTimeString()}</td>
                    <td className="px-3 py-2">
                      {row.last_name && row.first_name
                        ? `${row.last_name}, ${row.first_name}`
                        : '-'}
                    </td>
                    <td className="hidden px-3 py-2 sm:table-cell">{row.payment_type}</td>
                    <td className="hidden px-3 py-2 md:table-cell">{row.method}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      PHP {Number(row.amount).toFixed(2)}
                    </td>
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
