import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Spinner({ label }: { label: string }) {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-slate-500">
        <div className="size-10 animate-pulse rounded-full bg-brand-soft dark:bg-brand/30" />
        <span>{label}…</span>
      </div>
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800 ${className}`} aria-hidden="true" />;
}

export function ProgressRing({ value, target, color, size = 76, stroke = 9, children }: {
  value: number; target: number; color: string; size?: number; stroke?: number; children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(value / target, 1));
  // Start empty and sweep to the real value on first paint, so rings "fill up" when a screen opens.
  const [shown, setShown] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setShown(p)); return () => cancelAnimationFrame(id); }, [p]);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity={0.15} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - shown)} style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/** Bottom sheet dialog: closes on Escape, backdrop tap or the close button. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none bg-transparent p-0 backdrop:bg-ink/40 sm:m-auto sm:max-w-md"
      aria-label={title}
    >
      <div className="animate-rise mx-auto max-h-[90dvh] max-w-md overflow-y-auto rounded-t-3xl bg-mist p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-slate-900 sm:rounded-3xl dark:bg-night dark:text-slate-100">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-800" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export interface ToastData { id: number; text: string; onUndo?: () => void }

export function Toast({ toast, onDone }: { toast: ToastData | null; onDone: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 5000);
    return () => clearTimeout(t);
  }, [toast, onDone]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center px-4" aria-live="polite">
      {toast && (
        <div key={toast.id} className="animate-rise pointer-events-auto flex min-h-12 items-center gap-4 rounded-2xl bg-ink py-2 pl-5 pr-2 text-sm font-medium text-white shadow-lg dark:bg-white dark:text-slate-900">
          <span>{toast.text}</span>
          {toast.onUndo && (
            <button
              onClick={() => { toast.onUndo?.(); onDone(); }}
              className="min-h-10 rounded-xl px-3 font-bold text-brand-light hover:bg-white/10 dark:text-brand-strong"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Brand mark: three nested rings for water, sleep and exercise. */
export function RingsMark({ size = 32, label = 'Healthily Health' }: { size?: number; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" role="img" aria-label={label}>
      <circle cx="36" cy="36" r="30" fill="none" stroke="var(--color-water)" strokeWidth="7" strokeLinecap="round" strokeDasharray="150 189" transform="rotate(-90 36 36)" />
      <circle cx="36" cy="36" r="20" fill="none" stroke="var(--color-sleep)" strokeWidth="7" strokeLinecap="round" strokeDasharray="98 126" transform="rotate(-90 36 36)" />
      <circle cx="36" cy="36" r="10" fill="none" stroke="var(--color-exercise)" strokeWidth="7" strokeLinecap="round" strokeDasharray="46 63" transform="rotate(-90 36 36)" />
    </svg>
  );
}

/** Header logo: mark plus lowercase wordmark. */
export function Logo() {
  return (
    <p className="flex items-center gap-2">
      <RingsMark size={30} label="" />
      <span className="font-display text-lg font-extrabold tracking-tight">healthily <span className="font-semibold text-slate-500 dark:text-slate-400">health</span></span>
    </p>
  );
}

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A short buzz on phones that support it. Skipped for people who prefer reduced motion. */
export function buzz(pattern: number | number[] = 30) {
  if (!reducedMotion()) navigator.vibrate?.(pattern);
}

const CONFETTI_COLORS = ['var(--color-water)', 'var(--color-sleep)', 'var(--color-exercise)', 'var(--color-brand)', '#FFC145'];

/** A burst of confetti pieces. Renders nothing for people who prefer reduced motion. */
export function Confetti({ count = 18, spread = 70, full = false }: { count?: number; spread?: number; full?: boolean }) {
  const pieces = useMemo(() => Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = spread * (0.6 + Math.random() * 0.6);
    return {
      x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - (full ? 0 : 10),
      r: Math.random() * 540 - 270, delay: Math.random() * 80,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], round: i % 3 === 0,
    };
  }), [count, spread, full]);
  if (reducedMotion()) return null;
  return (
    <div className={`pointer-events-none ${full ? 'fixed inset-0 z-40' : 'absolute inset-0'} grid place-items-center overflow-visible`} aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece absolute"
          style={{
            background: p.color, borderRadius: p.round ? '999px' : '2px',
            width: full ? 10 : 7, height: full ? (p.round ? 10 : 14) : (p.round ? 7 : 10),
            animationDelay: `${p.delay}ms`,
            ['--x' as string]: `${p.x}px`, ['--y' as string]: `${p.y}px`, ['--r' as string]: `${p.r}deg`,
          }}
        />
      ))}
    </div>
  );
}
