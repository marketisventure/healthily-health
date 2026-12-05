import { useState } from 'react';
import { Download, LogOut, Minus, Plus } from 'lucide-react';
import { backend, exitInstantDemo, isInstantDemo } from '../lib';
import { addDays, today } from '../lib/dates';
import { HABITS, HABIT_ORDER, amount } from '../lib/habits';
import type { Goal, Profile, User } from '../lib/types';
import { Sheet } from './ui';

export default function SettingsSheet({ user, profile, goals, onClose, onProfileChange, onDataChanged }: {
  user: User; profile: Profile; goals: Goal[]; onClose: () => void;
  onProfileChange: (p: Profile) => void; onDataChanged: (msg: string) => Promise<void>;
}) {
  const [name, setName] = useState(profile.display_name ?? '');
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key); setError(null);
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  };

  const saveName = () => run('name', async () => {
    const display_name = name.trim() || null;
    if (display_name === profile.display_name) return;
    await backend.updateProfile({ display_name });
    onProfileChange({ ...profile, display_name });
  });

  const changeTarget = (g: Goal, dir: 1 | -1) => run(`goal-${g.id}`, async () => {
    const h = HABITS[g.habit_type];
    const target_value = Math.min(h.max, Math.max(h.min, g.target_value + dir * h.step));
    await backend.updateGoal(g.id, { target_value });
    await onDataChanged(`${h.name} goal: ${amount(target_value, g.unit)}`);
  });

  const exportCsv = () => run('export', async () => {
    const logs = await backend.listLogs(addDays(today(), -3650));
    const byId = new Map(goals.map((g) => [g.id, g]));
    const rows = [['date', 'habit', 'value', 'unit', 'logged_at'], ...logs.map((l) => {
      const g = byId.get(l.goal_id);
      return [l.logged_for, g?.habit_type ?? '', String(l.value), g?.unit ?? '', l.created_at];
    })];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `healthily-health-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  const sorted = [...goals].sort((a, b) => HABIT_ORDER.indexOf(a.habit_type) - HABIT_ORDER.indexOf(b.habit_type));

  return (
    <Sheet title="Settings" onClose={onClose}>
      <div className="space-y-6">
        <section className="space-y-2">
          <label className="block space-y-1">
            <span className="text-sm font-semibold">Your name</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} maxLength={40} />
          </label>
          <p className="text-xs text-slate-500">Signed in as {user.email}</p>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Daily goals</h3>
          <ul className="divide-y divide-slate-100 rounded-2xl bg-white dark:divide-slate-800 dark:bg-night-card">
            {sorted.map((g) => {
              const h = HABITS[g.habit_type];
              return (
                <li key={g.id} className="flex items-center gap-3 px-4 py-2">
                  <span className={`flex-1 font-medium ${h.text}`}>{h.name}</span>
                  <button className="grid size-11 place-items-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => changeTarget(g, -1)} disabled={!!busy} aria-label={`Lower ${h.name.toLowerCase()} goal`}><Minus size={18} /></button>
                  <span className="w-24 text-center text-sm font-semibold tabular-nums">{amount(g.target_value, g.unit)}</span>
                  <button className="grid size-11 place-items-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => changeTarget(g, 1)} disabled={!!busy} aria-label={`Raise ${h.name.toLowerCase()} goal`}><Plus size={18} /></button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Your data</h3>
          <div className="grid gap-2">
            <button className="btn-secondary" disabled={!!busy} onClick={() => run('demo', async () => { await backend.loadDemoData(); await onDataChanged('Loaded 14 days of demo data'); })}>
              {busy === 'demo' ? 'Loading…' : 'Load demo data (14 days)'}
            </button>
            <button className="btn-secondary" disabled={!!busy} onClick={exportCsv}><Download size={18} aria-hidden="true" /> Export my data (CSV)</button>
            {confirmClear ? (
              <div className="flex gap-2">
                <button className="btn-secondary flex-1 !bg-red-600 !text-white !ring-red-600" disabled={!!busy} onClick={() => run('clear', async () => { await backend.clearData(); setConfirmClear(false); await onDataChanged('Your logs and stories were deleted'); })}>
                  {busy === 'clear' ? 'Deleting…' : 'Yes, delete everything'}
                </button>
                <button className="btn-secondary" onClick={() => setConfirmClear(false)}>Cancel</button>
              </div>
            ) : (
              <button className="btn-secondary !text-red-600" onClick={() => setConfirmClear(true)}>Clear my data</button>
            )}
          </div>
          <p className="text-xs text-slate-500">Your logs are private to you. Only daily totals, never your name or email, are sent to the AI coach.</p>
        </section>

        {error && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}

        <button className="btn-secondary w-full" onClick={() => (isInstantDemo ? exitInstantDemo() : backend.signOut())}><LogOut size={18} aria-hidden="true" /> {isInstantDemo ? 'Leave the demo' : 'Sign out'}</button>
      </div>
    </Sheet>
  );
}
