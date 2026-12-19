import { Check, Pill, X } from 'lucide-react';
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
  let dietOnPlan = 0;
  for (let i = 0; i < days; i++) {
    const date = addDaysISO(endDate, -i);
    if (mine.some((l) => l.log_date === date && l.diet_adherent === true)) dietOnPlan++;
  }
  let streak = 0;
  let cursor = endDate;
  const bothOn = (date: string) => mine.some((l) => l.log_date === date && l.magnesium && l.creatine);
  if (!bothOn(cursor)) cursor = addDaysISO(cursor, -1);
  while (bothOn(cursor)) {
    streak++;
    cursor = addDaysISO(cursor, -1);
  }
  return { magnesium: count('magnesium'), creatine: count('creatine'), dietOnPlan, days, streak };
}

interface Props {
  userId: string;
  logs: SupplementLog[];
  date: string;
  todayISO: string;
  canEdit: boolean;
  compact?: boolean;
  showDietToggle?: boolean;
  onToggle: (date: string, key: SupplementKey) => Promise<void> | void;
  onSetDietAdherent?: (date: string, val: boolean) => Promise<void> | void;
}

export function SupplementTracker({
  userId,
  logs,
  date,
  todayISO,
  canEdit,
  compact = false,
  showDietToggle = true,
  onToggle,
  onSetDietAdherent,
}: Props) {
  const entry = logs.find((l) => l.user_id === userId && l.log_date === date);
  const c = supplementCompliance(logs, userId, todayISO, 7);
  const isToday = date === todayISO;
  const dietVal = entry?.diet_adherent ?? null;

  return (
    <div className={`rounded-2xl bg-slate-900/80 border border-slate-800 ${compact ? 'p-3.5' : 'p-4'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Pill className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            {isToday ? "Today's Diet & Supplements Check-In" : `Diet & Supplements • ${date}`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-semibold tabular-nums">
            Mg {c.magnesium}/7
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-semibold tabular-nums">
            Cr {c.creatine}/7
          </span>
          {showDietToggle && (
            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-semibold tabular-nums">
              Plan {c.dietOnPlan}/7
            </span>
          )}
          {c.streak > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-300 font-semibold tabular-nums">
              {c.streak}-day streak
            </span>
          )}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${showDietToggle ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2.5`}>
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

        {showDietToggle && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2">
            <div>
              <div className="text-xs font-bold text-white leading-tight">Ate on Plan?</div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {dietVal === true ? 'On plan ✓' : dietVal === false ? 'Off plan ✗' : 'Daily V / X check'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!canEdit || !onSetDietAdherent}
                onClick={() => onSetDietAdherent?.(date, true)}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition ${
                  dietVal === true
                    ? 'bg-white border-white text-slate-950'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                } ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
                title="Ate on plan (✓)"
              >
                <Check className="w-4 h-4" strokeWidth={3} />
              </button>
              <button
                type="button"
                disabled={!canEdit || !onSetDietAdherent}
                onClick={() => onSetDietAdherent?.(date, false)}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition ${
                  dietVal === false
                    ? 'bg-sky-500 border-sky-400 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                } ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
                title="Off plan (✗)"
              >
                <X className="w-4 h-4" strokeWidth={3} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Last 7 days dots */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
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
