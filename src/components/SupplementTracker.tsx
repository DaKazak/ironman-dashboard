import { Check, Pill } from 'lucide-react';
import { SupplementLog } from '../types';
import { addDaysISO } from '../lib/trainingPlan';

export type SupplementKey = 'magnesium' | 'creatine';

const SUPPLEMENTS: { key: SupplementKey; label: string; short: string; hint: string }[] = [
  { key: 'magnesium', label: 'Magnesium', short: 'Mg', hint: 'Usually evening • muscle & sleep' },
  { key: 'creatine', label: 'Creatine', short: 'Cr', hint: '3–5 g daily • strength & power' },
];

export function supplementCompliance(logs: SupplementLog[], userId: string, endDate: string, days = 7) {
  const mine = logs.filter((l) => l.user_id === userId);
  const count = (key: SupplementKey) => {
    let n = 0;
    for (let i = 0; i < days; i++) {
      const date = addDaysISO(endDate, -i);
      if (mine.some((l) => l.log_date === date && l[key])) n++;
    }
    return n;
  };
  let streak = 0;
  let cursor = endDate;
  const bothOn = (date: string) => mine.some((l) => l.log_date === date && l.magnesium && l.creatine);
  if (!bothOn(cursor)) cursor = addDaysISO(cursor, -1);
  while (bothOn(cursor)) {
    streak++;
    cursor = addDaysISO(cursor, -1);
  }
  return { magnesium: count('magnesium'), creatine: count('creatine'), days, streak };
}

interface Props {
  userId: string;
  logs: SupplementLog[];
  date: string;
  todayISO: string;
  canEdit: boolean;
  compact?: boolean;
  onToggle: (date: string, key: SupplementKey) => Promise<void> | void;
}

export function SupplementTracker({ userId, logs, date, todayISO, canEdit, compact = false, onToggle }: Props) {
  const entry = logs.find((l) => l.user_id === userId && l.log_date === date);
  const c = supplementCompliance(logs, userId, todayISO, 7);
  const isToday = date === todayISO;

  return (
    <div className={`rounded-2xl bg-slate-900/80 border border-slate-800 ${compact ? 'p-3.5' : 'p-4'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Pill className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            {isToday ? "Today's Supplements" : `Supplements • ${date}`}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px]">
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-semibold tabular-nums">
            Mg {c.magnesium}/7
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-semibold tabular-nums">
            Cr {c.creatine}/7
          </span>
          {c.streak > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-300 font-semibold tabular-nums">
              {c.streak}-day streak
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {SUPPLEMENTS.map((s) => {
          const taken = !!entry?.[s.key];
          return (
            <button
              key={s.key}
              type="button"
              disabled={!canEdit}
              onClick={() => onToggle(date, s.key)}
              aria-pressed={taken}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                taken
                  ? 'bg-sky-500 border-sky-400 text-white'
                  : 'bg-slate-950/60 border-slate-700 text-slate-200 hover:border-slate-500'
              } ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <span
                className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 ${
                  taken ? 'bg-white border-white text-sky-500' : 'border-slate-600 text-transparent'
                }`}
              >
                <Check className="w-4 h-4" strokeWidth={3} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-tight">{s.label}</span>
                <span className={`block text-[10px] leading-tight ${taken ? 'text-white/85' : 'text-slate-400'}`}>
                  {taken ? 'Taken ✓' : canEdit ? 'Tap when taken' : 'Not taken'}
                  {!compact && !taken ? ` • ${s.hint}` : ''}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Last 7 days dots */}
      <div className="mt-3 flex items-center justify-between gap-2">
        {SUPPLEMENTS.map((s) => (
          <div key={s.key} className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold text-slate-400 w-4">{s.short}</span>
            {Array.from({ length: 7 }).map((_, idx) => {
              const day = addDaysISO(todayISO, idx - 6);
              const on = logs.some((l) => l.user_id === userId && l.log_date === day && l[s.key]);
              return (
                <span
                  key={day}
                  title={`${day}: ${on ? 'taken' : 'not taken'}`}
                  className={`w-2.5 h-2.5 rounded-full ${on ? 'bg-sky-500' : 'bg-slate-700'} ${
                    day === date ? 'ring-1 ring-white/70' : ''
                  }`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
