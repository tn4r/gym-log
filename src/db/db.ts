import Dexie, { type Table } from 'dexie';

/**
 * Every synced row carries these fields.
 * - updatedAt: ISO time of the last local edit (used for "newest edit wins")
 * - deleted:   1 = soft-deleted (a tombstone, so deletes sync too)
 * - _dirty:    1 = changed locally and not yet confirmed by the server
 */
export interface SyncedRow {
  id: string;
  updatedAt: string;
  deleted: 0 | 1;
  _dirty: 0 | 1;
}

/** Temporary Phase 0 table used to prove sync works between devices. */
export interface DevNote extends SyncedRow {
  text: string;
  createdAt: string;
}

/** Small local-only key/value store (sync cursor, UI prefs). Never synced. */
export interface MetaRow {
  key: string;
  value: unknown;
}

export class GymDB extends Dexie {
  devnotes!: Table<DevNote, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super('gymlog');
    this.version(1).stores({
      devnotes: 'id, _dirty, updatedAt',
      meta: 'key',
    });
  }
}

export const db = new GymDB();

/**
 * Tables that sync to Supabase. The table name is stored as `kind` in the cloud.
 * Bump SYNC_SCHEMA_VERSION whenever a table is added so devices re-pull everything once.
 */
export const SYNCED_TABLES = ['devnotes'] as const;
export type SyncedTableName = (typeof SYNCED_TABLES)[number];
export const SYNC_SCHEMA_VERSION = 1;

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}
export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}
