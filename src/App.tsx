import { useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  Activity,
  Award,
  CheckSquare,
  HeartPulse,
  LayoutDashboard,
  Loader2,
  LogOut,
  RefreshCw,
  Settings,
  User,
  Users,
  Utensils,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { IronmanBadge } from './components/IronmanBadge';
import { buildDemoDataset, DEMO_DANIEL_ID } from './lib/demoData';
import {
  BenchmarkLog,
  BenchmarkType,
  GutLog,
  Meal,
  Profile,
  RecoveryLog,
  SupplementLog,
  TabId,
  Todo,
  TodoCategory,
  ViewMode,
  Workout,
} from './types';
import { SupplementKey } from './components/SupplementTracker';
import { AuthScreen } from './components/AuthScreen';
import { CountdownBanner } from './components/CountdownBanner';
import { OnboardingModal } from './components/OnboardingModal';
import { OverviewTab } from './components/OverviewTab';
import { HeadToHeadTab } from './components/HeadToHeadTab';
import { PageHeader } from './components/PageHeader';
import { WorkoutsTab } from './components/WorkoutsTab';
import { NutritionTab } from './components/NutritionTab';
import { RecoveryTab } from './components/RecoveryTab';
import { TodosTab } from './components/TodosTab';
import { AchievementsTab } from './components/AchievementsTab';
import { SettingsTab } from './components/SettingsTab';

export const PAGE_TITLES: Record<TabId, { title: string; subtitle: string }> = {
  overview: { title: 'Overview', subtitle: 'Race readiness, scores & weekly training status at a glance' },
  workouts: { title: 'Workouts', subtitle: 'Log sessions, weekly volume (km + hours), Costa Navarino climb & HR zones' },
  nutrition: { title: 'Nutrition & Gut Training', subtitle: 'Daily diet plan, supplements, meal log & long-session gut training' },
  recovery: { title: 'Recovery & Health', subtitle: 'Morning check-in, resting HR, weekly weight & training strain' },
  'head-to-head': { title: 'Head-to-Head & Benchmarks', subtitle: 'Weekly & monthly side-by-side comparison and monthly control tests' },
  todos: { title: 'Prep Checklist', subtitle: 'Personal & shared prep tasks for Ironman 70.3 Greece' },
  achievements: { title: 'Achievements & Badges', subtitle: 'Auto-unlocking milestones on the road to race day' },
  settings: { title: 'Goals, HR Zones & Sync', subtitle: 'Profile, body metrics, macros, HR zones, goals & Garmin sync' },
};

const TABS: { id: TabId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'workouts', label: 'Workouts', shortLabel: 'Train', icon: Activity },
  { id: 'nutrition', label: 'Nutrition', shortLabel: 'Diet', icon: Utensils },
  { id: 'recovery', label: 'Recovery', shortLabel: 'Health', icon: HeartPulse },
  { id: 'head-to-head', label: 'Head-to-Head', shortLabel: 'H2H', icon: Users },
  { id: 'todos', label: 'Prep List', shortLabel: 'Prep', icon: CheckSquare },
  { id: 'achievements', label: 'Badges', shortLabel: 'Badges', icon: Award },
  { id: 'settings', label: 'Goals & Sync', shortLabel: 'Goals', icon: Settings },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [supplements, setSupplements] = useState<SupplementLog[]>([]);
  const [recovery, setRecovery] = useState<RecoveryLog[]>([]);
  const [gutLogs, setGutLogs] = useState<GutLog[]>([]);
  const [benchmarks, setBenchmarks] = useState<BenchmarkLog[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const routeId = location.pathname.replace(/^\//, '') as TabId;
  const activeTab: TabId = TABS.some((x) => x.id === routeId) ? routeId : 'overview';
  const setActiveTab = (id: TabId) => navigate(`/${id}`);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.title = `${PAGE_TITLES[activeTab].title} · Ironman 70.3 Greece`;
  }, [activeTab]);
  const [viewMode, setViewMode] = useState<ViewMode>('mine');
  const [workoutModalSignal, setWorkoutModalSignal] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) setDemoMode(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadLiveData = useCallback(async (userId: string, email?: string) => {
    setDataLoading(true);
    try {
      const [pRes, wRes, mRes, tRes, sRes, rRes, gRes, bRes] = await Promise.all([
        supabase.from('ironman_profiles').select('*').order('created_at', { ascending: true }),
        supabase.from('ironman_workouts').select('*').order('workout_date', { ascending: false }),
        supabase.from('ironman_meals').select('*').order('meal_date', { ascending: false }),
        supabase.from('ironman_todos').select('*').order('created_at', { ascending: true }),
        supabase.from('ironman_supplements').select('*').order('log_date', { ascending: false }),
        supabase.from('ironman_recovery').select('*').order('log_date', { ascending: false }),
        supabase.from('ironman_gut_logs').select('*').order('log_date', { ascending: false }),
        supabase.from('ironman_benchmarks').select('*').order('test_date', { ascending: true }),
      ]);

      let loadedProfiles = (pRes.data || []) as Profile[];
      if (!loadedProfiles.some((p) => p.id === userId)) {
        const fallbackName = email ? email.split('@')[0] : 'Athlete';
        const { data: created } = await supabase
          .from('ironman_profiles')
          .upsert({ id: userId, display_name: fallbackName })
          .select()
          .single();
        if (created) loadedProfiles = [...loadedProfiles, created as Profile];
      }

      setProfiles(loadedProfiles);
      setWorkouts((wRes.data || []) as Workout[]);
      setMeals((mRes.data || []) as Meal[]);
      setTodos((tRes.data || []) as Todo[]);
      setSupplements((sRes.data || []) as SupplementLog[]);
      setRecovery((rRes.data || []) as RecoveryLog[]);
      setGutLogs((gRes.data || []) as GutLog[]);
      setBenchmarks((bRes.data || []) as BenchmarkLog[]);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadLiveData(session.user.id, session.user.email);
    }
  }, [session, loadLiveData]);

  function enterDemoMode() {
    const demo = buildDemoDataset();
    setProfiles(demo.profiles);
    setWorkouts(demo.workouts);
    setMeals(demo.meals);
    setTodos(demo.todos);
    setSupplements(demo.supplements);
    setRecovery(demo.recovery);
    setGutLogs(demo.gutLogs);
    setBenchmarks(demo.benchmarks);
    setDemoMode(true);
    setActiveTab('overview');
    setViewMode('mine');
  }

  async function handleSignOut() {
    if (demoMode) {
      setDemoMode(false);
      return;
    }
    await supabase.auth.signOut();
    setProfiles([]);
    setWorkouts([]);
    setMeals([]);
    setTodos([]);
    setSupplements([]);
    setRecovery([]);
    setGutLogs([]);
    setBenchmarks([]);
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
      </div>
    );
  }

  if (!session && !demoMode) {
    return <AuthScreen onEnterDemo={enterDemoMode} />;
  }

  const currentUserId = demoMode ? DEMO_DANIEL_ID : session!.user.id;
  const myProfile = profiles.find((p) => p.id === currentUserId) || profiles[0];
  const partnerProfile = profiles.find((p) => p.id !== currentUserId) || null;

  if (!myProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-3 text-slate-300 text-sm">
        <Loader2 className="w-5 h-5 text-sky-400 animate-spin" />
        Loading athlete profile...
      </div>
    );
  }

  const activeProfile = viewMode === 'partner' && partnerProfile ? partnerProfile : myProfile;
  const isOwnView = viewMode === 'mine';
  const showOnboarding = !demoMode && !onboardingDismissed && myProfile.onboarding_completed === false;

  // CRUD handlers
  async function handleAddWorkout(w: Omit<Workout, 'id' | 'user_id' | 'created_at'>) {
    if (demoMode) {
      const created: Workout = { ...w, id: `demo-w-${Date.now()}`, user_id: currentUserId };
      setWorkouts((prev) => [created, ...prev]);
      return;
    }
    const { data, error } = await supabase
      .from('ironman_workouts')
      .insert({ ...w, user_id: currentUserId })
      .select()
      .single();
    if (!error && data) {
      setWorkouts((prev) => [data as Workout, ...prev]);
    }
  }

  async function handleDeleteWorkout(id: string) {
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    if (!demoMode) {
      await supabase.from('ironman_workouts').delete().eq('id', id);
    }
  }

  async function handleAddMeal(m: Omit<Meal, 'id' | 'user_id' | 'created_at'>) {
    if (demoMode) {
      const created: Meal = { ...m, id: `demo-m-${Date.now()}`, user_id: currentUserId };
      setMeals((prev) => [created, ...prev]);
      return;
    }
    const { data, error } = await supabase
      .from('ironman_meals')
      .insert({ ...m, user_id: currentUserId })
      .select()
      .single();
    if (!error && data) {
      setMeals((prev) => [data as Meal, ...prev]);
    }
  }

  async function handleDeleteMeal(id: string) {
    setMeals((prev) => prev.filter((m) => m.id !== id));
    if (!demoMode) {
      await supabase.from('ironman_meals').delete().eq('id', id);
    }
  }

  async function handleAddTodo(t: {
    title: string;
    category: TodoCategory;
    due_date: string | null;
    is_shared: boolean;
  }) {
    if (demoMode) {
      const created: Todo = {
        ...t,
        id: `demo-t-${Date.now()}`,
        user_id: currentUserId,
        completed: false,
        completed_at: null,
      };
      setTodos((prev) => [created, ...prev]);
      return;
    }
    const { data, error } = await supabase
      .from('ironman_todos')
      .insert({ ...t, user_id: currentUserId })
      .select()
      .single();
    if (!error && data) {
      setTodos((prev) => [data as Todo, ...prev]);
    }
  }

  async function handleToggleTodo(todo: Todo) {
    const nextCompleted = !todo.completed;
    const completedAt = nextCompleted ? new Date().toISOString() : null;
    setTodos((prev) =>
      prev.map((item) =>
        item.id === todo.id ? { ...item, completed: nextCompleted, completed_at: completedAt } : item,
      ),
    );
    if (!demoMode) {
      await supabase
        .from('ironman_todos')
        .update({ completed: nextCompleted, completed_at: completedAt })
        .eq('id', todo.id);
    }
  }

  async function handleDeleteTodo(id: string) {
    setTodos((prev) => prev.filter((t) => t.id !== id));
    if (!demoMode) {
      await supabase.from('ironman_todos').delete().eq('id', id);
    }
  }

  async function upsertSupplementRow(
    date: string,
    patch: { magnesium?: boolean; creatine?: boolean; diet_adherent?: boolean | null },
  ) {
    const existing = supplements.find((s) => s.user_id === currentUserId && s.log_date === date);
    const next = {
      magnesium: patch.magnesium !== undefined ? patch.magnesium : (existing?.magnesium ?? false),
      creatine: patch.creatine !== undefined ? patch.creatine : (existing?.creatine ?? false),
      diet_adherent:
        patch.diet_adherent !== undefined ? patch.diet_adherent : (existing?.diet_adherent ?? null),
    };
    if (existing) {
      setSupplements((prev) =>
        prev.map((s) => (s.id === existing.id ? { ...s, ...next, updated_at: new Date().toISOString() } : s)),
      );
    } else {
      setSupplements((prev) => [
        { id: `local-s-${Date.now()}`, user_id: currentUserId, log_date: date, ...next },
        ...prev,
      ]);
    }
    if (!demoMode) {
      const { data, error } = await supabase
        .from('ironman_supplements')
        .upsert(
          { user_id: currentUserId, log_date: date, ...next, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,log_date' },
        )
        .select()
        .single();
      if (!error && data) {
        setSupplements((prev) => [
          data as SupplementLog,
          ...prev.filter((s) => !(s.user_id === currentUserId && s.log_date === date)),
        ]);
      } else if (error) {
        loadLiveData(currentUserId, session?.user.email);
      }
    }
  }

  async function handleToggleSupplement(date: string, key: SupplementKey) {
    const existing = supplements.find((s) => s.user_id === currentUserId && s.log_date === date);
    await upsertSupplementRow(date, { [key]: !(existing?.[key] ?? false) });
  }

  async function handleSetDietAdherent(date: string, val: boolean) {
    await upsertSupplementRow(date, { diet_adherent: val });
  }

  async function handleSaveRecovery(entry: {
    log_date: string;
    sleep_hours: number | null;
    energy_score: number | null;
    soreness_score: number | null;
    resting_hr: number | null;
    weight_kg: number | null;
    notes: string | null;
  }) {
    const existing = recovery.find((r) => r.user_id === currentUserId && r.log_date === entry.log_date);
    if (existing) {
      setRecovery((prev) =>
        prev.map((r) => (r.id === existing.id ? { ...r, ...entry, updated_at: new Date().toISOString() } : r)),
      );
    } else {
      setRecovery((prev) => [
        { id: `local-r-${Date.now()}`, user_id: currentUserId, ...entry },
        ...prev,
      ]);
    }
    if (!demoMode) {
      const { data, error } = await supabase
        .from('ironman_recovery')
        .upsert(
          { user_id: currentUserId, ...entry, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,log_date' },
        )
        .select()
        .single();
      if (!error && data) {
        setRecovery((prev) => [
          data as RecoveryLog,
          ...prev.filter((r) => !(r.user_id === currentUserId && r.log_date === entry.log_date)),
        ]);
      }
    }
  }

  async function handleAddGutLog(g: Omit<GutLog, 'id' | 'user_id' | 'created_at'>) {
    if (demoMode) {
      const created: GutLog = { ...g, id: `demo-g-${Date.now()}`, user_id: currentUserId };
      setGutLogs((prev) => [created, ...prev]);
      return;
    }
    const { data, error } = await supabase
      .from('ironman_gut_logs')
      .insert({ ...g, user_id: currentUserId })
      .select()
      .single();
    if (!error && data) {
      setGutLogs((prev) => [data as GutLog, ...prev]);
    }
  }

  async function handleDeleteGutLog(id: string) {
    setGutLogs((prev) => prev.filter((g) => g.id !== id));
    if (!demoMode) {
      await supabase.from('ironman_gut_logs').delete().eq('id', id);
    }
  }

  async function handleAddBenchmark(b: {
    test_date: string;
    benchmark_type: BenchmarkType;
    duration_sec: number;
    notes: string | null;
  }) {
    if (demoMode) {
      const created: BenchmarkLog = { ...b, id: `demo-b-${Date.now()}`, user_id: currentUserId };
      setBenchmarks((prev) => [...prev, created]);
      return;
    }
    const { data, error } = await supabase
      .from('ironman_benchmarks')
      .insert({ ...b, user_id: currentUserId })
      .select()
      .single();
    if (!error && data) {
      setBenchmarks((prev) => [...prev, data as BenchmarkLog]);
    }
  }

  async function handleDeleteBenchmark(id: string) {
    setBenchmarks((prev) => prev.filter((b) => b.id !== id));
    if (!demoMode) {
      await supabase.from('ironman_benchmarks').delete().eq('id', id);
    }
  }

  async function handleUpdateProfile(patch: Partial<Profile>) {
    setProfiles((prev) => prev.map((p) => (p.id === currentUserId ? { ...p, ...patch } : p)));
    if (!demoMode) {
      await supabase.from('ironman_profiles').update(patch).eq('id', currentUserId);
    }
  }

  return (
    <div className="min-h-screen pb-20 md:pb-10">
      {showOnboarding && (
        <OnboardingModal
          profile={myProfile}
          onComplete={handleUpdateProfile}
          onSkip={() => setOnboardingDismissed(true)}
        />
      )}

      {/* Demo Mode Banner */}
      {demoMode && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-center text-xs text-amber-200 flex flex-wrap items-center justify-center gap-3">
          <span>
            Viewing <strong>Demo Mode</strong> with sample data for Daniel &amp; Partner. Changes reset on refresh.
          </span>
          <button
            type="button"
            onClick={() => setDemoMode(false)}
            className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold hover:bg-amber-300 transition cursor-pointer"
          >
            Sign Up for Live Cloud Sync
          </button>
        </div>
      )}

      {/* Top Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#08080A]/85 border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <IronmanBadge className="w-10 h-10 drop-shadow-[0_0_10px_rgba(225,29,46,0.45)]" />
            <div>
              <div className="text-sm sm:text-base font-extrabold tracking-tight text-white leading-none">
                70.3 Greece
              </div>
              <div className="text-[11px] text-slate-400 font-medium">2027 Training HQ</div>
            </div>
          </div>

          {/* Athlete View Switcher */}
          <div className="flex items-center rounded-2xl bg-slate-900/90 p-1 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => {
                setViewMode('mine');
                if (activeTab === 'head-to-head') setActiveTab('overview');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'mine' && activeTab !== 'head-to-head' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{myProfile.display_name}</span>
              <span className="sm:hidden">Me</span>
            </button>
            <button
              type="button"
              disabled={!partnerProfile}
              onClick={() => {
                setViewMode('partner');
                if (activeTab === 'head-to-head') setActiveTab('overview');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer ${
                viewMode === 'partner' && activeTab !== 'head-to-head'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
              title={partnerProfile ? `View ${partnerProfile.display_name}` : 'Partner not signed up yet'}
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {partnerProfile ? partnerProfile.display_name : 'Partner'}
              </span>
              <span className="sm:hidden">Partner</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('head-to-head');
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'head-to-head'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>H2H</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {!demoMode && (
              <button
                type="button"
                onClick={() => loadLiveData(currentUserId, session?.user.email)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition cursor-pointer"
                title="Refresh synced data"
              >
                <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin text-sky-400' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
              title={demoMode ? 'Exit Demo' : 'Sign Out'}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Desktop Nav Tabs */}
        <div className="hidden md:block border-t border-slate-800/60">
          <div className="max-w-6xl mx-auto px-6 flex items-center gap-1 py-2 overflow-x-auto">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <NavLink
                  key={t.id}
                  to={`/${t.id}`}
                  className={({ isActive }) =>
                    `px-3.5 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-sky-500/15 text-sky-300 border border-sky-400/30'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </NavLink>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        <CountdownBanner
          raceDate={myProfile.race_date}
          targetFinishTime={myProfile.target_finish_time}
          onEditRaceDate={() => {
            setViewMode('mine');
            setActiveTab('settings');
          }}
        />

        <PageHeader title={PAGE_TITLES[activeTab].title} subtitle={PAGE_TITLES[activeTab].subtitle} badge={viewMode === 'partner' && partnerProfile && activeTab !== 'head-to-head' && activeTab !== 'settings' ? `Viewing ${partnerProfile.display_name}` : undefined} />

        <Routes>
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={(
          <OverviewTab
            viewMode={viewMode}
            myProfile={myProfile}
            partnerProfile={partnerProfile}
            allWorkouts={workouts}
            allMeals={meals}
            allTodos={todos}
            allSupplements={supplements}
            allRecovery={recovery}
            onQuickAddWorkout={() => {
              setViewMode('mine');
              setActiveTab('workouts');
              setWorkoutModalSignal((n) => n + 1);
            }}
            onQuickAddMeal={() => {
              setViewMode('mine');
              setActiveTab('nutrition');
            }}
          />
        )} />
        <Route path="/workouts" element={(
          <WorkoutsTab
            profile={activeProfile}
            myProfile={myProfile}
            partnerProfile={partnerProfile}
            workouts={workouts.filter((w) => w.user_id === activeProfile.id)}
            benchmarks={benchmarks}
            isOwnView={isOwnView}
            openModalSignal={workoutModalSignal}
            onAddWorkout={handleAddWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onAddBenchmark={handleAddBenchmark}
            onDeleteBenchmark={handleDeleteBenchmark}
            onGoToNutrition={() => setActiveTab('nutrition')}
          />
        )} />
        <Route path="/nutrition" element={(
          <NutritionTab
            profile={activeProfile}
            meals={meals.filter((m) => m.user_id === activeProfile.id)}
            isOwnView={isOwnView}
            supplements={supplements}
            gutLogs={gutLogs.filter((g) => g.user_id === activeProfile.id)}
            onToggleSupplement={handleToggleSupplement}
            onSetDietAdherent={handleSetDietAdherent}
            onAddMeal={handleAddMeal}
            onDeleteMeal={handleDeleteMeal}
            onAddGutLog={handleAddGutLog}
            onDeleteGutLog={handleDeleteGutLog}
          />
        )} />
        <Route path="/recovery" element={(
          <RecoveryTab
            profile={activeProfile}
            logs={recovery.filter((r) => r.user_id === activeProfile.id)}
            workouts={workouts.filter((w) => w.user_id === activeProfile.id)}
            isOwnView={isOwnView}
            onSaveRecovery={handleSaveRecovery}
          />
        )} />
        <Route path="/head-to-head" element={(
          <HeadToHeadTab
            myProfile={myProfile}
            partnerProfile={partnerProfile}
            allWorkouts={workouts}
            allMeals={meals}
            allTodos={todos}
            allBenchmarks={benchmarks}
            onAddBenchmark={handleAddBenchmark}
            onDeleteBenchmark={handleDeleteBenchmark}
          />
        )} />
        <Route path="/todos" element={(
          <TodosTab
            myProfile={myProfile}
            activeProfile={activeProfile}
            todos={todos}
            onAddTodo={handleAddTodo}
            onToggleTodo={handleToggleTodo}
            onDeleteTodo={handleDeleteTodo}
          />
        )} />
        <Route path="/achievements" element={(
          <AchievementsTab
            profile={activeProfile}
            workouts={workouts.filter((w) => w.user_id === activeProfile.id)}
            meals={meals.filter((m) => m.user_id === activeProfile.id)}
            todos={todos}
          />
        )} />
        <Route path="/settings" element={(
          <SettingsTab
            profile={myProfile}
            onUpdateProfile={handleUpdateProfile}
            onImportGarminWorkout={handleAddWorkout}
          />
        )} />
        <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B0B0D]/95 backdrop-blur-md border-t border-slate-800 px-1 py-1.5 grid grid-cols-8">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <NavLink
              key={t.id}
              to={`/${t.id}`}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1 rounded-xl text-[9px] font-semibold transition cursor-pointer ${
                  isActive ? 'text-sky-400 bg-sky-500/10' : 'text-slate-400'
                }`
              }
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{t.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
