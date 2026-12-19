import { Heart } from 'lucide-react';
import { calculateHrZones } from '../lib/physiology';

interface HrZonesCardProps {
  age?: number | null;
  maxHr?: number | null;
  restingHr?: number | null;
  compact?: boolean;
}

export function HrZonesCard({ age, maxHr, restingHr, compact = false }: HrZonesCardProps) {
  const result = calculateHrZones(age, maxHr, restingHr);

  return (
    <div className={`rounded-2xl bg-slate-900/80 border border-slate-800 ${compact ? 'p-3.5' : 'p-4 sm:p-5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-sky-400" />
          <span className="text-xs sm:text-sm font-bold text-white">Heart Rate Training Zones (Z1–Z5)</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-300 font-semibold">
            {result.method}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 tabular-nums">
            Max {result.maxHr} bpm{result.restingHr ? ` • Rest ${result.restingHr} bpm` : ''}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {result.zones.map((z, idx) => (
          <div
            key={z.zone}
            className={`rounded-xl border p-2.5 ${
              idx === 1
                ? 'bg-sky-500/12 border-sky-400/40'
                : idx >= 3
                  ? 'bg-slate-950/90 border-sky-500/25'
                  : 'bg-slate-950/60 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-extrabold ${idx >= 3 ? 'text-sky-400' : 'text-white'}`}>
                {z.zone}
              </span>
              <span className="text-[10px] text-slate-400">{z.pctLabel}</span>
            </div>
            <div className="text-sm font-extrabold text-white tabular-nums mt-1">
              {z.minBpm}–{z.maxBpm} <span className="text-[10px] font-normal text-slate-400">bpm</span>
            </div>
            <div className="text-[11px] font-semibold text-slate-200 mt-0.5">{z.name}</div>
            {!compact && <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{z.purpose}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
