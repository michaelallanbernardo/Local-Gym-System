import { db } from '../db/connection';
import type { PaymentListItem } from '../../shared/types/ipc-contracts';

export function listPaymentsByDate(date: string): PaymentListItem[] {
  return db
    .prepare(
      `
    SELECT p.id, p.amount, p.payment_type, p.method, p.paid_at,
           c.first_name, c.last_name
    FROM payments p
    JOIN customers c ON c.id = p.customer_id
    WHERE date(p.paid_at) = ?
    ORDER BY p.paid_at DESC
  `
    )
    .all(date) as PaymentListItem[];
}

export function listPaymentsByCustomer(customerId: number): PaymentListItem[] {
  return db
    .prepare(
      `
    SELECT id, amount, payment_type, method, paid_at, membership_id, attendance_id
    FROM payments
    WHERE customer_id = ?
    ORDER BY paid_at DESC
  `
    )
    .all(customerId) as PaymentListItem[];
}
