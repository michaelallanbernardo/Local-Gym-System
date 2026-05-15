import { useEffect, useMemo, useState } from 'react';
import type { Instructor } from '../../shared/types/ipc-contracts';

type FormState = {
  id?: number;
  name: string;
  phone: string;
  rateType: '' | 'per_session' | 'fixed';
};

const initialForm: FormState = {
  name: '',
  phone: '',
  rateType: ''
};

function toForm(row: Instructor): FormState {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone ?? '',
    rateType: row.rateType ?? ''
  };
}

export function InstructorsPage() {
  const [rows, setRows] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<FormState>(initialForm);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isEdit = useMemo(() => typeof form.id === 'number', [form.id]);

  async function loadInstructors(): Promise<void> {
    try {
      setLoading(true);
      setError('');
      const data = await window.gymApi.instructors.list();
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load instructors.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInstructors();
  }, []);

  function resetForm(): void {
    setForm(initialForm);
  }

  async function handleSave(): Promise<void> {
    if (!form.name.trim()) {
      setError('Instructor name is required.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      if (isEdit && form.id) {
        await window.gymApi.instructors.update({
          id: form.id,
          name: form.name.trim(),
          phone: form.phone.trim() || undefined,
          rateType: form.rateType || undefined
        });
        setMessage('Instructor updated successfully.');
      } else {
        await window.gymApi.instructors.create({
          name: form.name.trim(),
          phone: form.phone.trim() || undefined,
          rateType: form.rateType || undefined
        });
        setMessage('Instructor created successfully.');
      }

      resetForm();
      await loadInstructors();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save instructor.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Instructors</h1>
          <p className="mt-1 text-sm text-slate-600">Manage instructor records.</p>
        </div>
        <button
          type="button"
          onClick={loadInstructors}
          disabled={loading}
          className="btn-primary disabled:opacity-40"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Instructor List
          </h2>
        </div>

        <div className="mt-3 table-wrap overflow-auto rounded border border-slate-200">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Phone</th>
                <th className="px-3 py-2">Rate Type</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-3 text-slate-500">
                    No instructors found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{row.name}</td>
                    <td className="px-3 py-2">{row.phone ?? '-'}</td>
                    <td className="px-3 py-2">{row.rateType ?? '-'}</td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setForm(toForm(row));
                            setError('');
                            setMessage('Editing selected instructor.');
                          }}
                          className="btn-secondary btn-sm"
                        >
                          Edit
                        </button>
                      </div>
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
            {isEdit ? 'Edit Instructor' : 'Add Instructor'}
          </h2>
          <button type="button" onClick={resetForm} className="btn-secondary btn-sm">
            Clear
          </button>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            Name
            <input
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="text-sm text-slate-700">
            Phone
            <input
              value={form.phone}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="text-sm text-slate-700">
            Rate Type
            <select
              value={form.rateType}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, rateType: e.target.value as FormState['rateType'] }))
              }
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            >
              <option value="">none</option>
              <option value="per_session">per_session</option>
              <option value="fixed">fixed</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="mt-4 btn-primary disabled:opacity-40"
        >
          {saving ? 'Saving...' : isEdit ? 'Update Instructor' : 'Create Instructor'}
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
