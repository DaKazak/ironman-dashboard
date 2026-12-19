export type SportType = 'swim' | 'bike' | 'run' | 'brick' | 'strength';
export type SwimEnvironment = 'pool' | 'open_water';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type TodoCategory = 'race_logistics' | 'gear' | 'training' | 'nutrition' | 'recovery';
export type BenchmarkType = 'swim_400m' | 'run_5k' | 'bike_40k';
export type ViewMode = 'mine' | 'partner' | 'h2h';
export type TabId = 'overview' | 'workouts' | 'nutrition' | 'recovery' | 'head-to-head' | 'todos' | 'achievements' | 'settings';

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
  // Section 1: Onboarding & Physiology
  age?: number | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  weekly_hours_available?: number | null;
  start_run_pace_min_km?: number | null;
  start_bike_max_km?: number | null;
  knows_freestyle?: boolean | null;
  max_hr?: number | null;
  resting_hr?: number | null;
  onboarding_completed?: boolean | null;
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
  // Section 2: Swim environment & Brick specifics
  swim_environment?: SwimEnvironment | null;
  t2_duration_min?: number | null;
  brick_run_km?: number | null;
  brick_run_min?: number | null;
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

export interface SupplementLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  magnesium: boolean;
  creatine: boolean;
  diet_adherent?: boolean | null;
  updated_at?: string;
}

export interface RecoveryLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  sleep_hours: number | null;
  energy_score: number | null; // 1-5
  soreness_score: number | null; // 1-5 (1 = very sore, 5 = fresh)
  resting_hr: number | null;
  weight_kg: number | null;
  notes: string | null;
  updated_at?: string;
}

export interface GutLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  workout_title: string | null;
  duration_min: number;
  carbs_per_hour_g: number;
  fuel_products: string;
  gut_score: number; // 1-5
  notes: string | null;
  created_at?: string;
}

export interface BenchmarkLog {
  id: string;
  user_id: string;
  test_date: string; // YYYY-MM-DD
  benchmark_type: BenchmarkType;
  duration_sec: number;
  notes: string | null;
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
