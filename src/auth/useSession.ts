/**
 * Login = email + one-time link (pasted, not tapped).
 *
 * Why paste instead of tapping the link: on iPhone, an app added to the home
 * screen has its own storage, separate from Safari. Tapping a link in the Mail
 * app logs *Safari* in, not the installed app. Copying the link and pasting it
 * into the app logs the installed app in. Still passwordless, still free.
 * (Supabase's free tier won't let us customise the email to include a code.)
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

export async function sendLoginCode(email: string): Promise<void> {
  if (!supabase) throw new Error('Cloud is not set up yet');
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase() });
  if (error) throw new Error(error.message);
}

type LinkType = 'magiclink' | 'signup' | 'invite' | 'recovery' | 'email_change' | 'email';

/** Pull the one-time token out of a pasted "Sign in" / "Confirm" link from the email. */
export function parseLoginLink(input: string): { tokenHash: string; type: LinkType } | null {
  const match = input.match(/https?:\/\/\S+/);
  if (!match) return null;
  try {
    const url = new URL(match[0]);
    const tokenHash = url.searchParams.get('token') ?? url.searchParams.get('token_hash');
    const type = (url.searchParams.get('type') ?? 'magiclink') as LinkType;
    return tokenHash ? { tokenHash, type } : null;
  } catch {
    return null;
  }
}

/**
 * Accepts either the copied link from the email (default Supabase emails) or a
 * numeric code (if the email template ever includes one).
 * The link is never opened, so the session lands in this app, not in Safari.
 */
export async function verifyLogin(email: string, input: string): Promise<void> {
  if (!supabase) throw new Error('Cloud is not set up yet');
  const link = parseLoginLink(input);
  const { error } = link
    ? await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type })
    : await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: input.replace(/\D/g, ''),
        type: 'email',
      });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  // scope 'local' works offline and never touches data saved on the phone.
  await supabase?.auth.signOut({ scope: 'local' });
}
