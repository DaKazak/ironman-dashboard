import { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Heart,
  Mountain,
  Plus,
  Trash2,
  Watch,
  Waves,
  X,
} from 'lucide-react';
import { BenchmarkLog, BenchmarkType, Profile, SportType, SwimEnvironment, Workout } from '../types';
import { formatDateISO, formatPaceOrSpeed, getStartOfWeekISO, SPORT_META } from '../lib/trainingPlan';
import {
  calculateConsistency,
  COSTA_NAVARINO_BIKE_ELEVATION_M,
  formatDurationHM,
  getSwimEnvironmentSplit,
  getWeeklySportBreakdown,
} from '../lib/physiology';
import { HrZonesCard } from './HrZonesCard';
import { BenchmarksPanel } from './BenchmarksPanel';

interface WorkoutsTabProps {
  profile: Profile;
  myProfile: Profile;
  partnerProfile: Profile | null;
  workouts: Workout[];
  benchmarks: BenchmarkLog[];
  isOwnView: boolean;
  openModalSignal?: number;
  onAddWorkout: (w: Omit<Workout, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  onDeleteWorkout: (id: string) => Promise<void>;
  onAddBenchmark: (b: {
    test_date: string;
    benchmark_type: BenchmarkType;
    duration_sec: number;
    notes: string | null;
  }) => Promise<void>;
  onDeleteBenchmark: (id: string) => Promise<void>;
  onGoToNutrition?: () => void;
}

const SPORTS: SportType[] = ['swim', 'bike', 'run', 'brick', 'strength'];

export function WorkoutsTab({
  profile,
  myProfile,
  partnerProfile,
  workouts,
  benchmarks,
  isOwnView,
  openModalSignal,
  onAddWorkout,
  onDeleteWorkout,
  onAddBenchmark,
  onDeleteBenchmark,
  onGoToNutrition,
}: WorkoutsTabProps) {
  const [filter, setFilter] = useState<SportType | 'all'>('all');
  const [showModal, setShowModal] = useState(false);
  const [showHrZones, setShowHrZones] = useState(false);
  const [lastSignal, setLastSignal] = useState(openModalSignal || 0);

  if (openModalSignal && openModalSignal !== lastSignal) {
    setLastSignal(openModalSignal);
    if (isOwnView) setShowModal(true);
  }

  const [sport, setSport] = useState<SportType>('bike');
  const [swimEnv, setSwimEnv] = useState<SwimEnvironment>('pool');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(formatDateISO(new Date()));
  const [distanceKm, setDistanceKm] = useState('35');
  const [durationMin, setDurationMin] = useState('70');
  const [avgHr, setAvgHr] = useState('');
  const [elevationM, setElevationM] = useState('');
  const [rpe, setRpe] = useState('6');
  const [t2Min, setT2Min] = useState('3.5');
  const [brickRunKm, setBrickRunKm] = useState('5');
  const [brickRunMin, setBrickRunMin] = useState('26');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const weekStartISO = getStartOfWeekISO(new Date());
  const weekly = getWeeklySportBreakdown(workouts, weekStartISO);
  const consistency = calculateConsistency(workouts, profile, weekStartISO);
  const swimSplit = getSwimEnvironmentSplit(workouts);
  const totalBikeElevM = Math.round(
    workouts
      .filter((w) => w.sport === 'bike' || w.sport === 'brick')
      .reduce((s, w) => s + Number(w.elevation_m || 0), 0),
  );
  const elevWeeklyPct = Math.min(
    100,
    Math.round((weekly.weeklyBikeElevM / COSTA_NAVARINO_BIKE_ELEVATION_M) * 100),
  );

  const filtered = workouts
    .filter((w) => (filter === 'all' ? true : w.sport === filter))
    .sort((a, b) => b.workout_date.localeCompare(a.workout_date));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddWorkout({
        workout_date: date,
        sport,
        title: title.trim() || `${SPORT_META[sport].label} Session`,
        distance_km: Number(distanceKm) || 0,
        duration_min: Math.max(1, Number(durationMin) || 30),
        avg_hr: avgHr ? Number(avgHr) : null,
        elevation_m: elevationM ? Number(elevationM) : null,
        rpe: rpe ? Number(rpe) : null,
        notes: notes.trim() || null,
        external_source: 'manual',
        external_id: null,
        swim_environment: sport === 'swim' ? swimEnv : null,
        t2_duration_min: sport === 'brick' && t2Min ? Number(t2Min) : null,
        brick_run_km: sport === 'brick' && brickRunKm ? Number(brickRunKm) : null,
        brick_run_min: sport === 'brick' && brickRunMin ? Number(brickRunMin) : null,
      });
      setTitle('');
      setNotes('');
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Workouts &amp; Performance Log</h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Weekly volume (km + time), consistency, Costa Navarino climb, open water vs pool &amp; bricks for {profile.display_name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHrZones((v) => !v)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Heart className="w-4 h-4 text-sky-400" /> HR Zones
            {showHrZones ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {isOwnView && (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Workout
            </button>
          )}
        </div>
      </div>

      {showHrZones && (
        <HrZonesCard age={profile.age} maxHr={profile.max_hr} restingHr={profile.resting_hr} compact />
      )}

      {/* Weekly Volume (km + duration) across Swim, Bike, Run, Strength + Consistency % */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="card-glass rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">Consistency</div>
          <div className="text-2xl font-extrabold text-white mt-1 tabular-nums">{consistency.pct}%</div>
          <div className="text-xs text-slate-400 mt-0.5">
            {consistency.completed} / {consistency.planned} planned sessions
          </div>
          {weekly.avgRpe != null && (
            <div className="text-[11px] text-slate-300 mt-1">Avg RPE: {weekly.avgRpe}/10</div>
          )}
        </div>

        <div className="card-glass rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">Swim (Wk)</div>
          <div className="text-xl font-extrabold text-white mt-1 tabular-nums">{weekly.swim.km} km</div>
          <div className="text-xs text-slate-300 mt-0.5">{formatDurationHM(weekly.swim.min)} • {weekly.swim.sessions} sess</div>
        </div>

        <div className="card-glass rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-white">Bike (Wk)</div>
          <div className="text-xl font-extrabold text-white mt-1 tabular-nums">{weekly.bike.km} km</div>
          <div className="text-xs text-slate-300 mt-0.5">{formatDurationHM(weekly.bike.min)} • {weekly.bike.sessions} sess</div>
        </div>

        <div className="card-glass rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Run / Brick (Wk)</div>
          <div className="text-xl font-extrabold text-white mt-1 tabular-nums">{weekly.run.km} km</div>
          <div className="text-xs text-slate-300 mt-0.5">{formatDurationHM(weekly.run.min)} • {weekly.run.sessions} sess</div>
        </div>

        <div className="card-glass rounded-2xl p-4 col-span-2 lg:col-span-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">Strength / Core</div>
          <div className="text-xl font-extrabold text-white mt-1 tabular-nums">{formatDurationHM(weekly.strength.min)}</div>
          <div className="text-xs text-slate-300 mt-0.5">{weekly.strength.sessions} session{weekly.strength.sessions === 1 ? '' : 's'} this wk</div>
        </div>
      </div>

      {/* Costa Navarino Bike Elevation + Open Water vs Pool Split */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-glass rounded-2xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Mountain className="w-4 h-4 text-sky-400" /> Bike Elevation vs Costa Navarino (~{COSTA_NAVARINO_BIKE_ELEVATION_M} m)
            </div>
            <span className="text-xs font-extrabold text-sky-300 tabular-nums">{elevWeeklyPct}% of race climb</span>
          </div>
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-slate-300">
              This week: <strong className="text-white text-base tabular-nums">{weekly.weeklyBikeElevM} m</strong>
            </span>
            <span className="text-slate-400">
              Total climbed: <strong className="text-white tabular-nums">{totalBikeElevM} m</strong>
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{ width: `${elevWeeklyPct}%` }} />
          </div>
        </div>

        <div className="card-glass rounded-2xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Waves className="w-4 h-4 text-sky-400" /> Open Water (Sea) vs Pool Swim
            </div>
            <span className="text-xs text-slate-400">Total: {swimSplit.totalKm} km</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-sky-500/12 border border-sky-400/30 p-2.5">
              <div className="text-sky-300 font-semibold">Open Water (Sea)</div>
              <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
                {swimSplit.openWater.km} km <span className="text-xs font-normal text-slate-300">• {swimSplit.openWater.hours}h</span>
              </div>
              <div className="text-[11px] text-slate-400">{swimSplit.openWater.sessions} sessions</div>
            </div>
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5">
              <div className="text-slate-300 font-semibold">Pool</div>
              <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
                {swimSplit.pool.km} km <span className="text-xs font-normal text-slate-300">• {swimSplit.pool.hours}h</span>
              </div>
              <div className="text-[11px] text-slate-400">{swimSplit.pool.sessions} sessions</div>
            </div>
          </div>
        </div>
      </div>

      {/* Sport Filter Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
            filter === 'all'
              ? 'bg-white text-slate-950 border-white'
              : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-600'
          }`}
        >
          All ({workouts.length})
        </button>
        {SPORTS.map((s) => {
          const count = workouts.filter((w) => w.sport === s).length;
          const active = filter === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                active
                  ? `${SPORT_META[s].bg} ${SPORT_META[s].border} ${SPORT_META[s].text}`
                  : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {SPORT_META[s].label} ({count})
            </button>
          );
        })}
      </div>

      {/* Workout Cards */}
      {filtered.length === 0 ? (
        <div className="card-glass rounded-3xl p-10 text-center text-slate-400 text-sm">
          No workouts logged yet for this filter. {isOwnView ? 'Click "Add Workout" to log your first session!' : ''}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((w) => {
            const meta = SPORT_META[w.sport] || SPORT_META.run;
            const pace = formatPaceOrSpeed(w.sport, Number(w.distance_km), Number(w.duration_min));
            return (
              <div
                key={w.id}
                className="card-glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold uppercase border ${meta.bg} ${meta.border} ${meta.text}`}
                    >
                      {meta.label}
                    </span>
                    {w.sport === 'swim' && w.swim_environment && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 text-[10px] font-semibold">
                        {w.swim_environment === 'open_water' ? 'Open Water (Sea)' : 'Pool'}
                      </span>
                    )}
                    <span className="text-xs text-slate-400 font-medium">{w.workout_date}</span>
                    {w.external_source === 'garmin' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-semibold">
                        <Watch className="w-3 h-3" /> Garmin
                      </span>
                    )}
                    {w.rpe && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-semibold">
                        RPE {w.rpe}/10
                      </span>
                    )}
                    {w.sport === 'brick' && w.t2_duration_min != null && (
                      <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-300 text-[10px] font-semibold">
                        T2: {w.t2_duration_min}m{w.brick_run_km ? ` • Run ${w.brick_run_km}km` : ''}
                      </span>
                    )}
                    {Number(w.duration_min) >= 90 && onGoToNutrition && isOwnView && (
                      <button
                        type="button"
                        onClick={onGoToNutrition}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-300 hover:bg-sky-500/25 text-[10px] font-semibold cursor-pointer"
                      >
                        <Flame className="w-3 h-3" /> &gt;90m: Log Gut Fuel
                      </button>
                    )}
                  </div>
                  <div className="text-base font-bold text-white">
                    {w.title || `${meta.label} Workout`}
                  </div>
                  {w.notes && <p className="text-xs text-slate-400 max-w-2xl">{w.notes}</p>}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 sm:gap-5 shrink-0">
                  <div className="grid grid-cols-3 sm:flex items-center gap-4 text-xs">
                    <div>
                      <div className="text-slate-400">Distance</div>
                      <div className="text-sm font-bold text-white tabular-nums">
                        {Number(w.distance_km).toFixed(w.sport === 'swim' ? 2 : 1)} km
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Time
                      </div>
                      <div className="text-sm font-bold text-white tabular-nums">
                        {Math.round(Number(w.duration_min))} min
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 flex items-center gap-1">
                        <Activity className="w-3 h-3" /> Pace
                      </div>
                      <div className="text-sm font-bold text-sky-300 tabular-nums">{pace}</div>
                    </div>
                    {w.avg_hr && (
                      <div className="hidden md:block">
                        <div className="text-slate-400 flex items-center gap-1">
                          <Heart className="w-3 h-3 text-rose-400" /> HR
                        </div>
                        <div className="text-sm font-bold text-white tabular-nums">{w.avg_hr}</div>
                      </div>
                    )}
                    {w.elevation_m ? (
                      <div className="hidden md:block">
                        <div className="text-slate-400 flex items-center gap-1">
                          <Mountain className="w-3 h-3 text-amber-400" /> Elev
                        </div>
                        <div className="text-sm font-bold text-white tabular-nums">
                          {w.elevation_m}m
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {isOwnView && (
                    <button
                      type="button"
                      onClick={() => onDeleteWorkout(w.id)}
                      className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                      title="Delete workout"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Monthly Control Benchmarks */}
      <BenchmarksPanel
        myProfile={myProfile}
        partnerProfile={partnerProfile}
        benchmarks={benchmarks}
        canAdd={isOwnView}
        onAddBenchmark={onAddBenchmark}
        onDeleteBenchmark={onDeleteBenchmark}
      />

      {/* Add Workout Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-glass rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-white">Log Training Session</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-5 gap-1.5">
                {SPORTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSport(s)}
                    className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      sport === s
                        ? `${SPORT_META[s].bg} ${SPORT_META[s].border} ${SPORT_META[s].text}`
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {SPORT_META[s].label}
                  </button>
                ))}
              </div>

              {sport === 'swim' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSwimEnv('pool')}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      swimEnv === 'pool'
                        ? 'bg-white border-white text-slate-950'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Pool Swim
                  </button>
                  <button
                    type="button"
                    onClick={() => setSwimEnv('open_water')}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      swimEnv === 'open_water'
                        ? 'bg-sky-500 border-sky-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Open Water (Sea)
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Session Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Zone 2 Coastal Ride"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Distance (km)</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Avg HR</label>
                  <input
                    type="number"
                    min="40"
                    max="220"
                    value={avgHr}
                    onChange={(e) => setAvgHr(e.target.value)}
                    placeholder="145"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Elev (m)</label>
                  <input
                    type="number"
                    min="0"
                    value={elevationM}
                    onChange={(e) => setElevationM(e.target.value)}
                    placeholder="350"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              {sport === 'brick' && (
                <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-sky-300 mb-1">T2 Time (min)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={t2Min}
                      onChange={(e) => setT2Min(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Brick Run (km)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={brickRunKm}
                      onChange={(e) => setBrickRunKm(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Brick Run (min)</label>
                    <input
                      type="number"
                      min="0"
                      value={brickRunMin}
                      onChange={(e) => setBrickRunMin(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Effort (RPE 1–10)</span>
                  <span className="text-sky-300 font-bold">{rpe} / 10</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={rpe}
                  onChange={(e) => setRpe(e.target.value)}
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="How did the legs feel? Nutrition tested?"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Workout'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
