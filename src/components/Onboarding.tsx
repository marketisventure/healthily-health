import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { backend } from '../lib';
import { HABITS, HABIT_ORDER, amount, fmt } from '../lib/habits';
import type { HabitType } from '../lib/types';

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [targets, setTargets] = useState<Record<HabitType, number>>({ water: 8, sleep: 8, exercise: 30 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = (t: HabitType, dir: 1 | -1) => {
    const h = HABITS[t];
    setTargets((s) => ({ ...s, [t]: Math.min(h.max, Math.max(h.min, s[t] + dir * h.step)) }));
  };

  async function start() {
    setBusy(true); setError(null);
    try {
      await backend.createGoals(HABIT_ORDER.map((t) => ({ ...HABITS[t].defaults, target_value: targets[t] })));
      await backend.updateProfile({ onboarded: true });
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 py-10">
      <div className="space-y-2">
        <p className="text-sm font-semibold text-brand-strong dark:text-brand-light">Step 1 of 1</p>
        <h1 className="text-3xl font-bold tracking-tight">Set your daily goals</h1>
        <p className="text-slate-600 dark:text-slate-400">Start small. You can change these any time in Settings.</p>
      </div>

      <ul className="space-y-3">
        {HABIT_ORDER.map((t) => {
          const h = HABITS[t];
          return (
            <li key={t} className={`flex items-center gap-4 rounded-3xl p-5 ${h.tint}`}>
              <div className="flex-1">
                <p className={`text-sm font-semibold ${h.text}`}>{h.name}</p>
                <p className="text-2xl font-bold tabular-nums" aria-live="polite">{amount(targets[t], h.defaults.unit)}</p>
                <p className="text-xs text-slate-500">a day</p>
              </div>
              <button className="grid size-12 place-items-center rounded-full bg-white shadow-sm disabled:opacity-40 dark:bg-night-card" onClick={() => change(t, -1)} disabled={targets[t] <= h.min} aria-label={`Less ${h.name.toLowerCase()}, currently ${fmt(targets[t])}`}>
                <Minus size={20} />
              </button>
              <button className="grid size-12 place-items-center rounded-full bg-white shadow-sm disabled:opacity-40 dark:bg-night-card" onClick={() => change(t, 1)} disabled={targets[t] >= h.max} aria-label={`More ${h.name.toLowerCase()}, currently ${fmt(targets[t])}`}>
                <Plus size={20} />
              </button>
            </li>
          );
        })}
      </ul>

      {error && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      <button className="btn-primary mt-auto w-full text-lg" onClick={start} disabled={busy}>{busy ? 'Saving…' : 'Start'}</button>
    </main>
  );
}
