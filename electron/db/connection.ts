import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const userDataPath = process.env.AFG_GYM_USER_DATA_PATH || process.cwd();
const dbDir = path.join(userDataPath, 'data');
const dbPath = path.join(dbDir, 'afg-gym.sqlite');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

function migrateAttendanceVisitTypesIfNeeded(): void {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'attendance'")
    .get() as { sql?: string } | undefined;
  const createSql = row?.sql ?? '';
  if (
    createSql.includes('daily_with_instructor') &&
    createSql.includes('monthly_with_instructor')
  ) {
    return;
  }

  db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN TRANSACTION;
    ALTER TABLE attendance RENAME TO attendance_old;
    CREATE TABLE attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      membership_id INTEGER,
      attendance_date TEXT NOT NULL,
      checkin_time TEXT NOT NULL,
      visit_type TEXT NOT NULL CHECK (visit_type IN ('daily', 'monthly', 'daily_with_instructor', 'monthly_with_instructor')),
      instructor_id INTEGER,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (membership_id) REFERENCES memberships(id),
      FOREIGN KEY (instructor_id) REFERENCES instructors(id)
    );
    INSERT INTO attendance (id, customer_id, membership_id, attendance_date, checkin_time, visit_type, instructor_id, notes, created_at)
    SELECT id, customer_id, membership_id, attendance_date, checkin_time,
      CASE
        WHEN visit_type = 'free_daily_reward' THEN 'daily'
        ELSE visit_type
      END,
      instructor_id, notes, created_at
    FROM attendance_old;
    DROP TABLE attendance_old;
    CREATE UNIQUE INDEX IF NOT EXISTS ux_attendance_customer_date ON attendance(customer_id, attendance_date);
    CREATE INDEX IF NOT EXISTS ix_attendance_date ON attendance(attendance_date);
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}

function hasColumn(table: string, column: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return cols.some((c) => c.name === column);
}

function migrateRemoveCodeFieldsIfNeeded(): void {
  const needsCustomers =
    hasColumn('customers', 'customer_code') || hasColumn('customers', 'status');
  const needsInstructors = hasColumn('instructors', 'active');
  const needsMemberships = hasColumn('memberships', 'status');
  const needsPayments = hasColumn('payments', 'reference_no');
  const needsProducts = hasColumn('products', 'active');
  const needsSales = hasColumn('sales', 'or_no');
  if (
    !needsCustomers &&
    !needsInstructors &&
    !needsMemberships &&
    !needsPayments &&
    !needsProducts &&
    !needsSales
  )
    return;

  db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN TRANSACTION;
  `);

  if (needsCustomers) {
    db.exec(`
      ALTER TABLE customers RENAME TO customers_old;
      CREATE TABLE customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        phone TEXT,
        address TEXT,
        birthdate TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO customers (id, first_name, last_name, phone, address, birthdate, created_at, updated_at)
      SELECT id, first_name, last_name, phone, address, birthdate, created_at, updated_at
      FROM customers_old;
      DROP TABLE customers_old;
    `);
  }

  if (needsInstructors) {
    db.exec(`
      ALTER TABLE instructors RENAME TO instructors_old;
      CREATE TABLE instructors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        rate_type TEXT CHECK (rate_type IN ('per_session', 'fixed')),
        created_at TEXT NOT NULL
      );
      INSERT INTO instructors (id, name, phone, rate_type, created_at)
      SELECT id, name, phone, rate_type, created_at
      FROM instructors_old;
      DROP TABLE instructors_old;
    `);
  }

  if (needsMemberships) {
    db.exec(`
      ALTER TABLE memberships RENAME TO memberships_old;
      CREATE TABLE memberships (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        plan_id INTEGER NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id),
        FOREIGN KEY (plan_id) REFERENCES membership_plans(id)
      );
      INSERT INTO memberships (id, customer_id, plan_id, start_date, end_date, created_at)
      SELECT id, customer_id, plan_id, start_date, end_date, created_at
      FROM memberships_old;
      DROP TABLE memberships_old;
      CREATE INDEX IF NOT EXISTS ix_memberships_customer_enddate ON memberships(customer_id, end_date);
    `);
  }

  if (needsPayments) {
    db.exec(`
      ALTER TABLE payments RENAME TO payments_old;
      CREATE TABLE payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        membership_id INTEGER,
        attendance_id INTEGER,
        amount NUMERIC NOT NULL CHECK (amount >= 0),
        payment_type TEXT NOT NULL CHECK (payment_type IN ('daily_fee', 'monthly_fee', 'instructor_fee', 'other')),
        method TEXT NOT NULL CHECK (method IN ('cash', 'gcash', 'bank')),
        paid_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id),
        FOREIGN KEY (membership_id) REFERENCES memberships(id),
        FOREIGN KEY (attendance_id) REFERENCES attendance(id)
      );
      INSERT INTO payments (id, customer_id, membership_id, attendance_id, amount, payment_type, method, paid_at, created_at)
      SELECT id, customer_id, membership_id, attendance_id, amount, payment_type, method, paid_at, created_at
      FROM payments_old;
      DROP TABLE payments_old;
      CREATE INDEX IF NOT EXISTS ix_payments_customer_paid_at ON payments(customer_id, paid_at);
    `);
  }

  if (needsSales) {
    db.exec(`
      ALTER TABLE sales RENAME TO sales_old;
      CREATE TABLE sales (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER,
        attendance_id INTEGER,
        subtotal NUMERIC NOT NULL CHECK (subtotal >= 0),
        total NUMERIC NOT NULL CHECK (total >= 0),
        paid_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id),
        FOREIGN KEY (attendance_id) REFERENCES attendance(id)
      );
      INSERT INTO sales (id, customer_id, attendance_id, subtotal, total, paid_at, created_at)
      SELECT id, customer_id, attendance_id, subtotal, total, paid_at, created_at
      FROM sales_old;
      DROP TABLE sales_old;
      CREATE INDEX IF NOT EXISTS ix_sales_paid_at ON sales(paid_at);
    `);
  }

  if (needsProducts) {
    db.exec(`
      ALTER TABLE products RENAME TO products_old;
      CREATE TABLE products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        category TEXT,
        price NUMERIC NOT NULL CHECK (price >= 0),
        stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
        low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
        created_at TEXT NOT NULL
      );
      INSERT INTO products (id, name, category, price, stock_qty, low_stock_threshold, created_at)
      SELECT id, name, category, price, stock_qty, low_stock_threshold, created_at
      FROM products_old;
      DROP TABLE products_old;
      CREATE INDEX IF NOT EXISTS ix_products_stock ON products(stock_qty);
    `);
  }

  db.exec(`
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}

function cleanupLegacyTables(): void {
  // Leftovers from interrupted/older migrations. Safe to remove when present.
  db.exec('DROP TABLE IF EXISTS attendance_old;');
}

export function runMigrations(): void {
  const packagedPath = path.resolve(
    __dirname,
    '../../../electron/db/migrations/001_initial_schema.sql'
  );
  const devPath = path.resolve(
    process.cwd(),
    'electron',
    'db',
    'migrations',
    '001_initial_schema.sql'
  );
  const migrationPath = fs.existsSync(packagedPath) ? packagedPath : devPath;
  const sql = fs.readFileSync(migrationPath, 'utf8');
  db.exec(sql);
  migrateAttendanceVisitTypesIfNeeded();
  migrateRemoveCodeFieldsIfNeeded();
  cleanupLegacyTables();
}
