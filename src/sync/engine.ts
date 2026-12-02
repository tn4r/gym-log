/**
 * Background sync between IndexedDB (source of truth on the phone) and Supabase.
 *
 * - Nothing in the UI ever awaits this. Writes go to IndexedDB, then call requestSync().
 * - PUSH: rows with _dirty=1 are upserted into the `records` table. The server keeps
 *   whichever version has the newer `updated_at` (a trigger enforces this), so an
 *   old offline phone can't overwrite a newer edit.
 * - PULL: rows changed on the server since our cursor are merged in. A local row that
 *   is dirty AND newer than the server's copy is kept (it will be pushed next).
 */
import { db, getMeta, setMeta, SYNCED_TABLES, SYNC_SCHEMA_VERSION, type SyncedRow } from '@/db/db';
import { supabase } from './supabase';
import { setSyncStatus } from './status';

const PAGE = 1000;
const BATCH = 500;
/** Re-read a small overlap window so rows committed out of order are never missed. */
const OVERLAP_MS = 2 * 60 * 1000;

interface CloudRecord {
  id: string;
  kind: string;
  data: Record<string, unknown>;
  updated_at: string;
  deleted: boolean;
  server_updated_at: string;
}

const iso = (t: string) => new Date(t).toISOString();
const known = new Set<string>(SYNCED_TABLES);

let running = false;
let again = false;
let debounce: ReturnType<typeof setTimeout> | undefined;

/** Ask for a sync soon. Cheap to call often. */
export function requestSync(delay = 1500): void {
  clearTimeout(debounce);
  debounce = setTimeout(() => void syncNow(), delay);
}

export async function syncNow(): Promise<void> {
  if (!supabase) return setSyncStatus({ state: 'unconfigured' });
  if (running) {
    again = true;
    return;
  }
  const { data } = await supabase.auth.getSession();
  if (!data.session) return setSyncStatus({ state: 'signedOut' });
  if (!navigator.onLine) return setSyncStatus({ state: 'offline' });

  running = true;
  setSyncStatus({ state: 'syncing' });
  try {
    await push();
    await pull();
    setSyncStatus({ state: 'idle', lastSyncedAt: Date.now(), error: undefined });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    setSyncStatus({ state: navigator.onLine ? 'error' : 'offline', error: msg });
  } finally {
    running = false;
    if (again) {
      again = false;
      requestSync(500);
    }
  }
}

async function push(): Promise<void> {
  for (const name of SYNCED_TABLES) {
    const table = db.table<SyncedRow, string>(name);
    const dirty = await table.where('_dirty').equals(1).toArray();
    for (let i = 0; i < dirty.length; i += BATCH) {
      const chunk = dirty.slice(i, i + BATCH);
      const payload = chunk.map((row) => {
        const { _dirty, updatedAt, deleted, ...data } = row;
        void _dirty;
        return { id: row.id, kind: name, data, updated_at: updatedAt, deleted: deleted === 1 };
      });
      const { error } = await supabase!.from('records').upsert(payload);
      if (error) throw new Error(error.message);
      // Only clear the flag if the row wasn't edited again while we were uploading.
      await db.transaction('rw', table, async () => {
        for (const sent of chunk) {
          const cur = await table.get(sent.id);
          if (cur && cur.updatedAt === sent.updatedAt) await table.update(sent.id, { _dirty: 0 });
        }
      });
    }
  }
}

async function pull(): Promise<void> {
  // If this app version syncs new tables, re-pull everything once.
  if ((await getMeta<number>('syncSchema')) !== SYNC_SCHEMA_VERSION) {
    await setMeta('pullCursor', null);
    await setMeta('syncSchema', SYNC_SCHEMA_VERSION);
  }
  let cursor = (await getMeta<string | null>('pullCursor')) ?? null;
  let since = cursor ? new Date(new Date(cursor).getTime() - OVERLAP_MS).toISOString() : null;

  for (;;) {
    let q = supabase!
      .from('records')
      .select('id, kind, data, updated_at, deleted, server_updated_at')
      .order('server_updated_at', { ascending: true })
      .order('id', { ascending: true })
      .limit(PAGE);
    if (since) q = q.gte('server_updated_at', since);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as CloudRecord[];
    await merge(rows);
    if (rows.length) cursor = iso(rows[rows.length - 1].server_updated_at);
    if (rows.length < PAGE) break;
    // Next page starts at the last timestamp (gte), so ties are never skipped.
    if (since === cursor) break; // safety: a full page of identical timestamps
    since = cursor;
  }
  await setMeta('pullCursor', cursor);
}

async function merge(rows: CloudRecord[]): Promise<void> {
  const byKind = new Map<string, CloudRecord[]>();
  for (const r of rows) {
    if (!known.has(r.kind)) continue; // from a newer app version; picked up after update
    byKind.set(r.kind, [...(byKind.get(r.kind) ?? []), r]);
  }
  for (const [kind, list] of byKind) {
    const table = db.table<SyncedRow, string>(kind);
    await db.transaction('rw', table, async () => {
      for (const r of list) {
        const remoteTs = iso(r.updated_at);
        const local = await table.get(r.id);
        if (local && local._dirty === 1 && local.updatedAt > remoteTs) continue;
        if (local && local._dirty === 0 && local.updatedAt === remoteTs) continue;
        await table.put({ ...r.data, id: r.id, updatedAt: remoteTs, deleted: r.deleted ? 1 : 0, _dirty: 0 });
      }
    });
  }
}

/** Wire up automatic sync triggers. Call once at startup. */
export function startSyncLoop(): void {
  if (!supabase) {
    setSyncStatus({ state: 'unconfigured' });
    return;
  }
  window.addEventListener('online', () => requestSync(300));
  window.addEventListener('offline', () => setSyncStatus({ state: 'offline' }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') requestSync(300);
  });
  setInterval(() => requestSync(0), 60_000);
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') requestSync(300);
    if (event === 'SIGNED_OUT') setSyncStatus({ state: 'signedOut' });
  });
}
