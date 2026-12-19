import { Achievement, Meal, Profile, ScoreBreakdown, Todo, Workout } from '../types';
import { addDaysISO, formatDateISO, getStartOfWeekISO } from './trainingPlan';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getActiveStreak(workouts: Workout[], meals: Meal[], refDateStr: string): number {
  const activeDates = new Set<string>();
  for (const w of workouts) activeDates.add(w.workout_date);
  for (const m of meals) activeDates.add(m.meal_date);

  let streak = 0;
  let cursor = refDateStr;
  // Allow streak to start today or yesterday if today hasn't been logged yet
  if (!activeDates.has(cursor)) {
    cursor = addDaysISO(cursor, -1);
  }
  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function calculateDailyScore(
  dateStr: string,
  profile: Profile,
  workouts: Workout[],
  meals: Meal[],
  todos: Todo[],
): ScoreBreakdown {
  const dayWorkouts = workouts.filter((w) => w.workout_date === dateStr);
  const dayMeals = meals.filter((m) => m.meal_date === dateStr);

  // 1. Training execution (50 pts)
  // Expected daily load = ~1/5.5 of weekly target (allows 1-2 rest days/wk without crushing daily score if they still train well)
  const swimDayTarget = Math.max(0.5, profile.weekly_swim_km / 5);
  const bikeDayTarget = Math.max(15, profile.weekly_bike_km / 5);
  const runDayTarget = Math.max(4, profile.weekly_run_km / 5);

  let trainingScore = 0;
  if (dayWorkouts.length > 0) {
    let effortRatio = 0;
    for (const w of dayWorkouts) {
      if (w.sport === 'swim') effortRatio += w.distance_km / swimDayTarget;
      else if (w.sport === 'bike') effortRatio += w.distance_km / bikeDayTarget;
      else if (w.sport === 'run') effortRatio += w.distance_km / runDayTarget;
      else if (w.sport === 'brick') effortRatio += (w.duration_min / 60) * 1.15;
      else effortRatio += w.duration_min / 45;
    }
    trainingScore = Math.round(clamp(effortRatio, 0, 1) * 50);
  } else {
    // Check if they trained within the last 2 days (active recovery credit: 15 pts)
    const prev1 = addDaysISO(dateStr, -1);
    const prev2 = addDaysISO(dateStr, -2);
    const recentWorkout = workouts.some((w) => w.workout_date === prev1 || w.workout_date === prev2);
    trainingScore = recentWorkout ? 15 : 0;
  }

  // 2. Nutrition & hydration (30 pts)
  let nutritionScore = 0;
  if (dayMeals.length > 0) {
    const totalCal = dayMeals.reduce((s, m) => s + (m.calories || 0), 0);
    const totalProtein = dayMeals.reduce((s, m) => s + (m.protein_g || 0), 0);
    const totalWater = dayMeals.reduce((s, m) => s + Number(m.water_l || 0), 0);
    const avgQuality = dayMeals.reduce((s, m) => s + (m.quality_score || 3), 0) / dayMeals.length;

    const loggingPts = clamp(dayMeals.length / 3, 0, 1) * 6;
    const proteinPts = clamp(totalProtein / Math.max(1, profile.daily_protein_g), 0, 1) * 8;
    const calDiff = Math.abs(totalCal - profile.daily_calories_target) / Math.max(1, profile.daily_calories_target);
    const calPts = clamp(1 - calDiff * 1.5, 0, 1) * 6;
    const waterPts = clamp(totalWater / Math.max(0.5, profile.daily_water_l), 0, 1) * 5;
    const qualityPts = clamp(avgQuality / 5, 0, 1) * 5;

    nutritionScore = Math.round(loggingPts + proteinPts + calPts + waterPts + qualityPts);
  }

  // 3. Consistency & To-Dos (20 pts)
  const streak = getActiveStreak(workouts, meals, dateStr);
  const streakPts = clamp(streak / 7, 0, 1) * 12;
  const userTodos = todos.filter((t) => t.user_id === profile.id || t.is_shared);
  const completedCount = userTodos.filter((t) => t.completed).length;
  const todoRatio = userTodos.length > 0 ? completedCount / userTodos.length : 0.5;
  const todoPts = clamp(todoRatio * 1.4, 0, 1) * 8;
  const consistencyScore = Math.round(streakPts + todoPts);

  return {
    total: clamp(trainingScore + nutritionScore + consistencyScore, 0, 100),
    training: trainingScore,
    nutrition: nutritionScore,
    consistency: consistencyScore,
  };
}

export function calculateWeeklyScore(
  weekStartISO: string,
  profile: Profile,
  workouts: Workout[],
  meals: Meal[],
  todos: Todo[],
): ScoreBreakdown {
  const weekEndISO = addDaysISO(weekStartISO, 6);
  const weekWorkouts = workouts.filter(
    (w) => w.workout_date >= weekStartISO && w.workout_date <= weekEndISO,
  );
  const weekMeals = meals.filter(
    (m) => m.meal_date >= weekStartISO && m.meal_date <= weekEndISO,
  );

  // 1. Training execution (50 pts)
  const swimKm = weekWorkouts.filter((w) => w.sport === 'swim').reduce((s, w) => s + Number(w.distance_km), 0);
  const bikeKm = weekWorkouts.filter((w) => w.sport === 'bike').reduce((s, w) => s + Number(w.distance_km), 0);
  const runKm = weekWorkouts
    .filter((w) => w.sport === 'run' || w.sport === 'brick')
    .reduce((s, w) => s + Number(w.distance_km), 0);

  const swimRatio = clamp(swimKm / Math.max(0.5, profile.weekly_swim_km), 0, 1.15);
  const bikeRatio = clamp(bikeKm / Math.max(10, profile.weekly_bike_km), 0, 1.15);
  const runRatio = clamp(runKm / Math.max(5, profile.weekly_run_km), 0, 1.15);

  const totalTargetSessions =
    profile.weekly_swim_sessions + profile.weekly_bike_sessions + profile.weekly_run_sessions;
  const sessionRatio = clamp(weekWorkouts.length / Math.max(1, totalTargetSessions), 0, 1.1);

  const volumeAvg = (swimRatio + bikeRatio + runRatio) / 3;
  const trainingScore = Math.round(clamp(volumeAvg * 0.72 + sessionRatio * 0.28, 0, 1) * 50);

  // 2. Nutrition & hydration (30 pts)
  const daysWithMeals = new Set(weekMeals.map((m) => m.meal_date));
  let nutritionScore = 0;
  if (daysWithMeals.size > 0) {
    const dayCount = daysWithMeals.size;
    const avgCal = weekMeals.reduce((s, m) => s + m.calories, 0) / dayCount;
    const avgProtein = weekMeals.reduce((s, m) => s + m.protein_g, 0) / dayCount;
    const avgWater = weekMeals.reduce((s, m) => s + Number(m.water_l || 0), 0) / dayCount;
    const avgQuality = weekMeals.reduce((s, m) => s + m.quality_score, 0) / weekMeals.length;

    const consistencyPts = clamp(dayCount / 6, 0, 1) * 8;
    const proteinPts = clamp(avgProtein / Math.max(1, profile.daily_protein_g), 0, 1) * 7;
    const calDiff = Math.abs(avgCal - profile.daily_calories_target) / Math.max(1, profile.daily_calories_target);
    const calPts = clamp(1 - calDiff * 1.4, 0, 1) * 5;
    const waterPts = clamp(avgWater / Math.max(0.5, profile.daily_water_l), 0, 1) * 5;
    const qualityPts = clamp(avgQuality / 5, 0, 1) * 5;
    nutritionScore = Math.round(consistencyPts + proteinPts + calPts + waterPts + qualityPts);
  }

  // 3. Consistency & To-Dos (20 pts)
  const activeDays = new Set([
    ...weekWorkouts.map((w) => w.workout_date),
    ...weekMeals.map((m) => m.meal_date),
  ]).size;
  const activePts = clamp(activeDays / 6, 0, 1) * 12;
  const userTodos = todos.filter((t) => t.user_id === profile.id || t.is_shared);
  const completedCount = userTodos.filter((t) => t.completed).length;
  const todoRatio = userTodos.length > 0 ? completedCount / userTodos.length : 0.5;
  const todoPts = clamp(todoRatio * 1.4, 0, 1) * 8;
  const consistencyScore = Math.round(activePts + todoPts);

  return {
    total: clamp(trainingScore + nutritionScore + consistencyScore, 0, 100),
    training: trainingScore,
    nutrition: nutritionScore,
    consistency: consistencyScore,
  };
}

export function getLast7DaysScores(
  profile: Profile,
  workouts: Workout[],
  meals: Meal[],
  todos: Todo[],
  today: Date = new Date(),
): { label: string; date: string; score: number; training: number; nutrition: number; consistency: number }[] {
  const todayISO = formatDateISO(today);
  const result = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDaysISO(todayISO, -i);
    const [y, m, day] = d.split('-').map(Number);
    const dt = new Date(y, m - 1, day);
    const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
    const s = calculateDailyScore(d, profile, workouts, meals, todos);
    result.push({ label, date: d, score: s.total, training: s.training, nutrition: s.nutrition, consistency: s.consistency });
  }
  return result;
}

export function getLast4WeeksScores(
  profile: Profile,
  workouts: Workout[],
  meals: Meal[],
  todos: Todo[],
  today: Date = new Date(),
): { label: string; weekStart: string; score: number }[] {
  const currentWeekStart = getStartOfWeekISO(today);
  const result = [];
  for (let i = 3; i >= 0; i--) {
    const ws = addDaysISO(currentWeekStart, -i * 7);
    const [y, m, day] = ws.split('-').map(Number);
    const dt = new Date(y, m - 1, day);
    const label = i === 0 ? 'This Wk' : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const s = calculateWeeklyScore(ws, profile, workouts, meals, todos);
    result.push({ label, weekStart: ws, score: s.total });
  }
  return result;
}

export function getWeeklyVolumes(workouts: Workout[], weekStartISO: string) {
  const weekEndISO = addDaysISO(weekStartISO, 6);
  const weekWorkouts = workouts.filter(
    (w) => w.workout_date >= weekStartISO && w.workout_date <= weekEndISO,
  );
  const swim = weekWorkouts.filter((w) => w.sport === 'swim');
  const bike = weekWorkouts.filter((w) => w.sport === 'bike');
  const run = weekWorkouts.filter((w) => w.sport === 'run' || w.sport === 'brick');

  return {
    swimKm: Number(swim.reduce((s, w) => s + Number(w.distance_km), 0).toFixed(2)),
    swimSessions: swim.length,
    bikeKm: Number(bike.reduce((s, w) => s + Number(w.distance_km), 0).toFixed(1)),
    bikeSessions: bike.length,
    runKm: Number(run.reduce((s, w) => s + Number(w.distance_km), 0).toFixed(1)),
    runSessions: run.length,
    totalMinutes: Math.round(weekWorkouts.reduce((s, w) => s + Number(w.duration_min), 0)),
    totalSessions: weekWorkouts.length,
  };
}

export function evaluateAchievements(
  profile: Profile,
  workouts: Workout[],
  meals: Meal[],
  todos: Todo[],
  todayISO: string,
): Achievement[] {
  const swims = workouts.filter((w) => w.sport === 'swim');
  const bikes = workouts.filter((w) => w.sport === 'bike');
  const runs = workouts.filter((w) => w.sport === 'run' || w.sport === 'brick');
  const bricks = workouts.filter((w) => w.sport === 'brick');

  const maxSwim = swims.reduce((m, w) => Math.max(m, Number(w.distance_km)), 0);
  const maxBike = bikes.reduce((m, w) => Math.max(m, Number(w.distance_km)), 0);
  const maxRun = runs.reduce((m, w) => Math.max(m, Number(w.distance_km)), 0);

  const totalSwim = swims.reduce((s, w) => s + Number(w.distance_km), 0);
  const totalBike = bikes.reduce((s, w) => s + Number(w.distance_km), 0);
  const totalRun = runs.reduce((s, w) => s + Number(w.distance_km), 0);

  const streak = getActiveStreak(workouts, meals, todayISO);

  // Clean fuel days (quality >= 4 and at least 2 meals logged)
  const mealsByDay = new Map<string, Meal[]>();
  for (const m of meals) {
    const arr = mealsByDay.get(m.meal_date) || [];
    arr.push(m);
    mealsByDay.set(m.meal_date, arr);
  }
  let cleanFuelDays = 0;
  for (const [, list] of mealsByDay) {
    const avgQ = list.reduce((s, m) => s + m.quality_score, 0) / list.length;
    if (list.length >= 2 && avgQ >= 4) cleanFuelDays++;
  }

  const userTodos = todos.filter((t) => t.user_id === profile.id || t.is_shared);
  const completedTodos = userTodos.filter((t) => t.completed).length;

  return [
    {
      id: 'first-splash',
      title: 'First Splash',
      description: 'Log your first swim workout on the road to Greece.',
      category: 'swim',
      icon: 'waves',
      unlocked: swims.length >= 1,
      progress: swims.length >= 1 ? 100 : 0,
      progressLabel: `${Math.min(swims.length, 1)} / 1 swim`,
    },
    {
      id: 'race-swim-19',
      title: '1.9km Race Swim',
      description: 'Complete a single swim of 1.9 km (full Ironman 70.3 swim distance).',
      category: 'swim',
      icon: 'droplets',
      unlocked: maxSwim >= 1.9,
      progress: Math.round(clamp((maxSwim / 1.9) * 100, 0, 100)),
      progressLabel: `${maxSwim.toFixed(2)} / 1.90 km`,
    },
    {
      id: 'swim-club-20',
      title: '20km Aegean Swimmer',
      description: 'Accumulate 20 km of total swimming distance.',
      category: 'swim',
      icon: 'anchor',
      unlocked: totalSwim >= 20,
      progress: Math.round(clamp((totalSwim / 20) * 100, 0, 100)),
      progressLabel: `${totalSwim.toFixed(1)} / 20 km`,
    },
    {
      id: 'century-bike-90',
      title: '90km Race Ride',
      description: 'Complete a single ride of 90 km (full Ironman 70.3 bike leg).',
      category: 'bike',
      icon: 'bike',
      unlocked: maxBike >= 90,
      progress: Math.round(clamp((maxBike / 90) * 100, 0, 100)),
      progressLabel: `${maxBike.toFixed(1)} / 90 km`,
    },
    {
      id: 'bike-club-500',
      title: '500km Bike Club',
      description: 'Log 500 cumulative kilometers on the bike.',
      category: 'bike',
      icon: 'gauge',
      unlocked: totalBike >= 500,
      progress: Math.round(clamp((totalBike / 500) * 100, 0, 100)),
      progressLabel: `${Math.round(totalBike)} / 500 km`,
    },
    {
      id: 'half-marathon-21',
      title: 'Half Marathon Ready',
      description: 'Complete a single run of 21.1 km (full Ironman 70.3 run leg).',
      category: 'run',
      icon: 'footprints',
      unlocked: maxRun >= 21.1,
      progress: Math.round(clamp((maxRun / 21.1) * 100, 0, 100)),
      progressLabel: `${maxRun.toFixed(1)} / 21.1 km`,
    },
    {
      id: 'run-club-100',
      title: '100km Run Club',
      description: 'Log 100 cumulative kilometers of running.',
      category: 'run',
      icon: 'flame',
      unlocked: totalRun >= 100,
      progress: Math.round(clamp((totalRun / 100) * 100, 0, 100)),
      progressLabel: `${totalRun.toFixed(1)} / 100 km`,
    },
    {
      id: 'brick-warrior',
      title: 'Brick Warrior',
      description: 'Complete 3 bike-to-run brick workouts.',
      category: 'consistency',
      icon: 'zap',
      unlocked: bricks.length >= 3,
      progress: Math.round(clamp((bricks.length / 3) * 100, 0, 100)),
      progressLabel: `${bricks.length} / 3 bricks`,
    },
    {
      id: 'streak-7',
      title: '7-Day Streak',
      description: 'Log training or nutrition for 7 consecutive days.',
      category: 'consistency',
      icon: 'calendar',
      unlocked: streak >= 7,
      progress: Math.round(clamp((streak / 7) * 100, 0, 100)),
      progressLabel: `${streak} / 7 days`,
    },
    {
      id: 'clean-fuel-week',
      title: 'Clean Fuel Week',
      description: 'Log 5+ days of high-quality athlete nutrition (avg quality ≥ 4/5).',
      category: 'nutrition',
      icon: 'utensils',
      unlocked: cleanFuelDays >= 5,
      progress: Math.round(clamp((cleanFuelDays / 5) * 100, 0, 100)),
      progressLabel: `${cleanFuelDays} / 5 days`,
    },
    {
      id: 'checklist-crusher',
      title: 'Checklist Crusher',
      description: 'Check off 5 or more Ironman 70.3 Greece preparation tasks.',
      category: 'prep',
      icon: 'check',
      unlocked: completedTodos >= 5,
      progress: Math.round(clamp((completedTodos / 5) * 100, 0, 100)),
      progressLabel: `${completedTodos} / 5 tasks`,
    },
    {
      id: 'tri-triple',
      title: 'Triple Discipline',
      description: 'Log at least one Swim, one Bike, and one Run workout.',
      category: 'consistency',
      icon: 'trophy',
      unlocked: swims.length >= 1 && bikes.length >= 1 && runs.length >= 1,
      progress: Math.round(
        (((swims.length >= 1 ? 1 : 0) + (bikes.length >= 1 ? 1 : 0) + (runs.length >= 1 ? 1 : 0)) / 3) * 100,
      ),
      progressLabel: `${(swims.length >= 1 ? 1 : 0) + (bikes.length >= 1 ? 1 : 0) + (runs.length >= 1 ? 1 : 0)} / 3 sports`,
    },
  ];
}
