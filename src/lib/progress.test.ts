import { describe, expect, it } from 'vitest';
import { softStreak } from './progress';
import { addDays } from './dates';
import type { Goal, HabitLog } from './types';

const goal: Goal = { id: 'g', user_id: 'u', habit_type: 'water', label: 'Water', target_value: 8, unit: 'glasses', quick_add: 1, created_at: '' };
// 2026-12-05 is a Saturday
const TODAY = '2026-12-05';
const logsFor = (pattern: string) =>
  // pattern: oldest first, ending today; 'x' = met, '.' = missed
  [...pattern].flatMap((c, i): HabitLog[] =>
    c === 'x' ? [{ id: String(i), user_id: 'u', goal_id: 'g', value: 8, logged_for: addDays(TODAY, i - (pattern.length - 1)), created_at: '' }] : [],
  );

describe('softStreak', () => {
  it('counts consecutive met days', () => {
    expect(softStreak(goal, logsFor('xxxx'), TODAY).current).toBe(4);
  });
  it('does not break on an unfinished today', () => {
    const s = softStreak(goal, logsFor('xxx.'), TODAY);
    expect(s.current).toBe(3);
    expect(s.metToday).toBe(false);
  });
  it('uses up to two rest days per week', () => {
    const s = softStreak(goal, logsFor('xx.x.xx'), TODAY); // Sun..Sat
    expect(s.current).toBe(5);
    expect(s.restUsedThisWeek).toBe(2);
  });
  it('breaks on a third missed day in one week', () => {
    // Mon..Sat this week: . . x . x x  -> third miss (Mon) breaks
    expect(softStreak(goal, logsFor('..x.xx'), TODAY).current).toBe(3);
  });
  it('rest allowance resets each week', () => {
    // last week Sat/Sun missed, this week Mon/Tue missed, rest met
    expect(softStreak(goal, logsFor('xxxxx..x..xxxx'), TODAY).current).toBe(10);
  });
  it('flags a rest day used yesterday', () => {
    expect(softStreak(goal, logsFor('xxx.x'), TODAY).onRestDay).toBe(true);
    expect(softStreak(goal, logsFor('xxx.'), TODAY).onRestDay).toBe(false);
  });
  it('is zero with no data', () => {
    expect(softStreak(goal, [], TODAY).current).toBe(0);
  });
});
