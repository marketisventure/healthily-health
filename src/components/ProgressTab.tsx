import { useState } from 'react';
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Flame, Sparkles } from 'lucide-react';
import { HABITS, HABIT_ORDER, amount, fmt } from '../lib/habits';
import { lastNDays, parseISODate, shortDay } from '../lib/dates';
import { REST_DAYS_PER_WEEK, dailyTotals, metCount, softStreak } from '../lib/progress';
import type { Goal, HabitLog } from '../lib/types';
import { Skeleton } from './ui';

export default function ProgressTab({ goals, logs, day, onLoadDemo }: { goals: Goal[] | null; logs: HabitLog[]; day: string; onLoadDemo: () => Promise<void> }) {
  const [range, setRange] = useState<7 | 30>(7);
  const [busy, setBusy] = useState(false);
  if (!goals) return <div className="space-y-3 pt-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>;
  const days = lastNDays(range, day);
  const sorted = [...goals].sort((a, b) => HABIT_ORDER.indexOf(a.habit_type) - HABIT_ORDER.indexOf(b.habit_type));

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Progress</h1>
        <div className="flex rounded-full bg-slate-200/70 p-1 dark:bg-slate-800" role="group" aria-label="Range">
          {([7, 30] as const).map((r) => (
            <button key={r} onClick={() => setRange(r)} aria-pressed={range === r} className={`min-h-9 rounded-full px-4 text-sm font-semibold ${range === r ? 'bg-white shadow-sm dark:bg-night' : 'text-slate-500'}`}>
              {r} days
            </button>
          ))}
        </div>
      </div>
      {logs.length === 0 && (
        <div className="card animate-fade-up space-y-2 text-center">
          <p className="font-semibold">Your charts fill in as you log</p>
          <p className="text-sm text-slate-500">Want to see what a few weeks look like first?</p>
          <button className="btn-secondary w-full" disabled={busy} onClick={async () => { setBusy(true); await onLoadDemo(); setBusy(false); }}>
            <Sparkles size={18} aria-hidden="true" /> {busy ? 'Loading…' : 'Load a sample week'}
          </button>
        </div>
      )}
      {sorted.map((g) => <GoalChart key={g.id} goal={g} logs={logs} days={days} day={day} />)}
    </div>
  );
}

function GoalChart({ goal, logs, days, day }: { goal: Goal; logs: HabitLog[]; days: string[]; day: string }) {
  const h = HABITS[goal.habit_type];
  const totals = dailyTotals(logs, goal.id);
  const data = days.map((d) => ({ d, label: days.length > 7 ? String(parseISODate(d).getDate()) : shortDay(d), v: totals.get(d) ?? 0 }));
  const any = data.some((x) => x.v > 0);
  const met = metCount(goal, logs, days);
  const streak = softStreak(goal, logs, day);
  const max = Math.max(goal.target_value * 1.2, ...data.map((x) => x.v));

  return (
    <section className="card space-y-3" aria-labelledby={`h-${goal.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={`h-${goal.id}`} className={`font-semibold ${h.text}`}>{h.name}</h2>
          <p className="text-lg font-bold">Met {met} of {days.length} days</p>
          <p className="text-xs text-slate-500">Goal: {amount(goal.target_value, goal.unit)} a day · {Math.round((met / days.length) * 100)}% completion</p>
        </div>
        <div className={`flex flex-col items-center rounded-2xl px-3 py-2 ${streak.current > 0 && !streak.onRestDay ? 'bg-orange-50 text-orange-600 dark:bg-orange-950/50' : 'bg-slate-100 text-slate-400 dark:bg-slate-800'}`}>
          <Flame size={22} aria-hidden="true" />
          <span className="text-lg font-bold leading-none">{streak.current}</span>
          <span className="whitespace-nowrap text-[11px] font-medium">day streak</span>
        </div>
      </div>
      {streak.current > 0 && (
        <p className="text-xs text-slate-500">
          {streak.onRestDay ? 'Rest day used yesterday. Your streak is safe. ' : ''}
          {REST_DAYS_PER_WEEK - streak.restUsedThisWeek} of {REST_DAYS_PER_WEEK} rest days left this week.
        </p>
      )}

      {any ? (
        <div className="h-44" role="img" aria-label={`${h.name} per day for the last ${days.length} days. ${data.map((x) => `${x.label}: ${fmt(x.v)}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
              <XAxis dataKey="label" tickLine={false} axisLine={false} interval={days.length > 7 ? 4 : 0} tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis domain={[0, Math.ceil(max)]} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} width={48} />
              <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} formatter={(v) => [amount(Number(v), goal.unit), h.name]} labelFormatter={(_, p) => (p?.[0]?.payload?.d ? shortDay(p[0].payload.d) + ' ' + p[0].payload.d.slice(5) : '')} />
              <ReferenceLine y={goal.target_value} stroke={h.color} strokeDasharray="5 4" strokeOpacity={0.8} />
              <Bar dataKey="v" radius={[6, 6, 2, 2]} isAnimationActive={!matchMedia('(prefers-reduced-motion: reduce)').matches}>
                {data.map((x) => <Cell key={x.d} fill={h.color} fillOpacity={x.v >= goal.target_value ? 1 : 0.4} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/50">Your {h.name.toLowerCase()} chart will appear here after your first log. Tap “+” on the Today tab to start.</p>
      )}
    </section>
  );
}
