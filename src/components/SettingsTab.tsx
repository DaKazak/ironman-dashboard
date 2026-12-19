import { useState } from 'react';
import { Calculator, Check, Save, Sparkles, Upload, Watch } from 'lucide-react';
import { Profile, SportType, Workout } from '../types';
import { formatDateISO, getCurrentPhase } from '../lib/trainingPlan';
import { calculateRecommendedNutrition } from '../lib/physiology';
import { SUPABASE_URL } from '../lib/supabase';
import { HrZonesCard } from './HrZonesCard';

interface SettingsTabProps {
  profile: Profile;
  onUpdateProfile: (patch: Partial<Profile>) => Promise<void>;
  onImportGarminWorkout: (w: Omit<Workout, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
}

const AVATAR_COLORS = ['#EF233C', '#E4E4E7', '#A1A1AA', '#B91C2B', '#F87171', '#FF4D5A'];

const SAMPLE_GARMIN_JSON = JSON.stringify(
  {
    activityId: 'garmin-demo-70301',
    activityName: 'Garmin Edge 540 — Morning Aero Ride',
    activityType: 'cycling',
    startTimeLocal: formatDateISO(new Date()),
    distanceMeters: 48500,
    durationSeconds: 5640,
    averageHR: 146,
    elevationGainMeters: 380,
  },
  null,
  2,
);

function mapGarminType(raw: string): SportType {
  const s = raw.toLowerCase();
  if (s.includes('swim')) return 'swim';
  if (s.includes('cycl') || s.includes('bike')) return 'bike';
  if (s.includes('run')) return 'run';
  if (s.includes('multi') || s.includes('brick')) return 'brick';
  return 'strength';
}

export function SettingsTab({
  profile,
  onUpdateProfile,
  onImportGarminWorkout,
}: SettingsTabProps) {
  const [form, setForm] = useState({
    display_name: profile.display_name,
    avatar_color: profile.avatar_color,
    race_date: profile.race_date,
    target_finish_time: profile.target_finish_time,
    // Body metrics & onboarding
    age: profile.age != null ? String(profile.age) : '',
    weight_kg: profile.weight_kg != null ? String(profile.weight_kg) : '',
    height_cm: profile.height_cm != null ? String(profile.height_cm) : '',
    weekly_hours_available: profile.weekly_hours_available != null ? String(profile.weekly_hours_available) : '9',
    start_run_pace_min_km: profile.start_run_pace_min_km != null ? String(profile.start_run_pace_min_km) : '',
    start_bike_max_km: profile.start_bike_max_km != null ? String(profile.start_bike_max_km) : '',
    knows_freestyle: profile.knows_freestyle ?? true,
    max_hr: profile.max_hr != null ? String(profile.max_hr) : '',
    resting_hr: profile.resting_hr != null ? String(profile.resting_hr) : '',
    // Training targets
    weekly_swim_km: String(profile.weekly_swim_km),
    weekly_bike_km: String(profile.weekly_bike_km),
    weekly_run_km: String(profile.weekly_run_km),
    weekly_swim_sessions: String(profile.weekly_swim_sessions),
    weekly_bike_sessions: String(profile.weekly_bike_sessions),
    weekly_run_sessions: String(profile.weekly_run_sessions),
    // Nutrition targets
    daily_calories_target: String(profile.daily_calories_target),
    daily_protein_g: String(profile.daily_protein_g),
    daily_carbs_g: String(profile.daily_carbs_g),
    daily_water_l: String(profile.daily_water_l),
  });
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [garminJson, setGarminJson] = useState(SAMPLE_GARMIN_JSON);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const phase = getCurrentPhase();

  function applyPhaseTargets() {
    setForm((prev) => ({
      ...prev,
      weekly_swim_km: String(phase.swimKm),
      weekly_bike_km: String(phase.bikeKm),
      weekly_run_km: String(phase.runKm),
      weekly_swim_sessions: String(phase.swimSessions),
      weekly_bike_sessions: String(phase.bikeSessions),
      weekly_run_sessions: String(phase.runSessions),
    }));
  }

  function autoCalcNutrition() {
    const rec = calculateRecommendedNutrition(
      Number(form.age) || 30,
      Number(form.weight_kg) || 75,
      Number(form.height_cm) || 178,
      Number(form.weekly_hours_available) || 9,
    );
    setForm((prev) => ({
      ...prev,
      daily_calories_target: String(rec.daily_calories_target),
      daily_protein_g: String(rec.daily_protein_g),
      daily_carbs_g: String(rec.daily_carbs_g),
      daily_water_l: String(rec.daily_water_l),
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({
        display_name: form.display_name.trim() || 'Athlete',
        avatar_color: form.avatar_color,
        race_date: form.race_date,
        target_finish_time: form.target_finish_time,
        age: form.age ? Number(form.age) : null,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        height_cm: form.height_cm ? Number(form.height_cm) : null,
        weekly_hours_available: form.weekly_hours_available ? Number(form.weekly_hours_available) : 9,
        start_run_pace_min_km: form.start_run_pace_min_km ? Number(form.start_run_pace_min_km) : null,
        start_bike_max_km: form.start_bike_max_km ? Number(form.start_bike_max_km) : null,
        knows_freestyle: form.knows_freestyle,
        max_hr: form.max_hr ? Number(form.max_hr) : null,
        resting_hr: form.resting_hr ? Number(form.resting_hr) : null,
        onboarding_completed: true,
        weekly_swim_km: Number(form.weekly_swim_km) || 4,
        weekly_bike_km: Number(form.weekly_bike_km) || 120,
        weekly_run_km: Number(form.weekly_run_km) || 25,
        weekly_swim_sessions: Number(form.weekly_swim_sessions) || 2,
        weekly_bike_sessions: Number(form.weekly_bike_sessions) || 3,
        weekly_run_sessions: Number(form.weekly_run_sessions) || 3,
        daily_calories_target: Number(form.daily_calories_target) || 2600,
        daily_protein_g: Number(form.daily_protein_g) || 150,
        daily_carbs_g: Number(form.daily_carbs_g) || 300,
        daily_water_l: Number(form.daily_water_l) || 3.0,
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  async function handleGarminImport() {
    setImportStatus(null);
    setImporting(true);
    try {
      const parsed = JSON.parse(garminJson);
      const sport = mapGarminType(String(parsed.activityType || parsed.sport || 'bike'));
      const distanceKm = parsed.distanceMeters
        ? Number((Number(parsed.distanceMeters) / 1000).toFixed(2))
        : Number(parsed.distance_km || 0);
      const durationMin = parsed.durationSeconds
        ? Math.round(Number(parsed.durationSeconds) / 60)
        : Math.max(1, Number(parsed.duration_min || 30));
      const dateStr = String(parsed.startTimeLocal || parsed.workout_date || formatDateISO(new Date())).slice(
        0,
        10,
      );

      await onImportGarminWorkout({
        workout_date: dateStr,
        sport,
        title: String(parsed.activityName || parsed.title || 'Garmin Synced Activity'),
        distance_km: distanceKm,
        duration_min: durationMin,
        avg_hr: parsed.averageHR ? Number(parsed.averageHR) : null,
        elevation_m: parsed.elevationGainMeters ? Number(parsed.elevationGainMeters) : null,
        rpe: null,
        notes: 'Imported via Garmin JSON test connector',
        external_source: 'garmin',
        external_id: parsed.activityId ? String(parsed.activityId) : `garmin-${Date.now()}`,
        raw_payload: parsed,
      });
      setImportStatus('Imported! Check your Workouts tab to see the Garmin-badged session.');
    } catch (err: unknown) {
      setImportStatus(`Error: ${err instanceof Error ? err.message : 'Invalid JSON'}`);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile, Body Metrics, Starting Level & Goals Form */}
      <form onSubmit={handleSave} className="card-glass rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Athlete Profile, Physiology &amp; Weekly Goals</h2>
            <p className="text-xs text-slate-400">
              Update body metrics, training availability, starting baseline, HR zones &amp; targets
            </p>
          </div>
          <button
            type="button"
            onClick={applyPhaseTargets}
            className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Apply {phase.name} Phase Targets
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Display Name</label>
            <input
              type="text"
              value={form.display_name}
              onChange={(e) => setForm({ ...form, display_name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Race Date (Greece 70.3)</label>
            <input
              type="date"
              value={form.race_date}
              onChange={(e) => setForm({ ...form, race_date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Target Finish Time</label>
            <input
              type="text"
              value={form.target_finish_time}
              onChange={(e) => setForm({ ...form, target_finish_time: e.target.value })}
              placeholder="05:30:00"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Avatar Color</label>
            <div className="flex items-center gap-2 pt-1">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, avatar_color: c })}
                  className={`w-7 h-7 rounded-full transition cursor-pointer ${
                    form.avatar_color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-950' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Section 1: Body Metrics, Availability, Starting Level & HR */}
        <div className="pt-4 border-t border-slate-800/80 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Body Metrics, Availability &amp; Starting Level
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Age</label>
              <input
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="31"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.5"
                value={form.weight_kg}
                onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                placeholder="76"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Height (cm)</label>
              <input
                type="number"
                value={form.height_cm}
                onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
                placeholder="180"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-sky-300 mb-1">Avail. Hours / Wk</label>
              <input
                type="number"
                step="0.5"
                value={form.weekly_hours_available}
                onChange={(e) => setForm({ ...form, weekly_hours_available: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Max HR (bpm)</label>
              <input
                type="number"
                value={form.max_hr}
                onChange={(e) => setForm({ ...form, max_hr: e.target.value })}
                placeholder="190"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Resting HR (bpm)</label>
              <input
                type="number"
                value={form.resting_hr}
                onChange={(e) => setForm({ ...form, resting_hr: e.target.value })}
                placeholder="52"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Start Run Pace (min/km)</label>
              <input
                type="number"
                step="0.1"
                value={form.start_run_pace_min_km}
                onChange={(e) => setForm({ ...form, start_run_pace_min_km: e.target.value })}
                placeholder="5.5"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Start Max Bike Distance (km)</label>
              <input
                type="number"
                value={form.start_bike_max_km}
                onChange={(e) => setForm({ ...form, start_bike_max_km: e.target.value })}
                placeholder="60"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Freestyle Swimming</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, knows_freestyle: true })}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    form.knows_freestyle
                      ? 'bg-sky-500 border-sky-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  Knows Freestyle
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, knows_freestyle: false })}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    !form.knows_freestyle
                      ? 'bg-sky-500 border-sky-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  Still Learning
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Live Heart Rate Training Zones (Z1-Z5) */}
        <HrZonesCard
          age={form.age ? Number(form.age) : null}
          maxHr={form.max_hr ? Number(form.max_hr) : null}
          restingHr={form.resting_hr ? Number(form.resting_hr) : null}
        />

        <div className="pt-4 border-t border-slate-800/80">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Weekly Training Targets
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs text-sky-300 mb-1">Swim (km/wk)</label>
              <input
                type="number"
                step="0.5"
                value={form.weekly_swim_km}
                onChange={(e) => setForm({ ...form, weekly_swim_km: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-sky-300 mb-1">Swim Sessions</label>
              <input
                type="number"
                value={form.weekly_swim_sessions}
                onChange={(e) => setForm({ ...form, weekly_swim_sessions: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-amber-300 mb-1">Bike (km/wk)</label>
              <input
                type="number"
                step="5"
                value={form.weekly_bike_km}
                onChange={(e) => setForm({ ...form, weekly_bike_km: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-amber-300 mb-1">Bike Sessions</label>
              <input
                type="number"
                value={form.weekly_bike_sessions}
                onChange={(e) => setForm({ ...form, weekly_bike_sessions: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-emerald-300 mb-1">Run (km/wk)</label>
              <input
                type="number"
                step="1"
                value={form.weekly_run_km}
                onChange={(e) => setForm({ ...form, weekly_run_km: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-emerald-300 mb-1">Run Sessions</label>
              <input
                type="number"
                value={form.weekly_run_sessions}
                onChange={(e) => setForm({ ...form, weekly_run_sessions: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Daily Nutrition &amp; Hydration Targets
            </div>
            <button
              type="button"
              onClick={autoCalcNutrition}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 text-sky-400" /> Auto-calculate from body metrics &amp; hours
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Calories (kcal)</label>
              <input
                type="number"
                step="50"
                value={form.daily_calories_target}
                onChange={(e) => setForm({ ...form, daily_calories_target: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Protein (g)</label>
              <input
                type="number"
                step="5"
                value={form.daily_protein_g}
                onChange={(e) => setForm({ ...form, daily_protein_g: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Carbs (g)</label>
              <input
                type="number"
                step="10"
                value={form.daily_carbs_g}
                onChange={(e) => setForm({ ...form, daily_carbs_g: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Water (L)</label>
              <input
                type="number"
                step="0.1"
                value={form.daily_water_l}
                onChange={(e) => setForm({ ...form, daily_water_l: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {savedToast && (
            <span className="text-xs text-emerald-400 font-semibold inline-flex items-center gap-1">
              <Check className="w-4 h-4" /> Saved!
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Garmin API Sync Readiness Panel */}
      <div className="card-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
              <Watch className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Garmin Connect / Health API Sync</h3>
              <p className="text-xs text-slate-400">
                Database schema &amp; Edge Function webhook ready for automatic Garmin watch sync
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
            API Ready (Phase 2)
          </span>
        </div>

        <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 text-xs space-y-2">
          <div className="text-slate-400 font-semibold">Webhook Endpoint Contract:</div>
          <code className="block text-cyan-300 break-all">
            POST {SUPABASE_URL}/functions/v1/garmin-sync
          </code>
          <p className="text-slate-400 leading-relaxed">
            When you connect Garmin Health API (or Terra / Strava relay), incoming activity webhooks map directly into{' '}
            <code className="text-slate-200">ironman_workouts</code> with{' '}
            <code className="text-slate-200">external_source = &apos;garmin&apos;</code>,{' '}
            <code className="text-slate-200">external_id</code> deduplication, and full{' '}
            <code className="text-slate-200">raw_payload</code> JSON storage.
          </p>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300">
            Test / Import JSON Workout (Garmin Activity Format)
          </label>
          <textarea
            rows={8}
            value={garminJson}
            onChange={(e) => setGarminJson(e.target.value)}
            className="w-full p-3 rounded-2xl bg-slate-950 border border-slate-800 text-cyan-200 font-mono text-xs focus:outline-none focus:border-cyan-400"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {importStatus ? (
              <span
                className={`text-xs font-medium ${
                  importStatus.startsWith('Error') ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {importStatus}
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                Test the ingestion pipeline right now with the sample Garmin payload above.
              </span>
            )}
            <button
              type="button"
              disabled={importing}
              onClick={handleGarminImport}
              className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Upload className="w-4 h-4" /> {importing ? 'Importing...' : 'Import JSON Workout'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
