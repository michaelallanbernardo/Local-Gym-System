PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  birthdate TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS instructors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT,
  rate_type TEXT CHECK (rate_type IN ('per_session', 'fixed')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS membership_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('daily', 'monthly')),
  price NUMERIC NOT NULL CHECK (price >= 0),
  duration_days INTEGER,
  with_instructor INTEGER NOT NULL DEFAULT 0 CHECK (with_instructor IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS memberships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  plan_id INTEGER NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (plan_id) REFERENCES membership_plans(id)
);

CREATE TABLE IF NOT EXISTS attendance (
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

CREATE TABLE IF NOT EXISTS payments (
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

CREATE TABLE IF NOT EXISTS loyalty_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL UNIQUE,
  current_stamps INTEGER NOT NULL DEFAULT 0 CHECK (current_stamps >= 0),
  total_stamps_earned INTEGER NOT NULL DEFAULT 0 CHECK (total_stamps_earned >= 0),
  free_visit_count INTEGER NOT NULL DEFAULT 0 CHECK (free_visit_count >= 0),
  updated_at TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  attendance_id INTEGER,
  type TEXT NOT NULL CHECK (type IN ('stamp_earned', 'stamp_redeemed', 'free_visit_granted', 'free_visit_used')),
  stamps_change INTEGER NOT NULL,
  remarks TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (attendance_id) REFERENCES attendance(id)
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT,
  price NUMERIC NOT NULL CHECK (price >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sales (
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

CREATE TABLE IF NOT EXISTS sale_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL,
  product_id INTEGER,
  item_name TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('gym_session', 'product', 'other')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC NOT NULL CHECK (line_total >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (sale_id) REFERENCES sales(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_attendance_customer_date ON attendance(customer_id, attendance_date);
CREATE INDEX IF NOT EXISTS ix_attendance_date ON attendance(attendance_date);
CREATE INDEX IF NOT EXISTS ix_memberships_customer_enddate ON memberships(customer_id, end_date);
CREATE INDEX IF NOT EXISTS ix_payments_customer_paid_at ON payments(customer_id, paid_at);
CREATE INDEX IF NOT EXISTS ix_loyalty_tx_customer_created_at ON loyalty_transactions(customer_id, created_at);
CREATE INDEX IF NOT EXISTS ix_products_stock ON products(stock_qty);
CREATE INDEX IF NOT EXISTS ix_sales_paid_at ON sales(paid_at);
CREATE INDEX IF NOT EXISTS ix_sale_items_sale_id ON sale_items(sale_id);

INSERT OR IGNORE INTO membership_plans (id, name, type, price, duration_days, with_instructor, created_at)
VALUES
  (1, 'Daily', 'daily', 100, NULL, 0, datetime('now')),
  (4, 'Daily + Instructor', 'daily', 150, NULL, 1, datetime('now')),
  (2, 'Monthly Regular', 'monthly', 1000, 30, 0, datetime('now')),
  (3, 'Monthly + Instructor', 'monthly', 1500, 30, 1, datetime('now'));

INSERT OR IGNORE INTO app_settings (key, value)
VALUES
  ('loyalty.required_stamps', '10'),
  ('loyalty.free_visit_on_nth', '11');
