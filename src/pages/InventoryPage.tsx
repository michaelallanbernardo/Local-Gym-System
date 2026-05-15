import { useEffect, useState } from 'react';
import type { Product } from '../../shared/types/ipc-contracts';

type ProductForm = {
  name: string;
  category: string;
  price: string;
  stockQty: string;
  lowStockThreshold: string;
};

const emptyForm: ProductForm = {
  name: '',
  category: '',
  price: '0',
  stockQty: '0',
  lowStockThreshold: '5'
};

export function InventoryPage() {
  const [rows, setRows] = useState<Product[]>([]);
  const [lowStockRows, setLowStockRows] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadData(): Promise<void> {
    try {
      setLoading(true);
      setError('');
      const [products, lowStock] = await Promise.all([
        window.gymApi.products.list(),
        window.gymApi.products.lowStock()
      ]);
      setRows(products);
      setLowStockRows(lowStock);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function fillForm(row: Product | null): void {
    if (!row) {
      setSelected(null);
      setForm(emptyForm);
      return;
    }
    setSelected(row);
    setForm({
      name: row.name,
      category: row.category ?? '',
      price: String(row.price),
      stockQty: String(row.stockQty),
      lowStockThreshold: String(row.lowStockThreshold)
    });
  }

  async function saveProduct(): Promise<void> {
    const price = Number(form.price);
    const stockQty = Number(form.stockQty);
    const lowThreshold = Number(form.lowStockThreshold);
    if (!form.name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(stockQty) ||
      stockQty < 0 ||
      !Number.isFinite(lowThreshold) ||
      lowThreshold < 0
    ) {
      setError('Enter valid numeric values for price, stock, and low-stock threshold.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');
      if (selected) {
        await window.gymApi.products.update({
          id: selected.id,
          name: form.name.trim(),
          category: form.category.trim() || undefined,
          price,
          stockQty,
          lowStockThreshold: lowThreshold
        });
        setMessage('Product updated.');
      } else {
        await window.gymApi.products.create({
          name: form.name.trim(),
          category: form.category.trim() || undefined,
          price,
          stockQty,
          lowStockThreshold: lowThreshold
        });
        setMessage('Product created.');
      }
      fillForm(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Inventory / POS</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track products, stock levels, low stock alerts, and item pricing.
          </p>
        </div>
        <button type="button" onClick={loadData} disabled={loading} className="btn-secondary">
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-amber-700">
            Low Stock Warning
          </h2>
          <span className="text-xs text-amber-700">{lowStockRows.length} item(s)</span>
        </div>
        <div className="mt-2 table-wrap overflow-auto rounded border border-amber-200 bg-white">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-amber-50 text-left text-amber-800">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Stock</th>
                <th className="px-3 py-2">Threshold</th>
              </tr>
            </thead>
            <tbody>
              {lowStockRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-2 text-slate-500">
                    No low stock items.
                  </td>
                </tr>
              ) : (
                lowStockRows.map((p) => (
                  <tr key={p.id} className="border-t border-amber-100">
                    <td className="px-3 py-2">{p.name}</td>
                    <td className="px-3 py-2">{p.stockQty}</td>
                    <td className="px-3 py-2">{p.lowStockThreshold}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          {selected ? 'Edit Product' : 'Add Product'}
        </h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <label className="text-sm text-slate-700">
            Name
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
            <p className="field-help">Use a short, unique name that cashiers can quickly spot.</p>
          </label>
          <label className="text-sm text-slate-700">
            Category
            <input
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-700">
            Price (PHP)
            <input
              type="number"
              value={form.price}
              onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
            <p className="field-help">Numbers only. Decimal values are allowed.</p>
          </label>
          <label className="text-sm text-slate-700">
            Stock Qty
            <input
              type="number"
              value={form.stockQty}
              onChange={(e) => setForm((p) => ({ ...p, stockQty: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm text-slate-700">
            Low Stock Threshold
            <input
              type="number"
              value={form.lowStockThreshold}
              onChange={(e) => setForm((p) => ({ ...p, lowStockThreshold: e.target.value }))}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            />
            <p className="field-help">Alert appears when stock is at or below this value.</p>
          </label>
        </div>
        <div className="form-actions">
          <button
            type="button"
            onClick={saveProduct}
            disabled={saving}
            className="btn-primary disabled:opacity-40"
          >
            {saving ? 'Saving...' : selected ? 'Update Product' : 'Create Product'}
          </button>
          {selected && (
            <button type="button" onClick={() => fillForm(null)} className="btn-secondary">
              Cancel Edit
            </button>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Products</h2>
        </div>
        <div className="mt-3 table-wrap overflow-auto rounded border border-slate-200">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="hidden px-3 py-2 md:table-cell">Category</th>
                <th className="px-3 py-2">Price</th>
                <th className="px-3 py-2">Stock</th>
                <th className="hidden px-3 py-2 sm:table-cell">Threshold</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-3 text-slate-500">
                    No products yet.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer"
                    onClick={() => fillForm(row)}
                  >
                    <td className="px-3 py-2">{row.name}</td>
                    <td className="hidden px-3 py-2 md:table-cell">{row.category ?? '-'}</td>
                    <td className="px-3 py-2 whitespace-nowrap">PHP {row.price.toFixed(2)}</td>
                    <td className="px-3 py-2">{row.stockQty}</td>
                    <td className="hidden px-3 py-2 sm:table-cell">{row.lowStockThreshold}</td>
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
