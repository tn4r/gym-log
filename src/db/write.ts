import { db, type SyncedRow, type SyncedTableName } from './db';
import { nowIso } from '@/lib/id';
import { requestSync } from '@/sync/engine';

type Payload<T extends SyncedRow> = Omit<T, 'updatedAt' | 'deleted' | '_dirty'> & Partial<Pick<T, 'deleted'>>;

/**
 * The ONLY way app code should write synced data.
 * Writes to IndexedDB first (instant, works offline), then nudges background sync.
 */
export async function saveRow<T extends SyncedRow>(table: SyncedTableName, row: Payload<T>): Promise<void> {
  const full = { deleted: 0, ...row, updatedAt: nowIso(), _dirty: 1 } as unknown as T;
  await db.table(table).put(full);
  requestSync();
}

export async function saveRows<T extends SyncedRow>(table: SyncedTableName, rows: Payload<T>[]): Promise<void> {
  const ts = nowIso();
  await db.table(table).bulkPut(rows.map((r) => ({ deleted: 0, ...r, updatedAt: ts, _dirty: 1 })));
  requestSync();
}

/** Soft delete: keeps a tombstone so the delete reaches other devices. */
export async function deleteRow(table: SyncedTableName, id: string): Promise<void> {
  await db.table(table).update(id, { deleted: 1, updatedAt: nowIso(), _dirty: 1 });
  requestSync();
}
