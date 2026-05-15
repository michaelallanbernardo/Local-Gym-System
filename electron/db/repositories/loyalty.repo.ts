import { db } from '../connection';

export interface LoyaltyCardRow {
  customer_id: number;
  current_stamps: number;
  total_stamps_earned: number;
  free_visit_count: number;
}

export function getOrCreateLoyaltyCard(customerId: number): LoyaltyCardRow {
  const existing = db
    .prepare(
      'SELECT customer_id, current_stamps, total_stamps_earned, free_visit_count FROM loyalty_cards WHERE customer_id = ?'
    )
    .get(customerId) as LoyaltyCardRow | undefined;

  if (existing) {
    return existing;
  }

  db.prepare(
    `
    INSERT INTO loyalty_cards (customer_id, current_stamps, total_stamps_earned, free_visit_count, updated_at)
    VALUES (?, 0, 0, 0, datetime('now'))
  `
  ).run(customerId);

  return {
    customer_id: customerId,
    current_stamps: 0,
    total_stamps_earned: 0,
    free_visit_count: 0
  };
}

export function addStamp(
  customerId: number,
  attendanceId: number,
  requiredStamps: number
): { before: number; after: number; rewardGranted: boolean } {
  const card = getOrCreateLoyaltyCard(customerId);
  const before = card.current_stamps;
  const after = before + 1;
  const rewardGranted = after >= requiredStamps;

  db.prepare(
    `
    UPDATE loyalty_cards
    SET current_stamps = ?, total_stamps_earned = total_stamps_earned + 1, updated_at = datetime('now')
    WHERE customer_id = ?
  `
  ).run(after, customerId);

  db.prepare(
    `
    INSERT INTO loyalty_transactions (customer_id, attendance_id, type, stamps_change, remarks, created_at)
    VALUES (?, ?, 'stamp_earned', 1, NULL, datetime('now'))
  `
  ).run(customerId, attendanceId);

  if (rewardGranted) {
    db.prepare(
      `
      INSERT INTO loyalty_transactions (customer_id, attendance_id, type, stamps_change, remarks, created_at)
      VALUES (?, ?, 'free_visit_granted', 0, 'Eligible for next free visit', datetime('now'))
    `
    ).run(customerId, attendanceId);
  }

  return { before, after, rewardGranted };
}

export function consumeFreeVisit(
  customerId: number,
  attendanceId: number,
  requiredStamps: number
): { before: number; after: number } {
  const card = getOrCreateLoyaltyCard(customerId);
  if (card.current_stamps < requiredStamps) {
    throw new Error('Customer is not eligible for free daily visit yet.');
  }

  const before = card.current_stamps;
  const after = before - requiredStamps;

  db.prepare(
    `
    UPDATE loyalty_cards
    SET current_stamps = ?, free_visit_count = free_visit_count + 1, updated_at = datetime('now')
    WHERE customer_id = ?
  `
  ).run(after, customerId);

  db.prepare(
    `
    INSERT INTO loyalty_transactions (customer_id, attendance_id, type, stamps_change, remarks, created_at)
    VALUES (?, ?, 'stamp_redeemed', ?, 'Redeemed for free visit', datetime('now'))
  `
  ).run(customerId, attendanceId, -requiredStamps);

  db.prepare(
    `
    INSERT INTO loyalty_transactions (customer_id, attendance_id, type, stamps_change, remarks, created_at)
    VALUES (?, ?, 'free_visit_used', 0, NULL, datetime('now'))
  `
  ).run(customerId, attendanceId);

  return { before, after };
}
