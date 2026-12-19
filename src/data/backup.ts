import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';

import { today } from '@/domain/dates';

const TABLES = ['clients', 'payments', 'events', 'settings', 'template_sets', 'templates'] as const;
export const BACKUP_FORMAT = 'get-paid-backup';
export const BACKUP_VERSION = 1;

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  tables: Record<(typeof TABLES)[number], Record<string, unknown>[]>;
}

export async function buildBackup(db: SQLiteDatabase): Promise<BackupFile> {
  const tables = {} as BackupFile['tables'];
  for (const t of TABLES) {
    tables[t] = await db.getAllAsync<Record<string, unknown>>(
      t === 'payments' ? 'SELECT * FROM payments WHERE deleted_at IS NULL' : `SELECT * FROM ${t}`,
    );
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), tables };
}

export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file isn’t a Get Paid backup.');
  }
  const b = data as Partial<BackupFile>;
  if (b?.format !== BACKUP_FORMAT || typeof b.version !== 'number' || !b.tables) {
    throw new Error('This file isn’t a Get Paid backup.');
  }
  if (b.version > BACKUP_VERSION) {
    throw new Error('This backup comes from a newer version of Get Paid. Update the app, then try again.');
  }
  for (const t of TABLES) {
    if (!Array.isArray(b.tables[t])) throw new Error('This backup is incomplete.');
  }
  return b as BackupFile;
}

/** Writes the backup to a file and opens the share sheet so the person chooses where it goes. */
export async function shareBackup(db: SQLiteDatabase): Promise<void> {
  const backup = await buildBackup(db);
  const file = new File(Paths.cache, `get-paid-backup-${today()}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(backup));
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Save your Get Paid backup',
  });
}

/** Lets the person pick a backup file. Returns null if they cancel. */
export async function pickBackup(): Promise<BackupFile | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const text = await new File(res.assets[0].uri).text();
  return parseBackup(text);
}

/** Replaces everything on the phone with the backup's contents. */
export async function restoreBackup(db: SQLiteDatabase, backup: BackupFile): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const t of [...TABLES].reverse()) await db.runAsync(`DELETE FROM ${t}`);
    for (const t of TABLES) {
      for (const row of backup.tables[t]) {
        // Pro comes from Google Play, never from a backup file.
        if (t === 'settings' && row.key === 'proUnlocked') continue;
        const cols = Object.keys(row).filter((c) => /^[a-z_]+$/.test(c));
        if (cols.length === 0) continue;
        await db.runAsync(
          `INSERT INTO ${t} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
          ...cols.map((c) => row[c] as string | number | null),
        );
      }
    }
  });
}
