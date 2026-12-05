import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Backend } from './backend';
import { FriendlyError } from './backend';
import { demoRows } from './demoData';
import { addDays, today } from './dates';
import type { Goal, HabitLog, Profile, Summary, User } from './types';

function friendly(error: { message: string } | null): void {
  if (!error) return;
  const m = error.message.toLowerCase();
  if (m.includes('invalid login')) throw new FriendlyError('That email and password don’t match.');
  if (m.includes('already registered')) throw new FriendlyError('That email already has an account. Try signing in.');
  if (m.includes('password')) throw new FriendlyError(error.message);
  if (m.includes('fetch') || m.includes('network')) throw new FriendlyError('Couldn’t reach the server. Check your connection and try again.');
  throw new FriendlyError(error.message);
}

const toUser = (u: { id: string; email?: string } | null | undefined): User | null => (u ? { id: u.id, email: u.email ?? '' } : null);

export function createSupabaseBackend(url: string, anonKey: string): Backend {
  const sb: SupabaseClient = createClient(url, anonKey);
  let userId: string | null = null;
  const me = () => {
    if (!userId) throw new FriendlyError('Please sign in again.');
    return userId;
  };

  return {
    mode: 'supabase',
    async getUser() {
      const { data } = await sb.auth.getSession();
      const u = toUser(data.session?.user);
      userId = u?.id ?? null;
      return u;
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, session) => {
        const u = toUser(session?.user);
        userId = u?.id ?? null;
        cb(u);
      });
      return () => data.subscription.unsubscribe();
    },
    async signUp(email, password) {
      const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: location.origin } });
      friendly(error);
      return { needsConfirmation: !data.session };
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      friendly(error);
    },
    async signOut() { await sb.auth.signOut(); },

    async getProfile() {
      const { data, error } = await sb.from('profiles').select('id, display_name, onboarded').eq('id', me()).maybeSingle();
      friendly(error);
      if (data) return data as Profile;
      // The sign-up trigger normally creates the row; create it if it is missing.
      const row = { id: me(), display_name: null, onboarded: false };
      const ins = await sb.from('profiles').insert(row);
      friendly(ins.error);
      return row;
    },
    async updateProfile(patch) {
      const { error } = await sb.from('profiles').update(patch).eq('id', me());
      friendly(error);
    },
    async listGoals() {
      const { data, error } = await sb.from('goals').select('*').order('created_at');
      friendly(error);
      return (data ?? []).map((g) => ({ ...g, target_value: Number(g.target_value), quick_add: Number(g.quick_add) })) as Goal[];
    },
    async createGoals(goals) {
      const id = me();
      const del = await sb.from('goals').delete().eq('user_id', id);
      friendly(del.error);
      const { data, error } = await sb.from('goals').insert(goals.map((g) => ({ ...g, user_id: id }))).select();
      friendly(error);
      return data as Goal[];
    },
    async updateGoal(goalId, patch) {
      const { error } = await sb.from('goals').update(patch).eq('id', goalId);
      friendly(error);
    },
    async listLogs(since) {
      const { data, error } = await sb.from('habit_logs').select('*').gte('logged_for', since).order('created_at');
      friendly(error);
      return (data ?? []).map((l) => ({ ...l, value: Number(l.value) })) as HabitLog[];
    },
    async addLog(goalId, value, loggedFor) {
      const { data, error } = await sb.from('habit_logs').insert({ user_id: me(), goal_id: goalId, value, logged_for: loggedFor }).select().single();
      friendly(error);
      return { ...data, value: Number(data.value) } as HabitLog;
    },
    async updateLog(id, value) {
      const { error } = await sb.from('habit_logs').update({ value }).eq('id', id);
      friendly(error);
    },
    async deleteLog(id) {
      const { error } = await sb.from('habit_logs').delete().eq('id', id);
      friendly(error);
    },
    async latestSummary() {
      const { data, error } = await sb.from('summaries').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle();
      friendly(error);
      return (data as Summary) ?? null;
    },
    async generateSummary() {
      const { data, error } = await sb.functions.invoke('weekly-summary', {
        body: { today: today(), since: addDays(today(), -6) },
      });
      if (error) {
        let msg = 'Your coach couldn’t write a story right now. Please try again in a minute.';
        try {
          const body = await (error as { context?: Response }).context?.json();
          if (body?.error) msg = body.error;
        } catch { /* keep the default message */ }
        throw new FriendlyError(msg);
      }
      return data as Summary;
    },
    async loadDemoData() {
      const id = me();
      const goals = await this.listGoals();
      const del = await sb.from('habit_logs').delete().eq('user_id', id);
      friendly(del.error);
      const { error } = await sb.from('habit_logs').insert(demoRows(goals).map((r) => ({ ...r, user_id: id })));
      friendly(error);
    },
    async clearData() {
      const id = me();
      const a = await sb.from('habit_logs').delete().eq('user_id', id);
      friendly(a.error);
      const b = await sb.from('summaries').delete().eq('user_id', id);
      friendly(b.error);
    },
  };
}
