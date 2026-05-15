import { db } from '../db/connection';
import { hasAttendanceToday, insertAttendance } from '../db/repositories/attendance.repo';
import {
  addStamp,
  consumeFreeVisit,
  getOrCreateLoyaltyCard
} from '../db/repositories/loyalty.repo';
import { getSettingNumber } from './settings.service';
import type { CheckInInput, CheckInResult } from '../../shared/types/ipc-contracts';

function toAttendanceDate(iso: string): string {
  return iso.slice(0, 10);
}

export function checkInCustomer(payload: CheckInInput): CheckInResult {
  return db.transaction(() => {
    const attendanceDate = toAttendanceDate(payload.checkinTimeIso);

    if (hasAttendanceToday(payload.customerId, attendanceDate)) {
      throw new Error('Customer is already checked in for this date.');
    }

    const visitType =
      payload.forceVisitType ?? (payload.instructorId ? 'daily_with_instructor' : 'daily');
    const instructorVisit =
      visitType === 'daily_with_instructor' || visitType === 'monthly_with_instructor';
    if (instructorVisit && !payload.instructorId) {
      throw new Error('Instructor is required for instructor visit types.');
    }
    const monthlyVisit = visitType === 'monthly' || visitType === 'monthly_with_instructor';
    const requiredStamps = Math.max(1, Math.floor(getSettingNumber('loyalty.required_stamps', 10)));

    if (monthlyVisit) {
      const requiredInstructor = visitType === 'monthly_with_instructor' ? 1 : 0;
      const activeMonthly = db
        .prepare(
          `
        SELECT m.id, m.end_date
        FROM memberships m
        JOIN membership_plans p ON p.id = m.plan_id
        WHERE m.customer_id = ?
          AND p.type = 'monthly'
          AND p.with_instructor = ?
          AND (m.end_date IS NULL OR m.end_date >= ?)
        ORDER BY m.created_at DESC
        LIMIT 1
      `
        )
        .get(payload.customerId, requiredInstructor, attendanceDate) as
        | { id: number; end_date: string | null }
        | undefined;

      if (!activeMonthly) {
        throw new Error('No active monthly plan found for this customer.');
      }
      if (activeMonthly.end_date && activeMonthly.end_date < attendanceDate) {
        throw new Error('Monthly plan is expired. Please renew before check-in.');
      }
    }

    const attendanceId = insertAttendance({
      customerId: payload.customerId,
      attendanceDate,
      checkinTime: payload.checkinTimeIso,
      visitType,
      instructorId: payload.instructorId,
      notes: payload.note
    });

    const card = getOrCreateLoyaltyCard(payload.customerId);
    const previousStamps = card.current_stamps;
    let currentStamps = card.current_stamps;
    let rewardConsumed = false;
    let rewardGranted = false;
    let paymentRequired = false;
    let amountDue = 0;

    if (visitType === 'daily' || visitType === 'daily_with_instructor') {
      if (card.current_stamps >= requiredStamps) {
        const consumed = consumeFreeVisit(payload.customerId, attendanceId, requiredStamps);
        rewardConsumed = true;
        currentStamps = consumed.after;
      } else {
        paymentRequired = true;
        const withInstructor = visitType === 'daily_with_instructor' ? 1 : 0;
        const dailyRateRow = db
          .prepare(
            "SELECT price FROM membership_plans WHERE type = 'daily' AND with_instructor = ? ORDER BY id LIMIT 1"
          )
          .get(withInstructor) as { price: number } | undefined;
        const fallbackDailyRate = dailyRateRow?.price ?? 0;
        const settingsKey =
          withInstructor === 1 ? 'pricing.daily_instructor' : 'pricing.daily_rate';
        amountDue = getSettingNumber(settingsKey, fallbackDailyRate);

        const stamped = addStamp(payload.customerId, attendanceId, requiredStamps);
        currentStamps = stamped.after;
        rewardGranted = stamped.rewardGranted;
      }
    }

    return {
      attendanceId,
      visitType,
      paymentRequired,
      amountDue,
      loyalty: {
        previousStamps,
        currentStamps,
        rewardConsumed,
        rewardGranted
      }
    };
  })();
}
