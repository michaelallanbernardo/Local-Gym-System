import { db } from '../db/connection';
import { getSettingNumber } from './settings.service';
import type { RenewMembershipInput, RenewMembershipResult } from '../../shared/types/ipc-contracts';

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) {
    throw new Error('Invalid start date format. Expected YYYY-MM-DD.');
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  utcDate.setUTCDate(utcDate.getUTCDate() + days);
  return utcDate.toISOString().slice(0, 10);
}

export function renewMembership(payload: RenewMembershipInput): RenewMembershipResult {
  return db.transaction(() => {
    const plan = db
      .prepare(
        "SELECT price, duration_days, with_instructor FROM membership_plans WHERE id = ? AND type = 'monthly' LIMIT 1"
      )
      .get(payload.planId) as
      | { price: number; duration_days: number; with_instructor: number }
      | undefined;
    if (!plan) {
      throw new Error('Invalid monthly plan selected.');
    }

    const endDate = addDays(payload.startDate, plan.duration_days - 1);

    const result = db
      .prepare(
        `
      INSERT INTO memberships (customer_id, plan_id, start_date, end_date, created_at)
      VALUES (?, ?, ?, ?, datetime('now'))
    `
      )
      .run(payload.customerId, payload.planId, payload.startDate, endDate);

    const settingsKey =
      plan.with_instructor === 1 ? 'pricing.monthly_instructor' : 'pricing.monthly_regular';
    const amountDue = getSettingNumber(settingsKey, plan.price);

    return {
      membershipId: Number(result.lastInsertRowid),
      endDate,
      amountDue
    };
  })();
}
