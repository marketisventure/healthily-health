import type { HabitType } from './types';

/**
 * "Did you know?" tips. Every tip paraphrases a public health source and links to it.
 * Keep them general (no diagnosis, no dosing) and check the link still works before adding one.
 */
export interface Tip {
  habit: HabitType;
  text: string;
  source: string;
  url: string;
}

export const TIPS: Tip[] = [
  {
    habit: 'water',
    text: 'Water helps your body keep a normal temperature, cushions your joints and helps get rid of waste.',
    source: 'CDC',
    url: 'https://www.cdc.gov/healthy-weight-growth/water-healthy-drinks/index.html',
  },
  {
    habit: 'water',
    text: 'Not drinking enough can leave you with unclear thinking and changes in mood. Keeping a glass nearby makes it easy.',
    source: 'CDC',
    url: 'https://www.cdc.gov/healthy-weight-growth/water-healthy-drinks/index.html',
  },
  {
    habit: 'water',
    text: 'Swapping a sugary drink for plain water is one of the simplest healthy switches you can make.',
    source: 'CDC',
    url: 'https://www.cdc.gov/healthy-weight-growth/water-healthy-drinks/index.html',
  },
  {
    habit: 'sleep',
    text: 'Most adults need at least 7 hours of sleep a night, and more than 1 in 3 adults don’t get it.',
    source: 'CDC',
    url: 'https://www.cdc.gov/heart-disease/about/sleep-and-heart-health.html',
  },
  {
    habit: 'sleep',
    text: 'Going to bed and waking up at the same time every day, weekends included, helps you sleep better.',
    source: 'NIH',
    url: 'https://www.nhlbi.nih.gov/health/sleep/how-much-sleep',
  },
  {
    habit: 'sleep',
    text: 'Putting screens away 30 to 60 minutes before bed can make it easier to fall asleep.',
    source: 'Sleep Foundation',
    url: 'https://www.sleepfoundation.org/sleep-hygiene/healthy-sleep-tips',
  },
  {
    habit: 'exercise',
    text: 'Adults need about 150 minutes of moderate activity a week. That’s 30 minutes a day, 5 days a week.',
    source: 'CDC',
    url: 'https://www.cdc.gov/physical-activity-basics/guidelines/adults.html',
  },
  {
    habit: 'exercise',
    text: 'You don’t have to do it all at once. Short bursts of activity spread through the week all count.',
    source: 'CDC',
    url: 'https://www.cdc.gov/physical-activity-basics/guidelines/adults.html',
  },
  {
    habit: 'exercise',
    text: 'A brisk walk counts as moderate activity. If you can talk but not sing, you’re in the zone.',
    source: 'CDC',
    url: 'https://www.cdc.gov/physical-activity-basics/adding-adults/what-counts.html',
  },
];

/** A stable daily pick: the same tip all day, a different one tomorrow. */
export function tipFor(habit: HabitType | null, dayISO: string, offset = 0): Tip {
  const pool = habit ? TIPS.filter((t) => t.habit === habit) : TIPS;
  const n = Number(dayISO.replace(/-/g, '')) + offset;
  return pool[((n % pool.length) + pool.length) % pool.length];
}
