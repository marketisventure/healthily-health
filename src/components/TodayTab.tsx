import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Flame, Lightbulb, PartyPopper, Pencil, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { HABITS, HABIT_ORDER, amount, fmt } from '../lib/habits';
import { longDate } from '../lib/dates';
import { dailyTotals, softStreak } from '../lib/progress';
import type { Goal, HabitLog, Profile } from '../lib/types';
import type { Actions } from './MainApp';
import { tipFor } from '../lib/tips';
import type { HabitType } from '../lib/types';
import { Confetti, ProgressRing, Skeleton, buzz } from './ui';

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
  // Once the welcome card shows, keep it for this visit so the cards below don't jump on the first tap.
  const welcomed = useRef(false);
  const [sampleLoaded, setSampleLoaded] = useState(false);
  if (goals && goals.length > 0 && logs.length === 0) welcomed.current = true;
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
  const allMet = goals.length > 0 && goals.every((g) => (totals.get(g.id) ?? 0) >= g.target_value);
  // The tip follows the habit that is furthest from its goal today.
  const neediest = [...goals].sort((a, b) => (totals.get(a.id) ?? 0) / a.target_value - (totals.get(b.id) ?? 0) / b.target_value)[0];

  return (
    <div className="space-y-4 pt-2">
      <section aria-labelledby="greet">
        <p className="text-sm text-slate-500">{longDate(day)}</p>
        <h1 id="greet" className="text-2xl font-bold tracking-tight">{greeting()}{profile.display_name ? `, ${profile.display_name}` : ''}</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{nudge(goals, totals)}</p>
      </section>

      {storyIsNew && (
        <button onClick={onOpenStory} className="flex w-full items-center gap-3 rounded-3xl bg-ink ring-1 ring-white/10 p-4 text-left text-white shadow-sm">
          <Sparkles aria-hidden="true" />
          <span className="flex-1"><span className="block font-bold">This week’s story is ready</span><span className="text-sm text-white/85">Your coach looked at your week</span></span>
          <span className="rounded-xl bg-white/20 px-3 py-1.5 text-sm font-semibold">Read</span>
        </button>
      )}

      {welcomed.current && !sampleLoaded && (
        <WelcomeCard firstLogDone={logs.length > 0} onLoadDemo={async () => { setSampleLoaded(true); await actions.loadDemo(); }} />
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

      <AllMetBanner allMet={allMet} />
      {goals.length > 0 && <TipCard habit={allMet ? null : neediest?.habit_type ?? null} day={day} />}
    </div>
  );
}

function WelcomeCard({ firstLogDone, onLoadDemo }: { firstLogDone: boolean; onLoadDemo: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <section className="animate-fade-up card space-y-3 bg-linear-to-br from-brand-soft to-white dark:from-brand/20 dark:to-night-card" aria-label="Welcome" aria-live="polite">
      <p className="font-display text-lg font-bold">{firstLogDone ? 'First log done. That’s how it starts!' : 'Welcome! Your rings are ready.'}</p>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {firstLogDone
          ? 'Keep tapping through the day. Come back tomorrow and your streak begins, and two rest days a week never break it.'
          : <>Tap the big <span className="font-semibold">+</span> on any habit to log it. A ring closes when you reach your goal, and missing a day or two a week won’t break your streak.</>}
      </p>
      {!firstLogDone && (
        <button className="btn-secondary w-full" disabled={busy} onClick={async () => { setBusy(true); await onLoadDemo(); setBusy(false); }}>
          <Sparkles size={18} aria-hidden="true" /> {busy ? 'Loading…' : 'Preview with a sample week'}
        </button>
      )}
    </section>
  );
}

function AllMetBanner({ allMet }: { allMet: boolean }) {
  const was = useRef(allMet);
  const [burst, setBurst] = useState(false);
  useEffect(() => {
    if (allMet && !was.current) { setBurst(true); buzz([40, 60, 40]); const t = setTimeout(() => setBurst(false), 1600); was.current = allMet; return () => clearTimeout(t); }
    was.current = allMet;
  }, [allMet]);
  if (!allMet) return null;
  return (
    <>
      {burst && <Confetti full count={48} spread={220} />}
      <div className={`flex items-center gap-3 rounded-3xl bg-linear-to-r from-water via-sleep to-exercise p-4 text-white shadow-md ${burst ? 'animate-pop' : ''}`} role="status">
        <PartyPopper aria-hidden="true" />
        <p className="flex-1"><span className="block font-bold">All rings closed today</span><span className="text-sm text-white/90">Every goal met. Enjoy the rest of your day.</span></p>
      </div>
    </>
  );
}

const TIP_ICON_TEXT: Record<HabitType, string> = { water: 'text-water-ink dark:text-water-light', sleep: 'text-sleep-ink dark:text-sleep-light', exercise: 'text-exercise-ink dark:text-exercise-light' };

function TipCard({ habit, day }: { habit: HabitType | null; day: string }) {
  const [offset, setOffset] = useState(0);
  const tip = tipFor(habit, day, offset);
  return (
    <aside className="card space-y-2" aria-labelledby="tip-title">
      <div className="flex items-center justify-between">
        <h2 id="tip-title" className={`flex items-center gap-1.5 text-sm font-semibold ${TIP_ICON_TEXT[tip.habit]}`}>
          <Lightbulb size={16} aria-hidden="true" /> Did you know?
        </h2>
        <button onClick={() => setOffset((o) => o + 1)} className="-mr-2 grid size-11 place-items-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Show another tip">
          <RefreshCw size={16} aria-hidden="true" />
        </button>
      </div>
      <p key={tip.text} className="animate-rise leading-snug">{tip.text}</p>
      <a href={tip.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-slate-500 underline-offset-2 hover:underline">
        Source: {tip.source} <ArrowUpRight size={12} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
      </a>
    </aside>
  );
}

function HabitCard({ goal, total, logs, day, actions }: { goal: Goal; total: number; logs: HabitLog[]; day: string; actions: Actions }) {
  const h = HABITS[goal.habit_type];
  const met = total >= goal.target_value;
  const streak = softStreak(goal, logs, day);
  const [celebrate, setCelebrate] = useState(false);
  const wasMet = useRef(met);
  useEffect(() => {
    if (met && !wasMet.current) { wasMet.current = met; setCelebrate(true); buzz(35); const t = setTimeout(() => setCelebrate(false), 1200); return () => clearTimeout(t); }
    wasMet.current = met;
  }, [met]);

  return (
    <li className="card flex items-center gap-4">
      <div className={`relative ${celebrate ? 'animate-pop' : ''}`}>
        {celebrate && <Confetti />}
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
        onClick={() => { buzz(10); actions.quickLog(goal); }}
        className={`grid size-14 shrink-0 place-items-center rounded-full text-white shadow-md transition active:scale-90 ${h.bg}`}
        aria-label={`Add ${amount(goal.quick_add, goal.unit)} of ${h.name.toLowerCase()}`}
      >
        <Plus size={28} strokeWidth={2.5} aria-hidden="true" />
      </button>
    </li>
  );
}
