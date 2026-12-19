import { BenchmarkType, Profile, RecoveryLog, Workout } from '../types';
import { addDaysISO, formatDateISO } from './trainingPlan';

export const COSTA_NAVARINO_BIKE_ELEVATION_M = 860;

export interface HrZone {
  zone: string;
  name: string;
  purpose: string;
  minBpm: number;
  maxBpm: number;
  pctLabel: string;
}

export interface HrZoneResult {
  method: 'Karvonen (HRR)' | '% Max HR' | 'Age-Estimated % Max HR';
  maxHr: number;
  restingHr: number | null;
  zones: HrZone[];
}

export function calculateHrZones(
  age?: number | null,
  maxHrInput?: number | null,
  restingHrInput?: number | null,
): HrZoneResult {
  const safeAge = age && age >= 15 && age <= 90 ? age : 30;
  const hasExplicitMax = Boolean(maxHrInput && maxHrInput >= 120 && maxHrInput <= 225);
  const maxHr = hasExplicitMax ? Number(maxHrInput) : Math.round(220 - safeAge);
  const restingHr =
    restingHrInput && restingHrInput >= 32 && restingHrInput <= 100 ? Number(restingHrInput) : null;

  const specs = [
    { zone: 'Z1', name: 'Recovery', purpose: 'Warm-up, cool-down & active recovery', lo: 0.5, hi: 0.6 },
    { zone: 'Z2', name: 'Aerobic Base', purpose: 'Fat oxidation & 70.3 endurance engine', lo: 0.6, hi: 0.7 },
    { zone: 'Z3', name: 'Tempo / Race Pace', purpose: 'Sustained Ironman 70.3 bike & run cruise', lo: 0.7, hi: 0.8 },
    { zone: 'Z4', name: 'Lactate Threshold', purpose: 'Raising sustainable speed & climbing power', lo: 0.8, hi: 0.9 },
    { zone: 'Z5', name: 'VO2 Max', purpose: 'Short high-intensity ceiling intervals', lo: 0.9, hi: 1.0 },
  ];

  if (restingHr !== null && hasExplicitMax) {
    const hrr = Math.max(40, maxHr - restingHr);
    return {
      method: 'Karvonen (HRR)',
      maxHr,
      restingHr,
      zones: specs.map((s) => ({
        zone: s.zone,
        name: s.name,
        purpose: s.purpose,
        minBpm: Math.round(restingHr + hrr * s.lo),
        maxBpm: Math.round(restingHr + hrr * s.hi),
        pctLabel: `${Math.round(s.lo * 100)}–${Math.round(s.hi * 100)}% HRR`,
      })),
    };
  }

  return {
    method: hasExplicitMax ? '% Max HR' : 'Age-Estimated % Max HR',
    maxHr,
    restingHr,
    zones: specs.map((s) => ({
      zone: s.zone,
      name: s.name,
      purpose: s.purpose,
      minBpm: Math.round(maxHr * s.lo),
      maxBpm: Math.round(maxHr * s.hi),
      pctLabel: `${Math.round(s.lo * 100)}–${Math.round(s.hi * 100)}% Max`,
    })),
  };
}

export function calculateRecommendedNutrition(
  age: number,
  weightKg: number,
  heightCm: number,
  weeklyHours: number,
) {
  // Mifflin-St Jeor baseline + endurance training energy cost (~550 kcal/training hour spread across week)
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  const dailyBaseline = bmr * 1.38;
  const dailyTrainingBurn = (Math.max(1, weeklyHours) * 550) / 7;
  const calories = Math.round((dailyBaseline + dailyTrainingBurn) / 50) * 50;

  const proteinG = Math.round(weightKg * 1.85);
  const carbsPerKg = weeklyHours >= 11 ? 6.0 : weeklyHours >= 8 ? 5.0 : 4.2;
  const carbsG = Math.round(weightKg * carbsPerKg);
  const fatKcal = Math.max(350, calories - proteinG * 4 - carbsG * 4);
  const fatG = Math.round(fatKcal / 9);
  const waterL = Number(Math.min(5.0, Math.max(2.4, weightKg * 0.036 + weeklyHours * 0.07)).toFixed(1));

  return {
    daily_calories_target: calories,
    daily_protein_g: proteinG,
    daily_carbs_g: carbsG,
    fat_g: fatG,
    daily_water_l: waterL,
  };
}

export function getWeeklySportBreakdown(workouts: Workout[], weekStartISO: string) {
  const weekEndISO = addDaysISO(weekStartISO, 6);
  const inWeek = workouts.filter(
    (w) => w.workout_date >= weekStartISO && w.workout_date <= weekEndISO,
  );

  const sumSport = (pred: (w: Workout) => boolean) => {
    const list = inWeek.filter(pred);
    return {
      km: Number(list.reduce((s, w) => s + Number(w.distance_km || 0), 0).toFixed(2)),
      min: Math.round(list.reduce((s, w) => s + Number(w.duration_min || 0), 0)),
      sessions: list.length,
    };
  };

  const swim = sumSport((w) => w.sport === 'swim');
  const bike = sumSport((w) => w.sport === 'bike');
  const run = sumSport((w) => w.sport === 'run' || w.sport === 'brick');
  const strength = sumSport((w) => w.sport === 'strength');
  const brick = sumSport((w) => w.sport === 'brick');

  const weeklyBikeElevM = inWeek
    .filter((w) => w.sport === 'bike' || w.sport === 'brick')
    .reduce((s, w) => s + Number(w.elevation_m || 0), 0);

  const rpeList = inWeek.filter((w) => w.rpe != null).map((w) => Number(w.rpe));
  const avgRpe =
    rpeList.length > 0
      ? Number((rpeList.reduce((a, b) => a + b, 0) / rpeList.length).toFixed(1))
      : null;

  return {
    swim,
    bike,
    run,
    strength,
    brick,
    weeklyBikeElevM: Math.round(weeklyBikeElevM),
    totalSessions: inWeek.length,
    totalMin: Math.round(inWeek.reduce((s, w) => s + Number(w.duration_min || 0), 0)),
    avgRpe,
  };
}

export function calculateConsistency(workouts: Workout[], profile: Profile, weekStartISO: string) {
  const weekEndISO = addDaysISO(weekStartISO, 6);
  const completed = workouts.filter(
    (w) => w.workout_date >= weekStartISO && w.workout_date <= weekEndISO,
  ).length;
  const planned = Math.max(
    1,
    Number(profile.weekly_swim_sessions || 2) +
      Number(profile.weekly_bike_sessions || 3) +
      Number(profile.weekly_run_sessions || 3),
  );
  const pct = Math.min(100, Math.round((completed / planned) * 100));
  return { completed, planned, pct };
}

export function getPeriodVolumes(workouts: Workout[], profile: Profile, days: number, today: Date = new Date()) {
  const todayISO = formatDateISO(today);
  const startISO = addDaysISO(todayISO, -(days - 1));
  const list = workouts.filter((w) => w.workout_date >= startISO && w.workout_date <= todayISO);

  const swimKm = Number(list.filter((w) => w.sport === 'swim').reduce((s, w) => s + Number(w.distance_km), 0).toFixed(2));
  const bikeKm = Number(list.filter((w) => w.sport === 'bike').reduce((s, w) => s + Number(w.distance_km), 0).toFixed(1));
  const runKm = Number(
    list
      .filter((w) => w.sport === 'run' || w.sport === 'brick')
      .reduce((s, w) => s + Number(w.distance_km), 0)
      .toFixed(1),
  );
  const totalMin = Math.round(list.reduce((s, w) => s + Number(w.duration_min), 0));
  const elevationM = Math.round(
    list.filter((w) => w.sport === 'bike' || w.sport === 'brick').reduce((s, w) => s + Number(w.elevation_m || 0), 0),
  );

  const weeklyPlanned = Math.max(
    1,
    Number(profile.weekly_swim_sessions || 2) +
      Number(profile.weekly_bike_sessions || 3) +
      Number(profile.weekly_run_sessions || 3),
  );
  const planned = Math.max(1, Math.round(weeklyPlanned * (days / 7)));
  const consistencyPct = Math.min(100, Math.round((list.length / planned) * 100));

  return {
    swimKm,
    bikeKm,
    runKm,
    totalHours: Number((totalMin / 60).toFixed(1)),
    totalSessions: list.length,
    plannedSessions: planned,
    consistencyPct,
    elevationM,
  };
}

export function getSwimEnvironmentSplit(workouts: Workout[]) {
  const swims = workouts.filter((w) => w.sport === 'swim');
  const openWater = swims.filter((w) => w.swim_environment === 'open_water');
  const pool = swims.filter((w) => w.swim_environment !== 'open_water');
  const sum = (arr: Workout[]) => ({
    km: Number(arr.reduce((s, w) => s + Number(w.distance_km || 0), 0).toFixed(2)),
    hours: Number((arr.reduce((s, w) => s + Number(w.duration_min || 0), 0) / 60).toFixed(1)),
    sessions: arr.length,
  });
  return {
    pool: sum(pool),
    openWater: sum(openWater),
    totalKm: Number(swims.reduce((s, w) => s + Number(w.distance_km || 0), 0).toFixed(2)),
  };
}

export function analyzeRecovery(logs: RecoveryLog[], profile: Profile, todayISO: string) {
  const sorted = [...logs].sort((a, b) => b.log_date.localeCompare(a.log_date));
  const last14Start = addDaysISO(todayISO, -13);
  const last7Start = addDaysISO(todayISO, -6);
  const prev7Start = addDaysISO(todayISO, -13);
  const prev7End = addDaysISO(todayISO, -7);

  const hrLogs14 = sorted.filter((l) => l.log_date >= last14Start && l.resting_hr != null);
  const latestHrLog = sorted.find((l) => l.resting_hr != null) || null;
  // Baseline excludes the single latest day if we have >= 3 earlier days so spikes aren't diluted
  const baselinePool =
    latestHrLog && hrLogs14.length >= 4
      ? hrLogs14.filter((l) => l.id !== latestHrLog.id)
      : hrLogs14;

  const baselineHr =
    baselinePool.length > 0
      ? Number(
          (
            baselinePool.reduce((s, l) => s + Number(l.resting_hr), 0) / baselinePool.length
          ).toFixed(1),
        )
      : profile.resting_hr ?? null;

  const latestHr = latestHrLog?.resting_hr ?? null;
  const hrDelta = latestHr != null && baselineHr != null ? Number((latestHr - baselineHr).toFixed(1)) : null;
  const hrSpikeAlert = hrDelta != null && hrDelta >= 5;

  // Weekly weight tracking
  const thisWeekWeights = sorted
    .filter((l) => l.log_date >= last7Start && l.weight_kg != null)
    .map((l) => Number(l.weight_kg));
  const prevWeekWeights = sorted
    .filter((l) => l.log_date >= prev7Start && l.log_date <= prev7End && l.weight_kg != null)
    .map((l) => Number(l.weight_kg));

  const thisWeekWeightAvg =
    thisWeekWeights.length > 0
      ? Number((thisWeekWeights.reduce((a, b) => a + b, 0) / thisWeekWeights.length).toFixed(1))
      : profile.weight_kg ?? null;
  const prevWeekWeightAvg =
    prevWeekWeights.length > 0
      ? Number((prevWeekWeights.reduce((a, b) => a + b, 0) / prevWeekWeights.length).toFixed(1))
      : null;

  const weightDeltaKg =
    thisWeekWeightAvg != null && prevWeekWeightAvg != null
      ? Number((thisWeekWeightAvg - prevWeekWeightAvg).toFixed(2))
      : null;
  const rapidWeightLossAlert = weightDeltaKg != null && weightDeltaKg <= -0.8;

  const last7 = sorted.filter((l) => l.log_date >= last7Start);
  const avg = (vals: number[]) =>
    vals.length > 0 ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : null;

  return {
    latest: sorted[0] || null,
    todayLog: sorted.find((l) => l.log_date === todayISO) || null,
    baselineHr,
    latestHr,
    hrDelta,
    hrSpikeAlert,
    thisWeekWeightAvg,
    prevWeekWeightAvg,
    weightDeltaKg,
    rapidWeightLossAlert,
    avgSleep7d: avg(last7.filter((l) => l.sleep_hours != null).map((l) => Number(l.sleep_hours))),
    avgEnergy7d: avg(last7.filter((l) => l.energy_score != null).map((l) => Number(l.energy_score))),
    avgSoreness7d: avg(last7.filter((l) => l.soreness_score != null).map((l) => Number(l.soreness_score))),
  };
}

export const BENCHMARK_META: Record<
  BenchmarkType,
  { label: string; shortLabel: string; distance: string; sport: 'swim' | 'run' | 'bike' }
> = {
  swim_400m: { label: '400m Pool Swim', shortLabel: '400m Swim', distance: '400 m', sport: 'swim' },
  run_5k: { label: '5km Run Test', shortLabel: '5K Run', distance: '5.0 km', sport: 'run' },
  bike_40k: { label: '40km Bike TT', shortLabel: '40K Bike', distance: '40 km', sport: 'bike' },
};

export function formatBenchmarkTime(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function formatDurationHM(totalMin: number): string {
  const m = Math.max(0, Math.round(totalMin));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem}m`;
  return `${h}h ${String(rem).padStart(2, '0')}m`;
}
