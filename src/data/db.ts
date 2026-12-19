import type { SQLiteDatabase } from 'expo-sqlite';

export const DB_NAME = 'getpaid.db';

/**
 * Schema migrations, applied in order. Each runs once; PRAGMA user_version
 * records how many have run. Never edit a shipped migration: add a new one.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    channel TEXT NOT NULL DEFAULT 'whatsapp',
    notes TEXT,
    template_set_id INTEGER,
    created_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS clients_name ON clients (name COLLATE NOCASE);

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    amount_minor INTEGER NOT NULL,
    currency TEXT NOT NULL,
    due_date TEXT NOT NULL,
    channel TEXT NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL,
    paid_on TEXT,
    snoozed_until TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT
  );
  CREATE INDEX IF NOT EXISTS payments_client ON payments (client_id);

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    stage TEXT,
    channel TEXT,
    happened_on TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS events_payment ON events (payment_id);

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS template_sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS templates (
    set_id INTEGER NOT NULL REFERENCES template_sets(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    body TEXT NOT NULL,
    PRIMARY KEY (set_id, stage)
  );
  `,
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
  // Deletes are soft for a few seconds so they can be undone; purge leftovers.
  await db.runAsync(`DELETE FROM payments WHERE deleted_at IS NOT NULL`);
  await db.runAsync(
    `DELETE FROM clients WHERE id NOT IN (SELECT client_id FROM payments) AND id IN
       (SELECT id FROM clients WHERE name = 'Sample Client')`,
  );
}
