import { addDays, weekStart } from './dates';
import type { Goal, HabitLog } from './types';

/** Sum of log values per date for one goal */
export function dailyTotals(logs: HabitLog[], goalId: string): Map<string, number> {
  const totals = new Map<string, number>();
  for (const l of logs) {
    if (l.goal_id !== goalId) continue;
    totals.set(l.logged_for, (totals.get(l.logged_for) ?? 0) + Number(l.value));
  }
  return totals;
}

export interface StreakInfo {
  /** Days met in the current run (rest days don't add, but don't break it) */
  current: number;
  /** Rest days used in the current calendar week (Mon–Sun) */
  restUsedThisWeek: number;
  /** True when the most recent finished day in the run was a rest day */
  onRestDay: boolean;
  metToday: boolean;
}

export const REST_DAYS_PER_WEEK = 2;

/**
 * Soft streak: count consecutive met days ending today. Up to two missed days per
 * calendar week are rest days that keep the streak alive. Today is still in
 * progress, so an unmet today never breaks the streak.
 */
export function softStreak(goal: Goal, logs: HabitLog[], todayISO: string, firstDay?: string): StreakInfo {
  const totals = dailyTotals(logs, goal.id);
  const met = (d: string) => (totals.get(d) ?? 0) >= Number(goal.target_value);
  const earliest = firstDay ?? [...totals.keys()].sort()[0];
  const metToday = met(todayISO);
  const restByWeek = new Map<string, number>();
  let current = metToday ? 1 : 0;
  let onRestDay = false;
  let sawFinishedDay = false;

  if (earliest) {
    for (let d = addDays(todayISO, -1); d >= earliest; d = addDays(d, -1)) {
      if (met(d)) {
        current++;
      } else {
        const wk = weekStart(d);
        const used = restByWeek.get(wk) ?? 0;
        if (used >= REST_DAYS_PER_WEEK) break;
        restByWeek.set(wk, used + 1);
        if (!sawFinishedDay) onRestDay = true;
      }
      sawFinishedDay = true;
    }
  }
  // A run made only of rest days is not a streak.
  if (current === 0) onRestDay = false;
  return {
    current,
    restUsedThisWeek: current > 0 ? restByWeek.get(weekStart(todayISO)) ?? 0 : 0,
    onRestDay,
    metToday,
  };
}

export function metCount(goal: Goal, logs: HabitLog[], days: string[]): number {
  const totals = dailyTotals(logs, goal.id);
  return days.filter((d) => (totals.get(d) ?? 0) >= Number(goal.target_value)).length;
}
