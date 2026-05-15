import { db } from '../db/connection';
import type { Customer } from '../../shared/types/ipc-contracts';

export function listCustomers(query?: string): Customer[] {
  if (!query || !query.trim()) {
    return db
      .prepare(
        `
      SELECT id, first_name as firstName, last_name as lastName, phone, address, birthdate
      FROM customers
      ORDER BY last_name, first_name
    `
      )
      .all() as Customer[];
  }

  const like = `%${query.trim()}%`;
  return db
    .prepare(
      `
    SELECT id, first_name as firstName, last_name as lastName, phone, address, birthdate
    FROM customers
    WHERE first_name LIKE ? OR last_name LIKE ?
    ORDER BY last_name, first_name
  `
    )
    .all(like, like) as Customer[];
}

export function createCustomer(payload: Omit<Customer, 'id'>): Customer {
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `
    INSERT INTO customers (first_name, last_name, phone, address, birthdate, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `
    )
    .run(
      payload.firstName,
      payload.lastName,
      payload.phone ?? null,
      payload.address ?? null,
      payload.birthdate ?? null,
      now,
      now
    );

  return getCustomerById(Number(result.lastInsertRowid)) as Customer;
}

export function updateCustomer(payload: Customer): Customer {
  const now = new Date().toISOString();
  db.prepare(
    `
    UPDATE customers
    SET first_name = ?, last_name = ?, phone = ?, address = ?, birthdate = ?, updated_at = ?
    WHERE id = ?
  `
  ).run(
    payload.firstName,
    payload.lastName,
    payload.phone ?? null,
    payload.address ?? null,
    payload.birthdate ?? null,
    now,
    payload.id
  );

  return getCustomerById(payload.id) as Customer;
}

export function getCustomerById(id: number): Customer | null {
  return db
    .prepare(
      `
    SELECT id, first_name as firstName, last_name as lastName, phone, address, birthdate
    FROM customers
    WHERE id = ?
    LIMIT 1
  `
    )
    .get(id) as Customer | null;
}
