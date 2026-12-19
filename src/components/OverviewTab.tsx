import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import {
  Award,
  Bike,
  CheckCircle2,
  Flame,
  Footprints,
  Mountain,
  Plus,
  TrendingUp,
  Trophy,
  Users,
  Waves,
} from 'lucide-react';
import { displayAvatarColor } from '../lib/avatarColor';
import { RaceReadinessPanel } from './RaceReadinessPanel';
import { SupplementKey, SupplementTracker } from './SupplementTracker';
import { MorningCheckinCard } from './RecoveryTab';
import { BenchmarksPanel } from './BenchmarksPanel';
import {
  BenchmarkLog,
  BenchmarkType,
  Meal,
  Profile,
  RecoveryLog,
  SupplementLog,
  Todo,
  ViewMode,
  Workout,
} from '../types';
import {
  calculateDailyScore,
  calculateWeeklyScore,
  evaluateAchievements,
  getActiveStreak,
  getLast4WeeksScores,
  getLast7DaysScores,
  getWeeklyVolumes,
} from '../lib/scoring';
import {
  calculateConsistency,
  COSTA_NAVARINO_BIKE_ELEVATION_M,
  formatDurationHM,
  getPeriodVolumes,
  getWeeklySportBreakdown,
} from '../lib/physiology';
import { formatDateISO, getStartOfWeekISO, IRONMAN_703_DISTANCES } from '../lib/trainingPlan';

interface OverviewTabProps {
  viewMode: ViewMode;
  myProfile: Profile;
  partnerProfile: Profile | null;
  allWorkouts: Workout[];
  allMeals: Meal[];
  allTodos: Todo[];
  allSupplements: SupplementLog[];
  allRecovery: RecoveryLog[];
  allBenchmarks: BenchmarkLog[];
  onToggleSupplement: (date: string, key: SupplementKey) => Promise<void> | void;
  onSetDietAdherent: (date: string, val: boolean) => Promise<void> | void;
  onSaveRecovery: (entry: {
    log_date: string;
    sleep_hours: number | null;
    energy_score: number | null;
    soreness_score: number | null;
    resting_hr: number | null;
    weight_kg: number | null;
    notes: string | null;
  }) => Promise<void>;
  onAddBenchmark: (b: {
    test_date: string;
    benchmark_type: BenchmarkType;
    duration_sec: number;
    notes: string | null;
  }) => Promise<void>;
  onDeleteBenchmark: (id: string) => Promise<void>;
  onQuickAddWorkout: () => void;
  onQuickAddMeal: () => void;
}

function ScoreGauge({
  label,
  sublabel,
  score,
  breakdown,
}: {
  label: string;
  sublabel: string;
  score: number;
  breakdown: { training: number; nutrition: number; consistency: number };
}) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const strokeColor = score >= 80 ? '#EF233C' : score >= 55 ? '#FFFFFF' : '#A1A1AA';

  return (
    <div className="card-glass rounded-3xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </div>
          <div className="text-sm text-slate-300 mt-0.5">{sublabel}</div>
        </div>
        <div className="relative w-24 h-24 shrink-0">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="rgba(212, 212, 216,0.14)"
              strokeWidth="8"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold text-white tabular-nums">{score}</span>
            <span className="text-[10px] text-slate-400 font-semibold">/ 100</span>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {[
          { name: 'Training', val: breakdown.training, max: 50, color: 'bg-sky-400' },
          { name: 'Nutrition', val: breakdown.nutrition, max: 30, color: 'bg-emerald-400' },
          { name: 'Consistency & Prep', val: breakdown.consistency, max: 20, color: 'bg-amber-400' },
        ].map((item) => (
          <div key={item.name}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">{item.name}</span>
              <span className="text-slate-200 font-semibold tabular-nums">
                {item.val}/{item.max}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
              <div
                className={`h-full rounded-full ${item.color} transition-all duration-500`}
                style={{ width: `${Math.min(100, (item.val / item.max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SportGoalCard({
  title,
  icon,
  colorClass,
  barColor,
  currentKm,
  durationMin,
  targetKm,
  sessions,
  targetSessions,
  longestKm,
  raceDistanceKm,
}: {
  title: string;
  icon: React.ReactNode;
  colorClass: string;
  barColor: string;
  currentKm: number;
  durationMin: number;
  targetKm: number;
  sessions: number;
  targetSessions: number;
  longestKm: number;
  raceDistanceKm: number;
}) {
  const pct = Math.min(100, Math.round((currentKm / Math.max(0.1, targetKm)) * 100));
  const racePct = Math.min(100, Math.round((longestKm / raceDistanceKm) * 100));

  return (
    <div className="card-glass rounded-3xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${colorClass}`}>
            {icon}
          </div>
          <div>
            <div className="text-sm font-bold text-white">{title}</div>
            <div className="text-xs text-slate-400">
              {sessions} / {targetSessions} sess • {formatDurationHM(durationMin)}
            </div>
          </div>
        </div>
        <span className="text-sm font-extrabold text-white tabular-nums">{pct}%</span>
      </div>

      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-2xl font-extrabold text-white tabular-nums">
          {currentKm} <span className="text-xs font-medium text-slate-400">km</span>
        </span>
        <span className="text-xs text-slate-400">Target: {targetKm} km/wk</span>
      </div>

      <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden mb-3.5">
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
        <span className="text-slate-400">Longest vs 70.3 ({raceDistanceKm} km)</span>
        <span className="font-semibold text-slate-200 tabular-nums">
          {longestKm.toFixed(1)} km ({racePct}%)
        </span>
      </div>
    </div>
  );
}

export function OverviewTab({
  viewMode,
  myProfile,
  partnerProfile,
  allWorkouts,
  allMeals,
  allTodos,
  allSupplements,
  allRecovery,
  allBenchmarks,
  onToggleSupplement,
  onSetDietAdherent,
  onSaveRecovery,
  onAddBenchmark,
  onDeleteBenchmark,
  onQuickAddWorkout,
  onQuickAddMeal,
}: OverviewTabProps) {
  const [chartRange, setChartRange] = useState<'7d' | '4w'>('7d');
  const [h2hPeriod, setH2hPeriod] = useState<'week' | 'month'>('week');
  const today = new Date();
  const todayISO = formatDateISO(today);
  const weekStartISO = getStartOfWeekISO(today);

  if (viewMode === 'h2h') {
    if (!partnerProfile) {
      return (
        <div className="card-glass rounded-3xl p-8 text-center">
          <Users className="w-10 h-10 text-sky-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">Waiting for Your Training Partner</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
            Have your friend create an account on this dashboard. As soon as they sign up, Head-to-Head weekly &amp; monthly volume, consistency, streaks, and benchmarks will appear here automatically.
          </p>
        </div>
      );
    }

    const myW = allWorkouts.filter((w) => w.user_id === myProfile.id);
    const myM = allMeals.filter((m) => m.user_id === myProfile.id);
    const pW = allWorkouts.filter((w) => w.user_id === partnerProfile.id);
    const pM = allMeals.filter((m) => m.user_id === partnerProfile.id);

    const periodDays = h2hPeriod === 'week' ? 7 : 30;
    const myPer = getPeriodVolumes(myW, myProfile, periodDays, today);
    const pPer = getPeriodVolumes(pW, partnerProfile, periodDays, today);

    const myDaily = calculateDailyScore(todayISO, myProfile, myW, myM, allTodos);
    const pDaily = calculateDailyScore(todayISO, partnerProfile, pW, pM, allTodos);

    const myWeekly = calculateWeeklyScore(weekStartISO, myProfile, myW, myM, allTodos);
    const pWeekly = calculateWeeklyScore(weekStartISO, partnerProfile, pW, pM, allTodos);

    const myStreak = getActiveStreak(myW, myM, todayISO);
    const pStreak = getActiveStreak(pW, pM, todayISO);

    const myBadges = evaluateAchievements(myProfile, myW, myM, allTodos, todayISO).filter((b) => b.unlocked).length;
    const pBadges = evaluateAchievements(partnerProfile, pW, pM, allTodos, todayISO).filter((b) => b.unlocked).length;

    const h2hVolumeData = [
      { sport: 'Swim (km ×10)', [myProfile.display_name]: Number((myPer.swimKm * 10).toFixed(1)), [partnerProfile.display_name]: Number((pPer.swimKm * 10).toFixed(1)) },
      { sport: 'Bike (km)', [myProfile.display_name]: myPer.bikeKm, [partnerProfile.display_name]: pPer.bikeKm },
      { sport: 'Run (km)', [myProfile.display_name]: myPer.runKm, [partnerProfile.display_name]: pPer.runKm },
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white">Head-to-Head Comparison</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Side-by-side volume, hours, consistency %, active streak &amp; monthly control benchmarks
            </p>
          </div>
          <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setH2hPeriod('week')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                h2hPeriod === 'week' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => setH2hPeriod('month')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                h2hPeriod === 'month' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Last 30 Days
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { prof: myProfile, daily: myDaily, weekly: myWeekly, streak: myStreak, badges: myBadges, per: myPer },
            { prof: partnerProfile, daily: pDaily, weekly: pWeekly, streak: pStreak, badges: pBadges, per: pPer },
          ].map(({ prof, daily, weekly, streak, badges, per }) => (
            <div key={prof.id} className="card-glass rounded-3xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-slate-950 font-extrabold text-lg"
                    style={{ backgroundColor: displayAvatarColor(prof.avatar_color) }}
                  >
                    {prof.display_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-base font-bold text-white">{prof.display_name}</div>
                    <div className="text-xs text-slate-400">
                      {per.totalHours} hrs • {per.totalSessions}/{per.plannedSessions} sessions ({per.consistencyPct}% plan)
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-white tabular-nums">{weekly.total}</div>
                  <div className="text-[11px] text-slate-400">Weekly Score</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Today</div>
                  <div className="text-base font-bold text-sky-400 tabular-nums">{daily.total}</div>
                </div>
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Plan %</div>
                  <div className="text-base font-bold text-white tabular-nums">{per.consistencyPct}%</div>
                </div>
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Streak</div>
                  <div className="text-base font-bold text-amber-400 tabular-nums">{streak}d</div>
                </div>
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Badges</div>
                  <div className="text-base font-bold text-yellow-400 tabular-nums">{badges}/12</div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 text-xs">
                <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 px-2.5 py-2 text-sky-300">
                  <div className="opacity-75">Swim</div>
                  <div className="font-bold text-white text-sm">{per.swimKm} km</div>
                </div>
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-2.5 py-2 text-amber-300">
                  <div className="opacity-75">Bike</div>
                  <div className="font-bold text-white text-sm">{per.bikeKm} km</div>
                </div>
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-2 text-emerald-300">
                  <div className="opacity-75">Run</div>
                  <div className="font-bold text-white text-sm">{per.runKm} km</div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-2 text-slate-300">
                  <div className="opacity-75">Climb</div>
                  <div className="font-bold text-white text-sm">{per.elevationM} m</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card-glass rounded-3xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white">
                {h2hPeriod === 'week' ? 'Weekly' : 'Monthly'} Volume Head-to-Head
              </h3>
              <p className="text-xs text-slate-400">
                Distance comparison over last {periodDays} days (Swim scaled ×10 for visual balance)
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={h2hVolumeData} barGap={8}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 212, 216,0.1)" />
                <XAxis dataKey="sport" stroke="#A1A1AA" fontSize={12} />
                <YAxis stroke="#A1A1AA" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111114',
                    borderColor: 'rgba(212, 212, 216,0.2)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey={myProfile.display_name} fill={displayAvatarColor(myProfile.avatar_color)} radius={[6, 6, 0, 0]} />
                <Bar dataKey={partnerProfile.display_name} fill={displayAvatarColor(partnerProfile.avatar_color, true)} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Control Benchmarks */}
        <BenchmarksPanel
          myProfile={myProfile}
          partnerProfile={partnerProfile}
          benchmarks={allBenchmarks}
          canAdd
          onAddBenchmark={onAddBenchmark}
          onDeleteBenchmark={onDeleteBenchmark}
        />
      </div>
    );
  }

  const activeProfile = viewMode === 'partner' && partnerProfile ? partnerProfile : myProfile;
  const userWorkouts = allWorkouts.filter((w) => w.user_id === activeProfile.id);
  const userMeals = allMeals.filter((m) => m.user_id === activeProfile.id);
  const userRecovery = allRecovery.filter((r) => r.user_id === activeProfile.id);

  const dailyScore = calculateDailyScore(todayISO, activeProfile, userWorkouts, userMeals, allTodos);
  const weeklyScore = calculateWeeklyScore(weekStartISO, activeProfile, userWorkouts, userMeals, allTodos);
  const weeklyVol = getWeeklyVolumes(userWorkouts, weekStartISO);
  const weeklyBreakdown = getWeeklySportBreakdown(userWorkouts, weekStartISO);
  const consistency = calculateConsistency(userWorkouts, activeProfile, weekStartISO);
  const streak = getActiveStreak(userWorkouts, userMeals, todayISO);
  const badges = evaluateAchievements(activeProfile, userWorkouts, userMeals, allTodos, todayISO);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const longestSwim = userWorkouts
    .filter((w) => w.sport === 'swim')
    .reduce((m, w) => Math.max(m, Number(w.distance_km)), 0);
  const longestBike = userWorkouts
    .filter((w) => w.sport === 'bike')
    .reduce((m, w) => Math.max(m, Number(w.distance_km)), 0);
  const longestRun = userWorkouts
    .filter((w) => w.sport === 'run' || w.sport === 'brick')
    .reduce((m, w) => Math.max(m, Number(w.distance_km)), 0);

  const elevPct = Math.min(
    100,
    Math.round((weeklyBreakdown.weeklyBikeElevM / COSTA_NAVARINO_BIKE_ELEVATION_M) * 100),
  );

  const chart7d = getLast7DaysScores(activeProfile, userWorkouts, userMeals, allTodos, today);
  const chart4w = getLast4WeeksScores(activeProfile, userWorkouts, userMeals, allTodos, today);

  return (
    <div className="space-y-5">
      {/* Status & Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 font-semibold">
            <CheckCircle2 className="w-4 h-4" /> Consistency: {consistency.completed}/{consistency.planned} ({consistency.pct}%)
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/12 border border-amber-500/25 text-amber-300 font-semibold">
            <Flame className="w-4 h-4" /> {streak}-day streak
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-yellow-500/12 border border-yellow-500/25 text-yellow-300 font-semibold">
            <Award className="w-4 h-4" /> {unlockedCount}/{badges.length} badges
          </span>
        </div>
        {viewMode === 'mine' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onQuickAddWorkout}
              className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Log Workout
            </button>
            <button
              type="button"
              onClick={onQuickAddMeal}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-400" /> Log Meal
            </button>
          </div>
        )}
      </div>

      {/* Race Readiness + Projected Finish vs Cut-off */}
      <RaceReadinessPanel profile={activeProfile} workouts={userWorkouts} />

      {/* 10-Second Morning Check-In & Resting HR Spike Alert */}
      <MorningCheckinCard
        profile={activeProfile}
        logs={userRecovery}
        todayISO={todayISO}
        canEdit={viewMode === 'mine'}
        compact
        onSaveRecovery={onSaveRecovery}
      />

      {/* Daily Diet & Supplement Check-In (today) */}
      <SupplementTracker
        userId={activeProfile.id}
        logs={allSupplements}
        date={todayISO}
        todayISO={todayISO}
        canEdit={viewMode === 'mine'}
        compact
        showDietToggle
        onToggle={onToggleSupplement}
        onSetDietAdherent={onSetDietAdherent}
      />

      {/* Daily & Weekly Scores */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ScoreGauge
          label="Today's Daily Score"
          sublabel={`${activeProfile.display_name} • ${todayISO}`}
          score={dailyScore.total}
          breakdown={dailyScore}
        />
        <ScoreGauge
          label="This Week's Score"
          sublabel={`${weeklyVol.totalSessions} workouts • ${formatDurationHM(weeklyVol.totalMinutes)} logged`}
          score={weeklyScore.total}
          breakdown={weeklyScore}
        />
      </div>

      {/* Swim / Bike / Run Weekly Goals (km + duration) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SportGoalCard
          title="Swim"
          icon={<Waves className="w-5 h-5 text-sky-400" />}
          colorClass="bg-sky-500/15 border border-sky-500/30"
          barColor="bg-sky-400"
          currentKm={weeklyVol.swimKm}
          durationMin={weeklyBreakdown.swim.min}
          targetKm={activeProfile.weekly_swim_km}
          sessions={weeklyVol.swimSessions}
          targetSessions={activeProfile.weekly_swim_sessions}
          longestKm={longestSwim}
          raceDistanceKm={IRONMAN_703_DISTANCES.swimKm}
        />
        <SportGoalCard
          title="Bike"
          icon={<Bike className="w-5 h-5 text-amber-400" />}
          colorClass="bg-amber-500/15 border border-amber-500/30"
          barColor="bg-amber-400"
          currentKm={weeklyVol.bikeKm}
          durationMin={weeklyBreakdown.bike.min}
          targetKm={activeProfile.weekly_bike_km}
          sessions={weeklyVol.bikeSessions}
          targetSessions={activeProfile.weekly_bike_sessions}
          longestKm={longestBike}
          raceDistanceKm={IRONMAN_703_DISTANCES.bikeKm}
        />
        <SportGoalCard
          title="Run"
          icon={<Footprints className="w-5 h-5 text-emerald-400" />}
          colorClass="bg-emerald-500/15 border border-emerald-500/30"
          barColor="bg-emerald-400"
          currentKm={weeklyVol.runKm}
          durationMin={weeklyBreakdown.run.min}
          targetKm={activeProfile.weekly_run_km}
          sessions={weeklyVol.runSessions}
          targetSessions={activeProfile.weekly_run_sessions}
          longestKm={longestRun}
          raceDistanceKm={IRONMAN_703_DISTANCES.runKm}
        />
      </div>

      {/* Costa Navarino Climb & Strength Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-glass rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white inline-flex items-center gap-1.5">
              <Mountain className="w-4 h-4 text-sky-400" /> Weekly Bike Elevation vs Costa Navarino ({COSTA_NAVARINO_BIKE_ELEVATION_M} m)
            </span>
            <span className="font-bold text-sky-300 tabular-nums">
              {weeklyBreakdown.weeklyBikeElevM} m ({elevPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{ width: `${elevPct}%` }} />
          </div>
        </div>

        <div className="card-glass rounded-2xl p-4 flex items-center justify-between text-xs">
          <div>
            <div className="font-bold text-white">Strength &amp; Core (This Week)</div>
            <div className="text-slate-400 mt-0.5">Injury prevention &amp; aero posture durability</div>
          </div>
          <div className="text-right">
            <div className="text-lg font-extrabold text-white tabular-nums">
              {formatDurationHM(weeklyBreakdown.strength.min)}
            </div>
            <div className="text-slate-400">{weeklyBreakdown.strength.sessions} sessions</div>
          </div>
        </div>
      </div>

      {/* Score Trend Chart */}
      <div className="card-glass rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-sky-400" />
            <div>
              <h3 className="text-base font-bold text-white">Readiness Score Trend</h3>
              <p className="text-xs text-slate-400">
                Training (50) + Nutrition (30) + Consistency &amp; Prep (20)
              </p>
            </div>
          </div>
          <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setChartRange('7d')}
              className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                chartRange === '7d' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              7 Days
            </button>
            <button
              type="button"
              onClick={() => setChartRange('4w')}
              className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                chartRange === '4w' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              4 Weeks
            </button>
          </div>
        </div>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartRange === '7d' ? chart7d : chart4w}>
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF233C" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#EF233C" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 212, 216,0.1)" />
              <XAxis dataKey="label" stroke="#A1A1AA" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="#A1A1AA" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111114',
                  borderColor: 'rgba(212, 212, 216,0.2)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="score"
                name="Score"
                stroke="#EF233C"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#scoreGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cumulative Race Milestones Strip */}
      <div className="card-glass rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-yellow-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">Lifetime Logged Volume</div>
            <div className="text-xs text-slate-400">
              Total distance banked by {activeProfile.display_name} toward Greece 2027
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs sm:text-sm">
          <div className="px-3.5 py-2 rounded-xl bg-sky-500/10 border border-sky-500/20">
            <span className="text-sky-300 font-semibold">Swim:</span>{' '}
            <span className="text-white font-bold">
              {userWorkouts
                .filter((w) => w.sport === 'swim')
                .reduce((s, w) => s + Number(w.distance_km), 0)
                .toFixed(1)}{' '}
              km
            </span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <span className="text-amber-300 font-semibold">Bike:</span>{' '}
            <span className="text-white font-bold">
              {userWorkouts
                .filter((w) => w.sport === 'bike')
                .reduce((s, w) => s + Number(w.distance_km), 0)
                .toFixed(1)}{' '}
              km
            </span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <span className="text-emerald-300 font-semibold">Run:</span>{' '}
            <span className="text-white font-bold">
              {userWorkouts
                .filter((w) => w.sport === 'run' || w.sport === 'brick')
                .reduce((s, w) => s + Number(w.distance_km), 0)
                .toFixed(1)}{' '}
              km
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
