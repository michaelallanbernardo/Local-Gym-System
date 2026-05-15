import { db } from '../db/connection';
import type {
  ActiveMembershipView,
  ExpiringMembershipItem
} from '../../shared/types/ipc-contracts';

export function getActiveMembershipByCustomer(customerId: number): ActiveMembershipView | null {
  return db
    .prepare(
      `
    SELECT m.id, m.customer_id, m.plan_id, m.start_date, m.end_date,
           p.name as plan_name, p.type as plan_type, p.price
    FROM memberships m
    JOIN membership_plans p ON p.id = m.plan_id
    WHERE m.customer_id = ?
      AND (m.end_date IS NULL OR m.end_date >= date('now'))
    ORDER BY m.created_at DESC
    LIMIT 1
  `
    )
    .get(customerId) as ActiveMembershipView | null;
}

export function listExpiringMemberships(days: number): ExpiringMembershipItem[] {
  return db
    .prepare(
      `
    SELECT m.id, m.customer_id, m.plan_id, m.end_date,
           c.first_name, c.last_name,
           p.name as plan_name
    FROM memberships m
    JOIN customers c ON c.id = m.customer_id
    JOIN membership_plans p ON p.id = m.plan_id
    WHERE m.end_date BETWEEN date('now') AND date('now', '+' || ? || ' day')
    ORDER BY m.end_date ASC
  `
    )
    .all(days) as ExpiringMembershipItem[];
}
