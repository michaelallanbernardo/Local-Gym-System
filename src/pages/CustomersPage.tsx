import { useMemo, useState } from 'react';
import type { Customer } from '../../shared/types/ipc-contracts';

type FormState = {
  id?: number;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  birthdate: string;
};

const initialForm: FormState = {
  firstName: '',
  lastName: '',
  phone: '',
  address: '',
  birthdate: ''
};

function toForm(customer: Customer): FormState {
  return {
    id: customer.id,
    firstName: customer.firstName,
    lastName: customer.lastName,
    phone: customer.phone ?? '',
    address: customer.address ?? '',
    birthdate: customer.birthdate ?? ''
  };
}

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState<FormState>(initialForm);
  const [saving, setSaving] = useState(false);

  const isEdit = useMemo(() => typeof form.id === 'number', [form.id]);

  async function loadCustomers(query?: string): Promise<void> {
    try {
      setLoading(true);
      setError('');
      const data = await window.gymApi.customers.list(query?.trim() || undefined);
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(): Promise<void> {
    setMessage('');
    await loadCustomers(search);
  }

  function resetForm(): void {
    setForm(initialForm);
  }

  async function handleSave(): Promise<void> {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('First name and last name are required.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      if (isEdit && form.id) {
        await window.gymApi.customers.update({
          id: form.id,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim() || undefined,
          address: form.address.trim() || undefined,
          birthdate: form.birthdate || undefined
        });
        setMessage('Customer updated successfully.');
      } else {
        await window.gymApi.customers.create({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim()
        });
        setMessage('Customer created successfully.');
      }

      resetForm();
      await loadCustomers(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save customer.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Customers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search, register, and maintain customer records.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Search</h2>
        <div className="mt-3 flex flex-col items-start gap-2 sm:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="First name or last name"
            className="w-full rounded border border-slate-300 px-3 py-2"
          />
          <button
            type="button"
            onClick={handleSearch}
            disabled={loading}
            className="btn-primary min-w-[96px] disabled:opacity-40"
          >
            {loading ? 'Loading...' : 'Search'}
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Customer List
          </h2>
          <span className="text-xs text-slate-500">{rows.length} record(s)</span>
        </div>

        <div className="mt-3 table-wrap overflow-auto rounded border border-slate-200">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-3 py-3 text-slate-500">
                    No customers yet. Use the form below to add one.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">
                      {row.lastName}, {row.firstName}
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setForm(toForm(row));
                          setMessage('Editing selected customer.');
                          setError('');
                        }}
                        className="btn-secondary btn-sm"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            {isEdit ? 'Edit Customer' : 'Add Customer'}
          </h2>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            First Name
            <input
              value={form.firstName}
              onChange={(e) => setForm((prev) => ({ ...prev, firstName: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-700">
            Last Name
            <input
              value={form.lastName}
              onChange={(e) => setForm((prev) => ({ ...prev, lastName: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="mt-4 btn-primary min-w-[140px] disabled:opacity-40"
        >
          {saving ? 'Saving...' : isEdit ? 'Update Customer' : 'Create Customer'}
        </button>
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
