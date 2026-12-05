import { useState, type FormEvent } from 'react';
import { backend } from '../lib';
import { RingsMark } from './ui';

export default function AuthScreen() {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-6 py-10">
      <div className="space-y-3">
        <RingsMark size={64} />
        <h1 className="text-4xl font-extrabold tracking-tight">healthily <span className="font-semibold text-slate-500 dark:text-slate-400">health</span></h1>
        <p className="text-lg text-slate-600 dark:text-slate-400">Log water, sleep and exercise in one tap. Get a friendly story about your week.</p>
      </div>

      <form onSubmit={submit} className="space-y-3" noValidate>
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
        <button className="btn-primary w-full" disabled={busy || !email}>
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
    </main>
  );
}
