import { useState } from 'react';
import { Flame, Waves, Bike, Footprints, Play, ShieldCheck, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { IronmanBadge } from './IronmanBadge';

interface AuthScreenProps {
  onEnterDemo: () => void;
}

export function AuthScreen({ onEnterDemo }: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() || email.split('@')[0] },
          },
        });
        if (signUpErr) throw signUpErr;
        if (!data.session) {
          setInfo('Account created! You can sign in now.');
          setMode('signin');
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Hero Panel */}
        <div className="card-glass rounded-3xl p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

          <div>
            <div className="mb-5"><IronmanBadge className="w-16 h-16 drop-shadow-[0_0_18px_rgba(225,29,46,0.5)]" /></div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/25 text-sky-300 text-xs font-semibold tracking-wide uppercase mb-5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Road to Greece • Oct 2027
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Ironman 70.3
              <span className="block bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                Greece 2027 HQ
              </span>
            </h1>
            <p className="mt-4 text-slate-300 text-sm leading-relaxed">
              Shared triathlon command center for two athletes. Track weekly Swim, Bike, and Run targets, log daily nutrition, crush your Greece prep checklist, and go head-to-head on daily &amp; weekly readiness scores.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-sky-500/10 border border-sky-500/20 p-3 text-center">
                <Waves className="w-4 h-4 text-sky-400 mx-auto mb-1" />
                <div className="text-base font-bold text-white">1.9 km</div>
                <div className="text-[11px] text-sky-300/80">Aegean Swim</div>
              </div>
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-3 text-center">
                <Bike className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                <div className="text-base font-bold text-white">90 km</div>
                <div className="text-[11px] text-amber-300/80">Bike Leg</div>
              </div>
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-center">
                <Footprints className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                <div className="text-base font-bold text-white">21.1 km</div>
                <div className="text-[11px] text-emerald-300/80">Half Marathon</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onEnterDemo}
              className="w-full py-3 px-4 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-600/50 text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Play className="w-4 h-4 text-amber-400 fill-amber-400" />
              Try Demo Mode (Daniel &amp; Partner)
            </button>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="card-glass rounded-3xl p-7 sm:p-9 flex flex-col justify-center">
          <div className="flex rounded-2xl bg-slate-900/90 p-1 border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition cursor-pointer ${
                mode === 'signin'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition cursor-pointer ${
                mode === 'signup'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Athlete Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Daniel"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-400"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-400"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                {error}
              </div>
            )}
            {info && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-white font-bold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'signin' ? 'Sign In to Dashboard' : 'Create Athlete Account'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Instant sign-up with live cloud sync via Supabase. Both you and your training partner can create accounts and track each other head-to-head.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
