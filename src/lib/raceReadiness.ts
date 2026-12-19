import { Profile, Workout } from '../types';
import { addDaysISO, formatDateISO, getStartOfWeekISO, IRONMAN_703_DISTANCES } from './trainingPlan';

/**
 * Official IRONMAN 70.3 Costa Navarino, Greece cut-offs (ironman.com course & race-week pages).
 * Times are measured from each athlete's individual start.
 */
export const GREECE_CUTOFFS = {
  swimMin: 70, // Cut-off (Swim): 1:10h
  swimBikeMin: 330, // Cut-off (Swim/Bike) = Swim + T1 + Bike: 5:30h
  totalMin: 510, // Cut-off (Swim/Bike/Run): 8:30h
  bikeIntermediate: 'KM 45 at 11:55',
  runIntermediate: 'KM 10.5 at 15:30',
};

export const TRANSITIONS = { t1Min: 4, t2Min: 3, totalMin: 7 };

export type Discipline = 'swim' | 'bike' | 'run';

export interface LegProjection {
  sport: Discipline;
  logged: boolean;
  sessions: number;
  avgPaceMinPerKm: number | null; // duration-weighted
  projectedMin: number | null;
  raceKm: number;
}

export interface DisciplineReadiness {
  sport: Discipline;
  label: string;
  raceKm: number;
  score: number; // 0-100
  longestKm: number;
  distanceScore: number; // 0-100
  recentWeeklyKm: number;
  weeklyTargetKm: number;
  volumeScore: number; // 0-100
  paceScore: number | null; // 0-100, null if no data
  paceBenchmarkLabel: string;
  limiter: string;
}

export interface RaceReadiness {
  overall: number; // 0-100
  status: string;
  swim: DisciplineReadiness;
  bike: DisciplineReadiness;
  run: DisciplineReadiness;
  limiter: string | null;
}

export interface CutoffComparison {
  label: string;
  projectedMin: number | null;
  cutoffMin: number;
  marginMin: number | null; // positive = under cutoff
  missing: Discipline[];
}

const WEIGHTS: Record<Discipline, number> = { swim: 0.2, bike: 0.45, run: 0.35 };

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function isSport(w: Workout, sport: Discipline) {
  if (sport === 'run') return w.sport === 'run' || w.sport === 'brick';
  return w.sport === sport;
}

export function projectLeg(workouts: Workout[], sport: Discipline): LegProjection {
  const raceKm = sport === 'swim' ? IRONMAN_703_DISTANCES.swimKm : sport === 'bike' ? IRONMAN_703_DISTANCES.bikeKm : IRONMAN_703_DISTANCES.runKm;
  const sessions = workouts.filter(
    (w) => isSport(w, sport) && Number(w.distance_km) > 0 && Number(w.duration_min) > 0,
  );
  if (sessions.length === 0) {
    return { sport, logged: false, sessions: 0, avgPaceMinPerKm: null, projectedMin: null, raceKm };
  }
  const dist = sessions.reduce((s, w) => s + Number(w.distance_km), 0);
  const dur = sessions.reduce((s, w) => s + Number(w.duration_min), 0);
  const pace = dur / dist;
  return {
    sport,
    logged: true,
    sessions: sessions.length,
    avgPaceMinPerKm: pace,
    projectedMin: pace * raceKm,
    raceKm,
  };
}

/** Pace credit: 100 if at/faster than benchmark, scales down as pace gets slower; 0 at 2x benchmark time. */
function paceCredit(projected: number, benchmark: number): number {
  if (projected <= benchmark) return 100;
  return clamp((1 - (projected - benchmark) / benchmark) * 100, 0, 100);
}

function recentWeeklyKm(workouts: Workout[], sport: Discipline, today: Date): number {
  const weekStart = getStartOfWeekISO(today);
  const from = addDaysISO(weekStart, -21); // last 4 weeks incl. current
  const to = addDaysISO(weekStart, 6);
  const km = workouts
    .filter((w) => isSport(w, sport) && w.workout_date >= from && w.workout_date <= to)
    .reduce((s, w) => s + Number(w.distance_km), 0);
  return km / 4;
}

export function calculateRaceReadiness(
  profile: Profile,
  workouts: Workout[],
  today: Date = new Date(),
): RaceReadiness {
  const legs = {
    swim: projectLeg(workouts, 'swim'),
    bike: projectLeg(workouts, 'bike'),
    run: projectLeg(workouts, 'run'),
  };

  // Pace benchmarks derived from official cut-offs
  const swimBench = GREECE_CUTOFFS.swimMin;
  const bikeBench =
    GREECE_CUTOFFS.swimBikeMin - (legs.swim.projectedMin ?? GREECE_CUTOFFS.swimMin) - TRANSITIONS.t1Min;
  const runBench =
    GREECE_CUTOFFS.totalMin -
    (legs.swim.projectedMin ?? GREECE_CUTOFFS.swimMin) -
    (legs.bike.projectedMin ?? bikeBench) -
    TRANSITIONS.totalMin;

  const build = (
    sport: Discipline,
    label: string,
    weeklyTargetKm: number,
    benchmark: number,
    benchmarkLabel: string,
  ): DisciplineReadiness => {
    const mine = workouts.filter((w) => isSport(w, sport));
    const longestKm = mine.reduce((m, w) => Math.max(m, Number(w.distance_km)), 0);
    const raceKm = legs[sport].raceKm;
    const distanceScore = clamp((longestKm / raceKm) * 100, 0, 100);
    const recent = recentWeeklyKm(workouts, sport, today);
    const volumeScore = clamp((recent / Math.max(0.1, weeklyTargetKm)) * 100, 0, 100);
    const proj = legs[sport].projectedMin;
    const paceScore = proj == null ? null : paceCredit(proj, benchmark);

    const score = Math.round(0.45 * distanceScore + 0.3 * volumeScore + 0.25 * (paceScore ?? 0));

    const parts = [
      { name: `longest ${label.toLowerCase()} vs ${raceKm} km`, v: distanceScore },
      { name: 'recent weekly volume vs target', v: volumeScore },
      { name: 'pace vs cut-off', v: paceScore ?? 0 },
    ].sort((a, b) => a.v - b.v);

    return {
      sport,
      label,
      raceKm,
      score,
      longestKm,
      distanceScore: Math.round(distanceScore),
      recentWeeklyKm: Number(recent.toFixed(1)),
      weeklyTargetKm,
      volumeScore: Math.round(volumeScore),
      paceScore: paceScore == null ? null : Math.round(paceScore),
      paceBenchmarkLabel: benchmarkLabel,
      limiter: mine.length === 0 ? `no ${label.toLowerCase()} logged yet` : parts[0].name,
    };
  };

  const swim = build('swim', 'Swim', Number(profile.weekly_swim_km), swimBench, 'swim cut-off 1:10');
  const bike = build('bike', 'Bike', Number(profile.weekly_bike_km), bikeBench, 'swim + T1 + bike cut-off 5:30');
  const run = build('run', 'Run', Number(profile.weekly_run_km), runBench, 'total cut-off 8:30');

  const overall = Math.round(swim.score * WEIGHTS.swim + bike.score * WEIGHTS.bike + run.score * WEIGHTS.run);
  const status =
    overall >= 85 ? 'Race Ready' : overall >= 65 ? 'Nearly Race Ready' : overall >= 40 ? 'Getting Race Ready' : 'Building Base';

  const weakest = [swim, bike, run].sort((a, b) => a.score - b.score)[0];
  const limiter = overall >= 100 ? null : `${weakest.label}: ${weakest.limiter}`;

  return { overall, status, swim, bike, run, limiter };
}

export function calculateCutoffComparison(workouts: Workout[]) {
  const swim = projectLeg(workouts, 'swim');
  const bike = projectLeg(workouts, 'bike');
  const run = projectLeg(workouts, 'run');

  const swimBikeMin =
    swim.projectedMin != null && bike.projectedMin != null
      ? swim.projectedMin + TRANSITIONS.t1Min + bike.projectedMin
      : null;
  const totalMin =
    swimBikeMin != null && run.projectedMin != null ? swimBikeMin + TRANSITIONS.t2Min + run.projectedMin : null;

  const cmp = (
    label: string,
    projectedMin: number | null,
    cutoffMin: number,
    missing: Discipline[],
  ): CutoffComparison => ({
    label,
    projectedMin,
    cutoffMin,
    marginMin: projectedMin == null ? null : cutoffMin - projectedMin,
    missing,
  });

  return {
    swim,
    bike,
    run,
    transitionsMin: TRANSITIONS.totalMin,
    checks: [
      cmp('Swim', swim.projectedMin, GREECE_CUTOFFS.swimMin, swim.logged ? [] : ['swim']),
      cmp(
        'Swim + T1 + Bike',
        swimBikeMin,
        GREECE_CUTOFFS.swimBikeMin,
        [!swim.logged ? 'swim' : null, !bike.logged ? 'bike' : null].filter(Boolean) as Discipline[],
      ),
      cmp(
        'Total finish',
        totalMin,
        GREECE_CUTOFFS.totalMin,
        [!swim.logged ? 'swim' : null, !bike.logged ? 'bike' : null, !run.logged ? 'run' : null].filter(
          Boolean,
        ) as Discipline[],
      ),
    ] as CutoffComparison[],
    totalMin,
  };
}

export function formatHM(min: number): string {
  const totalSec = Math.round(min * 60);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatMargin(marginMin: number): string {
  const abs = Math.abs(marginMin);
  const h = Math.floor(abs / 60);
  const m = Math.round(abs % 60);
  const txt = h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
  return marginMin >= 0 ? `${txt} under cut-off` : `+${txt} over cut-off`;
}

export function formatPace(sport: Discipline, paceMinPerKm: number): string {
  if (sport === 'swim') {
    const per100 = (paceMinPerKm * 60) / 10;
    return `${Math.floor(per100 / 60)}:${String(Math.round(per100 % 60)).padStart(2, '0')}/100m`;
  }
  if (sport === 'bike') return `${(60 / paceMinPerKm).toFixed(1)} km/h`;
  return `${Math.floor(paceMinPerKm)}:${String(Math.round((paceMinPerKm % 1) * 60)).padStart(2, '0')}/km`;
}

export const todayISOForReadiness = () => formatDateISO(new Date());
