import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Plus,
  Salad,
  Star,
  Trash2,
  Utensils,
} from 'lucide-react';
import { GutLog, Meal, MealType, Profile, SupplementLog } from '../types';
import { addDaysISO, formatDateISO, getCurrentPhase } from '../lib/trainingPlan';
import { SupplementKey, SupplementTracker } from './SupplementTracker';

interface NutritionTabProps {
  profile: Profile;
  meals: Meal[];
  isOwnView: boolean;
  supplements: SupplementLog[];
  gutLogs: GutLog[];
  onToggleSupplement: (date: string, key: SupplementKey) => Promise<void> | void;
  onSetDietAdherent: (date: string, val: boolean) => Promise<void> | void;
  onAddMeal: (m: Omit<Meal, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  onDeleteMeal: (id: string) => Promise<void>;
  onAddGutLog: (g: Omit<GutLog, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  onDeleteGutLog: (id: string) => Promise<void>;
}

const MEAL_TYPES: { id: MealType; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snack / Fuel' },
];

const QUICK_PRESETS = [
  {
    label: 'Oats + Whey + Banana',
    meal_type: 'breakfast' as MealType,
    calories: 620,
    protein_g: 40,
    carbs_g: 85,
    fat_g: 13,
    water_l: 0.7,
    quality_score: 5,
  },
  {
    label: 'Chicken Rice Bowl',
    meal_type: 'lunch' as MealType,
    calories: 780,
    protein_g: 56,
    carbs_g: 88,
    fat_g: 18,
    water_l: 1.0,
    quality_score: 5,
  },
  {
    label: 'Post-Ride Recovery Shake',
    meal_type: 'snack' as MealType,
    calories: 320,
    protein_g: 30,
    carbs_g: 42,
    fat_g: 4,
    water_l: 0.8,
    quality_score: 5,
  },
];

const FUELING_GUIDE = [
  'Carbs: 5–7 g/kg on easy days, 7–10 g/kg on long ride/run days.',
  'Protein: 1.6–2.0 g/kg daily, ~25–40 g per meal for recovery.',
  'During sessions over 90 min: 60–90 g carbs/hr plus electrolytes.',
  'Within 30–60 min after training: carbs + 25–30 g protein.',
  'Hydration: hit the daily water target, more on hot or long days.',
];

export function NutritionTab({
  profile,
  meals,
  isOwnView,
  supplements,
  gutLogs,
  onToggleSupplement,
  onSetDietAdherent,
  onAddMeal,
  onDeleteMeal,
  onAddGutLog,
  onDeleteGutLog,
}: NutritionTabProps) {
  const [selectedDate, setSelectedDate] = useState(formatDateISO(new Date()));
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [description, setDescription] = useState('');
  const [calories, setCalories] = useState('650');
  const [protein, setProtein] = useState('45');
  const [carbs, setCarbs] = useState('75');
  const [fat, setFat] = useState('18');
  const [water, setWater] = useState('0.8');
  const [quality, setQuality] = useState('4');
  const [saving, setSaving] = useState(false);

  // Gut training form state (>90 min sessions)
  const [gutDate, setGutDate] = useState(formatDateISO(new Date()));
  const [gutTitle, setGutTitle] = useState('');
  const [gutDuration, setGutDuration] = useState('120');
  const [gutCarbsHr, setGutCarbsHr] = useState('75');
  const [gutProducts, setGutProducts] = useState('');
  const [gutScore, setGutScore] = useState(5);
  const [gutNotes, setGutNotes] = useState('');
  const [savingGut, setSavingGut] = useState(false);

  const dayMeals = meals.filter((m) => m.meal_date === selectedDate);
  const totals = {
    calories: dayMeals.reduce((s, m) => s + (m.calories || 0), 0),
    protein: dayMeals.reduce((s, m) => s + (m.protein_g || 0), 0),
    carbs: dayMeals.reduce((s, m) => s + (m.carbs_g || 0), 0),
    fat: dayMeals.reduce((s, m) => s + (m.fat_g || 0), 0),
    water: Number(dayMeals.reduce((s, m) => s + Number(m.water_l || 0), 0).toFixed(2)),
    avgQuality:
      dayMeals.length > 0
        ? (dayMeals.reduce((s, m) => s + m.quality_score, 0) / dayMeals.length).toFixed(1)
        : '—',
  };

  const phase = getCurrentPhase();
  const proteinKcal = profile.daily_protein_g * 4;
  const carbsKcal = profile.daily_carbs_g * 4;
  const fatKcal = Math.max(0, profile.daily_calories_target - proteinKcal - carbsKcal);
  const macroTotalKcal = Math.max(1, proteinKcal + carbsKcal + fatKcal);
  const macroSplit = {
    protein: Math.round((proteinKcal / macroTotalKcal) * 100),
    carbs: Math.round((carbsKcal / macroTotalKcal) * 100),
    fat: Math.round((fatKcal / macroTotalKcal) * 100),
  };
  const fatTargetG = Math.round(fatKcal / 9);

  // Best-tolerated fuels (gut_score >= 4)
  const bestFuels = [...gutLogs]
    .filter((g) => g.gut_score >= 4)
    .sort((a, b) => b.gut_score - a.gut_score || b.carbs_per_hour_g - a.carbs_per_hour_g)
    .slice(0, 3);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) return;
    setSaving(true);
    try {
      await onAddMeal({
        meal_date: selectedDate,
        meal_type: mealType,
        description: description.trim(),
        calories: Number(calories) || 0,
        protein_g: Number(protein) || 0,
        carbs_g: Number(carbs) || 0,
        fat_g: Number(fat) || 0,
        water_l: Number(water) || 0,
        quality_score: Number(quality) || 4,
      });
      setDescription('');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddGut(e: React.FormEvent) {
    e.preventDefault();
    if (!gutProducts.trim()) return;
    setSavingGut(true);
    try {
      await onAddGutLog({
        log_date: gutDate,
        workout_title: gutTitle.trim() || 'Long Endurance Session',
        duration_min: Math.max(60, Number(gutDuration) || 90),
        carbs_per_hour_g: Number(gutCarbsHr) || 60,
        fuel_products: gutProducts.trim(),
        gut_score: gutScore,
        notes: gutNotes.trim() || null,
      });
      setGutTitle('');
      setGutProducts('');
      setGutNotes('');
    } finally {
      setSavingGut(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header & Date Navigator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Diet, Fueling &amp; Gut Training</h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Daily diet targets, supplements, meal log &amp; race-day gut fueling for {profile.display_name}
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
            className="p-2 rounded-xl text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-transparent text-white text-xs sm:text-sm font-semibold px-2 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
            className="p-2 rounded-xl text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* First cube: Diet — Daily Nutrition Plan & Targets */}
      <section className="card-glass rounded-3xl p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-sky-500" />
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
              <Salad className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Daily Diet Plan &amp; Targets
              </h3>
              <p className="text-xs text-slate-400">
                {profile.display_name}&apos;s Ironman 70.3 fueling plan • {phase.name} phase ({phase.periodLabel})
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
              Avg meal quality <span className="font-bold text-white">{totals.avgQuality}/5</span>
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
              {dayMeals.length} meal{dayMeals.length === 1 ? '' : 's'} logged
            </span>
          </div>
        </div>

        {/* Targets + progress for the selected day */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Calories', current: totals.calories, target: profile.daily_calories_target, unit: 'kcal', bar: 'bg-sky-400' },
            { label: 'Protein', current: totals.protein, target: profile.daily_protein_g, unit: 'g', bar: 'bg-white' },
            { label: 'Carbs', current: totals.carbs, target: profile.daily_carbs_g, unit: 'g', bar: 'bg-slate-300' },
            { label: 'Hydration', current: totals.water, target: Number(profile.daily_water_l), unit: 'L', bar: 'bg-sky-400' },
          ].map((item) => {
            const pct = Math.min(100, Math.round((item.current / Math.max(0.1, item.target)) * 100));
            const remaining = Math.max(0, Number((item.target - item.current).toFixed(1)));
            return (
              <div key={item.label} className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span className="font-semibold uppercase tracking-wider">{item.label}</span>
                  <span className="font-semibold text-slate-200">{pct}%</span>
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-white tabular-nums">
                  {item.current}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    / {item.target} {item.unit}
                  </span>
                </div>
                <div className="mt-2.5 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.bar} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
                  {remaining > 0 ? `${remaining} ${item.unit} left` : 'Target reached'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Macro breakdown + fueling guidance */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4">
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Target Macro Breakdown
              </div>
              <div className="text-[11px] text-slate-400">{profile.daily_calories_target} kcal / day</div>
            </div>
            <div className="flex h-3 rounded-full overflow-hidden bg-slate-800">
              <div className="bg-white" style={{ width: `${macroSplit.protein}%` }} title="Protein" />
              <div className="bg-sky-500" style={{ width: `${macroSplit.carbs}%` }} title="Carbs" />
              <div className="bg-slate-500" style={{ width: `${macroSplit.fat}%` }} title="Fat" />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-white" /> Protein
                </div>
                <div className="font-bold text-white tabular-nums mt-0.5">
                  {profile.daily_protein_g}g <span className="text-slate-400 font-normal">• {macroSplit.protein}%</span>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> Carbs
                </div>
                <div className="font-bold text-white tabular-nums mt-0.5">
                  {profile.daily_carbs_g}g <span className="text-slate-400 font-normal">• {macroSplit.carbs}%</span>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-500" /> Fat
                </div>
                <div className="font-bold text-white tabular-nums mt-0.5">
                  ~{fatTargetG}g <span className="text-slate-400 font-normal">• {macroSplit.fat}%</span>
                </div>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
              Logged today: {totals.protein}g protein • {totals.carbs}g carbs • {totals.fat}g fat
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
              Ironman 70.3 Fueling Guide
            </div>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {FUELING_GUIDE.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-[11px] text-slate-500">
              Daily targets can be auto-calculated or edited in Goals &amp; Sync.
            </p>
          </div>
        </div>

        {/* Daily Diet Adherence (V/X) + Magnesium & Creatine */}
        <div className="mt-4">
          <SupplementTracker
            userId={profile.id}
            logs={supplements}
            date={selectedDate}
            todayISO={formatDateISO(new Date())}
            canEdit={isOwnView}
            showDietToggle
            onToggle={onToggleSupplement}
            onSetDietAdherent={onSetDietAdherent}
          />
        </div>
      </section>

      {/* Under the diet: log meals & logged meals */}
      <div className="flex items-center gap-2 pt-1">
        <Utensils className="w-4 h-4 text-sky-400" />
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
          Meal Log • {selectedDate}
        </h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Add Meal Form (own view only) */}
        {isOwnView && (
          <div className="lg:col-span-2 card-glass rounded-3xl p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Utensils className="w-4 h-4 text-emerald-400" /> Log a Meal
              </h3>
              <span className="text-xs text-slate-400">Avg Quality: {totals.avgQuality}/5</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setMealType(p.meal_type);
                    setDescription(p.label);
                    setCalories(String(p.calories));
                    setProtein(String(p.protein_g));
                    setCarbs(String(p.carbs_g));
                    setFat(String(p.fat_g));
                    setWater(String(p.water_l));
                    setQuality(String(p.quality_score));
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700/60 transition cursor-pointer"
                >
                  + {p.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-4 gap-1.5">
                {MEAL_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMealType(t.id)}
                    className={`py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                      mealType === t.id
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {t.label.split(' ')[0]}
                  </button>
                ))}
              </div>

              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What did you eat?"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-400"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Calories</label>
                  <input
                    type="number"
                    min="0"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Protein (g)</label>
                  <input
                    type="number"
                    min="0"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    min="0"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Fat (g)</label>
                  <input
                    type="number"
                    min="0"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Water (L)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={water}
                    onChange={(e) => setWater(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Fuel Quality (1–5)
                  </label>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                  >
                    <option value="5">5 — Clean Athlete Fuel</option>
                    <option value="4">4 — Solid &amp; Balanced</option>
                    <option value="3">3 — Average</option>
                    <option value="2">2 — Processed / Heavy</option>
                    <option value="1">1 — Junk / Missed</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> {saving ? 'Adding...' : 'Add Meal'}
              </button>
            </form>
          </div>
        )}

        {/* Daily Meal Log */}
        <div className={`${isOwnView ? 'lg:col-span-3' : 'lg:col-span-5'} space-y-3`}>
          {dayMeals.length === 0 ? (
            <div className="card-glass rounded-3xl p-10 text-center text-slate-400 text-sm">
              No meals logged for {selectedDate}.
            </div>
          ) : (
            MEAL_TYPES.map((group) => {
              const items = dayMeals.filter((m) => m.meal_type === group.id);
              if (items.length === 0) return null;
              return (
                <div key={group.id} className="card-glass rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </div>
                  {items.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start justify-between gap-3 pt-2 border-t border-slate-800/80 first:border-t-0 first:pt-0"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">{m.description}</div>
                        <div className="flex flex-wrap items-center gap-2.5 mt-1 text-xs text-slate-400">
                          <span className="text-sky-300 font-semibold">{m.calories} kcal</span>
                          <span>P {m.protein_g}g</span>
                          <span>C {m.carbs_g}g</span>
                          <span>F {m.fat_g}g</span>
                          {Number(m.water_l) > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-cyan-300">
                              <Droplets className="w-3 h-3" /> {m.water_l}L
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 text-amber-300">
                            <Star className="w-3 h-3 fill-amber-300" /> {m.quality_score}/5
                          </span>
                        </div>
                      </div>
                      {isOwnView && (
                        <button
                          type="button"
                          onClick={() => onDeleteMeal(m.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Section 4: Gut Training Log (Long Sessions > 90 min) */}
      <section className="card-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-sky-400" />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Gut Training Log (Long Sessions &gt; 90 min)
              </h3>
              <p className="text-xs text-slate-400">
                Rehearse race-day fueling (60–90 g carbs/hr) and rate stomach comfort (1 = GI distress → 5 = felt great)
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-sky-500/15 border border-sky-400/30 text-sky-300">
            Target: 60–90 g/hr
          </span>
        </div>

        {/* Best-Tolerated Fuels Summary */}
        {bestFuels.length > 0 && (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Race-Ready Proven Fuels (Gut Score ≥ 4/5)
            </div>
            <div className="flex flex-wrap gap-2">
              {bestFuels.map((g) => (
                <span
                  key={g.id}
                  className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200"
                >
                  <strong className="text-white">{g.fuel_products}</strong> • {g.carbs_per_hour_g}g/hr ({g.gut_score}/5)
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {isOwnView && (
            <form onSubmit={handleAddGut} className="lg:col-span-2 rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3 h-fit">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Log Long-Session Fueling
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={gutDate}
                    onChange={(e) => setGutDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min="60"
                    required
                    value={gutDuration}
                    onChange={(e) => setGutDuration(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
              </div>

              <input
                type="text"
                value={gutTitle}
                onChange={(e) => setGutTitle(e.target.value)}
                placeholder="Workout (e.g., 75km Long Bike Ride)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Carbs / Hour (g)</label>
                  <input
                    type="number"
                    min="10"
                    max="140"
                    required
                    value={gutCarbsHr}
                    onChange={(e) => setGutCarbsHr(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Gut Score (1–5)</label>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setGutScore(n)}
                        className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          gutScore === n
                            ? 'bg-sky-500 border-sky-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <input
                type="text"
                required
                value={gutProducts}
                onChange={(e) => setGutProducts(e.target.value)}
                placeholder="Gels / Isotonic tried (e.g., Maurten 100 + Precision 1000)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
              />

              <input
                type="text"
                value={gutNotes}
                onChange={(e) => setGutNotes(e.target.value)}
                placeholder="How did your stomach feel? Nausea, cramping, steady energy?"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
              />

              <button
                type="submit"
                disabled={savingGut}
                className="w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> {savingGut ? 'Saving...' : 'Save Gut Log'}
              </button>
            </form>
          )}

          <div className={`${isOwnView ? 'lg:col-span-3' : 'lg:col-span-5'} space-y-2.5`}>
            {gutLogs.length === 0 ? (
              <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-8 text-center text-xs text-slate-400">
                No long-session gut logs yet. Log your next 90+ min ride or run!
              </div>
            ) : (
              [...gutLogs]
                .sort((a, b) => b.log_date.localeCompare(a.log_date))
                .map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-slate-400">{g.log_date}</span>
                        <span className="font-bold text-white">{g.workout_title || 'Long Session'}</span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-semibold">
                          {g.duration_min} min
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-300 font-bold">
                          {g.carbs_per_hour_g} g/hr
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold ${
                            g.gut_score >= 4
                              ? 'bg-white text-slate-950'
                              : g.gut_score <= 2
                                ? 'bg-sky-500 text-white'
                                : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          Gut {g.gut_score}/5
                        </span>
                      </div>
                      <div className="text-xs text-slate-200 font-medium">{g.fuel_products}</div>
                      {g.notes && <div className="text-[11px] text-slate-400">{g.notes}</div>}
                    </div>
                    {isOwnView && (
                      <button
                        type="button"
                        onClick={() => onDeleteGutLog(g.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
