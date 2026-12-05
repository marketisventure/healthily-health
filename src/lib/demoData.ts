import { lastNDays, today } from './dates';
import type { Goal } from './types';

export interface DemoRow { goal_id: string; value: number; logged_for: string }

// Small seeded RNG so the demo looks the same every time.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/**
 * 14 days of realistic logs with a few missed days and a clear improvement in the
 * last week (water 4–10 glasses, sleep 5.5–8.5 h, exercise 0–60 min).
 */
export function demoRows(goals: Goal[]): DemoRow[] {
  const r = rng(42);
  const days = lastNDays(14, today());
  const rows: DemoRow[] = [];
  days.forEach((d, i) => {
    const improving = i >= 7;
    const isToday = i === days.length - 1;
    for (const g of goals) {
      if (g.habit_type === 'water') {
        if (i === 3) continue; // a missed day
        let glasses = Math.round((improving ? 6.5 : 4.5) + r() * 3.5);
        if (isToday) glasses = 5;
        // two logs a day (morning and afternoon), as a real user might
        const am = Math.ceil(glasses / 2);
        rows.push({ goal_id: g.id, value: am, logged_for: d });
        if (glasses - am > 0) rows.push({ goal_id: g.id, value: glasses - am, logged_for: d });
      } else if (g.habit_type === 'sleep') {
        const h = Math.round(((improving ? 7 : 5.5) + r() * (improving ? 1.5 : 1.5)) * 2) / 2;
        rows.push({ goal_id: g.id, value: Math.min(h, 8.5), logged_for: d });
      } else {
        if (i === 1 || i === 5 || i === 9) continue; // rest days
        if (isToday) { rows.push({ goal_id: g.id, value: 20, logged_for: d }); continue; }
        const mins = Math.round(((improving ? 25 : 5) + r() * 35) / 5) * 5;
        if (mins > 0) rows.push({ goal_id: g.id, value: Math.min(mins, 60), logged_for: d });
      }
    }
  });
  return rows;
}
