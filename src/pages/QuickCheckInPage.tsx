import { useEffect, useMemo, useState } from 'react';
import type {
  CheckInResult,
  Customer,
  Instructor,
  PaymentMethod,
  VisitType
} from '../../shared/types/ipc-contracts';

type UiState = 'idle' | 'checking_in' | 'done' | 'error';

export function QuickCheckInPage() {
  const [query, setQuery] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [state, setState] = useState<UiState>('idle');
  const [message, setMessage] = useState('');
  const [checkInResult, setCheckInResult] = useState<CheckInResult | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [visitType, setVisitType] = useState<VisitType>('daily');
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [selectedInstructorId, setSelectedInstructorId] = useState<number | ''>('');

  const canSearch = query.trim().length >= 1;
  const canCheckIn =
    selectedCustomer !== null && (state === 'idle' || state === 'done' || state === 'error');

  const statusTone = useMemo(() => {
    if (state === 'error') return 'text-red-700 bg-red-50 border-red-200';
    if (state === 'done') return 'text-green-700 bg-green-50 border-green-200';
    return 'text-slate-700 bg-slate-50 border-slate-200';
  }, [state]);

  async function handleSearch(): Promise<void> {
    if (!canSearch) return;
    setState('idle');
    setMessage('');
    const rows = await window.gymApi.customers.list(query.trim());
    setCustomers(rows);
    if (rows.length === 0) {
      setSelectedCustomer(null);
      setMessage('No matching customer found.');
    }
  }

  async function loadInstructors(): Promise<void> {
    const rows = await window.gymApi.instructors.list();
    setInstructors(rows);
  }

  function resetAfterAction(): void {
    setState('idle');
    setCheckInResult(null);
    setPaymentMethod('cash');
    setSelectedInstructorId('');
  }

  useEffect(() => {
    if (
      (visitType === 'daily_with_instructor' || visitType === 'monthly_with_instructor') &&
      instructors.length === 0
    ) {
      loadInstructors().catch(() => {
        setMessage('Failed to load instructors.');
      });
    }
  }, [visitType, instructors.length]);

  async function handleCheckIn(): Promise<void> {
    if (!selectedCustomer) return;
    try {
      setState('checking_in');
      setMessage('');
      setCheckInResult(null);

      const needsInstructor =
        visitType === 'daily_with_instructor' || visitType === 'monthly_with_instructor';
      if (needsInstructor && !selectedInstructorId) {
        throw new Error('Please select an instructor for instructor visit types.');
      }

      const result = await window.gymApi.attendance.checkIn({
        customerId: selectedCustomer.id,
        checkinTimeIso: new Date().toISOString(),
        forceVisitType: visitType,
        instructorId: needsInstructor ? Number(selectedInstructorId) : undefined
      });

      setCheckInResult(result);
      if (result.paymentRequired && result.amountDue > 0) {
        const paymentType =
          result.visitType === 'daily_with_instructor' ? 'instructor_fee' : 'daily_fee';
        await window.gymApi.payments.create({
          customerId: selectedCustomer.id,
          attendanceId: result.attendanceId,
          amount: result.amountDue,
          paymentType,
          method: paymentMethod,
          paidAtIso: new Date().toISOString()
        });
        setState('done');
        setMessage('Check-in, payment, and loyalty stamp recorded.');
      } else {
        setState('done');
        setMessage('Check-in recorded successfully.');
      }
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error ? error.message : 'Check-in failed.');
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Quick Check-In</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search customer, record attendance, and collect payment when required.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Customer Search
        </h2>
        <div className="mt-3 flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter first name or last name"
            className="w-full rounded border border-slate-300 px-3 py-2"
          />
          <button
            type="button"
            onClick={handleSearch}
            disabled={!canSearch}
            className="btn-primary disabled:opacity-40"
          >
            Search
          </button>
        </div>
        <p className="field-help">Tip: You can search by partial first or last name.</p>

        <div className="mt-3 max-h-44 table-wrap overflow-auto rounded border border-slate-200">
          {customers.length === 0 ? (
            <p className="p-3 text-sm text-slate-500">No customers loaded.</p>
          ) : (
            <ul>
              {customers.map((customer) => {
                const active = selectedCustomer?.id === customer.id;
                return (
                  <li key={customer.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(customer);
                        setCheckInResult(null);
                        setMessage('');
                      }}
                      className={`flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-sm ${
                        active
                          ? 'bg-brand-50 text-brand-700'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>
                        {customer.lastName}, {customer.firstName}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Selected Customer
        </h2>
        {!selectedCustomer ? (
          <p className="mt-2 text-sm text-slate-500">Select a customer from search results.</p>
        ) : (
          <div className="mt-2 space-y-1 text-sm text-slate-700">
            <p>
              <span className="font-medium">Name:</span> {selectedCustomer.lastName},{' '}
              {selectedCustomer.firstName}
            </p>
          </div>
        )}

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            Visit Type
            <select
              value={visitType}
              onChange={(e) => setVisitType(e.target.value as VisitType)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            >
              <option value="daily">Daily</option>
              <option value="monthly">Monthly</option>
              <option value="daily_with_instructor">Daily + Instructor</option>
              <option value="monthly_with_instructor">Monthly + Instructor</option>
            </select>
            <p className="field-help">
              Choose instructor variants only when a coach handled the session.
            </p>
          </label>

          {(visitType === 'daily_with_instructor' || visitType === 'monthly_with_instructor') && (
            <label className="text-sm text-slate-700">
              Instructor
              <select
                value={selectedInstructorId}
                onChange={(e) =>
                  setSelectedInstructorId(e.target.value ? Number(e.target.value) : '')
                }
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              >
                <option value="">Select instructor</option>
                {instructors.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-sm text-slate-700">
            Payment Method (for daily)
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            >
              <option value="cash">Cash</option>
              <option value="gcash">GCash</option>
              <option value="bank">Bank</option>
            </select>
            <p className="field-help">Used when payment is required for daily visits.</p>
          </label>
        </div>

        <div className="form-actions">
          <button
            type="button"
            onClick={handleCheckIn}
            disabled={!canCheckIn}
            className="btn-primary disabled:opacity-40"
          >
            {state === 'checking_in' ? 'Checking In...' : 'Check In Now'}
          </button>
          <button type="button" onClick={resetAfterAction} className="btn-secondary">
            Reset
          </button>
        </div>
      </section>

      {checkInResult && (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Check-In Result
          </h2>
          <div className="mt-2 space-y-1 text-sm text-slate-700">
            <p>
              <span className="font-medium">Visit Type:</span> {checkInResult.visitType}
            </p>
            <p>
              <span className="font-medium">Attendance ID:</span> {checkInResult.attendanceId}
            </p>
            <p>
              <span className="font-medium">Payment Required:</span>{' '}
              {checkInResult.paymentRequired ? 'Yes' : 'No'}
            </p>
          </div>
        </section>
      )}

      {message && <div className={`rounded border px-3 py-2 text-sm ${statusTone}`}>{message}</div>}
    </div>
  );
}
