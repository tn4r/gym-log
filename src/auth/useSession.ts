/**
 * Login = email magic link + a one-time "sign-in key" hand-off.
 *
 * The iPhone problem: an app added to the home screen has its own storage,
 * separate from Safari. Tapping the emailed link always opens Safari, so Safari
 * gets the login, not the installed app. (Long-pressing the link to copy it
 * doesn't work either: Mail's link preview loads the page and uses up the
 * one-time link.)
 *
 * The fix: tap the link normally → Safari opens our page, which shows a
 * "Copy sign-in key" button (the session's refresh token) → paste it into the
 * installed app, which exchanges it for its own session. Safari never uses the
 * key itself, so it stays valid for the app.
 */
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/sync/supabase';

export function useSession(): { session: Session | null; loading: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  return { session, loading };
}

/** Where the emailed link sends you back to: this app's home page. */
const appUrl = () => `${window.location.origin}${import.meta.env.BASE_URL}`;

export async function sendLoginLink(email: string): Promise<void> {
  if (!supabase) throw new Error('Cloud is not set up yet');
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: appUrl() },
  });
  if (error) throw new Error(error.message);
}

/* ---------- Arriving from the email link (runs in Safari) ---------- */

export interface AuthRedirect {
  refreshToken?: string;
  accessToken?: string;
  error?: string;
}

let captured: AuthRedirect | null = null;

/**
 * Must run before the router starts: the link lands on "#access_token=…",
 * which the hash router would otherwise treat as a page and throw away.
 */
export function captureAuthRedirect(): void {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (!/(^|&)(access_token|error_description|error)=/.test(hash)) return;
  const p = new URLSearchParams(hash);
  captured = p.get('refresh_token')
    ? { refreshToken: p.get('refresh_token')!, accessToken: p.get('access_token') ?? undefined }
    : { error: (p.get('error_description') ?? p.get('error') ?? 'Sign-in failed').replace(/\+/g, ' ') };
  window.history.replaceState(null, '', `${window.location.pathname}#/signed-in`);
}

export const getAuthRedirect = (): AuthRedirect | null => captured;

/** True when running as the installed home-screen app. */
export const isStandalone = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Use the captured login right here (desktop browsers, Android, or "stay in Safari"). */
export async function applyRedirectHere(r: AuthRedirect): Promise<void> {
  if (!supabase || !r.refreshToken || !r.accessToken) throw new Error('Nothing to sign in with');
  const { error } = await supabase.auth.setSession({ access_token: r.accessToken, refresh_token: r.refreshToken });
  if (error) throw new Error(error.message);
}

/* ---------- In the installed app ---------- */

/** Paste the sign-in key copied from Safari. */
export async function signInWithKey(key: string): Promise<void> {
  if (!supabase) throw new Error('Cloud is not set up yet');
  const token = key.trim();
  if (!/^\S{8,}$/.test(token) || token.includes('://')) {
    throw new Error("That isn't a sign-in key. Tap the link in the email, then tap “Copy sign-in key” in Safari.");
  }
  const { error } = await supabase.auth.refreshSession({ refresh_token: token });
  if (error) throw new Error(`${error.message}. Request a new email and try again.`);
}

export async function signOut(): Promise<void> {
  // scope 'local' works offline and never touches data saved on the phone.
  await supabase?.auth.signOut({ scope: 'local' });
}
