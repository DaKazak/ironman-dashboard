import {
  Anchor,
  Bike,
  Calendar,
  CheckCircle2,
  Droplets,
  Flame,
  Footprints,
  Gauge,
  Lock,
  Trophy,
  Utensils,
  Waves,
  Zap,
} from 'lucide-react';
import { Meal, Profile, Todo, Workout } from '../types';
import { evaluateAchievements } from '../lib/scoring';
import { formatDateISO } from '../lib/trainingPlan';

interface AchievementsTabProps {
  profile: Profile;
  workouts: Workout[];
  meals: Meal[];
  todos: Todo[];
}

function BadgeIcon({ name, unlocked }: { name: string; unlocked: boolean }) {
  const cls = `w-5 h-5 ${unlocked ? 'text-yellow-300' : 'text-slate-500'}`;
  switch (name) {
    case 'waves':
      return <Waves className={cls} />;
    case 'droplets':
      return <Droplets className={cls} />;
    case 'anchor':
      return <Anchor className={cls} />;
    case 'bike':
      return <Bike className={cls} />;
    case 'gauge':
      return <Gauge className={cls} />;
    case 'footprints':
      return <Footprints className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'calendar':
      return <Calendar className={cls} />;
    case 'utensils':
      return <Utensils className={cls} />;
    case 'check':
      return <CheckCircle2 className={cls} />;
    default:
      return <Trophy className={cls} />;
  }
}

export function AchievementsTab({ profile, workouts, meals, todos }: AchievementsTabProps) {
  const badges = evaluateAchievements(profile, workouts, meals, todos, formatDateISO(new Date()));
  const unlocked = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Achievements &amp; Milestones</h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Automatically unlocked from {profile.display_name}&apos;s logged workouts, nutrition &amp; prep tasks
          </p>
        </div>
        <div className="px-4 py-2 rounded-2xl bg-yellow-500/15 border border-yellow-500/30 text-yellow-300 text-sm font-bold inline-flex items-center gap-2">
          <Trophy className="w-4 h-4" />
          {unlocked} / {badges.length} Unlocked
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.map((b) => (
          <div
            key={b.id}
            className={`rounded-3xl p-5 border transition ${
              b.unlocked
                ? 'bg-gradient-to-br from-yellow-500/12 via-amber-500/8 to-slate-900/90 border-yellow-500/35 shadow-[0_0_24px_rgba(225,29,46,0.18)]'
                : 'card-glass opacity-80'
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${
                  b.unlocked
                    ? 'bg-yellow-500/20 border-yellow-400/40'
                    : 'bg-slate-800/90 border-slate-700/70'
                }`}
              >
                <BadgeIcon name={b.icon} unlocked={b.unlocked} />
              </div>
              {b.unlocked ? (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-yellow-400/20 text-yellow-300 border border-yellow-400/30">
                  Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-400">
                  <Lock className="w-3 h-3" /> {b.progress}%
                </span>
              )}
            </div>

            <h3 className="text-base font-bold text-white">{b.title}</h3>
            <p className="text-xs text-slate-400 mt-1 min-h-[32px]">{b.description}</p>

            <div className="mt-4">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-slate-400">Progress</span>
                <span className={b.unlocked ? 'text-yellow-300 font-semibold' : 'text-slate-300'}>
                  {b.progressLabel}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    b.unlocked ? 'bg-yellow-400' : 'bg-sky-400/80'
                  }`}
                  style={{ width: `${b.progress}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
