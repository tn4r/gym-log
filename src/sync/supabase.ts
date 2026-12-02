import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloudConfigured = Boolean(url && key && !url.includes('YOUR-PROJECT'));

/**
 * Gym signal is bad: a request can hang for minutes even when the phone
 * says it's "online". Abort anything that takes longer than 15s; sync retries later.
 */
const fetchWithTimeout: typeof fetch = (input, init = {}) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  init.signal?.addEventListener('abort', () => ctrl.abort());
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
};

export const supabase: SupabaseClient | null = cloudConfigured
  ? createClient(url!, key!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // We log in with a 6-digit email code, not a link (see auth/useSession.ts for why).
        detectSessionInUrl: false,
        storageKey: 'gymlog-auth',
      },
      global: { fetch: fetchWithTimeout },
    })
  : null;
