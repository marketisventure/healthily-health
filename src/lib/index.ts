import type { Backend } from './backend';
import { createLocalBackend } from './localBackend';
import { createSupabaseBackend } from './supabaseBackend';
import { HABITS, HABIT_ORDER } from './habits';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const DEMO_FLAG = 'hh-instant-demo';

/** True when Supabase is set up: the app can run for real, and the instant demo is a separate, browser-only mode. */
export const hasCloud = !!(url && key);
/** True while someone is exploring the instant demo instead of a real account. */
export const isInstantDemo = typeof localStorage !== 'undefined' && localStorage.getItem(DEMO_FLAG) === '1';

export const backend: Backend = hasCloud && !isInstantDemo ? createSupabaseBackend(url!, key!) : createLocalBackend();

const DEMO_EMAIL = 'demo@healthily.health';

/**
 * One tap for judges: a browser-only account with goals set, 14 days of logs and a
 * Weekly Story already written. Nothing is sent to the server.
 */
export async function startInstantDemo(): Promise<void> {
  const local = createLocalBackend();
  try {
    await local.signIn(DEMO_EMAIL, 'demo-demo');
  } catch {
    await local.signUp(DEMO_EMAIL, 'demo-demo');
  }
  await local.createGoals(HABIT_ORDER.map((t) => HABITS[t].defaults));
  await local.updateProfile({ onboarded: true, display_name: 'Alex' });
  await local.loadDemoData();
  await local.generateSummary();
  localStorage.setItem(DEMO_FLAG, '1');
  localStorage.removeItem('hh-seen-summary');
  location.reload();
}

/** Leave the instant demo and go back to the real sign-in screen. */
export async function exitInstantDemo(): Promise<void> {
  await backend.signOut();
  localStorage.removeItem(DEMO_FLAG);
  location.reload();
}
