import { db } from '../db/connection';
import type {
  MonthlySalesSummary,
  MonthlySalesTopCustomer,
  MonthlySalesTopProduct,
  MonthlySalesPeakHour,
  SaleItemRow,
  SaleListItem
} from '../../shared/types/ipc-contracts';

export function listSalesByDate(date: string): SaleListItem[] {
  return db
    .prepare(
      `
    SELECT s.id, s.customer_id, s.attendance_id, s.subtotal, s.total, s.paid_at,
           c.first_name, c.last_name
    FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id
    WHERE date(s.paid_at) = ?
    ORDER BY s.paid_at DESC
  `
    )
    .all(date) as SaleListItem[];
}

export function listSaleItemsBySale(saleId: number): SaleItemRow[] {
  return db
    .prepare(
      `
    SELECT id, sale_id, product_id, item_name, item_type, quantity, unit_price, line_total, created_at
    FROM sale_items
    WHERE sale_id = ?
    ORDER BY id ASC
  `
    )
    .all(saleId) as SaleItemRow[];
}

export function getMonthlySalesSummary(month: string): MonthlySalesSummary {
  const revenue = db
    .prepare(
      `
    SELECT COALESCE(SUM(total), 0) as total
    FROM sales
    WHERE substr(paid_at, 1, 7) = ?
  `
    )
    .get(month) as { total: number };

  const productSales = db
    .prepare(
      `
    SELECT item_name, SUM(quantity) as qty, SUM(line_total) as amount
    FROM sale_items si
    JOIN sales s ON s.id = si.sale_id
    WHERE si.item_type = 'product' AND substr(s.paid_at, 1, 7) = ?
    GROUP BY item_name
    ORDER BY qty DESC
    LIMIT 10
  `
    )
    .all(month) as MonthlySalesTopProduct[];

  const peakHours = db
    .prepare(
      `
    SELECT strftime('%H', checkin_time) as hour, COUNT(*) as count
    FROM attendance
    WHERE substr(attendance_date, 1, 7) = ?
    GROUP BY strftime('%H', checkin_time)
    ORDER BY count DESC
    LIMIT 5
  `
    )
    .all(month) as MonthlySalesPeakHour[];

  const topCustomers = db
    .prepare(
      `
    SELECT c.first_name, c.last_name, COUNT(*) as visits
    FROM attendance a
    JOIN customers c ON c.id = a.customer_id
    WHERE substr(a.attendance_date, 1, 7) = ?
    GROUP BY c.id
    ORDER BY visits DESC
    LIMIT 10
  `
    )
    .all(month) as MonthlySalesTopCustomer[];

  return {
    month,
    totalRevenue: revenue.total,
    topProducts: productSales,
    peakHours,
    topCustomers
  };
}
