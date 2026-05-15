import { db } from '../connection';

export interface ActiveMembershipRow {
  id: number;
  plan_id: number;
  type: 'daily' | 'monthly';
  end_date: string | null;
}

export function getActiveMembership(customerId: number, date: string): ActiveMembershipRow | null {
  const stmt = db.prepare(`
    SELECT m.id, m.plan_id, p.type, m.end_date
    FROM memberships m
    JOIN membership_plans p ON p.id = m.plan_id
    WHERE m.customer_id = ?
      AND (p.type = 'daily' OR m.end_date IS NULL OR m.end_date >= ?)
    ORDER BY m.created_at DESC
    LIMIT 1
  `);

  return stmt.get(customerId, date) as ActiveMembershipRow | null;
}

export function hasAttendanceToday(customerId: number, attendanceDate: string): boolean {
  const stmt = db.prepare(
    'SELECT 1 FROM attendance WHERE customer_id = ? AND attendance_date = ? LIMIT 1'
  );
  return !!stmt.get(customerId, attendanceDate);
}

export function insertAttendance(payload: {
  customerId: number;
  membershipId?: number;
  attendanceDate: string;
  checkinTime: string;
  visitType: 'daily' | 'monthly' | 'daily_with_instructor' | 'monthly_with_instructor';
  instructorId?: number;
  notes?: string;
}): number {
  const stmt = db.prepare(`
    INSERT INTO attendance (customer_id, membership_id, attendance_date, checkin_time, visit_type, instructor_id, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);

  const result = stmt.run(
    payload.customerId,
    payload.membershipId ?? null,
    payload.attendanceDate,
    payload.checkinTime,
    payload.visitType,
    payload.instructorId ?? null,
    payload.notes ?? null
  );

  return Number(result.lastInsertRowid);
}
