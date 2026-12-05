import { useState, type FormEvent } from 'react';
import { CalendarCheck, Check, Hand, Play, Sparkles } from 'lucide-react';
import { backend, startInstantDemo } from '../lib';
import { ProgressRing, RingsMark } from './ui';

const FEATURES = [
  { Icon: Hand, title: 'One tap to log', text: 'Water, sleep and movement, with Undo if you slip.' },
  { Icon: CalendarCheck, title: 'Streaks that forgive', text: 'Two rest days a week never break your streak.' },
  { Icon: Sparkles, title: 'An AI coach', text: 'A friendly story about your week, with one small next step.' },
];

/** A tiny live preview of the Today screen for the landing hero. */
function HeroPreview() {
  const rows = [
    { name: 'Water', value: 6, target: 8, unit: 'glasses', color: 'var(--color-water)' },
    { name: 'Sleep', value: 7.5, target: 8, unit: 'hours', color: 'var(--color-sleep)' },
    { name: 'Move', value: 30, target: 30, unit: 'min', color: 'var(--color-exercise)' },
  ];
  return (
    <div className="animate-fade-up relative mx-auto w-full max-w-xs rotate-[-2deg] rounded-[2rem] bg-white p-4 shadow-xl ring-1 ring-slate-200/70 dark:bg-night-card dark:ring-slate-700" aria-hidden="true" style={{ animationDelay: '120ms' }}>
      <p className="px-1 text-xs text-slate-500">Good morning, Alex</p>
      <p className="px-1 pb-2 font-display text-sm font-bold">2 glasses of water to go.</p>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-3 rounded-2xl bg-mist p-2 dark:bg-night">
            <ProgressRing value={r.value} target={r.target} color={r.color} size={40} stroke={6}>
              {r.value >= r.target ? <Check size={18} strokeWidth={3} style={{ color: r.color }} /> : <span className="text-[10px] font-bold">{Math.round((r.value / r.target) * 100)}%</span>}
            </ProgressRing>
            <span className="flex-1 text-sm"><span className="font-semibold">{r.name}</span> <span className="text-slate-500">{r.value}/{r.target} {r.unit}</span></span>
            <span className="grid size-8 place-items-center rounded-full text-lg font-bold leading-none text-white" style={{ background: r.color }}>+</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AuthScreen() {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  async function tryDemo() {
    setStarting(true); setError(null);
    try { await startInstantDemo(); } catch (e) { setError((e as Error).message); setStarting(false); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (password.length < 6) { setError('Use at least 6 characters for your password.'); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { needsConfirmation } = await backend.signUp(email, password);
        if (needsConfirmation) setNotice('Check your email for a link to finish signing up.');
      } else {
        await backend.signIn(email, password);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-md items-center gap-16 px-6 py-10 lg:max-w-5xl lg:grid-cols-[1fr_1fr] lg:items-start lg:px-10 lg:py-16">
     <div className="flex flex-col gap-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <RingsMark size={40} />
          <p className="font-display text-xl font-extrabold tracking-tight">healthily <span className="font-semibold text-slate-500 dark:text-slate-400">health</span></p>
        </div>
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight">Small daily habits, <span className="bg-linear-to-r from-water via-sleep to-exercise bg-clip-text text-transparent">closed in one tap.</span></h1>
        <p className="text-lg text-slate-600 dark:text-slate-400">Set goals for water, sleep and movement, log them in a second, and get a kind weekly story from your AI coach.</p>
      </div>

      <div className="lg:hidden"><HeroPreview /></div>

      <div className="space-y-2">
        <button className="btn-primary animate-glow w-full text-lg" onClick={tryDemo} disabled={starting}>
          <Play size={20} aria-hidden="true" /> {starting ? 'Setting up your demo…' : 'Try it now, no sign-up'}
        </button>
        <p className="text-center text-xs text-slate-500">Opens a sample account with two weeks of data. Nothing is saved to our servers.</p>
      </div>

      <ul className="grid gap-3">
        {FEATURES.map(({ Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong dark:bg-brand/20 dark:text-brand-light"><Icon size={20} aria-hidden="true" /></span>
            <span><span className="block font-semibold">{title}</span><span className="text-sm text-slate-600 dark:text-slate-400">{text}</span></span>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-3 text-sm text-slate-500" aria-hidden="true">
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />{mode === 'signup' ? 'Or create your account' : 'Sign in to your account'}<span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
      </div>

      <form onSubmit={submit} className="space-y-3" noValidate aria-label={mode === 'signup' ? 'Create your account' : 'Sign in'}>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Email</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Password</span>
          <input
            className="input" type="password" required minLength={6}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password} onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300" role="alert">{error}</p>}
        {notice && <p className="rounded-2xl bg-brand-soft p-3 text-sm text-brand-strong dark:bg-brand/20 dark:text-brand-light" role="status">{notice}</p>}
        <button className="btn-secondary w-full" disabled={busy || !email}>
          {busy ? 'One moment…' : mode === 'signup' ? 'Create my account' : 'Sign in'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        {mode === 'signup' ? 'Already have an account?' : 'New here?'}{' '}
        <button className="min-h-11 font-semibold text-brand-strong underline-offset-2 hover:underline dark:text-brand-light" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(null); }}>
          {mode === 'signup' ? 'Sign in' : 'Create an account'}
        </button>
      </p>

      {backend.mode === 'local' && (
        <p className="rounded-2xl bg-amber-50 p-3 text-center text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          Demo mode: accounts and data stay in this browser only.
        </p>
      )}
      <p className="text-center text-xs text-slate-500">Not medical advice. Tips come from public sources like the CDC and NIH.</p>
     </div>
     <div className="relative hidden lg:sticky lg:top-28 lg:block lg:self-start lg:pt-16">
       <div className="absolute inset-0 -z-10 m-auto size-96 rounded-full bg-linear-to-br from-water/25 via-sleep/20 to-exercise/25 blur-3xl" aria-hidden="true" />
       <div className="origin-center scale-125"><HeroPreview /></div>
     </div>
    </main>
  );
}
