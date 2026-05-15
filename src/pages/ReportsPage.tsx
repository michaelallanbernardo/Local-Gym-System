import { useState } from 'react';
import type {
  AttendanceListItem,
  MonthlySalesSummary,
  PaymentListItem
} from '../../shared/types/ipc-contracts';

type AttendanceRow = AttendanceListItem;
type PaymentRow = PaymentListItem;

export function ReportsPage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rangeMode, setRangeMode] = useState<'today' | 'weekly' | 'monthly'>('today');
  const [attendanceRows, setAttendanceRows] = useState<AttendanceRow[]>([]);
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [monthlySummary, setMonthlySummary] = useState<MonthlySalesSummary | null>(null);

  async function loadReports(): Promise<void> {
    try {
      setLoading(true);
      setError('');
      const start =
        rangeMode === 'today'
          ? date
          : rangeMode === 'weekly'
            ? new Date(new Date(`${date}T00:00:00`).getTime() - 6 * 24 * 60 * 60 * 1000)
                .toISOString()
                .slice(0, 10)
            : new Date(
                new Date(`${date}T00:00:00`).getFullYear(),
                new Date(`${date}T00:00:00`).getMonth(),
                1
              )
                .toISOString()
                .slice(0, 10);

      const [attendanceRaw, paymentsRaw] = await Promise.all([
        window.gymApi.attendance.listByRange(start, date),
        window.gymApi.payments.listByDate(date)
      ]);
      const month = date.slice(0, 7);
      const monthly = await window.gymApi.sales.monthlySummary(month);

      setAttendanceRows(attendanceRaw);
      setPaymentRows(paymentsRaw);
      setMonthlySummary(monthly);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }

  const totalRevenue = paymentRows.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalAttendance = attendanceRows.length;
  const dailyCount = attendanceRows.filter((a) => a.visit_type === 'daily').length;
  const dailyInstructorCount = attendanceRows.filter(
    (a) => a.visit_type === 'daily_with_instructor'
  ).length;
  const monthlyCount = attendanceRows.filter((a) => a.visit_type === 'monthly').length;
  const monthlyInstructorCount = attendanceRows.filter(
    (a) => a.visit_type === 'monthly_with_instructor'
  ).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Daily attendance and payment summary for operations review.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="btn-secondary w-full sm:w-auto"
          />
          <button
            type="button"
            onClick={loadReports}
            disabled={loading}
            className="btn-primary disabled:opacity-40 w-full sm:w-auto"
          >
            {loading ? 'Loading...' : 'Load Report'}
          </button>
          <select
            value={rangeMode}
            onChange={(e) => setRangeMode(e.target.value as 'today' | 'weekly' | 'monthly')}
            className="btn-secondary w-full sm:w-auto"
          >
            <option value="today">Today</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="text-slate-500">Total Attendance</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{totalAttendance}</p>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="text-slate-500">Daily Visits</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{dailyCount}</p>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="text-slate-500">Monthly Visits</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{monthlyCount}</p>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="text-slate-500">Daily + Instructor</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{dailyInstructorCount}</p>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="text-slate-500">Monthly + Instructor</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{monthlyInstructorCount}</p>
          </div>
          <div className="rounded border border-green-200 bg-green-50 p-3 text-sm">
            <p className="text-green-700">Total Revenue</p>
            <p className="mt-1 text-xl font-semibold text-green-800">
              PHP {totalRevenue.toFixed(2)}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Monthly Insights
        </h2>
        {!monthlySummary ? (
          <p className="mt-2 text-sm text-slate-500">Load a report to view monthly insights.</p>
        ) : (
          <div className="mt-3 grid gap-4 lg:grid-cols-3">
            <div className="rounded border border-slate-200 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Monthly Revenue</p>
              <p className="mt-1 text-xl font-semibold text-slate-900">
                PHP {Number(monthlySummary.totalRevenue ?? 0).toFixed(2)}
              </p>
            </div>
            <div className="rounded border border-slate-200 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Best-Selling Products
              </p>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {monthlySummary.topProducts.slice(0, 5).map((p, i) => (
                  <li key={`${p.item_name}-${i}`}>
                    {p.item_name} ({p.qty} sold)
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded border border-slate-200 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Peak Hours</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {monthlySummary.peakHours.map((h, i) => (
                  <li key={`${h.hour}-${i}`}>
                    {h.hour}:00 ({h.count} visits)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Attendance Details
        </h2>
        <div className="mt-3 table-wrap overflow-auto rounded border border-slate-200">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Visit Type</th>
                <th className="hidden px-3 py-2 lg:table-cell">Instructor</th>
              </tr>
            </thead>
            <tbody>
              {attendanceRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-3 text-slate-500">
                    No attendance records for this date.
                  </td>
                </tr>
              ) : (
                attendanceRows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">
                      {row.checkin_time ? new Date(row.checkin_time).toLocaleTimeString() : '-'}
                    </td>
                    <td className="px-3 py-2">
                      {row.last_name}, {row.first_name}
                    </td>
                    <td className="px-3 py-2">{row.visit_type}</td>
                    <td className="hidden px-3 py-2 lg:table-cell">{row.instructor_name || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Payment Details
        </h2>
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
              {paymentRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-3 text-slate-500">
                    No payment records for this date.
                  </td>
                </tr>
              ) : (
                paymentRows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">
                      {row.paid_at ? new Date(row.paid_at).toLocaleTimeString() : '-'}
                    </td>
                    <td className="px-3 py-2">
                      {row.last_name && row.first_name
                        ? `${row.last_name}, ${row.first_name}`
                        : '-'}
                    </td>
                    <td className="hidden px-3 py-2 sm:table-cell">{row.payment_type}</td>
                    <td className="hidden px-3 py-2 md:table-cell">{row.method}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      PHP {Number(row.amount || 0).toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {error && (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
