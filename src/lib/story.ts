import { HABITS, amount, fmt } from './habits';
import { dailyTotals } from './progress';
import { lastNDays, parseISODate } from './dates';
import type { Goal, HabitLog, StoryContent } from './types';

export interface WeekStats {
  days: string[];
  goals: { goal: Goal; totals: number[]; met: number }[];
}

export function weekStats(goals: Goal[], logs: HabitLog[], end: string): WeekStats {
  const days = lastNDays(7, end);
  return {
    days,
    goals: goals.map((goal) => {
      const t = dailyTotals(logs, goal.id);
      const totals = days.map((d) => t.get(d) ?? 0);
      return { goal, totals, met: totals.filter((v) => v >= goal.target_value).length };
    }),
  };
}

const dayName = (s: string) => parseISODate(s).toLocaleDateString('en', { weekday: 'long' });

const EXPERIMENTS: Record<string, string> = {
  water: 'Try a glass of water before your first coffee each morning this week, and see if the afternoon feels easier.',
  sleep: 'Try setting a "screens down" alarm 30 minutes before bed on three nights this week.',
  exercise: 'Try a 10-minute walk right after lunch on three days this week. Short walks count.',
};

export const PROFESSIONAL_NOTE =
  'You logged under 4 hours of sleep every night this week. If that keeps happening, it may help to talk to a doctor or another health professional.';

/**
 * A rule-based Weekly Story. Used in local demo mode, and as the fallback when the
 * AI call fails, so the Coach tab always has something kind and accurate to show.
 */
export function ruleBasedStory(stats: WeekStats): StoryContent {
  const logged = stats.goals.some((g) => g.totals.some((v) => v > 0));
  if (!logged) {
    return {
      headline: 'Your story starts with a single log.',
      best_day: 'No logs yet this week, and that is completely fine.',
      next_step: 'Tap "+" on Water on the Today tab once today. One glass is a great start.',
    };
  }
  // Count only the days since the first log this week, so a brand-new user isn't told "0 of 21".
  const firstIdx = stats.days.findIndex((_, i) => stats.goals.some((g) => g.totals[i] > 0));
  const activeDays = stats.days.length - firstIdx;
  const tracked = stats.days.filter((_, i) => stats.goals.some((g) => g.totals[i] > 0)).length;
  const totalMet = stats.goals.reduce((s, g) => s + g.met, 0);
  const possible = stats.goals.length * activeDays;
  const best = stats.goals.reduce((a, b) => (b.met > a.met ? b : a));
  const weakest = stats.goals.reduce((a, b) => (b.met < a.met ? b : a));
  const bestName = HABITS[best.goal.habit_type].name.toLowerCase();
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

  const headline =
    tracked < 3
      ? totalMet > 0
        ? `A great start: ${plural(tracked, 'day')} tracked and ${plural(totalMet, 'goal')} met already.`
        : `A great start: ${plural(tracked, 'day')} tracked so far. Your rings fill up a little more with every log.`
      : totalMet === 0
        ? `You logged on ${tracked} of the last ${activeDays} days. That habit of showing up is the hardest part.`
        : totalMet >= possible * 0.7
          ? `A strong week: you hit ${totalMet} of ${possible} daily goals, led by ${bestName} on ${plural(best.met, 'day')}.`
          : totalMet >= possible * 0.35
            ? `A steady week: ${totalMet} of ${possible} daily goals met, with ${bestName} as your most reliable habit.`
            : `You kept showing up: ${totalMet} of ${possible} daily goals met, and every log counts.`;

  // Best day: most goals met, ties broken by overall progress towards targets.
  let bestIdx = 0;
  let bestScore = -1;
  stats.days.forEach((_, i) => {
    const score = stats.goals.reduce(
      (s, g) => s + (g.totals[i] >= g.goal.target_value ? 10 : 0) + Math.min(g.totals[i] / g.goal.target_value, 1),
      0,
    );
    if (score > bestScore) { bestScore = score; bestIdx = i; }
  });
  const parts = stats.goals
    .filter((g) => g.totals[bestIdx] > 0)
    .map((g) => amount(g.totals[bestIdx], g.goal.unit) + (g.goal.habit_type === 'sleep' ? ' of sleep' : g.goal.habit_type === 'exercise' ? ' of exercise' : ' of water'));
  const best_day = tracked === 1
    ? `Day one on ${dayName(stats.days[bestIdx])}: ${parts.join(', ')}. Come back tomorrow to start a streak.`
    : `${dayName(stats.days[bestIdx])} was your best day: ${parts.join(', ')}.`;

  const sleep = stats.goals.find((g) => g.goal.habit_type === 'sleep');
  let next_step = EXPERIMENTS[weakest.goal.habit_type];
  // Early on, the most useful step is simply logging the habits that have no entries yet.
  const unlogged = stats.goals.filter((g) => g.totals.every((v) => v === 0)).map((g) => HABITS[g.goal.habit_type].name.toLowerCase());
  if (tracked < 3 && unlogged.length) {
    next_step = `Tomorrow, try logging ${unlogged.join(' and ')} too. Seeing all your rings side by side makes your patterns easy to spot.`;
  }
  if (sleep && sleep.totals.every((v) => v > 0 && v < 4)) next_step = `${next_step} ${PROFESSIONAL_NOTE}`;
  return { headline, best_day, next_step };
}

/** Totals sent to the AI: numbers only, never names or emails */
export function statsPayload(stats: WeekStats) {
  return {
    days: stats.days.map(dayName),
    habits: stats.goals.map((g) => ({
      habit: g.goal.habit_type,
      unit: g.goal.unit,
      daily_target: g.goal.target_value,
      daily_totals: g.totals.map((v) => Number(fmt(v))),
    })),
  };
}
