import { db } from '../db/connection';
import type { CreateSaleInput } from '../../shared/types/ipc-contracts';

export function createSale(payload: CreateSaleInput): { saleId: number; total: number } {
  if (!payload.items.length) {
    throw new Error('Sale must contain at least one item.');
  }

  return db.transaction(() => {
    let subtotal = 0;
    const normalized = payload.items.map((item) => {
      const qty = Math.max(1, Math.floor(item.quantity));
      const unitPrice = Number(item.unitPrice);
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        throw new Error(`Invalid unit price for item ${item.itemName}.`);
      }
      const lineTotal = qty * unitPrice;
      subtotal += lineTotal;
      return { ...item, quantity: qty, unitPrice, lineTotal };
    });

    const saleResult = db
      .prepare(
        `
      INSERT INTO sales (customer_id, attendance_id, subtotal, total, paid_at, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `
      )
      .run(
        payload.customerId ?? null,
        payload.attendanceId ?? null,
        subtotal,
        subtotal,
        payload.paidAtIso
      );

    const saleId = Number(saleResult.lastInsertRowid);
    const insertItem = db.prepare(`
      INSERT INTO sale_items (sale_id, product_id, item_name, item_type, quantity, unit_price, line_total, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `);
    const reduceStock = db.prepare(`
      UPDATE products SET stock_qty = stock_qty - ? WHERE id = ? AND stock_qty >= ?
    `);

    for (const item of normalized) {
      if (item.itemType === 'product') {
        if (!item.productId) {
          throw new Error(`Product ID is required for item ${item.itemName}.`);
        }
        const stockRes = reduceStock.run(item.quantity, item.productId, item.quantity);
        if (stockRes.changes === 0) {
          throw new Error(`Insufficient stock for ${item.itemName}.`);
        }
      }

      insertItem.run(
        saleId,
        item.productId ?? null,
        item.itemName,
        item.itemType,
        item.quantity,
        item.unitPrice,
        item.lineTotal
      );
    }

    return { saleId, total: subtotal };
  })();
}
