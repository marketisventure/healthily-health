import { describe, expect, it } from 'vitest';
import { ruleBasedStory, weekStats } from './story';
import { addDays } from './dates';
import { TIPS, tipFor } from './tips';
import type { Goal, HabitLog } from './types';

const TODAY = '2026-12-05';
const mk = (id: string, habit_type: Goal['habit_type'], target_value: number, unit: string): Goal =>
  ({ id, user_id: 'u', habit_type, label: habit_type, target_value, unit, quick_add: 1, created_at: '' });
const goals = [mk('w', 'water', 8, 'glasses'), mk('s', 'sleep', 8, 'hours'), mk('e', 'exercise', 30, 'minutes')];
const log = (goal_id: string, value: number, daysAgo: number): HabitLog =>
  ({ id: `${goal_id}${daysAgo}`, user_id: 'u', goal_id, value, logged_for: addDays(TODAY, -daysAgo), created_at: '' });

describe('ruleBasedStory', () => {
  it('celebrates a first day instead of counting missed days', () => {
    const story = ruleBasedStory(weekStats(goals, [log('w', 2, 0)], TODAY));
    expect(story.headline).toMatch(/great start/i);
    expect(story.headline).not.toMatch(/0 of/);
    expect(story.best_day).toMatch(/Day one/);
  });
  it('only counts days since logging began', () => {
    const logs = [0, 1, 2].flatMap((d) => [log('w', 8, d), log('s', 8, d), log('e', 30, d)]);
    const story = ruleBasedStory(weekStats(goals, logs, TODAY));
    expect(story.headline).toContain('9 of 9');
  });
  it('never says "0 of" when logs exist but no goal was met', () => {
    const logs = [0, 1, 2, 3].map((d) => log('w', 1, d));
    const story = ruleBasedStory(weekStats(goals, logs, TODAY));
    expect(story.headline).not.toMatch(/\b0 of/);
  });
  it('asks for a first log when there is no data', () => {
    expect(ruleBasedStory(weekStats(goals, [], TODAY)).headline).toMatch(/single log/);
  });
});

describe('tips', () => {
  it('every tip links to a known health source over https', () => {
    for (const t of TIPS) expect(t.url).toMatch(/^https:\/\/www\.(cdc\.gov|nhlbi\.nih\.gov|sleepfoundation\.org)\//);
  });
  it('picks a tip for the requested habit and keeps it stable for the day', () => {
    expect(tipFor('sleep', TODAY).habit).toBe('sleep');
    expect(tipFor('water', TODAY)).toBe(tipFor('water', TODAY));
  });
});

describe('ruleBasedStory next step', () => {
  it('suggests logging the habits with no entries yet on day one', () => {
    const story = ruleBasedStory(weekStats(goals, [log('w', 2, 0)], TODAY));
    expect(story.next_step).toMatch(/logging sleep and move too/);
  });
});
