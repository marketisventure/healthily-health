import { useEffect, useRef, useState } from 'react';
import { CalendarHeart, Lightbulb, RefreshCw, Sparkles } from 'lucide-react';
import { backend } from '../lib';
import type { Summary } from '../lib/types';

const CARDS = [
  { key: 'headline', title: 'Your week', Icon: Sparkles, cls: 'bg-ink' },
  { key: 'best_day', title: 'Best day', Icon: CalendarHeart, cls: 'bg-sleep-ink' },
  { key: 'next_step', title: 'Try this next week', Icon: Lightbulb, cls: 'bg-exercise-ink' },
] as const;

export default function CoachTab({ summary, hasLogs, onGenerated, onSeen, onLoadDemo }: {
  summary: Summary | null; hasLogs: boolean; onGenerated: (s: Summary) => void; onSeen: () => void; onLoadDemo: () => Promise<void>;
}) {
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => { onSeen(); }, [summary?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function generate() {
    setBusy(true); setError(null);
    try {
      const s = await backend.generateSummary();
      onGenerated(s);
      setActive(0);
      scroller.current?.scrollTo({ left: 0 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const go = (i: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4 pt-2">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Your coach</h1>
        <p className="text-slate-600 dark:text-slate-400">A short, friendly story about your last 7 days, with one small thing to try.</p>
      </div>

      {busy ? (
        <div className="card flex min-h-64 flex-col items-center justify-center gap-3 text-center" role="status" aria-live="polite">
          <Sparkles className="animate-pulse text-brand" size={32} aria-hidden="true" />
          <p className="font-semibold">Your coach is reading your week…</p>
        </div>
      ) : summary ? (
        <section aria-label="Weekly Story" className="space-y-3">
          <div
            ref={scroller}
            className="snap-cards no-scrollbar -mx-5 flex overflow-x-auto"
            onScroll={(e) => { const el = e.currentTarget; setActive(Math.round(el.scrollLeft / el.clientWidth)); }}
          >
            {CARDS.map(({ key, title, Icon, cls }, i) => (
              <article key={key} className="w-full shrink-0 px-5" aria-roledescription="slide" aria-label={`${i + 1} of 3: ${title}`}>
                <div className={`animate-fade-up flex min-h-64 flex-col gap-4 rounded-3xl p-6 text-white shadow-md ${cls}`} style={{ animationDelay: `${i * 90}ms` }}>
                  <div className="flex items-center gap-2 text-sm font-semibold text-white/90"><Icon size={18} aria-hidden="true" />{title}</div>
                  <p className="text-xl font-semibold leading-snug">{summary.content[key]}</p>
                  <p className="mt-auto text-xs text-white/75">{i + 1} / 3</p>
                </div>
              </article>
            ))}
          </div>
          <div className="flex justify-center gap-2">
            {CARDS.map((c, i) => (
              <button key={c.key} onClick={() => go(i)} className="grid size-8 place-items-center" aria-label={`Show card ${i + 1}: ${c.title}`} aria-current={active === i}>
                <span className={`block h-2 rounded-full transition-all ${active === i ? 'w-6 bg-ink dark:bg-white' : 'w-2 bg-slate-300 dark:bg-slate-600'}`} />
              </button>
            ))}
          </div>
          <p className="text-center text-xs text-slate-500">
            Written {new Date(summary.created_at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
          </p>
        </section>
      ) : (
        <div className="card flex min-h-56 flex-col items-center justify-center gap-2 text-center">
          <Sparkles className="text-brand" size={32} aria-hidden="true" />
          <p className="font-semibold">No story yet</p>
          <p className="max-w-xs text-sm text-slate-500">{hasLogs ? 'Tap the button below and your coach will sum up your week.' : 'Log a few habits first, or load a sample week to see your coach in action.'}</p>
          {!hasLogs && (
            <button className="btn-secondary mt-2" disabled={loadingDemo} onClick={async () => { setLoadingDemo(true); await onLoadDemo(); setLoadingDemo(false); }}>
              {loadingDemo ? 'Loading…' : 'Load a sample week'}
            </button>
          )}
        </div>
      )}

      {error && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300" role="alert">{error}</p>}

      <button className="btn-primary w-full" onClick={generate} disabled={busy}>
        {summary ? <><RefreshCw size={18} aria-hidden="true" /> Refresh my Weekly Story</> : <><Sparkles size={18} aria-hidden="true" /> Generate my Weekly Story</>}
      </button>
      <p className="text-center text-xs text-slate-500">Up to 3 stories a day. Not medical advice: for health concerns, talk to a professional.</p>
    </div>
  );
}
