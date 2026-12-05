import { useEffect, useRef, useState } from 'react';
import { Check, Flame, Pencil, Plus, Sparkles } from 'lucide-react';
import { HABITS, HABIT_ORDER, amount, fmt } from '../lib/habits';
import { longDate } from '../lib/dates';
import { dailyTotals, softStreak } from '../lib/progress';
import type { Goal, HabitLog, Profile } from '../lib/types';
import type { Actions } from './MainApp';
import { ProgressRing, Skeleton } from './ui';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function nudge(goals: Goal[], totals: Map<string, number>): string {
  const left = goals
    .map((g) => ({ g, left: g.target_value - (totals.get(g.id) ?? 0) }))
    .filter((x) => x.left > 0);
  if (goals.length && !left.length) return 'Every goal met today. Lovely work.';
  const water = left.find((x) => x.g.habit_type === 'water');
  if (water) return `${amount(water.left, water.g.unit)} of water to go.`;
  const first = left[0];
  if (!first) return 'Tap “+” to log your first habit.';
  return first.g.habit_type === 'sleep' ? 'Log last night’s sleep when you have a second.' : `${amount(first.left, first.g.unit)} of movement to go.`;
}

export default function TodayTab({ profile, goals, logs, day, actions, storyIsNew, onOpenStory }: {
  profile: Profile; goals: Goal[] | null; logs: HabitLog[]; day: string; actions: Actions; storyIsNew: boolean; onOpenStory: () => void;
}) {
  if (!goals) {
    return (
      <div className="space-y-3 pt-2">
        <Skeleton className="h-16" /><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" />
      </div>
    );
  }
  const todays = logs.filter((l) => l.logged_for === day);
  const totals = new Map<string, number>();
  for (const g of goals) totals.set(g.id, dailyTotals(todays, g.id).get(day) ?? 0);
  const sorted = [...goals].sort((a, b) => HABIT_ORDER.indexOf(a.habit_type) - HABIT_ORDER.indexOf(b.habit_type));

  return (
    <div className="space-y-4 pt-2">
      <section aria-labelledby="greet">
        <p className="text-sm text-slate-500">{longDate(day)}</p>
        <h1 id="greet" className="text-2xl font-bold tracking-tight">{greeting()}{profile.display_name ? `, ${profile.display_name}` : ''}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{nudge(goals, totals)}</p>
      </section>

      {storyIsNew && (
        <button onClick={onOpenStory} className="flex w-full items-center gap-3 rounded-3xl bg-gradient-to-r from-violet-500 to-blue-500 p-4 text-left text-white shadow-sm">
          <Sparkles aria-hidden="true" />
          <span className="flex-1"><span className="block font-bold">This week’s story is ready</span><span className="text-sm text-white/85">Your coach looked at your week</span></span>
          <span className="rounded-xl bg-white/20 px-3 py-1.5 text-sm font-semibold">Read</span>
        </button>
      )}

      {goals.length === 0 ? (
        <div className="card text-center text-slate-600">No goals yet. Open Settings to set them up.</div>
      ) : (
        <ul className="space-y-3">
          {sorted.map((g) => (
            <HabitCard key={g.id} goal={g} total={totals.get(g.id) ?? 0} logs={logs} day={day} actions={actions} />
          ))}
        </ul>
      )}
    </div>
  );
}

function HabitCard({ goal, total, logs, day, actions }: { goal: Goal; total: number; logs: HabitLog[]; day: string; actions: Actions }) {
  const h = HABITS[goal.habit_type];
  const met = total >= goal.target_value;
  const streak = softStreak(goal, logs, day);
  const [celebrate, setCelebrate] = useState(false);
  const wasMet = useRef(met);
  useEffect(() => {
    if (met && !wasMet.current) { setCelebrate(true); const t = setTimeout(() => setCelebrate(false), 600); return () => clearTimeout(t); }
    wasMet.current = met;
  }, [met]);

  return (
    <li className="card flex items-center gap-4">
      <div className={celebrate ? 'animate-pop' : ''}>
        <ProgressRing value={total} target={goal.target_value} color={h.color}>
          {met ? <Check size={26} strokeWidth={3} style={{ color: h.color }} aria-hidden="true" /> : <span className="text-sm font-bold tabular-nums">{Math.round((total / goal.target_value) * 100)}%</span>}
        </ProgressRing>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h2 className={`font-semibold ${h.text}`}>{h.name}</h2>
          {streak.current > 0 && (
            <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${streak.onRestDay ? 'text-slate-400' : 'text-orange-500'}`} title={streak.onRestDay ? 'Rest day used' : 'Streak'}>
              <Flame size={14} aria-hidden="true" />{streak.current}<span className="sr-only"> day streak</span>
            </span>
          )}
        </div>
        <p className="text-xl font-bold tabular-nums">
          {fmt(total)} <span className="text-base font-medium text-slate-500">/ {amount(goal.target_value, goal.unit)}</span>
        </p>
        <button onClick={() => actions.openLogSheet(goal)} className="-ml-2 mt-0.5 inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
          <Pencil size={14} aria-hidden="true" /> Edit<span className="sr-only"> {h.name.toLowerCase()} entries</span>
        </button>
      </div>
      <button
        onClick={() => actions.quickLog(goal)}
        className={`grid size-14 shrink-0 place-items-center rounded-full text-white shadow-md transition active:scale-90 ${h.bg}`}
        aria-label={`Add ${amount(goal.quick_add, goal.unit)} of ${h.name.toLowerCase()}`}
      >
        <Plus size={28} strokeWidth={2.5} aria-hidden="true" />
      </button>
    </li>
  );
}
