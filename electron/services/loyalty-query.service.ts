import { db } from '../db/connection';
import type { LoyaltyCardView, LoyaltyHistoryItem } from '../../shared/types/ipc-contracts';

export function getLoyaltyCard(customerId: number): LoyaltyCardView | null {
  return db
    .prepare(
      `
    SELECT id, customer_id, current_stamps, total_stamps_earned, free_visit_count, updated_at
    FROM loyalty_cards
    WHERE customer_id = ?
    LIMIT 1
  `
    )
    .get(customerId) as LoyaltyCardView | null;
}

export function getLoyaltyHistory(customerId: number): LoyaltyHistoryItem[] {
  return db
    .prepare(
      `
    SELECT id, attendance_id, type, stamps_change, remarks, created_at
    FROM loyalty_transactions
    WHERE customer_id = ?
    ORDER BY created_at DESC
  `
    )
    .all(customerId) as LoyaltyHistoryItem[];
}
