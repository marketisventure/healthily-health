export type HabitType = 'water' | 'sleep' | 'exercise';

export interface User {
  id: string;
  email: string;
}

export interface Profile {
  id: string;
  display_name: string | null;
  onboarded: boolean;
}

export interface Goal {
  id: string;
  user_id: string;
  habit_type: HabitType;
  label: string;
  target_value: number;
  unit: string;
  quick_add: number;
  created_at: string;
}

export interface HabitLog {
  id: string;
  user_id: string;
  goal_id: string;
  value: number;
  /** Local calendar date, YYYY-MM-DD */
  logged_for: string;
  created_at: string;
}

export interface StoryContent {
  headline: string;
  best_day: string;
  next_step: string;
}

export interface Summary {
  id: string;
  user_id: string;
  week_start: string;
  content: StoryContent;
  model: string | null;
  created_at: string;
}

export type NewGoal = Pick<Goal, 'habit_type' | 'label' | 'target_value' | 'unit' | 'quick_add'>;
