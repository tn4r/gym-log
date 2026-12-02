/**
 * Login = email + one-time code.
 *
 * Why a code instead of tapping the magic link: on iPhone, an app added to the
 * home screen has its own storage, separate from Safari. Tapping a link in the
 * Mail app logs *Safari* in, not the installed app. Typing the 6-digit code from
 * the same email logs the installed app in. Still passwordless, still free.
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

export async function verifyLoginCode(email: string, code: string): Promise<void> {
  if (!supabase) throw new Error('Cloud is not set up yet');
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: code.replace(/\D/g, ''),
    type: 'email',
  });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  // scope 'local' works offline and never touches data saved on the phone.
  await supabase?.auth.signOut({ scope: 'local' });
}
