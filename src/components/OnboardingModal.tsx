import { useState } from 'react';
import { ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { Profile } from '../types';
import { calculateRecommendedNutrition } from '../lib/physiology';
import { HrZonesCard } from './HrZonesCard';
import { IronmanBadge } from './IronmanBadge';

interface OnboardingModalProps {
  profile: Profile;
  onComplete: (patch: Partial<Profile>) => Promise<void>;
  onSkip: () => void;
}

export function OnboardingModal({ profile, onComplete, onSkip }: OnboardingModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [age, setAge] = useState(String(profile.age ?? 30));
  const [weightKg, setWeightKg] = useState(String(profile.weight_kg ?? 75));
  const [heightCm, setHeightCm] = useState(String(profile.height_cm ?? 178));
  const [weeklyHours, setWeeklyHours] = useState(String(profile.weekly_hours_available ?? 9));
  const [runPace, setRunPace] = useState(String(profile.start_run_pace_min_km ?? 5.5));
  const [bikeMaxKm, setBikeMaxKm] = useState(String(profile.start_bike_max_km ?? 45));
  const [knowsFreestyle, setKnowsFreestyle] = useState(profile.knows_freestyle ?? true);
  const [maxHr, setMaxHr] = useState(profile.max_hr ? String(profile.max_hr) : '');
  const [restingHr, setRestingHr] = useState(profile.resting_hr ? String(profile.resting_hr) : '');
  const [saving, setSaving] = useState(false);

  const rec = calculateRecommendedNutrition(
    Number(age) || 30,
    Number(weightKg) || 75,
    Number(heightCm) || 178,
    Number(weeklyHours) || 9,
  );

  async function handleFinish(applyAutoMacros: boolean) {
    setSaving(true);
    try {
      const patch: Partial<Profile> = {
        age: Number(age) || null,
        weight_kg: Number(weightKg) || null,
        height_cm: Number(heightCm) || null,
        weekly_hours_available: Number(weeklyHours) || 9,
        start_run_pace_min_km: Number(runPace) || null,
        start_bike_max_km: Number(bikeMaxKm) || null,
        knows_freestyle: knowsFreestyle,
        max_hr: maxHr ? Number(maxHr) : null,
        resting_hr: restingHr ? Number(restingHr) : null,
        onboarding_completed: true,
      };
      if (applyAutoMacros) {
        patch.daily_calories_target = rec.daily_calories_target;
        patch.daily_protein_g = rec.daily_protein_g;
        patch.daily_carbs_g = rec.daily_carbs_g;
        patch.daily_water_l = rec.daily_water_l;
      }
      await onComplete(patch);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card-glass rounded-3xl w-full max-w-2xl p-6 sm:p-7 max-h-[92vh] overflow-y-auto relative">
        <button
          type="button"
          onClick={onSkip}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          title="Skip for now"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <IronmanBadge className="w-11 h-11 shrink-0" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Athlete Onboarding • Step {step} of 2
            </div>
            <h2 className="text-xl font-extrabold text-white">
              Calibrate Your 70.3 Greece Targets
            </h2>
          </div>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-400">
              Enter your body metrics and weekly schedule to auto-calculate daily calories, macros, hydration, and Heart Rate Training Zones.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Age</label>
                <input
                  type="number"
                  min="15"
                  max="85"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Weight (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  min="40"
                  max="160"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Height (cm)</label>
                <input
                  type="number"
                  min="130"
                  max="225"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-sky-300 mb-1">Weekly Hours</label>
                <input
                  type="number"
                  step="0.5"
                  min="3"
                  max="25"
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Starting Level Per Sport
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Current Run Pace (min/km)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="3"
                    max="10"
                    value={runPace}
                    onChange={(e) => setRunPace(e.target.value)}
                    placeholder="5.5"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Longest Bike Ride (km)</label>
                  <input
                    type="number"
                    min="0"
                    max="250"
                    value={bikeMaxKm}
                    onChange={(e) => setBikeMaxKm(e.target.value)}
                    placeholder="50"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Know Freestyle Swim?</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setKnowsFreestyle(true)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        knowsFreestyle
                          ? 'bg-sky-500 border-sky-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setKnowsFreestyle(false)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        !knowsFreestyle
                          ? 'bg-sky-500 border-sky-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      Learning
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Heart Rate (Optional — for Precision Zones)
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Max HR (bpm)</label>
                  <input
                    type="number"
                    min="130"
                    max="225"
                    value={maxHr}
                    onChange={(e) => setMaxHr(e.target.value)}
                    placeholder={`Est. ${220 - (Number(age) || 30)}`}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Resting HR (bpm)</label>
                  <input
                    type="number"
                    min="35"
                    max="100"
                    value={restingHr}
                    onChange={(e) => setRestingHr(e.target.value)}
                    placeholder="e.g. 52"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                onClick={onSkip}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Skip for now
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                Preview Plan &amp; Zones <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400 mb-2.5">
                <Sparkles className="w-4 h-4" /> Recommended Daily Nutrition Targets
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Calories</div>
                  <div className="text-lg font-extrabold text-white">{rec.daily_calories_target}</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Protein</div>
                  <div className="text-lg font-extrabold text-white">{rec.daily_protein_g}g</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Carbs</div>
                  <div className="text-lg font-extrabold text-white">{rec.daily_carbs_g}g</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5">
                  <div className="text-[11px] text-slate-400">Hydration</div>
                  <div className="text-lg font-extrabold text-white">{rec.daily_water_l} L</div>
                </div>
              </div>
            </div>

            <HrZonesCard
              age={Number(age) || null}
              maxHr={maxHr ? Number(maxHr) : null}
              restingHr={restingHr ? Number(restingHr) : null}
              compact
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold hover:bg-slate-700 cursor-pointer"
              >
                Back
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleFinish(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  Save Metrics Only
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleFinish(true)}
                  className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Apply Targets & Start'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
