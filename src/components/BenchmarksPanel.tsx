import { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Award, Plus, Trash2, TrendingDown } from 'lucide-react';
import { BenchmarkLog, BenchmarkType, Profile } from '../types';
import { BENCHMARK_META, formatBenchmarkTime } from '../lib/physiology';
import { formatDateISO } from '../lib/trainingPlan';
import { displayAvatarColor } from '../lib/avatarColor';

interface BenchmarksPanelProps {
  myProfile: Profile;
  partnerProfile: Profile | null;
  benchmarks: BenchmarkLog[];
  canAdd: boolean;
  onAddBenchmark: (b: {
    test_date: string;
    benchmark_type: BenchmarkType;
    duration_sec: number;
    notes: string | null;
  }) => Promise<void>;
  onDeleteBenchmark: (id: string) => Promise<void>;
}

const TYPES: BenchmarkType[] = ['swim_400m', 'run_5k', 'bike_40k'];

export function BenchmarksPanel({
  myProfile,
  partnerProfile,
  benchmarks,
  canAdd,
  onAddBenchmark,
  onDeleteBenchmark,
}: BenchmarksPanelProps) {
  const [selectedType, setSelectedType] = useState<BenchmarkType>('run_5k');
  const [testDate, setTestDate] = useState(formatDateISO(new Date()));
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('23');
  const [seconds, setSeconds] = useState('00');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = benchmarks
    .filter((b) => b.benchmark_type === selectedType)
    .sort((a, b) => a.test_date.localeCompare(b.test_date));

  const myTests = filtered.filter((b) => b.user_id === myProfile.id);
  const partnerTests = partnerProfile ? filtered.filter((b) => b.user_id === partnerProfile.id) : [];

  // Merge by date for Recharts LineChart
  const dateSet = Array.from(new Set(filtered.map((b) => b.test_date))).sort();
  const chartData = dateSet.map((dt) => {
    const mine = myTests.find((b) => b.test_date === dt);
    const part = partnerTests.find((b) => b.test_date === dt);
    return {
      date: dt.slice(5),
      [myProfile.display_name]: mine ? Number((mine.duration_sec / 60).toFixed(2)) : null,
      ...(partnerProfile
        ? { [partnerProfile.display_name]: part ? Number((part.duration_sec / 60).toFixed(2)) : null }
        : {}),
    };
  });

  const bestOf = (arr: BenchmarkLog[]) =>
    arr.length > 0 ? arr.reduce((best, cur) => (cur.duration_sec < best.duration_sec ? cur : best)) : null;

  const myBest = bestOf(myTests);
  const partnerBest = bestOf(partnerTests);
  const myDeltaSec =
    myTests.length >= 2 ? myTests[0].duration_sec - myTests[myTests.length - 1].duration_sec : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const totalSec = (Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60 + (Number(seconds) || 0);
    if (totalSec <= 0) return;
    setSaving(true);
    try {
      await onAddBenchmark({
        test_date: testDate,
        benchmark_type: selectedType,
        duration_sec: totalSec,
        notes: notes.trim() || null,
      });
      setNotes('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card-glass rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Award className="w-5 h-5 text-sky-400" />
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white">Monthly Control Benchmarks</h3>
            <p className="text-xs text-slate-400">
              Timed tests every 4–6 weeks (400m Swim, 5K Run, 40K Bike) — lower time = faster
            </p>
          </div>
        </div>

        <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setSelectedType(t);
                if (t === 'swim_400m') {
                  setHours('0');
                  setMinutes('7');
                  setSeconds('45');
                } else if (t === 'run_5k') {
                  setHours('0');
                  setMinutes('23');
                  setSeconds('00');
                } else {
                  setHours('1');
                  setMinutes('14');
                  setSeconds('00');
                }
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                selectedType === t ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {BENCHMARK_META[t].shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* PB Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
          <div className="text-[11px] text-slate-400">{myProfile.display_name} Personal Best</div>
          <div className="text-xl font-extrabold text-white mt-0.5 tabular-nums">
            {myBest ? formatBenchmarkTime(myBest.duration_sec) : '—'}
          </div>
          {myBest && <div className="text-[11px] text-slate-400">{myBest.test_date}</div>}
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
          <div className="text-[11px] text-slate-400">Progress Since First Test</div>
          <div className="text-xl font-extrabold text-sky-400 mt-0.5 tabular-nums inline-flex items-center gap-1.5">
            {myDeltaSec != null ? (
              <>
                <TrendingDown className="w-4 h-4" />
                {myDeltaSec >= 0 ? `-${formatBenchmarkTime(myDeltaSec)} faster` : `+${formatBenchmarkTime(-myDeltaSec)}`}
              </>
            ) : (
              'Log 2+ tests'
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
          <div className="text-[11px] text-slate-400">
            {partnerProfile ? `${partnerProfile.display_name} Best` : 'Partner Best'}
          </div>
          <div className="text-xl font-extrabold text-white mt-0.5 tabular-nums">
            {partnerBest ? formatBenchmarkTime(partnerBest.duration_sec) : '—'}
          </div>
          {partnerBest && <div className="text-[11px] text-slate-400">{partnerBest.test_date}</div>}
        </div>
      </div>

      {/* Progression Line Chart */}
      {chartData.length > 0 && (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(212,212,216,0.1)" />
              <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} />
              <YAxis
                stroke="#A1A1AA"
                fontSize={11}
                domain={['auto', 'auto']}
                tickFormatter={(v) => `${v}m`}
              />
              <Tooltip
                formatter={(val: unknown) => [formatBenchmarkTime(Number(val) * 60), 'Time']}
                contentStyle={{
                  backgroundColor: '#111114',
                  borderColor: 'rgba(212,212,216,0.2)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey={myProfile.display_name}
                stroke={displayAvatarColor(myProfile.avatar_color)}
                strokeWidth={2.5}
                dot={{ r: 4 }}
                connectNulls
              />
              {partnerProfile && (
                <Line
                  type="monotone"
                  dataKey={partnerProfile.display_name}
                  stroke={displayAvatarColor(partnerProfile.avatar_color, true)}
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={{ r: 4 }}
                  connectNulls
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Add Benchmark Result */}
      {canAdd && (
        <form onSubmit={handleSubmit} className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Log {BENCHMARK_META[selectedType].label} Result
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end">
            <div className="col-span-2 sm:col-span-2">
              <label className="block text-[11px] text-slate-400 mb-1">Test Date</label>
              <input
                type="date"
                required
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Hrs</label>
              <input
                type="number"
                min="0"
                max="5"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Min</label>
              <input
                type="number"
                min="0"
                max="59"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Sec</label>
              <input
                type="number"
                min="0"
                max="59"
                value={seconds}
                onChange={(e) => setSeconds(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Log
            </button>
          </div>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note (e.g., 25m pool, flat coastal course, aero bars)..."
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
          />
        </form>
      )}

      {/* Logged Test List */}
      {myTests.length > 0 && (
        <div className="space-y-1.5">
          {[...myTests].reverse().map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/60 border border-slate-800/80 px-3.5 py-2 text-xs"
            >
              <div className="flex items-center gap-3">
                <span className="text-slate-400">{b.test_date}</span>
                <span className="font-extrabold text-white tabular-nums">
                  {formatBenchmarkTime(b.duration_sec)}
                </span>
                {b.notes && <span className="text-slate-400 hidden sm:inline">— {b.notes}</span>}
              </div>
              {canAdd && (
                <button
                  type="button"
                  onClick={() => onDeleteBenchmark(b.id)}
                  className="p-1 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
