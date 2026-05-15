import { db } from '../db/connection';
import type { CreatePaymentInput } from '../../shared/types/ipc-contracts';

export function createPayment(payload: CreatePaymentInput): { paymentId: number } {
  const stmt = db.prepare(`
    INSERT INTO payments (customer_id, membership_id, attendance_id, amount, payment_type, method, paid_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);

  const result = stmt.run(
    payload.customerId,
    payload.membershipId ?? null,
    payload.attendanceId ?? null,
    payload.amount,
    payload.paymentType,
    payload.method,
    payload.paidAtIso
  );

  return { paymentId: Number(result.lastInsertRowid) };
}
