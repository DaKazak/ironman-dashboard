import { SportType, TrainingPhase } from '../types';

export const IRONMAN_703_DISTANCES = {
  swimKm: 1.9,
  bikeKm: 90,
  runKm: 21.1,
  totalKm: 113,
};

export const TRAINING_PHASES: TrainingPhase[] = [
  {
    id: 'base',
    name: 'Base Aerobic',
    periodLabel: 'Dec 2026 – Mar 2027',
    focus: 'Zone 2 endurance, swim technique, injury-proof strength & consistent habits',
    weeklyHours: '6–8 hrs/wk',
    swimKm: 4,
    bikeKm: 120,
    runKm: 25,
    swimSessions: 2,
    bikeSessions: 3,
    runSessions: 3,
    color: '#38bdf8',
  },
  {
    id: 'build',
    name: 'Build & Threshold',
    periodLabel: 'Apr 2027 – Jun 2027',
    focus: 'Sweet-spot cycling, open-water sighting, tempo runs & intro brick sessions',
    weeklyHours: '8–10 hrs/wk',
    swimKm: 6,
    bikeKm: 165,
    runKm: 34,
    swimSessions: 3,
    bikeSessions: 3,
    runSessions: 3,
    color: '#f59e0b',
  },
  {
    id: 'peak',
    name: 'Peak Race-Specific',
    periodLabel: 'Jul 2027 – Sep 2027',
    focus: '90km aero rides, 1.9km+ open-water swims, race-pace bricks & 70–90g/hr fueling',
    weeklyHours: '10–13 hrs/wk',
    swimKm: 7.5,
    bikeKm: 210,
    runKm: 42,
    swimSessions: 3,
    bikeSessions: 4,
    runSessions: 4,
    color: '#10b981',
  },
  {
    id: 'taper',
    name: 'Taper & Race Ready',
    periodLabel: 'Oct 2027',
    focus: 'Drop volume 40–50%, keep sharp race-pace openers, carb-load & gear check',
    weeklyHours: '4–6 hrs/wk',
    swimKm: 3.5,
    bikeKm: 85,
    runKm: 16,
    swimSessions: 2,
    bikeSessions: 2,
    runSessions: 2,
    color: '#eab308',
  },
];

export function getCurrentPhase(now: Date = new Date()): TrainingPhase {
  const y = now.getFullYear();
  const m = now.getMonth() + 1; // 1-12
  if (y < 2027 || (y === 2027 && m <= 3)) return TRAINING_PHASES[0];
  if (y === 2027 && m <= 6) return TRAINING_PHASES[1];
  if (y === 2027 && m <= 9) return TRAINING_PHASES[2];
  return TRAINING_PHASES[3];
}

export function formatDateISO(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return formatDateISO(dt);
}

export function getStartOfWeekISO(date: Date = new Date()): string {
  const dt = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = dt.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  dt.setDate(dt.getDate() + diff);
  return formatDateISO(dt);
}

export function formatPaceOrSpeed(sport: SportType, distanceKm: number, durationMin: number): string {
  if (!distanceKm || distanceKm <= 0 || !durationMin || durationMin <= 0) {
    return `${Math.round(durationMin)} min`;
  }
  if (sport === 'swim') {
    const per100mSec = (durationMin * 60) / (distanceKm * 10);
    const mins = Math.floor(per100mSec / 60);
    const secs = Math.round(per100mSec % 60);
    return `${mins}:${String(secs).padStart(2, '0')}/100m`;
  }
  if (sport === 'bike') {
    const kmh = distanceKm / (durationMin / 60);
    return `${kmh.toFixed(1)} km/h`;
  }
  if (sport === 'run' || sport === 'brick') {
    const secPerKm = (durationMin * 60) / distanceKm;
    const mins = Math.floor(secPerKm / 60);
    const secs = Math.round(secPerKm % 60);
    return `${mins}:${String(secs).padStart(2, '0')}/km`;
  }
  return `${Math.round(durationMin)} min`;
}

export const SPORT_META: Record<
  SportType,
  { label: string; color: string; bg: string; border: string; text: string }
> = {
  swim: {
    label: 'Swim',
    color: '#38bdf8',
    bg: 'bg-sky-500/15',
    border: 'border-sky-500/30',
    text: 'text-sky-400',
  },
  bike: {
    label: 'Bike',
    color: '#f59e0b',
    bg: 'bg-amber-500/15',
    border: 'border-amber-500/30',
    text: 'text-amber-400',
  },
  run: {
    label: 'Run',
    color: '#10b981',
    bg: 'bg-emerald-500/15',
    border: 'border-emerald-500/30',
    text: 'text-emerald-400',
  },
  brick: {
    label: 'Brick',
    color: '#a78bfa',
    bg: 'bg-violet-500/15',
    border: 'border-violet-500/30',
    text: 'text-violet-400',
  },
  strength: {
    label: 'Strength',
    color: '#fb7185',
    bg: 'bg-rose-500/15',
    border: 'border-rose-500/30',
    text: 'text-rose-400',
  },
};

export const CATEGORY_LABELS: Record<string, string> = {
  race_logistics: 'Race Logistics',
  gear: 'Gear',
  training: 'Training',
  nutrition: 'Nutrition',
  recovery: 'Recovery',
};
