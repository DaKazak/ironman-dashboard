import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  AlertTriangle,
  Battery,
  Check,
  HeartPulse,
  Moon,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { Profile, RecoveryLog, Workout } from '../types';
import { analyzeRecovery, getWeeklySportBreakdown } from '../lib/physiology';
import { formatDateISO, getStartOfWeekISO } from '../lib/trainingPlan';

interface MorningCheckinCardProps {
  profile: Profile;
  logs: RecoveryLog[];
  todayISO: string;
  canEdit: boolean;
  compact?: boolean;
  onSaveRecovery: (entry: {
    log_date: string;
    sleep_hours: number | null;
    energy_score: number | null;
    soreness_score: number | null;
    resting_hr: number | null;
    weight_kg: number | null;
    notes: string | null;
  }) => Promise<void>;
}

export function MorningCheckinCard({
  profile,
  logs,
  todayISO,
  canEdit,
  compact = false,
  onSaveRecovery,
}: MorningCheckinCardProps) {
  const stats = analyzeRecovery(logs, profile, todayISO);
  const existing = stats.todayLog;

  const [sleep, setSleep] = useState(String(existing?.sleep_hours ?? 7.5));
  const [energy, setEnergy] = useState(existing?.energy_score ?? 4);
  const [soreness, setSoreness] = useState(existing?.soreness_score ?? 4);
  const [rhr, setRhr] = useState(existing?.resting_hr ? String(existing.resting_hr) : '');
  const [weight, setWeight] = useState(existing?.weight_kg ? String(existing.weight_kg) : '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSleep(String(existing?.sleep_hours ?? 7.5));
    setEnergy(existing?.energy_score ?? 4);
    setSoreness(existing?.soreness_score ?? 4);
    setRhr(existing?.resting_hr ? String(existing.resting_hr) : '');
    setWeight(existing?.weight_kg ? String(existing.weight_kg) : '');
    setNotes(existing?.notes ?? '');
  }, [existing?.id, profile.id, todayISO]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      await onSaveRecovery({
        log_date: todayISO,
        sleep_hours: sleep ? Number(sleep) : null,
        energy_score: energy,
        soreness_score: soreness,
        resting_hr: rhr ? Number(rhr) : null,
        weight_kg: weight ? Number(weight) : null,
        notes: notes.trim() || null,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Resting HR Spike Alert Banner */}
      {stats.hrSpikeAlert && (
        <div className="rounded-2xl bg-sky-500/15 border border-sky-400/50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm">
            <div className="font-extrabold text-white">
              Resting HR Spike Alert: +{stats.hrDelta} bpm above 14-day baseline ({stats.latestHr} vs {stats.baselineHr} bpm)
            </div>
            <p className="text-slate-300 mt-0.5">
              A sudden +5 bpm jump can signal accumulated fatigue, overtraining, or early illness. Consider swapping today&apos;s hard session for Zone 1–2 easy recovery.
            </p>
          </div>
        </div>
      )}

      {/* Rapid Weight Loss Alert */}
      {stats.rapidWeightLossAlert && (
        <div className="rounded-2xl bg-sky-500/12 border border-sky-400/40 p-3.5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-bold text-white">
              Weight Loss Alert: {stats.weightDeltaKg} kg week-over-week
            </div>
            <p className="text-slate-300 mt-0.5">
              Losing more than 0.8 kg/week during endurance training may indicate an excessive calorie deficit. Increase carbs around long workouts.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card-glass rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm sm:text-base font-bold text-white">
              10-Second Morning Check-In ({todayISO})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            {stats.baselineHr != null && (
              <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800">
                14d RHR base: <strong className="text-white">{stats.baselineHr}</strong> bpm
              </span>
            )}
            {stats.thisWeekWeightAvg != null && (
              <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800">
                Wk wt: <strong className="text-white">{stats.thisWeekWeightAvg} kg</strong>
                {stats.weightDeltaKg != null && (
                  <span className="ml-1">({stats.weightDeltaKg > 0 ? '+' : ''}{stats.weightDeltaKg})</span>
                )}
              </span>
            )}
          </div>
        </div>

        <div className={`grid grid-cols-2 ${compact ? 'lg:grid-cols-5' : 'sm:grid-cols-5'} gap-3 items-end`}>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
              <Moon className="w-3 h-3" /> Sleep (hrs)
            </label>
            <input
              type="number"
              step="0.1"
              min="2"
              max="14"
              disabled={!canEdit}
              value={sleep}
              onChange={(e) => setSleep(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
              <Battery className="w-3 h-3" /> Energy (1–5)
            </label>
            <div className="grid grid-cols-5 gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setEnergy(n)}
                  className={`py-2 rounded-lg text-xs font-bold border transition ${
                    energy === n
                      ? 'bg-sky-500 border-sky-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  } ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Muscles (1=Sore, 5=Fresh)</label>
            <div className="grid grid-cols-5 gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setSoreness(n)}
                  className={`py-2 rounded-lg text-xs font-bold border transition ${
                    soreness === n
                      ? 'bg-white border-white text-slate-950'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  } ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Morning RHR (bpm)</label>
            <input
              type="number"
              min="32"
              max="110"
              disabled={!canEdit}
              value={rhr}
              onChange={(e) => setRhr(e.target.value)}
              placeholder={stats.baselineHr ? String(Math.round(stats.baselineHr)) : '52'}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
              <Scale className="w-3 h-3" /> Weight (kg)
            </label>
            <input
              type="number"
              step="0.1"
              min="35"
              max="180"
              disabled={!canEdit}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder={stats.thisWeekWeightAvg ? String(stats.thisWeekWeightAvg) : '75.0'}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm disabled:opacity-60"
            />
          </div>
        </div>

        {!compact && canEdit && (
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note (e.g. tight calves, poor sleep, feeling snappy)..."
            className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm"
          />
        )}

        {canEdit && (
          <div className="flex items-center justify-end gap-2">
            {saved && (
              <span className="text-xs text-white font-semibold inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5 text-sky-400" /> Check-in saved
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
            >
              {saving ? 'Saving...' : existing ? 'Update Today' : 'Save Check-In'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

interface RecoveryTabProps {
  profile: Profile;
  logs: RecoveryLog[];
  workouts: Workout[];
  isOwnView: boolean;
  onSaveRecovery: MorningCheckinCardProps['onSaveRecovery'];
}

export function RecoveryTab({
  profile,
  logs,
  workouts,
  isOwnView,
  onSaveRecovery,
}: RecoveryTabProps) {
  const today = new Date();
  const todayISO = formatDateISO(today);
  const weekStartISO = getStartOfWeekISO(today);
  const stats = analyzeRecovery(logs, profile, todayISO);
  const weekly = getWeeklySportBreakdown(workouts, weekStartISO);

  const chartData = [...logs]
    .sort((a, b) => a.log_date.localeCompare(b.log_date))
    .slice(-14)
    .map((l) => ({
      date: l.log_date.slice(5),
      rhr: l.resting_hr,
      weight: l.weight_kg,
      sleep: l.sleep_hours,
    }));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Recovery, Readiness &amp; Injury Prevention</h2>
        <p className="text-xs sm:text-sm text-slate-400">
          Morning check-ins, Resting HR spike detection (+5 bpm alert), weekly weight trend, and training strain (RPE) for {profile.display_name}
        </p>
      </div>

      <MorningCheckinCard
        profile={profile}
        logs={logs}
        todayISO={todayISO}
        canEdit={isOwnView}
        onSaveRecovery={onSaveRecovery}
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-glass rounded-2xl p-4">
          <div className="text-xs text-slate-400">7-Day Avg Sleep</div>
          <div className="text-2xl font-extrabold text-white mt-1 tabular-nums">
            {stats.avgSleep7d != null ? `${stats.avgSleep7d} h` : '—'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Target: 7.5–8.5 hrs</div>
        </div>

        <div className="card-glass rounded-2xl p-4">
          <div className="text-xs text-slate-400">7-Day Energy / Muscles</div>
          <div className="text-2xl font-extrabold text-white mt-1 tabular-nums">
            {stats.avgEnergy7d ?? '—'} <span className="text-sm font-normal text-slate-400">/ {stats.avgSoreness7d ?? '—'}</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Scale 1–5 (5 = peak fresh)</div>
        </div>

        <div className="card-glass rounded-2xl p-4">
          <div className="text-xs text-slate-400">Weekly Avg RPE</div>
          <div className={`text-2xl font-extrabold mt-1 tabular-nums ${weekly.avgRpe && weekly.avgRpe >= 8 ? 'text-sky-400' : 'text-white'}`}>
            {weekly.avgRpe != null ? `${weekly.avgRpe} / 10` : '—'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {weekly.avgRpe && weekly.avgRpe >= 8 ? 'High strain week — prioritize sleep' : 'Sustainable training load'}
          </div>
        </div>

        <div className="card-glass rounded-2xl p-4">
          <div className="text-xs text-slate-400">Weekly Avg Weight</div>
          <div className="text-2xl font-extrabold text-white mt-1 tabular-nums">
            {stats.thisWeekWeightAvg != null ? `${stats.thisWeekWeightAvg} kg` : '—'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {stats.weightDeltaKg != null
              ? `${stats.weightDeltaKg > 0 ? '+' : ''}${stats.weightDeltaKg} kg vs prior wk`
              : 'Log 2+ weeks for trend'}
          </div>
        </div>
      </div>

      {/* Charts: Resting HR & Weight */}
      {chartData.length >= 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card-glass rounded-3xl p-5">
            <h3 className="text-sm font-bold text-white mb-1">14-Day Resting Heart Rate (bpm)</h3>
            <p className="text-xs text-slate-400 mb-3">
              Baseline: {stats.baselineHr ?? '—'} bpm • Alert triggers at +5 bpm jump
            </p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(212,212,216,0.1)" />
                  <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} />
                  <YAxis domain={['dataMin - 4', 'dataMax + 4']} stroke="#A1A1AA" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111114',
                      borderColor: 'rgba(212,212,216,0.2)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="rhr" name="Resting HR" stroke="#EF233C" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-glass rounded-3xl p-5">
            <h3 className="text-sm font-bold text-white mb-1">14-Day Body Weight (kg)</h3>
            <p className="text-xs text-slate-400 mb-3">
              Flags rapid drop (&gt;0.8 kg/wk) to avoid under-fueling
            </p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(212,212,216,0.1)" />
                  <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} />
                  <YAxis domain={['dataMin - 1', 'dataMax + 1']} stroke="#A1A1AA" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111114',
                      borderColor: 'rgba(212,212,216,0.2)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#FFFFFF" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Recent Check-In History */}
      <div className="card-glass rounded-3xl p-5">
        <h3 className="text-sm font-bold text-white mb-3">Recent Check-Ins</h3>
        {logs.length === 0 ? (
          <div className="text-xs text-slate-400">No morning check-ins logged yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Sleep</th>
                  <th className="py-2 pr-3">Energy</th>
                  <th className="py-2 pr-3">Muscles</th>
                  <th className="py-2 pr-3">RHR</th>
                  <th className="py-2 pr-3">Weight</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {[...logs]
                  .sort((a, b) => b.log_date.localeCompare(a.log_date))
                  .slice(0, 10)
                  .map((l) => (
                    <tr key={l.id} className="text-slate-200">
                      <td className="py-2 pr-3 font-semibold text-white">{l.log_date}</td>
                      <td className="py-2 pr-3 tabular-nums">{l.sleep_hours ?? '—'} h</td>
                      <td className="py-2 pr-3 tabular-nums">{l.energy_score ?? '—'}/5</td>
                      <td className="py-2 pr-3 tabular-nums">{l.soreness_score ?? '—'}/5</td>
                      <td className="py-2 pr-3 tabular-nums">{l.resting_hr ? `${l.resting_hr} bpm` : '—'}</td>
                      <td className="py-2 pr-3 tabular-nums">{l.weight_kg ? `${l.weight_kg} kg` : '—'}</td>
                      <td className="py-2 text-slate-400">{l.notes || '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
