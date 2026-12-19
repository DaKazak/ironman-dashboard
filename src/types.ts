export type SportType = 'swim' | 'bike' | 'run' | 'brick' | 'strength';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type TodoCategory = 'race_logistics' | 'gear' | 'training' | 'nutrition' | 'recovery';
export type ViewMode = 'mine' | 'partner' | 'h2h';
export type TabId = 'overview' | 'workouts' | 'nutrition' | 'todos' | 'achievements' | 'settings';

export interface Profile {
  id: string;
  display_name: string;
  avatar_color: string;
  race_date: string;
  target_finish_time: string;
  weekly_swim_km: number;
  weekly_bike_km: number;
  weekly_run_km: number;
  weekly_swim_sessions: number;
  weekly_bike_sessions: number;
  weekly_run_sessions: number;
  daily_calories_target: number;
  daily_protein_g: number;
  daily_carbs_g: number;
  daily_water_l: number;
  garmin_connected: boolean;
  garmin_user_id: string | null;
  created_at?: string;
}

export interface Workout {
  id: string;
  user_id: string;
  workout_date: string; // YYYY-MM-DD
  sport: SportType;
  title: string | null;
  distance_km: number;
  duration_min: number;
  avg_hr: number | null;
  elevation_m: number | null;
  rpe: number | null;
  notes: string | null;
  external_source: string;
  external_id: string | null;
  raw_payload?: Record<string, unknown> | null;
  created_at?: string;
}

export interface Meal {
  id: string;
  user_id: string;
  meal_date: string; // YYYY-MM-DD
  meal_type: MealType;
  description: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  water_l: number;
  quality_score: number; // 1-5
  created_at?: string;
}

export interface Todo {
  id: string;
  user_id: string;
  title: string;
  category: TodoCategory | string;
  due_date: string | null;
  is_shared: boolean;
  completed: boolean;
  completed_at: string | null;
  created_at?: string;
}

export interface TrainingPhase {
  id: 'base' | 'build' | 'peak' | 'taper' | 'race';
  name: string;
  periodLabel: string;
  focus: string;
  weeklyHours: string;
  swimKm: number;
  bikeKm: number;
  runKm: number;
  swimSessions: number;
  bikeSessions: number;
  runSessions: number;
  color: string;
}

export interface ScoreBreakdown {
  total: number; // 0-100
  training: number; // 0-50
  nutrition: number; // 0-30
  consistency: number; // 0-20
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'swim' | 'bike' | 'run' | 'consistency' | 'nutrition' | 'prep';
  icon: string;
  unlocked: boolean;
  progress: number; // 0-100
  progressLabel: string;
}

export interface SupplementLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  magnesium: boolean;
  creatine: boolean;
  updated_at?: string;
}
