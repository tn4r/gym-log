import { useState } from 'react';
import { DAY_LABEL, GYMS, dayTypeFor, type GymId } from '@/lib/schedule';
import { SyncBadge } from '@/components/SyncBadge';

const GYM_KEY = 'gymlog-last-gym';

function loadGym(): GymId {
  try {
    const v = localStorage.getItem(GYM_KEY);
    if (v === 'revo' || v === 'anytime') return v;
  } catch {
    /* ignore */
  }
  return 'revo';
}

export function HomePage() {
  const today = new Date();
  const dayType = dayTypeFor(today);
  const [gym, setGym] = useState<GymId>(loadGym);

  const pickGym = (g: GymId) => {
    setGym(g);
    try {
      localStorage.setItem(GYM_KEY, g);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex min-h-full flex-col px-5 pb-6 pt-4">
      <header className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">
          {today.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <SyncBadge />
      </header>

      <section className="mt-8">
        <p className="text-sm uppercase tracking-widest text-muted">Today</p>
        <h1 className="mt-1 text-5xl font-extrabold tracking-tight">{DAY_LABEL[dayType]}</h1>
      </section>

      <section className="mt-8">
        <p className="mb-2 text-sm font-medium text-muted">Gym</p>
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface p-1.5">
          {GYMS.map((g) => (
            <button
              key={g.id}
              onClick={() => pickGym(g.id)}
              className={`tap h-14 rounded-xl text-lg font-semibold ${
                gym === g.id ? 'bg-raised text-white ring-1 ring-line' : 'text-muted'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </section>

      <div className="flex-1" />

      <button
        disabled
        className="tap mt-10 h-20 w-full rounded-2xl bg-accent text-2xl font-bold text-black disabled:opacity-40"
      >
        Start workout
      </button>
      <p className="mt-3 text-center text-sm text-muted">Workout logging arrives in Phase 1.</p>
    </div>
  );
}
