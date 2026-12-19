import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Users } from 'lucide-react';
import { displayAvatarColor } from '../lib/avatarColor';
import { BenchmarksPanel } from './BenchmarksPanel';
import { BenchmarkLog, BenchmarkType, Meal, Profile, Todo, Workout } from '../types';
import { calculateDailyScore, calculateWeeklyScore, evaluateAchievements, getActiveStreak } from '../lib/scoring';
import { getPeriodVolumes } from '../lib/physiology';
import { formatDateISO, getStartOfWeekISO } from '../lib/trainingPlan';

interface HeadToHeadTabProps {
  myProfile: Profile;
  partnerProfile: Profile | null;
  allWorkouts: Workout[];
  allMeals: Meal[];
  allTodos: Todo[];
  allBenchmarks: BenchmarkLog[];
  onAddBenchmark: (b: {
    test_date: string;
    benchmark_type: BenchmarkType;
    duration_sec: number;
    notes: string | null;
  }) => Promise<void>;
  onDeleteBenchmark: (id: string) => Promise<void>;
}

export function HeadToHeadTab({
  myProfile,
  partnerProfile,
  allWorkouts,
  allMeals,
  allTodos,
  allBenchmarks,
  onAddBenchmark,
  onDeleteBenchmark,
}: HeadToHeadTabProps) {
  const [h2hPeriod, setH2hPeriod] = useState<'week' | 'month'>('week');
  const today = new Date();
  const todayISO = formatDateISO(today);
  const weekStartISO = getStartOfWeekISO(today);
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
