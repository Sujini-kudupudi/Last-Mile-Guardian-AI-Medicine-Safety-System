import fs from "node:fs"
import path from "node:path"
import { Pool } from "pg"

export type DbRow = Record<string, any>
export interface DbResult {
  rows: DbRow[]
  rowCount: number
}

type Driver = {
  query: (sql: string, params?: unknown[]) => Promise<DbResult>
  exec: (sql: string) => Promise<void>
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  language TEXT NOT NULL DEFAULT 'en',
  font_size TEXT NOT NULL DEFAULT 'normal',
  high_contrast INTEGER NOT NULL DEFAULT 0,
  voice_rate REAL NOT NULL DEFAULT 0.9,
  notify_dose INTEGER NOT NULL DEFAULT 1,
  notify_caregiver INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS medicines (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  dosage TEXT NOT NULL DEFAULT '',
  frequency TEXT NOT NULL DEFAULT 'daily',
  timings TEXT NOT NULL DEFAULT '[]',
  food TEXT NOT NULL DEFAULT 'after',
  instructions TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL,
  end_date TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_medicines_user ON medicines(user_id);
CREATE TABLE IF NOT EXISTS dose_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  medicine_id TEXT NOT NULL,
  scheduled_date TEXT NOT NULL,
  slot TEXT NOT NULL,
  taken_at TEXT NOT NULL,
  note TEXT,
  UNIQUE (medicine_id, scheduled_date, slot)
);
CREATE INDEX IF NOT EXISTS idx_dose_events_user_date ON dose_events(user_id, scheduled_date);
CREATE TABLE IF NOT EXISTS prescriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT '',
  extracted_text TEXT NOT NULL DEFAULT '',
  medicines_json TEXT NOT NULL DEFAULT '[]',
  confidence INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'confirmed',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS safety_checks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  medicines_json TEXT NOT NULL,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS caregiver_profiles (
  user_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  relation TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  alerts_enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS caregiver_alerts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  medicine_id TEXT NOT NULL,
  medicine_name TEXT NOT NULL,
  scheduled_date TEXT NOT NULL,
  slot TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  read_at TEXT,
  UNIQUE (medicine_id, scheduled_date, slot)
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  sources_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_chat_user ON chat_messages(user_id, created_at);
CREATE TABLE IF NOT EXISTS activity_log (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id, created_at);
`

const globalStore = globalThis as unknown as {
  __lmgDb?: Promise<Driver>
  __lmgDevSecret?: string
}

function createSqliteDriver(): Driver {
  // Required lazily so the module can also load in runtimes without the native binding.
  const Database = require("better-sqlite3") as typeof import("better-sqlite3")
  const file =
    process.env.DATABASE_PATH ||
    path.join(process.cwd(), "data", "last-mile-guardian.db")
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const sqlite = new Database(file)
  sqlite.pragma("journal_mode = WAL")
  sqlite.pragma("foreign_keys = ON")

  return {
    async exec(sql) {
      sqlite.exec(sql)
    },
    async query(sql, params = []) {
      const statement = sqlite.prepare(sql)
      if (statement.reader) {
        const rows = statement.all(...params) as DbRow[]
        return { rows, rowCount: rows.length }
      }
      const info = statement.run(...params)
      return { rows: [], rowCount: Number(info.changes) }
    },
  }
}

function createPostgresDriver(): Driver {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
  })
  return {
    async exec(sql) {
      await pool.query(sql)
    },
    async query(sql, params = []) {
      // Convert ? placeholders to $1, $2, ...
      const text = sql.replace(/\?/g, () => `$${++index}`)
      let index = 0
      const result = await pool.query(text, params as any[])
      return { rows: result.rows as DbRow[], rowCount: result.rowCount ?? 0 }
    },
  }
}

async function initDriver(): Promise<Driver> {
  const driver = process.env.DATABASE_URL
    ? createPostgresDriver()
    : createSqliteDriver()
  await driver.exec(SCHEMA)
  return driver
}

export function getDb(): Promise<Driver> {
  if (!globalStore.__lmgDb) {
    globalStore.__lmgDb = initDriver().catch((error) => {
      globalStore.__lmgDb = undefined
      throw error
    })
  }
  return globalStore.__lmgDb
}

export async function query<T = DbRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb()
  const result = await db.query(sql, params)
  return result.rows as T[]
}

export async function queryOne<T = DbRow>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params)
  return rows[0] ?? null
}

export async function execute(sql: string, params: unknown[] = []): Promise<number> {
  const db = await getDb()
  const result = await db.query(sql, params)
  return result.rowCount
}

export function newId(prefix = ""): string {
  return `${prefix}${crypto.randomUUID()}`
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || !value) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}

export function isPg(): boolean {
  return Boolean(process.env.DATABASE_URL)
}
