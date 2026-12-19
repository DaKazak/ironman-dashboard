import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Plus,
  Star,
  Trash2,
  Utensils,
} from 'lucide-react';
import { Meal, MealType, Profile } from '../types';
import { addDaysISO, formatDateISO } from '../lib/trainingPlan';

interface NutritionTabProps {
  profile: Profile;
  meals: Meal[];
  isOwnView: boolean;
  onAddMeal: (m: Omit<Meal, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  onDeleteMeal: (id: string) => Promise<void>;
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

export function NutritionTab({
  profile,
  meals,
  isOwnView,
  onAddMeal,
  onDeleteMeal,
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

  return (
    <div className="space-y-5">
      {/* Header & Date Navigator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Meals &amp; Fueling Tracker</h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Daily macros &amp; hydration for {profile.display_name}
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

      {/* Macro & Hydration Bars */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Calories',
            current: totals.calories,
            target: profile.daily_calories_target,
            unit: 'kcal',
            color: 'bg-sky-400',
          },
          {
            label: 'Protein',
            current: totals.protein,
            target: profile.daily_protein_g,
            unit: 'g',
            color: 'bg-emerald-400',
          },
          {
            label: 'Carbs',
            current: totals.carbs,
            target: profile.daily_carbs_g,
            unit: 'g',
            color: 'bg-amber-400',
          },
          {
            label: 'Hydration',
            current: totals.water,
            target: Number(profile.daily_water_l),
            unit: 'L',
            color: 'bg-cyan-400',
          },
        ].map((item) => {
          const pct = Math.min(100, Math.round((item.current / Math.max(0.1, item.target)) * 100));
          return (
            <div key={item.label} className="card-glass rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>{item.label}</span>
                <span className="font-semibold text-slate-200">{pct}%</span>
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-white tabular-nums">
                {item.current}{' '}
                <span className="text-xs font-normal text-slate-400">
                  / {item.target} {item.unit}
                </span>
              </div>
              <div className="mt-2.5 h-2 rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.color} transition-all duration-500`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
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
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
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
    </div>
  );
}
