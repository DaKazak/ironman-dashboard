import { Bike, Flag, Footprints, Gauge, Timer, Waves, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Profile, Workout } from '../types';
import {
  calculateCutoffComparison,
  calculateRaceReadiness,
  DisciplineReadiness,
  formatHM,
  formatMargin,
  formatPace,
  TRANSITIONS,
} from '../lib/raceReadiness';

interface Props {
  profile: Profile;
  workouts: Workout[];
}

const SPORT_ICON = {
  swim: <Waves className="w-4 h-4 text-sky-400" />,
  bike: <Bike className="w-4 h-4 text-white" />,
  run: <Footprints className="w-4 h-4 text-slate-300" />,
};

const SPORT_BAR = { swim: 'bg-sky-400', bike: 'bg-white', run: 'bg-slate-400' };

function ReadinessRow({ d }: { d: DisciplineReadiness }) {
  return (
    <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          {SPORT_ICON[d.sport]} {d.label}
          <span className="text-[11px] font-medium text-slate-400">vs {d.raceKm} km</span>
        </div>
        <span className="text-lg font-extrabold text-white tabular-nums">{d.score}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${SPORT_BAR[d.sport]} transition-all duration-700`} style={{ width: `${d.score}%` }} />
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
        <div>
          <div className="text-slate-400">Longest</div>
          <div className="font-semibold text-slate-200 tabular-nums">
            {d.longestKm.toFixed(d.sport === 'swim' ? 2 : 1)} / {d.raceKm} km
          </div>
        </div>
        <div>
          <div className="text-slate-400">4-wk avg/wk</div>
          <div className="font-semibold text-slate-200 tabular-nums">
            {d.recentWeeklyKm} / {d.weeklyTargetKm} km
          </div>
        </div>
        <div>
          <div className="text-slate-400">Pace vs cut-off</div>
          <div className="font-semibold text-slate-200 tabular-nums">
            {d.paceScore == null ? 'No data' : `${d.paceScore}%`}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RaceReadinessPanel({ profile, workouts }: Props) {
  const r = calculateRaceReadiness(profile, workouts);
  const c = calculateCutoffComparison(workouts);
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (r.overall / 100) * circ;

  const legRows = [
    { key: 'swim', label: 'Swim 1.9 km', leg: c.swim },
    { key: 'bike', label: 'Bike 90 km', leg: c.bike },
    { key: 'run', label: 'Run 21.1 km', leg: c.run },
  ] as const;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
      {/* Race Readiness */}
      <section className="lg:col-span-3 card-glass rounded-3xl p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-sky-500" />
        <div className="flex items-center gap-2 mb-4">
          <Gauge className="w-5 h-5 text-sky-400" />
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white">Race Readiness</h3>
            <p className="text-xs text-slate-400">
              Based on {profile.display_name}&apos;s logged results: longest efforts, recent volume &amp; pace vs official cut-offs
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative w-36 h-36 shrink-0">
            <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128">
              <circle cx="64" cy="64" r={radius} fill="none" stroke="rgba(212,212,216,0.14)" strokeWidth="11" />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#EF233C"
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-extrabold text-white tabular-nums">{r.overall}%</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Ready</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold uppercase tracking-wider">
                {r.status}
              </span>
              <span className="text-[11px] text-slate-400">Swim 20% • Bike 45% • Run 35%</span>
            </div>
            {r.limiter && (
              <div className="text-xs text-slate-300 rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2">
                <span className="text-slate-400">Biggest gap:</span> {r.limiter}
              </div>
            )}
            <div className="space-y-2">
              <ReadinessRow d={r.swim} />
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <ReadinessRow d={r.bike} />
          <ReadinessRow d={r.run} />
        </div>
      </section>

      {/* Projected finish vs cut-offs */}
      <section className="lg:col-span-2 card-glass rounded-3xl p-5 sm:p-6 relative overflow-hidden">
        <div className="flex items-center gap-2 mb-4">
          <Timer className="w-5 h-5 text-sky-400" />
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white">Projected Finish vs Max Cut-off</h3>
            <p className="text-xs text-slate-400">From average pace of logged workouts</p>
          </div>
        </div>

        <div className="space-y-2">
          {legRows.map(({ key, label, leg }) => (
            <div key={key} className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2.5">
              <div className="flex items-center gap-2 text-sm text-slate-200">
                {SPORT_ICON[key]} {label}
              </div>
              {leg.logged && leg.projectedMin != null && leg.avgPaceMinPerKm != null ? (
                <div className="text-right">
                  <div className="text-sm font-bold text-white tabular-nums">{formatHM(leg.projectedMin)}</div>
                  <div className="text-[10px] text-slate-400 tabular-nums">
                    avg {formatPace(key, leg.avgPaceMinPerKm)} • {leg.sessions} session{leg.sessions === 1 ? '' : 's'}
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-sky-300 font-semibold text-right">Log a {key} workout to calculate</div>
              )}
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2.5">
            <div className="flex items-center gap-2 text-sm text-slate-200">
              <Flag className="w-4 h-4 text-slate-300" /> Transitions T1 + T2
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-white tabular-nums">{formatHM(TRANSITIONS.totalMin)}</div>
              <div className="text-[10px] text-slate-400">default estimate</div>
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {c.checks.map((chk) => {
            const over = chk.marginMin != null && chk.marginMin < 0;
            const isTotal = chk.label === 'Total finish';
            return (
              <div
                key={chk.label}
                className={`rounded-2xl border p-3 ${
                  isTotal ? 'bg-slate-950/70' : 'bg-slate-900/60'
                } ${over ? 'border-sky-500/60' : 'border-slate-800'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={`font-bold ${isTotal ? 'text-white text-sm' : 'text-slate-200 text-xs'}`}>{chk.label}</div>
                  <div className="text-[11px] text-slate-400 tabular-nums">Max {formatHM(chk.cutoffMin)}</div>
                </div>
                {chk.projectedMin != null && chk.marginMin != null ? (
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                    <span className={`font-extrabold tabular-nums text-white ${isTotal ? 'text-2xl' : 'text-base'}`}>
                      {formatHM(chk.projectedMin)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        over ? 'text-sky-400' : 'text-white'
                      }`}
                    >
                      {over ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      {formatMargin(chk.marginMin)}
                    </span>
                  </div>
                ) : (
                  <div className="mt-1 text-[11px] text-sky-300 font-semibold">
                    Log a {chk.missing.join(' + ')} workout to calculate
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
          Official IRONMAN 70.3 Greece cut-offs (from your individual start): Swim 1:10 • Swim + T1 + Bike 5:30 • Finish 8:30.
          Projections use training pace and don&apos;t include race-day fatigue, so treat them as a guide.
        </p>
      </section>
    </div>
  );
}
