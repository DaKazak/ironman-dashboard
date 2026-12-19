import { useEffect, useState } from 'react';
import { Calendar, Compass, Target } from 'lucide-react';
import { getCurrentPhase, TRAINING_PHASES } from '../lib/trainingPlan';

interface CountdownBannerProps {
  raceDate: string; // YYYY-MM-DD
  targetFinishTime: string;
  onEditRaceDate: () => void;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeTimeLeft(raceDate: string): TimeLeft {
  const target = new Date(`${raceDate}T07:00:00+03:00`).getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export function CountdownBanner({
  raceDate,
  targetFinishTime,
  onEditRaceDate,
}: CountdownBannerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => computeTimeLeft(raceDate));
  const phase = getCurrentPhase();

  useEffect(() => {
    setTimeLeft(computeTimeLeft(raceDate));
    const timer = setInterval(() => {
      setTimeLeft(computeTimeLeft(raceDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [raceDate]);

  const formattedDate = new Date(`${raceDate}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="card-glass rounded-3xl p-5 sm:p-6 relative overflow-hidden">
      <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-400/25">
              <Compass className="w-3.5 h-3.5" />
              Ironman 70.3 Greece
            </span>
            <button
              type="button"
              onClick={onEditRaceDate}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800/90 hover:bg-slate-700/90 text-slate-300 border border-slate-700/70 transition cursor-pointer"
              title="Edit race date in Settings"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              {formattedDate}
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800/90 text-slate-300 border border-slate-700/70">
              <Target className="w-3.5 h-3.5 text-emerald-400" />
              Goal {targetFinishTime}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-white flex flex-wrap items-center gap-2">
            <span>Phase: {phase.name}</span>
            <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
              {phase.periodLabel}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            {phase.focus} — Recommended: <span className="text-sky-300 font-medium">{phase.swimKm} km swim</span> ·{' '}
            <span className="text-amber-300 font-medium">{phase.bikeKm} km bike</span> ·{' '}
            <span className="text-emerald-300 font-medium">{phase.runKm} km run</span> ({phase.weeklyHours})
          </p>
        </div>

        {/* Live Countdown Boxes */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3 shrink-0">
          {[
            { label: 'DAYS', value: timeLeft.days },
            { label: 'HRS', value: String(timeLeft.hours).padStart(2, '0') },
            { label: 'MIN', value: String(timeLeft.minutes).padStart(2, '0') },
            { label: 'SEC', value: String(timeLeft.seconds).padStart(2, '0') },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl bg-slate-950/80 border border-slate-800/90 px-3 py-2.5 text-center min-w-[64px] sm:min-w-[74px]"
            >
              <div className="text-xl sm:text-2xl font-extrabold tabular-nums text-white leading-none">
                {item.value}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-400 mt-1">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Phase Timeline Mini Strip */}
      <div className="mt-4 pt-3.5 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {TRAINING_PHASES.map((p) => {
          const active = p.id === phase.id;
          return (
            <div
              key={p.id}
              className={`rounded-xl px-3 py-2 border text-xs transition ${
                active
                  ? 'bg-sky-500/12 border-sky-400/40 text-white'
                  : 'bg-slate-900/50 border-slate-800/70 text-slate-400'
              }`}
            >
              <div className="font-semibold flex items-center justify-between">
                <span>{p.name}</span>
                {active && (
                  <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_#EF233C]" />
                )}
              </div>
              <div className="text-[11px] opacity-80 mt-0.5">{p.periodLabel}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
