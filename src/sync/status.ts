import { useSyncExternalStore } from 'react';

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error' | 'signedOut' | 'unconfigured';

export interface SyncStatus {
  state: SyncState;
  lastSyncedAt?: number;
  error?: string;
}

const LAST_KEY = 'gymlog-last-sync';
let status: SyncStatus = {
  state: 'idle',
  lastSyncedAt: Number(localStorage.getItem(LAST_KEY)) || undefined,
};
const listeners = new Set<() => void>();

export function setSyncStatus(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch };
  if (patch.lastSyncedAt) {
    try {
      localStorage.setItem(LAST_KEY, String(patch.lastSyncedAt));
    } catch {
      /* storage unavailable: not important */
    }
  }
  listeners.forEach((l) => l());
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => status,
  );
}
