// Supabase Edge Function: weekly-summary
// Reads the signed-in user's last 7 days, sends ONLY totals and targets to OpenAI,
// checks the answer against guardrails, saves it to `summaries` and returns it.
// Secrets: OPENAI_API_KEY (required), OPENAI_MODEL (optional).
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const MAX_PER_DAY = 3;
const MODEL = Deno.env.get('OPENAI_MODEL') ?? 'gpt-5-mini';

const SYSTEM_PROMPT = `You are a warm, encouraging habit coach. Given 7 days of water, sleep and exercise totals vs daily targets, reply as JSON {"headline": string, "best_day": string, "next_step": string}.
headline: one sentence about the week.
best_day: the best day and why, using real numbers from the data.
next_step: one small, specific experiment for next week.
Each field is at most 40 words; together 80 to 120 words. Be kind, never shame missed days, use only numbers given.
Never diagnose or mention diseases, conditions, medication, supplements, dosing or diets. If there is no data, encourage a first log.
days_tracked says how many of the 7 days have any log, and first_tracked_day says when logging began. Days before first_tracked_day are before the person started: never count them as missed, and never write "0 of 7" or "0 of 21". If days_tracked is under 3, celebrate a good start instead of judging the week.`;

// Words that must never appear in a summary (no medical claims).
const BANNED = /\b(diagnos\w*|disease|disorder|insomnia|apnea|diabet\w*|depress\w*|anxiety|medicat\w*|medicine|pill|dose|dosage|supplement\w*|melatonin|caffeine pill|diet|calorie\w*|prescri\w*|symptom\w*)\b/i;

const PROFESSIONAL_NOTE =
  'You logged under 4 hours of sleep every night this week. If that keeps happening, it may help to talk to a doctor or another health professional.';

type Story = { headline: string; best_day: string; next_step: string };

function isDate(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
}
function addDays(s: string, n: number) {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function weekStart(s: string) {
  const d = new Date(`${s}T00:00:00Z`);
  return addDays(s, -((d.getUTCDay() + 6) % 7));
}
const dayName = (s: string) => new Date(`${s}T00:00:00Z`).toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' });

function validStory(x: unknown): x is Story {
  if (!x || typeof x !== 'object') return false;
  const s = x as Record<string, unknown>;
  return ['headline', 'best_day', 'next_step'].every((k) => typeof s[k] === 'string' && (s[k] as string).trim().length > 0 && (s[k] as string).length < 400)
    && !BANNED.test(`${s.headline} ${s.best_day} ${s.next_step}`);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const auth = req.headers.get('Authorization');
  if (!auth) return json({ error: 'Please sign in again.' }, 401);

  // Verify the user's session token here (works with both legacy and new Supabase API keys).
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const jwt = auth.replace(/^Bearer\s+/i, '');
  const { data: { user } } = await admin.auth.getUser(jwt);
  if (!user) return json({ error: 'Please sign in again.' }, 401);

  let body: { today?: unknown } = {};
  try { body = await req.json(); } catch { /* use defaults */ }
  const todayISO = isDate(body.today) ? body.today : new Date().toISOString().slice(0, 10);
  const days = Array.from({ length: 7 }, (_, i) => addDays(todayISO, i - 6));

  // Rate limit: at most 3 on-demand stories per day.
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await admin.from('summaries').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', since);
  if ((count ?? 0) >= MAX_PER_DAY) {
    return json({ error: 'You’ve had 3 stories today. Your coach will be ready again tomorrow.' }, 429);
  }

  const [{ data: goals }, { data: logs }] = await Promise.all([
    admin.from('goals').select('id, habit_type, unit, target_value').eq('user_id', user.id),
    admin.from('habit_logs').select('goal_id, value, logged_for').eq('user_id', user.id).gte('logged_for', days[0]).lte('logged_for', todayISO),
  ]);

  const habits = (goals ?? []).map((g) => {
    const totals = days.map((d) =>
      (logs ?? []).filter((l) => l.goal_id === g.id && l.logged_for === d).reduce((s, l) => s + Number(l.value), 0),
    );
    return { habit: g.habit_type as string, unit: g.unit as string, daily_target: Number(g.target_value), daily_totals: totals.map((v) => Math.round(v * 10) / 10) };
  });
  // Only numbers and weekday names leave Supabase: no names, no emails.
  const loggedIdx = days.map((_, i) => habits.some((h) => h.daily_totals[i] > 0));
  const firstIdx = loggedIdx.indexOf(true);
  const daysTracked = loggedIdx.filter(Boolean).length;
  const payload = { days: days.map(dayName), habits, days_tracked: daysTracked, first_tracked_day: firstIdx >= 0 ? dayName(days[firstIdx]) : null };

  let story: Story | null = null;
  let model = MODEL;
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (apiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: MODEL,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: JSON.stringify(payload) },
          ],
        }),
      });
      if (res.ok) {
        const out = await res.json();
        const parsed = JSON.parse(out.choices?.[0]?.message?.content ?? '{}');
        if (validStory(parsed)) story = parsed;
        else console.warn('Story failed guardrails; using fallback');
      } else {
        console.error('OpenAI error', res.status, await res.text());
      }
    } catch (e) {
      console.error('OpenAI call failed', e);
    }
  } else {
    console.warn('OPENAI_API_KEY is not set; using fallback story');
  }

  if (!story) {
    // Kind, accurate fallback so the Coach tab never shows an error to the user.
    model = 'fallback-rules';
    const met = habits.map((h) => ({ ...h, met: h.daily_totals.filter((v) => v >= h.daily_target).length }));
    const any = habits.some((h) => h.daily_totals.some((v) => v > 0));
    const best = met.reduce((a, b) => (b.met > a.met ? b : a), met[0]);
    const weakest = met.reduce((a, b) => (b.met < a.met ? b : a), met[0]);
    const tips: Record<string, string> = {
      water: 'Try a glass of water before your first coffee each morning this week.',
      sleep: 'Try a "screens down" alarm 30 minutes before bed on three nights this week.',
      exercise: 'Try a 10-minute walk right after lunch on three days this week.',
    };
    const activeDays = firstIdx >= 0 ? 7 - firstIdx : 7;
    const s = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
    story = any && best
      ? {
          headline: daysTracked < 3
            ? `A great start: ${s(daysTracked, 'day')} tracked so far. Every log fills your rings a little more.`
            : best.met === 0
              ? `You logged on ${daysTracked} of the last ${activeDays} days. Showing up is the hardest part.`
              : `You met your ${best.habit} goal on ${s(best.met, 'day')} out of ${activeDays}. Nice work showing up.`,
          best_day: best.met > 0
            ? `Your most consistent habit was ${best.habit}, at ${s(best.met, 'day')} on target.`
            : `You’ve tracked ${s(daysTracked, 'day')} so far. Keep logging and your best day will show up here.`,
          next_step: tips[weakest?.habit ?? 'water'],
        }
      : {
          headline: 'Your story starts with a single log.',
          best_day: 'No logs yet this week, and that is completely fine.',
          next_step: 'Tap "+" on Water on the Today tab once today. One glass is a great start.',
        };
  }

  // Guardrail: suggest a professional after 7 nights under 4 hours.
  const sleep = habits.find((h) => h.habit === 'sleep');
  if (sleep && sleep.daily_totals.every((v) => v > 0 && v < 4)) story.next_step = `${story.next_step} ${PROFESSIONAL_NOTE}`;

  const { data: saved, error } = await admin
    .from('summaries')
    .insert({ user_id: user.id, week_start: weekStart(todayISO), content: story, model })
    .select()
    .single();
  if (error) return json({ error: 'Couldn’t save your story. Please try again.' }, 500);
  return json(saved);
});
