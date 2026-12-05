import type { Goal, HabitLog, NewGoal, Profile, Summary, User } from './types';

export interface Backend {
  mode: 'supabase' | 'local';
  // auth
  getUser(): Promise<User | null>;
  onAuthChange(cb: (user: User | null) => void): () => void;
  signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  // data (always scoped to the signed-in user)
  getProfile(): Promise<Profile>;
  updateProfile(patch: Partial<Pick<Profile, 'display_name' | 'onboarded'>>): Promise<void>;
  listGoals(): Promise<Goal[]>;
  createGoals(goals: NewGoal[]): Promise<Goal[]>;
  updateGoal(id: string, patch: Partial<NewGoal>): Promise<void>;
  /** Logs with logged_for >= since */
  listLogs(since: string): Promise<HabitLog[]>;
  addLog(goalId: string, value: number, loggedFor: string): Promise<HabitLog>;
  updateLog(id: string, value: number): Promise<void>;
  deleteLog(id: string): Promise<void>;
  latestSummary(): Promise<Summary | null>;
  /** Builds this week's story (AI on Supabase, rule-based locally) and saves it */
  generateSummary(): Promise<Summary>;
  /** Replaces the user's logs with 14 days of sample data */
  loadDemoData(): Promise<void>;
  /** Deletes all of the user's logs and summaries (goals stay) */
  clearData(): Promise<void>;
}

export class FriendlyError extends Error {}
