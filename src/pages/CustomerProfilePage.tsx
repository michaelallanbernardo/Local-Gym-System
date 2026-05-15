import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { Customer } from '../../shared/types/ipc-contracts';

type TabKey = 'attendance' | 'payments' | 'loyalty';

type AttendanceRow = {
  id: number;
  attendance_date: string;
  checkin_time: string;
  visit_type: string;
  notes?: string;
};

type PaymentRow = {
  id: number;
  amount: number;
  payment_type: string;
  method: string;
  paid_at: string;
};

type LoyaltyCardView = {
  currentStamps: number;
  totalStampsEarned: number;
  freeVisitCount: number;
  updatedAt: string;
};

type LoyaltyHistoryRow = {
  id: number;
  type: string;
  stampsChange: number;
  createdAt: string;
  remarks: string;
};

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' ? value : Number(value ?? fallback);
}

function toString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function CustomerProfilePage() {
  const params = useParams<{ customerId: string }>();
  const customerId = Number(params.customerId || 0);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [attendanceRows, setAttendanceRows] = useState<AttendanceRow[]>([]);
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([]);
  const [loyaltyCard, setLoyaltyCard] = useState<LoyaltyCardView | null>(null);
  const [loyaltyHistory, setLoyaltyHistory] = useState<LoyaltyHistoryRow[]>([]);

  const [activeTab, setActiveTab] = useState<TabKey>('attendance');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadProfile = useCallback(async (): Promise<void> => {
    if (!customerId || Number.isNaN(customerId)) {
      setError('Invalid customer id.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const [customerData, attendanceData, paymentsData, cardRaw, historyRaw] = await Promise.all([
        window.gymApi.customers.getById(customerId),
        window.gymApi.attendance.listByCustomer(customerId),
        window.gymApi.payments.listByCustomer(customerId),
        window.gymApi.loyalty.getCard(customerId),
        window.gymApi.loyalty.history(customerId)
      ]);

      setCustomer(customerData);
      setAttendanceRows(attendanceData as AttendanceRow[]);
      setPaymentRows(paymentsData as PaymentRow[]);

      if (cardRaw) {
        setLoyaltyCard({
          currentStamps: toNumber(cardRaw.current_stamps),
          totalStampsEarned: toNumber(cardRaw.total_stamps_earned),
          freeVisitCount: toNumber(cardRaw.free_visit_count),
          updatedAt: toString(cardRaw.updated_at)
        });
      } else {
        setLoyaltyCard(null);
      }

      setLoyaltyHistory(
        historyRaw.map((row) => ({
          id: toNumber(row.id),
          type: toString(row.type),
          stampsChange: toNumber(row.stamps_change),
          createdAt: toString(row.created_at),
          remarks: toString(row.remarks, '-')
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customer profile.');
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    loadProfile();
  }, [customerId, loadProfile]);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Customer Profile</h1>
          {!customer ? (
            <p className="mt-1 text-sm text-slate-600">Customer details unavailable.</p>
          ) : (
            <p className="mt-1 text-sm text-slate-600">
              {customer.lastName}, {customer.firstName}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={loadProfile}
          disabled={loading}
          className="btn-primary disabled:opacity-40"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {customer && (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4 text-sm text-slate-700">
            <p>
              <span className="font-medium">Phone:</span> {customer.phone || '-'}
            </p>
            <p>
              <span className="font-medium">Birthdate:</span> {customer.birthdate || '-'}
            </p>
            <p className="md:col-span-2 xl:col-span-4">
              <span className="font-medium">Address:</span> {customer.address || '-'}
            </p>
          </div>
        </section>
      )}

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex gap-2">
          {(['attendance', 'payments', 'loyalty'] as TabKey[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded px-3 py-2 text-sm ${activeTab === tab ? 'bg-slate-900 text-white' : 'border border-slate-300 text-slate-700'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'attendance' && (
          <div className="mt-4 table-wrap overflow-auto rounded border border-slate-200">
            <table className="min-w-full text-sm data-table">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Visit Type</th>
                  <th className="px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {attendanceRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-3 text-slate-500">
                      No attendance records.
                    </td>
                  </tr>
                ) : (
                  attendanceRows.map((row) => (
                    <tr key={row.id} className="border-t border-slate-100">
                      <td className="px-3 py-2">{row.attendance_date}</td>
                      <td className="px-3 py-2">
                        {row.checkin_time ? new Date(row.checkin_time).toLocaleTimeString() : '-'}
                      </td>
                      <td className="px-3 py-2">{row.visit_type}</td>
                      <td className="px-3 py-2">{row.notes || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="mt-4 table-wrap overflow-auto rounded border border-slate-200">
            <table className="min-w-full text-sm data-table">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-3 py-2">Date/Time</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                {paymentRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-3 text-slate-500">
                      No payment records.
                    </td>
                  </tr>
                ) : (
                  paymentRows.map((row) => (
                    <tr key={row.id} className="border-t border-slate-100">
                      <td className="px-3 py-2">
                        {row.paid_at ? new Date(row.paid_at).toLocaleString() : '-'}
                      </td>
                      <td className="px-3 py-2">{row.payment_type}</td>
                      <td className="px-3 py-2">{row.method}</td>
                      <td className="px-3 py-2">PHP {Number(row.amount || 0).toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'loyalty' && (
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Current Stamps</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  {loyaltyCard?.currentStamps ?? 0}
                </p>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Total Earned</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  {loyaltyCard?.totalStampsEarned ?? 0}
                </p>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Free Visits Used</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  {loyaltyCard?.freeVisitCount ?? 0}
                </p>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Last Updated</p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {loyaltyCard?.updatedAt ? new Date(loyaltyCard.updatedAt).toLocaleString() : '-'}
                </p>
              </div>
            </div>

            <div className="table-wrap overflow-auto rounded border border-slate-200">
              <table className="min-w-full text-sm data-table">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Date/Time</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Stamp Change</th>
                    <th className="px-3 py-2">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {loyaltyHistory.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-3 text-slate-500">
                        No loyalty history.
                      </td>
                    </tr>
                  ) : (
                    loyaltyHistory.map((row) => (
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
                        <td className="px-3 py-2">{row.remarks}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {error && (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
