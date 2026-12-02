import { useEffect, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type DevNote } from '@/db/db';
import { deleteRow, saveRow } from '@/db/write';
import { newId, nowIso } from '@/lib/id';
import { cloudConfigured } from '@/sync/supabase';
import { syncNow } from '@/sync/engine';
import { useSyncStatus } from '@/sync/status';
import { parseLoginLink, sendLoginCode, signOut, useSession, verifyLogin } from '@/auth/useSession';
import { SyncBadge } from '@/components/SyncBadge';

export function SettingsPage() {
  return (
    <div className="px-5 pb-10 pt-4">
      <h1 className="text-3xl font-bold">Settings</h1>
      <div className="mt-6 space-y-6">
        <AccountCard />
        <SyncTestCard />
        <DeviceCard />
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">{title}</h2>
      {children}
    </section>
  );
}

const inputCls =
  'h-14 w-full rounded-xl bg-raised px-4 text-lg text-white placeholder:text-muted outline-none ring-accent focus:ring-2';
const primaryBtn = 'tap h-14 w-full rounded-xl bg-accent text-lg font-bold text-black disabled:opacity-40';
const secondaryBtn = 'tap h-12 rounded-xl bg-raised px-4 font-semibold text-white disabled:opacity-40';

function AccountCard() {
  const { session, loading } = useSession();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (!cloudConfigured) {
    return (
      <Card title="Account">
        <p className="text-muted">
          Cloud backup isn't connected yet. Everything still saves on this phone. Follow the setup guide to connect Supabase.
        </p>
      </Card>
    );
  }
  if (loading) return <Card title="Account">{null}</Card>;

  if (session) {
    return (
      <Card title="Account">
        <p className="text-lg">{session.user.email}</p>
        <div className="mt-2">
          <SyncBadge />
        </div>
        <button className={`${secondaryBtn} mt-4`} onClick={() => void signOut()}>
          Sign out
        </button>
      </Card>
    );
  }

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Account">
      {step === 'email' ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await sendLoginCode(email);
              setStep('code');
            });
          }}
        >
          <p className="text-muted">Sign in to back up and sync. We'll email you a sign-in link.</p>
          <input
            className={inputCls}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button className={primaryBtn} disabled={busy || !email.includes('@')}>
            {busy ? 'Sending…' : 'Email me a sign-in link'}
          </button>
        </form>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => verifyLogin(email, code));
          }}
        >
          <p className="text-muted">
            We emailed <span className="text-white">{email}</span>.
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>
              In Mail, <span className="text-white">press and hold</span> the sign-in link (don't tap it).
            </li>
            <li>
              Choose <span className="text-white">Copy Link</span>.
            </li>
            <li>Come back here and paste it below.</li>
          </ol>
          <button
            type="button"
            className={`${secondaryBtn} w-full`}
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const text = await navigator.clipboard.readText();
                setCode(text);
                if (parseLoginLink(text)) await verifyLogin(email, text);
                else throw new Error("That doesn't look like the sign-in link. Copy the link from the email and try again.");
              })
            }
          >
            Paste link and sign in
          </button>
          <input
            className={inputCls}
            autoComplete="one-time-code"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="…or paste the link / code here"
            value={code}
            onChange={(e) => setCode(e.target.value.trim())}
          />
          <button className={primaryBtn} disabled={busy || code.length < 6}>
            {busy ? 'Checking…' : 'Sign in'}
          </button>
          <button type="button" className="w-full py-2 text-sm text-muted" onClick={() => setStep('email')}>
            Use a different email
          </button>
        </form>
      )}
      {msg && <p className="mt-3 text-sm text-danger">{msg}</p>}
    </Card>
  );
}

/** Temporary (Phase 0): proves offline save + sync between devices. Removed in Phase 1. */
function SyncTestCard() {
  const [text, setText] = useState('');
  const status = useSyncStatus();
  const notes = useLiveQuery(
    () => db.devnotes.orderBy('updatedAt').reverse().filter((n) => n.deleted === 0).toArray(),
    [],
    [] as DevNote[],
  );

  const add = async () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    await saveRow<DevNote>('devnotes', { id: newId(), text: t, createdAt: nowIso() });
  };

  return (
    <Card title="Sync test">
      <p className="mb-3 text-sm text-muted">
        Add a note here, then open the app on another device. It should appear there within a minute. Works in airplane mode too.
      </p>
      <div className="flex gap-2">
        <input
          className={inputCls}
          placeholder="Test note"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void add()}
        />
        <button className="tap h-14 shrink-0 rounded-xl bg-accent px-5 font-bold text-black" onClick={() => void add()}>
          Add
        </button>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {notes.map((n) => (
          <li key={n.id} className="flex items-center justify-between py-3">
            <span className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${n._dirty ? 'bg-warn' : 'bg-accent'}`} />
              {n.text}
            </span>
            <button className="tap px-2 text-sm text-muted" onClick={() => void deleteRow('devnotes', n.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span>
          {status.lastSyncedAt ? `Last synced ${new Date(status.lastSyncedAt).toLocaleTimeString()}` : 'Never synced'}
          {status.error ? ` · ${status.error}` : ''}
        </span>
        <button className="tap rounded-lg bg-raised px-3 py-2 text-white" onClick={() => void syncNow()}>
          Sync now
        </button>
      </div>
    </Card>
  );
}

function DeviceCard() {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted);
  }, []);

  const row = (label: string, value: string, ok: boolean) => (
    <div className="flex justify-between py-2">
      <span className="text-muted">{label}</span>
      <span className={ok ? 'text-accent' : 'text-warn'}>{value}</span>
    </div>
  );

  return (
    <Card title="This device">
      {row('Installed to home screen', standalone ? 'Yes' : 'No', standalone)}
      {row('Storage protected', persisted === null ? '…' : persisted ? 'Yes' : 'Not yet', Boolean(persisted))}
      {row('Cloud', cloudConfigured ? 'Connected' : 'Not set up', cloudConfigured)}
      <p className="pt-2 text-xs text-muted">Version {__APP_VERSION__}</p>
    </Card>
  );
}
