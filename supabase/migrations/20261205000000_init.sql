-- Healthily Health: tables, row-level security and the sign-up trigger.
-- Every table has RLS on, so each user can only read and write their own rows.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_type text not null check (habit_type in ('water', 'sleep', 'exercise')),
  label text not null,
  target_value numeric not null check (target_value > 0),
  unit text not null,
  quick_add numeric not null check (quick_add > 0),
  created_at timestamptz not null default now()
);
create index goals_user_idx on public.goals (user_id);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  value numeric not null check (value > 0 and value <= 1440),
  logged_for date not null default current_date,
  created_at timestamptz not null default now()
);
create index habit_logs_user_date_idx on public.habit_logs (user_id, logged_for);

create table public.summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  content jsonb not null,
  model text,
  created_at timestamptz not null default now()
);
create index summaries_user_idx on public.summaries (user_id, created_at desc);

alter table public.profiles   enable row level security;
alter table public.goals      enable row level security;
alter table public.habit_logs enable row level security;
alter table public.summaries  enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own goals" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own logs" on public.habit_logs
  for all using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.goals g where g.id = goal_id and g.user_id = auth.uid())
  );
-- Summaries are written by the Edge Function; users can read and clear their own.
create policy "read own summaries" on public.summaries
  for select using (auth.uid() = user_id);
create policy "delete own summaries" on public.summaries
  for delete using (auth.uid() = user_id);

-- Create a profile row for every new user.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
