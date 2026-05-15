import { useCallback, useEffect, useState } from 'react';
import type { Product } from '../../shared/types/ipc-contracts';
import gymLogo from '../assets/aquino-fitness-gym-logo-v2.png';

type CustomerOption = {
  id: number;
  firstName: string;
  lastName: string;
};

type CartItem = {
  key: string;
  productId?: number;
  itemName: string;
  itemType: 'gym_session' | 'product' | 'other';
  quantity: number;
  unitPrice: number;
};

type SaleRow = {
  id: number;
  total: number;
  paid_at: string;
  first_name?: string;
  last_name?: string;
};

type SaleItemRow = {
  id: number;
  item_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export function CashierPage() {
  const storedPrintMode = (
    typeof window !== 'undefined' ? window.localStorage.getItem('cashier.print_mode') : null
  ) as 'customer' | 'merchant' | 'both' | null;
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerResults, setCustomerResults] = useState<CustomerOption[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().slice(0, 10));
  const [salesRows, setSalesRows] = useState<SaleRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [receiptSale, setReceiptSale] = useState<SaleRow | null>(null);
  const [receiptItems, setReceiptItems] = useState<SaleItemRow[]>([]);
  const [printMode, setPrintMode] = useState<'customer' | 'merchant' | 'both'>(
    storedPrintMode ?? 'both'
  );
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadProducts(): Promise<void> {
    const rows = await window.gymApi.products.list();
    setProducts(rows);
  }

  const loadSales = useCallback(async (): Promise<void> => {
    const rows = await window.gymApi.sales.listByDate(dateFilter);
    setSalesRows(rows as SaleRow[]);
  }, [dateFilter]);

  useEffect(() => {
    loadProducts().catch(() => setError('Failed to load products.'));
  }, []);

  useEffect(() => {
    loadSales().catch(() => setError('Failed to load sales.'));
  }, [dateFilter, loadSales]);

  useEffect(() => {
    window.localStorage.setItem('cashier.print_mode', printMode);
  }, [printMode]);

  async function searchCustomer(): Promise<void> {
    try {
      setError('');
      const rows = await window.gymApi.customers.list(customerQuery.trim());
      setCustomerResults(rows as CustomerOption[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Customer search failed.');
    }
  }

  function addGymItem(): void {
    setCart((prev) => [
      ...prev,
      {
        key: `${Date.now()}-gym`,
        itemName: 'Gym Session',
        itemType: 'gym_session',
        quantity: 1,
        unitPrice: 0
      }
    ]);
  }

  function addProductItem(product: Product): void {
    setCart((prev) => [
      ...prev,
      {
        key: `${Date.now()}-${product.id}`,
        productId: product.id,
        itemName: product.name,
        itemType: 'product',
        quantity: 1,
        unitPrice: Number(product.price)
      }
    ]);
  }

  function updateCart(key: string, patch: Partial<CartItem>): void {
    setCart((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function removeCart(key: string): void {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }

  const total = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  async function submitSale(): Promise<void> {
    if (!cart.length) {
      setError('Add at least one item.');
      return;
    }
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const payload = {
        customerId: selectedCustomer?.id,
        paidAtIso: new Date().toISOString(),
        items: cart.map((item) => ({
          productId: item.productId,
          itemName: item.itemName,
          itemType: item.itemType,
          quantity: Math.max(1, Math.floor(item.quantity)),
          unitPrice: Number(item.unitPrice)
        }))
      };
      const result = await window.gymApi.sales.create(payload);
      setMessage(`Sale recorded. Total PHP ${Number(result.total).toFixed(2)}.`);
      setCart([]);
      await Promise.all([loadSales(), loadProducts()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sale.');
    } finally {
      setSaving(false);
    }
  }

  async function openReceipt(row: SaleRow): Promise<void> {
    setReceiptSale(row);
    const items = await window.gymApi.sales.listItemsBySale(row.id);
    setReceiptItems(items as SaleItemRow[]);
  }

  return (
    <div className="space-y-5">
      <div className="print-hide">
        <h1 className="text-2xl font-semibold text-slate-900">Cashier</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create one transaction for gym session plus products.
        </p>
      </div>

      <section className="print-hide rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Customer (Optional)
        </h2>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={customerQuery}
            onChange={(e) => setCustomerQuery(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2"
            placeholder="Search customer name"
          />
          <button type="button" onClick={searchCustomer} className="btn-secondary">
            Search
          </button>
        </div>
        {customerResults.length > 0 && (
          <div className="mt-3 max-h-40 table-wrap overflow-auto rounded border border-slate-200">
            {customerResults.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCustomer(c)}
                className={`flex w-full justify-between border-b border-slate-100 px-3 py-2 text-left text-sm ${selectedCustomer?.id === c.id ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-50'}`}
              >
                <span>
                  {c.lastName}, {c.firstName}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="print-hide grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Items</h2>
            <button type="button" onClick={addGymItem} className="btn-secondary">
              Add Gym Session
            </button>
          </div>
          <div className="mt-3 max-h-64 table-wrap overflow-auto rounded border border-slate-200">
            {products.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addProductItem(p)}
                className="flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                <span className="pr-2">
                  {p.name} ({p.stockQty} stock)
                </span>
                <span className="whitespace-nowrap">PHP {p.price.toFixed(2)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Cart</h2>
          <div className="mt-3 space-y-2">
            {cart.length === 0 ? (
              <p className="text-sm text-slate-500">No items added yet.</p>
            ) : (
              cart.map((item) => (
                <div
                  key={item.key}
                  className="grid gap-2 rounded border border-slate-200 p-2 sm:grid-cols-2 lg:grid-cols-[1fr_90px_120px_70px]"
                >
                  <input
                    value={item.itemName}
                    onChange={(e) => updateCart(item.key, { itemName: e.target.value })}
                    className="rounded border border-slate-300 px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) =>
                      updateCart(item.key, { quantity: Number(e.target.value) || 1 })
                    }
                    className="rounded border border-slate-300 px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateCart(item.key, { unitPrice: Number(e.target.value) || 0 })
                    }
                    className="rounded border border-slate-300 px-2 py-1 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removeCart(item.key)}
                    className="btn-danger sm:col-span-2 lg:col-span-1"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
          <p className="mt-3 text-sm text-slate-700">
            Total: <span className="font-semibold">PHP {total.toFixed(2)}</span>
          </p>
          <button
            type="button"
            onClick={submitSale}
            disabled={saving}
            className="mt-3 btn-primary disabled:opacity-40"
          >
            {saving ? 'Saving...' : 'Save Transaction'}
          </button>
        </div>
      </section>

      <section className="print-hide rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Sales History
          </h2>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2 text-sm text-slate-700"
          />
        </div>
        <div className="mt-3 table-wrap overflow-auto rounded border border-slate-200">
          <table className="min-w-full text-sm data-table">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="hidden px-3 py-2 md:table-cell">Customer</th>
                <th className="px-3 py-2">Total</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {salesRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-3 text-slate-500">
                    No sales for selected date.
                  </td>
                </tr>
              ) : (
                salesRows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{new Date(row.paid_at).toLocaleTimeString()}</td>
                    <td className="hidden px-3 py-2 md:table-cell">
                      {row.last_name && row.first_name
                        ? `${row.last_name}, ${row.first_name}`
                        : 'Walk-in'}
                    </td>
                    <td className="px-3 py-2">PHP {Number(row.total).toFixed(2)}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => openReceipt(row)}
                        className="btn-secondary btn-sm"
                      >
                        View Receipt
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {receiptSale && (
        <section className="print-receipt rounded-lg border border-slate-200 bg-white p-4">
          <div className="print-hide flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Receipt Preview
            </h2>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <select
                value={printMode}
                onChange={(e) => setPrintMode(e.target.value as 'customer' | 'merchant' | 'both')}
                className="rounded border border-slate-300 px-3 py-2 text-sm text-slate-700"
              >
                <option value="customer">Customer Copy</option>
                <option value="merchant">Merchant Copy</option>
                <option value="both">Both Copies</option>
              </select>
              <button type="button" onClick={() => window.print()} className="btn-secondary">
                Print / Reprint
              </button>
            </div>
          </div>
          <div className="mt-3 space-y-4">
            {(printMode === 'customer' || printMode === 'both') && (
              <div className="receipt-paper rounded border border-slate-200 p-4 text-sm text-slate-800">
                <img
                  src={gymLogo}
                  alt="Aquino's Fitness Gym Logo"
                  className="mx-auto mb-2 h-12 w-12 rounded-full object-cover"
                />
                <p className="font-semibold">AFG Gym</p>
                <p className="text-xs uppercase">Customer Copy</p>
                <p>Transaction ID: {receiptSale.id}</p>
                <p>Date: {new Date(receiptSale.paid_at).toLocaleString()}</p>
                <p>
                  Customer:{' '}
                  {receiptSale.last_name && receiptSale.first_name
                    ? `${receiptSale.last_name}, ${receiptSale.first_name}`
                    : 'Walk-in'}
                </p>
                <div className="mt-3 border-t border-slate-200 pt-2">
                  {receiptItems.map((item) => (
                    <div key={`customer-${item.id}`} className="flex justify-between py-1">
                      <span>
                        {item.item_name} x{item.quantity}
                      </span>
                      <span>PHP {Number(item.line_total).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 border-t border-slate-200 pt-2 font-semibold">
                  Total: PHP {Number(receiptSale.total).toFixed(2)}
                </p>
              </div>
            )}
            {(printMode === 'merchant' || printMode === 'both') && (
              <div className="receipt-paper rounded border border-slate-200 p-4 text-sm text-slate-800">
                <img
                  src={gymLogo}
                  alt="Aquino's Fitness Gym Logo"
                  className="mx-auto mb-2 h-12 w-12 rounded-full object-cover"
                />
                <p className="font-semibold">AFG Gym</p>
                <p className="text-xs uppercase">Merchant Copy</p>
                <p>Transaction ID: {receiptSale.id}</p>
                <p>Date: {new Date(receiptSale.paid_at).toLocaleString()}</p>
                <p>
                  Customer:{' '}
                  {receiptSale.last_name && receiptSale.first_name
                    ? `${receiptSale.last_name}, ${receiptSale.first_name}`
                    : 'Walk-in'}
                </p>
                <div className="mt-3 border-t border-slate-200 pt-2">
                  {receiptItems.map((item) => (
                    <div key={`merchant-${item.id}`} className="flex justify-between py-1">
                      <span>
                        {item.item_name} x{item.quantity}
                      </span>
                      <span>PHP {Number(item.line_total).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 border-t border-slate-200 pt-2 font-semibold">
                  Total: PHP {Number(receiptSale.total).toFixed(2)}
                </p>
              </div>
            )}
            {printMode === 'both' && (
              <div className="receipt-cut-line border-t border-dashed border-slate-400 pt-2 text-center text-xs text-slate-500">
                cut here
              </div>
            )}
          </div>
        </section>
      )}

      {message && (
        <div className="print-hide rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          {message}
        </div>
      )}
      {error && (
        <div className="print-hide rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
