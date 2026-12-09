import initSqlJs, { Database, type QueryExecResult, type SqlJsStatic, type SqlValue } from "sql.js";
import fs from "fs";
import path from "path";

const DB_PATH = process.env.SQLITE_PATH || path.join(process.cwd(), "data.sqlite");

type SqlParams = readonly SqlValue[];
type SqlRow = object;
type RunResult = { lastID: number | null };

let SQL: SqlJsStatic | null = null;
let db: Database | null = null;
let transactionDepth = 0;

async function init() {
  SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const filebuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(new Uint8Array(filebuffer));
  } else {
    db = new SQL.Database();
  }

  registerFunctions(db);

  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  await ensureEventsAndPhotosSchema();
  await migrateData();

  await run(`
    CREATE TABLE IF NOT EXISTS map_positions (
      user_id INTEGER PRIMARY KEY,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      zoom INTEGER NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);

  persist();
}

async function ensureColumn(tableName: string, columnSql: string) {
  const columnName = columnSql.split(" ")[0];
  if ((await getTableColumns(tableName)).includes(columnName)) {
    return;
  }

  await run(`ALTER TABLE ${tableName} ADD COLUMN ${columnSql};`);
}

async function tableExists(tableName: string): Promise<boolean> {
  const row = await get<{ name?: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", [tableName]);
  return Boolean(row?.name);
}

async function getTableColumns(tableName: string): Promise<string[]> {
  const rows = await all<{ name?: string }>(`PRAGMA table_info(${tableName})`);
  return rows
    .map((row) => row.name)
    .filter((columnName): columnName is string => typeof columnName === "string" && columnName.length > 0);
}

async function createEventsTable() {
  await run(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT DEFAULT '',
      start_date TEXT,
      end_date TEXT,
      description TEXT DEFAULT '',
      rating INTEGER,
      labels TEXT DEFAULT '[]',
      visit_company TEXT DEFAULT '',
      city TEXT DEFAULT '',
      place TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

async function createEventPhotosTable() {
  await run(`
    CREATE TABLE IF NOT EXISTS event_photos (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      file_path TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      mime_type TEXT,
      original_name TEXT,
      size_bytes INTEGER,
      display_path TEXT,
      thumb_path TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(event_id) REFERENCES events(id)
    );
  `);
}

async function createEventSharesTable() {
  await run(`
    CREATE TABLE IF NOT EXISTS event_shares (
      event_id TEXT NOT NULL,
      shared_with_user_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (event_id, shared_with_user_id),
      FOREIGN KEY(event_id) REFERENCES events(id),
      FOREIGN KEY(shared_with_user_id) REFERENCES users(id)
    );
  `);
}

async function ensureEventSharesSchema() {
  const hasEventSharesTable = await tableExists("event_shares");
  if (!hasEventSharesTable) {
    await createEventSharesTable();
    return;
  }

  const columns = await getTableColumns("event_shares");
  const hasEventId = columns.includes("event_id");
  const hasSharedWithUserId = columns.includes("shared_with_user_id");

  if (hasEventId && hasSharedWithUserId) {
    return;
  }

  const hasLegacyUserId = columns.includes("user_id");
  const temporaryTableName = `event_shares_legacy_${Date.now()}`;

  await run(`ALTER TABLE event_shares RENAME TO ${temporaryTableName}`);
  await createEventSharesTable();

  if (hasEventId && (hasSharedWithUserId || hasLegacyUserId)) {
    const sourceUserColumn = hasSharedWithUserId ? "shared_with_user_id" : "user_id";
    const hasCreatedAt = columns.includes("created_at");
    const createdAtSelect = hasCreatedAt ? "created_at" : "datetime('now')";

    await run(`
      INSERT OR IGNORE INTO event_shares (event_id, shared_with_user_id, created_at)
      SELECT event_id, ${sourceUserColumn}, ${createdAtSelect}
      FROM ${temporaryTableName}
      WHERE event_id IS NOT NULL
        AND ${sourceUserColumn} IS NOT NULL
    `);
  }

  await run(`DROP TABLE ${temporaryTableName}`);
}

/**
 * One-off data changes, numbered with SQLite's user_version so each runs once per database file.
 * 1: places were stored as areas ("Podil"); clearing them lets the startup backfill store streets.
 */
async function migrateData() {
  const version = (await get<{ user_version: number }>("PRAGMA user_version"))?.user_version ?? 0;

  if (version < 1) {
    await run("UPDATE events SET place = NULL");
    await run("PRAGMA user_version = 1");
  }
}

async function ensureEventsAndPhotosSchema() {
  const hasEventsTable = await tableExists("events");
  if (!hasEventsTable) {
    await createEventsTable();
    await createEventPhotosTable();
  } else {
    await ensureColumn("events", "start_date TEXT");
    await ensureColumn("events", "end_date TEXT");
    await ensureColumn("events", "description TEXT DEFAULT ''");
    await ensureColumn("events", "rating INTEGER");
    await ensureColumn("events", "labels TEXT DEFAULT '[]'");
    await ensureColumn("events", "visit_company TEXT DEFAULT ''");
    await ensureColumn("events", "city TEXT DEFAULT ''");
    // Street and building number within the city; NULL until looked up, '' when the geocoder had none.
    await ensureColumn("events", "place TEXT");

    const hasEventPhotosTable = await tableExists("event_photos");
    if (!hasEventPhotosTable) {
      await createEventPhotosTable();
    } else {
      await ensureColumn("event_photos", "sort_order INTEGER DEFAULT 0");
      await ensureColumn("event_photos", "mime_type TEXT");
      await ensureColumn("event_photos", "original_name TEXT");
      await ensureColumn("event_photos", "size_bytes INTEGER");
      // Resized copies; NULL until made, and for videos and GIFs, which are served as uploaded.
      await ensureColumn("event_photos", "display_path TEXT");
      await ensureColumn("event_photos", "thumb_path TEXT");
    }

  }

  await ensureEventSharesSchema();

  await run(`
    CREATE INDEX IF NOT EXISTS idx_event_photos_event_id ON event_photos(event_id);
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_event_shares_shared_with_user_id ON event_shares(shared_with_user_id);
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_event_shares_event_id ON event_shares(event_id);
  `);
}

function lowerCaseText(value: SqlValue): SqlValue {
  return typeof value === "string" ? value.toLowerCase() : value;
}

function registerFunctions(database: Database) {
  database.create_function("unicode_lower", lowerCaseText);
}

function persist() {
  if (!db) return;
  const data = db.export();
  registerFunctions(db);
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function getLastInsertId(results: QueryExecResult[]): number | null {
  const lastInsertId = results[0]?.values[0]?.[0];
  return typeof lastInsertId === "number" ? lastInsertId : null;
}

function run(sql: string, params: SqlParams = []): Promise<RunResult> {
  if (!db) throw new Error("DB not initialized");
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    stmt.step();
    const res = db.exec("SELECT last_insert_rowid() as id;");
    if (transactionDepth === 0) {
      persist();
    }
    const lastID = getLastInsertId(res);
    return Promise.resolve({ lastID });
  } finally {
    stmt.free();
  }
}

function get<TRow extends SqlRow = Record<string, SqlValue>>(sql: string, params: SqlParams = []): Promise<TRow | null> {
  if (!db) throw new Error("DB not initialized");
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const ok = stmt.step();
    if (!ok) return Promise.resolve(null);
    const row = stmt.getAsObject() as TRow;
    return Promise.resolve(row);
  } finally {
    stmt.free();
  }
}

function all<TRow extends SqlRow = Record<string, SqlValue>>(sql: string, params: SqlParams = []): Promise<TRow[]> {
  if (!db) throw new Error("DB not initialized");
  const stmt = db.prepare(sql);
  const rows: TRow[] = [];
  try {
    stmt.bind(params);
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as TRow);
    }
    return Promise.resolve(rows);
  } finally {
    stmt.free();
  }
}

async function withTransaction<T>(operation: () => Promise<T>): Promise<T> {
  if (transactionDepth !== 0) {
    throw new Error("Nested transactions are not supported.");
  }

  transactionDepth = 1;

  try {
    await run("BEGIN");
    const result = await operation();
    await run("COMMIT");
    transactionDepth = 0;
    persist();
    return result;
  } catch (error) {
    try {
      await run("ROLLBACK");
    } finally {
      transactionDepth = 0;
    }
    throw error;
  }
}

export { init, run, get, all, withTransaction };
export type { SqlValue };
