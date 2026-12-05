import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { HABITS, amount, fmt } from '../lib/habits';
import { lastNDays, relativeDay } from '../lib/dates';
import type { Goal, HabitLog } from '../lib/types';
import type { Actions } from './MainApp';
import { Sheet } from './ui';

export default function LogSheet({ goal, logs, actions, onClose }: { goal: Goal; logs: HabitLog[]; actions: Actions; onClose: () => void }) {
  const h = HABITS[goal.habit_type];
  const days = lastNDays(7).reverse(); // today first
  const [day, setDay] = useState(days[0]);
  const [custom, setCustom] = useState('');
  const entries = logs.filter((l) => l.goal_id === goal.id && l.logged_for === day).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const total = entries.reduce((s, l) => s + Number(l.value), 0);
  const customValue = Number(custom);
  const customOk = custom !== '' && customValue > 0 && customValue <= 1440;

  const add = (v: number) => { void actions.addLog(goal, v, day); setCustom(''); };

  return (
    <Sheet title={h.name} onClose={onClose}>
      <div className="space-y-5">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5" role="group" aria-label="Day">
          {days.map((d) => (
            <button key={d} onClick={() => setDay(d)} aria-pressed={d === day} className={`chip shrink-0 ${d === day ? 'chip-on' : ''}`}>{relativeDay(d)}</button>
          ))}
        </div>

        <p className="text-sm text-slate-500">{relativeDay(day)}: <b className="text-slate-900 dark:text-slate-100">{amount(total, goal.unit)}</b> of {amount(goal.target_value, goal.unit)}</p>

        <div className="space-y-2">
          <p className="text-sm font-semibold">Add</p>
          <div className="flex flex-wrap gap-2">
            {h.presets.map((p) => (
              <button key={p} className="chip" onClick={() => add(p)}>+{amount(p, goal.unit)}</button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (customOk) add(customValue); }}>
            <label className="flex-1">
              <span className="sr-only">Custom amount in {goal.unit}</span>
              <input className="input" inputMode="decimal" type="number" min={0} step={h.step} placeholder={`Other amount (${goal.unit})`} value={custom} onChange={(e) => setCustom(e.target.value)} />
            </label>
            <button className="btn-primary" disabled={!customOk}>Add</button>
          </form>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">Entries</p>
          {entries.length === 0 ? (
            <p className="rounded-2xl bg-white p-4 text-sm text-slate-500 dark:bg-night-card">Nothing logged for {relativeDay(day).toLowerCase()} yet. Add an amount above.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-2xl bg-white dark:divide-slate-800 dark:bg-night-card">
              {entries.map((l) => <EntryRow key={l.id} log={l} goal={goal} actions={actions} />)}
            </ul>
          )}
        </div>
      </div>
    </Sheet>
  );
}

function EntryRow({ log, goal, actions }: { log: HabitLog; goal: Goal; actions: Actions }) {
  const [value, setValue] = useState(fmt(log.value));
  const pending = log.id.startsWith('temp-');
  const time = new Date(log.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const commit = () => {
    const v = Number(value);
    if (v > 0 && v <= 1440 && v !== log.value) void actions.updateLog(log, v);
    else setValue(fmt(log.value));
  };
  return (
    <li className="flex items-center gap-3 px-4 py-2">
      <label className="flex items-center gap-2">
        <span className="sr-only">Amount logged at {time}</span>
        <input className="input w-24 min-h-10" type="number" inputMode="decimal" min={0} value={value} disabled={pending}
          onChange={(e) => setValue(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
        <span className="text-sm text-slate-500">{goal.unit}</span>
      </label>
      <span className="flex-1 text-right text-xs text-slate-400">{pending ? 'Saving…' : time}</span>
      <button onClick={() => actions.deleteLog(log)} disabled={pending} className="grid size-11 place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30" aria-label={`Delete ${amount(log.value, goal.unit)} logged at ${time}`}>
        <Trash2 size={18} />
      </button>
    </li>
  );
}
