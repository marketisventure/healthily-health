import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Spinner({ label }: { label: string }) {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-slate-500">
        <div className="size-10 animate-pulse rounded-full bg-blue-200 dark:bg-blue-900" />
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
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity={0.15} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: 'stroke-dashoffset 400ms ease-out' }}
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
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none bg-transparent p-0 backdrop:bg-slate-900/40 sm:m-auto sm:max-w-md"
      aria-label={title}
    >
      <div className="animate-rise mx-auto max-h-[90dvh] max-w-md overflow-y-auto rounded-t-3xl bg-slate-50 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-slate-900 sm:rounded-3xl dark:bg-slate-950 dark:text-slate-100">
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
        <div key={toast.id} className="animate-rise pointer-events-auto flex min-h-12 items-center gap-4 rounded-2xl bg-slate-900 py-2 pl-5 pr-2 text-sm font-medium text-white shadow-lg dark:bg-white dark:text-slate-900">
          <span>{toast.text}</span>
          {toast.onUndo && (
            <button
              onClick={() => { toast.onUndo?.(); onDone(); }}
              className="min-h-10 rounded-xl px-3 font-bold text-blue-300 hover:bg-white/10 dark:text-blue-600"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
