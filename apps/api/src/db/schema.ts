import { client } from "./client.js";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    mrn TEXT NOT NULL UNIQUE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    dob TEXT NOT NULL,
    phone TEXT NOT NULL,
    insurance_provider TEXT,
    policy_number TEXT,
    allergies TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS encounters (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    department TEXT NOT NULL,
    assigned_physician_id TEXT REFERENCES users(id),
    status TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    diagnosis_codes TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    encounter_id TEXT NOT NULL REFERENCES encounters(id),
    patient_id TEXT NOT NULL REFERENCES patients(id),
    type TEXT NOT NULL,
    details TEXT NOT NULL,
    status TEXT NOT NULL,
    result_or_dispense_note TEXT,
    ordered_by TEXT NOT NULL REFERENCES users(id),
    fulfilled_by TEXT REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS claims (
    id TEXT PRIMARY KEY,
    encounter_id TEXT NOT NULL REFERENCES encounters(id),
    patient_id TEXT NOT NULL REFERENCES patients(id),
    amount_cents INTEGER NOT NULL,
    status TEXT NOT NULL,
    payer TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    actor_department TEXT NOT NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT,
    allowed INTEGER NOT NULL,
    reason TEXT,
    timestamp TEXT NOT NULL,
    actor_name TEXT,
    permission TEXT,
    status_code INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC)`,
];

// Columns added after the first release, for databases that already exist.
const ADDED_AUDIT_COLUMNS = { actor_name: "TEXT", permission: "TEXT", status_code: "INTEGER" };

export async function migrate() {
  await client.batch(STATEMENTS, "write");

  const { rows } = await client.execute("PRAGMA table_info(audit_logs)");
  const existing = new Set(rows.map((row) => String(row.name)));
  for (const [column, type] of Object.entries(ADDED_AUDIT_COLUMNS)) {
    if (!existing.has(column)) await client.execute(`ALTER TABLE audit_logs ADD COLUMN ${column} ${type}`);
  }
}
