import type { HabitType, NewGoal } from './types';

export interface HabitMeta {
  type: HabitType;
  name: string;
  color: string;
  /** Tailwind classes for tinted surfaces */
  tint: string;
  text: string;
  bg: string;
  defaults: NewGoal;
  step: number;
  min: number;
  max: number;
  /** Preset chips offered in the custom-amount sheet */
  presets: number[];
}

export const HABITS: Record<HabitType, HabitMeta> = {
  water: {
    type: 'water', name: 'Water', color: '#3B82F6',
    tint: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500',
    defaults: { habit_type: 'water', label: 'Water', target_value: 8, unit: 'glasses', quick_add: 1 },
    step: 1, min: 1, max: 20, presets: [1, 2, 3],
  },
  sleep: {
    type: 'sleep', name: 'Sleep', color: '#8B5CF6',
    tint: 'bg-violet-50 dark:bg-violet-950/40', text: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-500',
    defaults: { habit_type: 'sleep', label: 'Sleep', target_value: 8, unit: 'hours', quick_add: 0.5 },
    step: 0.5, min: 4, max: 12, presets: [6, 7, 8],
  },
  exercise: {
    type: 'exercise', name: 'Move', color: '#22C55E',
    tint: 'bg-green-50 dark:bg-green-950/40', text: 'text-green-600 dark:text-green-500', bg: 'bg-green-500',
    defaults: { habit_type: 'exercise', label: 'Exercise', target_value: 30, unit: 'minutes', quick_add: 10 },
    step: 5, min: 5, max: 180, presets: [10, 20, 30],
  },
};

export const HABIT_ORDER: HabitType[] = ['water', 'sleep', 'exercise'];

export function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

/** "1 glass", "2 glasses", "0.5 hours" */
export function amount(n: number, unit: string): string {
  const singular = unit === 'glasses' ? 'glass' : unit.replace(/s$/, '');
  return `${fmt(n)} ${n === 1 ? singular : unit}`;
}
