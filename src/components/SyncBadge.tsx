import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { useSyncStatus } from '@/sync/status';

/** Small status pill: green = synced, amber = waiting, grey = local only. */
export function SyncBadge() {
  const { state } = useSyncStatus();
  const pending = useLiveQuery(() => db.devnotes.where('_dirty').equals(1).count(), [], 0);

  let dot = 'bg-accent';
  let label = 'Synced';
  if (state === 'unconfigured') [dot, label] = ['bg-muted', 'Local only'];
  else if (state === 'signedOut') [dot, label] = ['bg-muted', 'Not signed in'];
  else if (state === 'syncing') [dot, label] = ['bg-accent animate-pulse', 'Syncing'];
  else if (state === 'offline') [dot, label] = ['bg-warn', pending ? `Offline · ${pending} saved on phone` : 'Offline'];
  else if (state === 'error') [dot, label] = ['bg-warn', pending ? `${pending} waiting to sync` : 'Sync paused'];
  else if (pending) [dot, label] = ['bg-warn', `${pending} waiting to sync`];

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs text-muted">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
