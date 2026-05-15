import { db } from '../db/connection';
import type { AttendanceListItem } from '../../shared/types/ipc-contracts';

export function listAttendanceByDate(date: string): AttendanceListItem[] {
  return db
    .prepare(
      `
    SELECT a.id, a.attendance_date, a.checkin_time, a.visit_type,
           c.id as customer_id, c.first_name, c.last_name,
           i.name as instructor_name
    FROM attendance a
    JOIN customers c ON c.id = a.customer_id
    LEFT JOIN instructors i ON i.id = a.instructor_id
    WHERE a.attendance_date = ?
    ORDER BY a.checkin_time DESC
  `
    )
    .all(date) as AttendanceListItem[];
}

export function listAttendanceByCustomer(customerId: number): AttendanceListItem[] {
  return db
    .prepare(
      `
    SELECT id, attendance_date, checkin_time, visit_type, membership_id, instructor_id, notes
    FROM attendance
    WHERE customer_id = ?
    ORDER BY checkin_time DESC
  `
    )
    .all(customerId) as AttendanceListItem[];
}

export function listAttendanceByRange(startDate: string, endDate: string): AttendanceListItem[] {
  return db
    .prepare(
      `
    SELECT a.id, a.attendance_date, a.checkin_time, a.visit_type,
           c.id as customer_id, c.first_name, c.last_name,
           i.name as instructor_name
    FROM attendance a
    JOIN customers c ON c.id = a.customer_id
    LEFT JOIN instructors i ON i.id = a.instructor_id
    WHERE a.attendance_date BETWEEN ? AND ?
    ORDER BY a.attendance_date DESC, a.checkin_time DESC
  `
    )
    .all(startDate, endDate) as AttendanceListItem[];
}
