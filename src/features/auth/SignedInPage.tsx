import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { applyRedirectHere, getAuthRedirect, isStandalone } from '@/auth/useSession';

const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * Landing page for the emailed sign-in link.
 * On iPhone Safari it hands the login over to the installed app via a copyable key.
 * Everywhere else (desktop, Android, or already the installed app) it just signs in here.
 */
export function SignedInPage() {
  const redirect = getAuthRedirect();
  const navigate = useNavigate();
  const handOff = Boolean(redirect?.refreshToken) && isIOS() && !isStandalone();
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!redirect?.refreshToken || handOff) return;
    applyRedirectHere(redirect)
      .then(() => navigate('/settings', { replace: true }))
      .catch((e: unknown) => setMsg(e instanceof Error ? e.message : String(e)));
  }, [redirect, handOff, navigate]);

  if (!redirect) return <Navigate to="/settings" replace />;

  if (redirect.error) {
    return (
      <Shell title="Link didn't work">
        <p className="text-muted">{redirect.error}</p>
        <p className="mt-3 text-muted">Sign-in links only work once and expire after an hour. Request a new one from Settings.</p>
      </Shell>
    );
  }

  if (!handOff) {
    return <Shell title="Signing in…">{msg && <p className="text-danger">{msg}</p>}</Shell>;
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(redirect.refreshToken!);
      setCopied(true);
    } catch {
      setMsg('Copying failed. Press and hold the key below and choose Copy.');
    }
  };

  return (
    <Shell title="One more step">
      <p className="text-muted">
        You're in Safari. Move the sign-in over to the <span className="text-white">Gym app</span> on your home screen:
      </p>
      <button className="tap mt-6 h-16 w-full rounded-2xl bg-accent text-xl font-bold text-black" onClick={() => void copy()}>
        {copied ? 'Copied ✓' : 'Copy sign-in key'}
      </button>
      <ol className="mt-6 list-decimal space-y-2 pl-5 text-lg">
        <li>Open <span className="font-semibold">Gym</span> from your home screen</li>
        <li>
          Tap <span className="font-semibold">Paste sign-in key</span>
        </li>
      </ol>
      {msg && (
        <>
          <p className="mt-4 text-sm text-warn">{msg}</p>
          <p className="mt-2 select-all break-all rounded-xl bg-raised p-3 font-mono text-sm">{redirect.refreshToken}</p>
        </>
      )}
      <button
        className="mt-10 w-full py-2 text-sm text-muted"
        onClick={() =>
          void applyRedirectHere(redirect)
            .then(() => navigate('/settings', { replace: true }))
            .catch((e: unknown) => setMsg(e instanceof Error ? e.message : String(e)))
        }
      >
        Use it in Safari instead
      </button>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="px-5 pt-8">
      <h1 className="text-3xl font-bold">{title}</h1>
      <div className="mt-4">{children}</div>
    </div>
  );
}
