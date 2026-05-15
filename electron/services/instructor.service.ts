import { db } from '../db/connection';

export type Instructor = {
  id: number;
  name: string;
  phone?: string;
  rateType?: 'per_session' | 'fixed';
};

export function listInstructors(): Instructor[] {
  return db
    .prepare(
      `
    SELECT id, name, phone, rate_type as rateType
    FROM instructors
    ORDER BY name ASC
  `
    )
    .all() as Instructor[];
}

export function createInstructor(payload: Omit<Instructor, 'id'>): Instructor {
  const result = db
    .prepare(
      `
    INSERT INTO instructors (name, phone, rate_type, created_at)
    VALUES (?, ?, ?, datetime('now'))
  `
    )
    .run(payload.name, payload.phone ?? null, payload.rateType ?? null);

  return getInstructorById(Number(result.lastInsertRowid)) as Instructor;
}

export function updateInstructor(payload: Instructor): Instructor {
  db.prepare(
    `
    UPDATE instructors
    SET name = ?, phone = ?, rate_type = ?
    WHERE id = ?
  `
  ).run(payload.name, payload.phone ?? null, payload.rateType ?? null, payload.id);

  return getInstructorById(payload.id) as Instructor;
}

export function getInstructorById(id: number): Instructor | null {
  return db
    .prepare(
      `
    SELECT id, name, phone, rate_type as rateType
    FROM instructors
    WHERE id = ?
    LIMIT 1
  `
    )
    .get(id) as Instructor | null;
}
