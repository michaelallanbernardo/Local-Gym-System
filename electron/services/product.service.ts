import { db } from '../db/connection';
import type { Product } from '../../shared/types/ipc-contracts';

type ProductRow = {
  id: number;
  name: string;
  category: string | null;
  price: number;
  stock_qty: number;
  low_stock_threshold: number;
};

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category ?? undefined,
    price: Number(row.price),
    stockQty: Number(row.stock_qty),
    lowStockThreshold: Number(row.low_stock_threshold)
  };
}

export function listProducts(): Product[] {
  const rows = db
    .prepare(
      `
    SELECT id, name, category, price, stock_qty, low_stock_threshold
    FROM products
    ORDER BY name ASC
  `
    )
    .all() as ProductRow[];
  return rows.map(toProduct);
}

export function listLowStockProducts(): Product[] {
  const rows = db
    .prepare(
      `
    SELECT id, name, category, price, stock_qty, low_stock_threshold
    FROM products
    WHERE stock_qty <= low_stock_threshold
    ORDER BY stock_qty ASC, name ASC
  `
    )
    .all() as ProductRow[];
  return rows.map(toProduct);
}

export function createProduct(payload: Omit<Product, 'id'>): Product {
  const result = db
    .prepare(
      `
    INSERT INTO products (name, category, price, stock_qty, low_stock_threshold, created_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
  `
    )
    .run(
      payload.name.trim(),
      payload.category?.trim() || null,
      payload.price,
      payload.stockQty,
      payload.lowStockThreshold
    );

  const row = db
    .prepare(
      `
    SELECT id, name, category, price, stock_qty, low_stock_threshold
    FROM products WHERE id = ?
  `
    )
    .get(Number(result.lastInsertRowid)) as ProductRow;
  return toProduct(row);
}

export function updateProduct(payload: Product): Product {
  db.prepare(
    `
    UPDATE products
    SET name = ?, category = ?, price = ?, stock_qty = ?, low_stock_threshold = ?
    WHERE id = ?
  `
  ).run(
    payload.name.trim(),
    payload.category?.trim() || null,
    payload.price,
    payload.stockQty,
    payload.lowStockThreshold,
    payload.id
  );

  const row = db
    .prepare(
      `
    SELECT id, name, category, price, stock_qty, low_stock_threshold
    FROM products WHERE id = ?
  `
    )
    .get(payload.id) as ProductRow;
  return toProduct(row);
}
