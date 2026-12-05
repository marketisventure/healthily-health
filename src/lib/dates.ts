/** Local-time date helpers. All dates are YYYY-MM-DD strings in the user's own time zone. */

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(): string {
  return toISODate(new Date());
}

export function addDays(s: string, n: number): string {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Monday of the week containing s */
export function weekStart(s: string): string {
  const d = parseISODate(s);
  const offset = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
  d.setDate(d.getDate() - offset);
  return toISODate(d);
}

/** Last n days ending at end (inclusive), oldest first */
export function lastNDays(n: number, end: string = today()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}

export function shortDay(s: string): string {
  return parseISODate(s).toLocaleDateString(undefined, { weekday: 'short' });
}

export function longDate(s: string): string {
  return parseISODate(s).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

export function relativeDay(s: string, ref: string = today()): string {
  if (s === ref) return 'Today';
  if (s === addDays(ref, -1)) return 'Yesterday';
  return parseISODate(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
