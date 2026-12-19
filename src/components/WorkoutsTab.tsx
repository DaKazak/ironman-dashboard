import { useState } from 'react';
import {
  Plus,
  Trash2,
  Heart,
  Mountain,
  Clock,
  Activity,
  X,
  Watch,
} from 'lucide-react';
import { Profile, SportType, Workout } from '../types';
import { formatDateISO, formatPaceOrSpeed, SPORT_META } from '../lib/trainingPlan';

interface WorkoutsTabProps {
  profile: Profile;
  workouts: Workout[];
  isOwnView: boolean;
  openModalSignal?: number;
  onAddWorkout: (w: Omit<Workout, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  onDeleteWorkout: (id: string) => Promise<void>;
}

const SPORTS: SportType[] = ['swim', 'bike', 'run', 'brick', 'strength'];

export function WorkoutsTab({
  profile,
  workouts,
  isOwnView,
  openModalSignal,
  onAddWorkout,
  onDeleteWorkout,
}: WorkoutsTabProps) {
  const [filter, setFilter] = useState<SportType | 'all'>('all');
  const [showModal, setShowModal] = useState(false);
  const [lastSignal, setLastSignal] = useState(openModalSignal || 0);

  if (openModalSignal && openModalSignal !== lastSignal) {
    setLastSignal(openModalSignal);
    if (isOwnView) setShowModal(true);
  }

  const [sport, setSport] = useState<SportType>('bike');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(formatDateISO(new Date()));
  const [distanceKm, setDistanceKm] = useState('35');
  const [durationMin, setDurationMin] = useState('70');
  const [avgHr, setAvgHr] = useState('');
  const [elevationM, setElevationM] = useState('');
  const [rpe, setRpe] = useState('6');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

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
          <h2 className="text-xl font-bold text-white">Workouts &amp; Training Log</h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Showing {filtered.length} logged sessions for {profile.display_name}
          </p>
        </div>
        {isOwnView && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Workout
          </button>
        )}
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
                  className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm disabled:opacity-60 cursor-pointer"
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
