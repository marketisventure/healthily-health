import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BarChart3, Home, Sparkles, UserRound } from 'lucide-react';
import { backend, exitInstantDemo, hasCloud, isInstantDemo } from '../lib';
import { addDays, today } from '../lib/dates';
import { amount } from '../lib/habits';
import type { Goal, HabitLog, Profile, Summary, User } from '../lib/types';
import { Logo, Skeleton, Toast, type ToastData } from './ui';
import TodayTab from './TodayTab';
// Charts are the heaviest part of the app, so they load only when Progress opens.
const ProgressTab = lazy(() => import('./ProgressTab'));
import CoachTab from './CoachTab';
import SettingsSheet from './SettingsSheet';
import LogSheet from './LogSheet';

type Tab = 'today' | 'progress' | 'coach';
const HISTORY_DAYS = 45; // enough for 30-day charts and streaks

export interface Actions {
  quickLog: (goal: Goal) => void;
  addLog: (goal: Goal, value: number, date: string) => Promise<void>;
  updateLog: (log: HabitLog, value: number) => Promise<void>;
  deleteLog: (log: HabitLog) => Promise<void>;
  openLogSheet: (goal: Goal) => void;
  /** Fills the last 14 days with sample logs (replaces the user's logs) */
  loadDemo: () => Promise<void>;
}

export default function MainApp({ user, profile, onProfileChange }: { user: User; profile: Profile; onProfileChange: (p: Profile) => void }) {
  const [tab, setTab] = useState<Tab>('today');
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [seenSummaryId, setSeenSummaryId] = useState<string | null>(() => localStorage.getItem('hh-seen-summary'));
  const [toast, setToast] = useState<ToastData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sheetGoal, setSheetGoal] = useState<Goal | null>(null);
  const [day, setDay] = useState(today());

  const reload = useCallback(async () => {
    try {
      const [g, l, s] = await Promise.all([backend.listGoals(), backend.listLogs(addDays(today(), -HISTORY_DAYS)), backend.latestSummary()]);
      setGoals(g); setLogs(l); setSummary(s); setError(null);
    } catch (e) {
      setError((e as Error).message);
      setGoals((g) => g ?? []);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  // Roll over to a new day if the app stays open past midnight.
  useEffect(() => {
    const t = setInterval(() => { if (today() !== day) setDay(today()); }, 60_000);
    return () => clearInterval(t);
  }, [day]);

  const showToast = (text: string, onUndo?: () => void) => setToast({ id: Date.now(), text, onUndo });
  const closeToast = useCallback(() => setToast(null), []);

  /** Optimistic insert: the ring fills now, then the row syncs. Retries once on failure. */
  const addLog = useCallback(async (goal: Goal, value: number, date: string) => {
    const tempId = `temp-${crypto.randomUUID()}`;
    const temp: HabitLog = { id: tempId, user_id: user.id, goal_id: goal.id, value, logged_for: date, created_at: new Date().toISOString() };
    setLogs((l) => [...l, temp]);
    let undone = false;
    const saved = (async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const row = await backend.addLog(goal.id, value, date);
          if (undone) { await backend.deleteLog(row.id); return null; }
          setLogs((l) => l.map((x) => (x.id === tempId ? row : x)));
          return row;
        } catch {
          if (attempt === 0) { showToast('Couldn’t save. Retrying…'); await new Promise((r) => setTimeout(r, 1500)); }
        }
      }
      setLogs((l) => l.filter((x) => x.id !== tempId));
      showToast('Couldn’t save that log. Please try again.');
      return null;
    })();
    const name = goal.habit_type === 'water' ? '' : goal.habit_type === 'sleep' ? ' of sleep' : ' of exercise';
    showToast(`Added ${amount(value, goal.unit)}${name}`, async () => {
      undone = true;
      setLogs((l) => l.filter((x) => x.id !== tempId));
      const row = await saved;
      if (row) {
        setLogs((l) => l.filter((x) => x.id !== row.id));
        await backend.deleteLog(row.id).catch(() => showToast('Couldn’t undo. Please delete it from the history.'));
      }
    });
    await saved;
  }, [user.id]);

  const actions: Actions = {
    quickLog: (goal) => { void addLog(goal, goal.quick_add, today()); },
    addLog,
    async updateLog(log, value) {
      const before = logs;
      setLogs((l) => l.map((x) => (x.id === log.id ? { ...x, value } : x)));
      try { await backend.updateLog(log.id, value); } catch (e) { setLogs(before); showToast((e as Error).message); }
    },
    async deleteLog(log) {
      setLogs((l) => l.filter((x) => x.id !== log.id));
      try {
        await backend.deleteLog(log.id);
        const goal = goals?.find((g) => g.id === log.goal_id);
        showToast(`Deleted ${goal ? amount(log.value, goal.unit) : 'entry'}`, async () => {
          const g = goals?.find((x) => x.id === log.goal_id);
          if (g) {
            const row = await backend.addLog(g.id, log.value, log.logged_for);
            setLogs((l) => [...l, row]);
          }
        });
      } catch (e) {
        setLogs((l) => [...l, log]);
        showToast((e as Error).message);
      }
    },
    openLogSheet: setSheetGoal,
    async loadDemo() {
      try { await backend.loadDemoData(); await reload(); showToast('Loaded a sample week. Take a look around!'); }
      catch (e) { showToast((e as Error).message); }
    },
  };

  const storyIsNew = !!summary && summary.id !== seenSummaryId;
  const markSeen = () => {
    if (summary) { localStorage.setItem('hh-seen-summary', summary.id); setSeenSummaryId(summary.id); }
  };

  const tabs: { id: Tab; label: string; Icon: typeof Home }[] = [
    { id: 'today', label: 'Today', Icon: Home },
    { id: 'progress', label: 'Progress', Icon: BarChart3 },
    { id: 'coach', label: 'Coach', Icon: Sparkles },
  ];

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-mist/90 px-5 pb-2 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur dark:bg-night/90">
        <Logo />
        <button onClick={() => setSettingsOpen(true)} className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-slate-200 dark:bg-night-card dark:ring-slate-700" aria-label="Profile and settings">
          <UserRound size={20} />
        </button>
      </header>

      {isInstantDemo ? (
        <div className="mx-5 mb-2 flex items-center justify-between gap-2 rounded-xl bg-brand-soft py-1 pl-3 pr-1 text-xs text-brand-strong dark:bg-brand/20 dark:text-brand-light">
          <span>You’re exploring a demo. Go ahead and tap things.</span>
          <button onClick={() => void exitInstantDemo()} className="min-h-9 rounded-lg px-2 font-semibold underline-offset-2 hover:underline">{hasCloud ? 'Create account' : 'Exit demo'}</button>
        </div>
      ) : backend.mode === 'local' && (
        <p className="mx-5 mb-2 rounded-xl bg-amber-50 px-3 py-1.5 text-center text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">Demo mode: data stays in this browser</p>
      )}
      {error && (
        <div className="mx-5 mb-3 flex items-center justify-between gap-3 rounded-2xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300" role="alert">
          <span>{error}</span>
          <button className="font-semibold underline" onClick={reload}>Retry</button>
        </div>
      )}

      <main className="px-5">
        {tab === 'today' && <TodayTab profile={profile} goals={goals} logs={logs} day={day} actions={actions} storyIsNew={storyIsNew} onOpenStory={() => setTab('coach')} />}
        {tab === 'progress' && (
          <Suspense fallback={<div className="space-y-3 pt-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>}>
            <ProgressTab goals={goals} logs={logs} day={day} onLoadDemo={actions.loadDemo} />
          </Suspense>
        )}
        {tab === 'coach' && (
          <CoachTab
            summary={summary} hasLogs={logs.length > 0} onLoadDemo={actions.loadDemo}
            onGenerated={(s) => { setSummary(s); localStorage.setItem('hh-seen-summary', s.id); setSeenSummaryId(s.id); }}
            onSeen={markSeen}
          />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-night-card/95" aria-label="Main">
        <ul className="mx-auto grid max-w-md grid-cols-3">
          {tabs.map(({ id, label, Icon }) => (
            <li key={id}>
              <button
                onClick={() => setTab(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={`relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-xs font-semibold ${tab === id ? 'text-brand-strong dark:text-brand-light' : 'text-slate-500'}`}
              >
                <Icon size={22} aria-hidden="true" />
                {label}
                {id === 'coach' && storyIsNew && tab !== 'coach' && <span className="absolute right-[calc(50%-18px)] top-3 size-2.5 rounded-full bg-brand" aria-label="New story" />}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <Toast toast={toast} onDone={closeToast} />

      {sheetGoal && (
        <LogSheet goal={sheetGoal} logs={logs} actions={actions} onClose={() => setSheetGoal(null)} />
      )}
      {settingsOpen && goals && (
        <SettingsSheet
          user={user} profile={profile} goals={goals}
          onClose={() => setSettingsOpen(false)}
          onProfileChange={onProfileChange}
          onDataChanged={async (msg) => { await reload(); showToast(msg); }}
        />
      )}
    </div>
  );
}

