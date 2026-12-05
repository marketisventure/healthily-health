import type { Backend } from './backend';
import { FriendlyError } from './backend';
import { demoRows } from './demoData';
import { addDays, today, weekStart } from './dates';
import { ruleBasedStory, weekStats } from './story';
import type { Goal, HabitLog, Profile, Summary, User } from './types';

/**
 * Local demo mode: everything is stored in this browser's localStorage.
 * Lets the app run with no Supabase project, for local testing and demos.
 */
interface Db {
  users: Record<string, { id: string; email: string; password: string }>;
  profiles: Record<string, Profile>;
  goals: Goal[];
  logs: HabitLog[];
  summaries: Summary[];
  session: string | null;
}

const KEY = 'healthily-health-demo-db';
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch { /* fall through to a fresh db */ }
  return { users: {}, profiles: {}, goals: [], logs: [], summaries: [], session: null };
}

export function createLocalBackend(): Backend {
  const db = load();
  const listeners = new Set<(u: User | null) => void>();
  const save = () => localStorage.setItem(KEY, JSON.stringify(db));
  const current = (): User | null => {
    const u = db.session ? db.users[db.session] : undefined;
    return u ? { id: u.id, email: u.email } : null;
  };
  const me = (): string => {
    const u = current();
    if (!u) throw new FriendlyError('Please sign in again.');
    return u.id;
  };
  const emit = () => listeners.forEach((l) => l(current()));
  const tick = () => new Promise((r) => setTimeout(r, 60)); // feel like a network call

  return {
    mode: 'local',
    async getUser() { return current(); },
    onAuthChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },
    async signUp(email, password) {
      await tick();
      email = email.trim().toLowerCase();
      if (Object.values(db.users).some((u) => u.email === email)) throw new FriendlyError('That email already has an account. Try signing in.');
      const id = uid();
      db.users[id] = { id, email, password };
      db.profiles[id] = { id, display_name: email.split('@')[0], onboarded: false };
      db.session = id;
      save(); emit();
      return { needsConfirmation: false };
    },
    async signIn(email, password) {
      await tick();
      email = email.trim().toLowerCase();
      const u = Object.values(db.users).find((x) => x.email === email);
      if (!u || u.password !== password) throw new FriendlyError('That email and password don’t match.');
      db.session = u.id;
      save(); emit();
    },
    async signOut() { db.session = null; save(); emit(); },

    async getProfile() { return db.profiles[me()]; },
    async updateProfile(patch) { const id = me(); db.profiles[id] = { ...db.profiles[id], ...patch }; save(); },
    async listGoals() { const id = me(); return db.goals.filter((g) => g.user_id === id); },
    async createGoals(goals) {
      const id = me();
      db.goals = db.goals.filter((g) => g.user_id !== id); // onboarding replaces goals
      const rows = goals.map((g) => ({ ...g, id: uid(), user_id: id, created_at: now() }));
      db.goals.push(...rows); save();
      return rows;
    },
    async updateGoal(goalId, patch) {
      const id = me();
      db.goals = db.goals.map((g) => (g.id === goalId && g.user_id === id ? { ...g, ...patch } : g)); save();
    },
    async listLogs(since) { await tick(); const id = me(); return db.logs.filter((l) => l.user_id === id && l.logged_for >= since); },
    async addLog(goalId, value, loggedFor) {
      const row: HabitLog = { id: uid(), user_id: me(), goal_id: goalId, value, logged_for: loggedFor, created_at: now() };
      db.logs.push(row); save();
      return row;
    },
    async updateLog(logId, value) { const id = me(); db.logs = db.logs.map((l) => (l.id === logId && l.user_id === id ? { ...l, value } : l)); save(); },
    async deleteLog(logId) { const id = me(); db.logs = db.logs.filter((l) => !(l.id === logId && l.user_id === id)); save(); },
    async latestSummary() {
      const id = me();
      return db.summaries.filter((s) => s.user_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
    },
    async generateSummary() {
      await new Promise((r) => setTimeout(r, 900));
      const id = me();
      const t = today();
      const goals = db.goals.filter((g) => g.user_id === id);
      const logs = db.logs.filter((l) => l.user_id === id && l.logged_for >= addDays(t, -6));
      const s: Summary = { id: uid(), user_id: id, week_start: weekStart(t), content: ruleBasedStory(weekStats(goals, logs, t)), model: 'local-rules', created_at: now() };
      db.summaries.push(s); save();
      return s;
    },
    async loadDemoData() {
      const id = me();
      const goals = db.goals.filter((g) => g.user_id === id);
      db.logs = db.logs.filter((l) => l.user_id !== id);
      db.logs.push(...demoRows(goals).map((r) => ({ ...r, id: uid(), user_id: id, created_at: now() })));
      save();
    },
    async clearData() {
      const id = me();
      db.logs = db.logs.filter((l) => l.user_id !== id);
      db.summaries = db.summaries.filter((s) => s.user_id !== id);
      save();
    },
  };
}

// Reload the db if another tab changes it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY) location.reload(); });
}
