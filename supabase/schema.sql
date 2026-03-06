11-- ============================================================
-- Fitness Tracker Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Daily Metrics (BMR + active calories per day)
create table if not exists public.daily_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null default current_date,
  bmr integer not null,               -- Basal Metabolic Rate
  active_calories integer not null default 0,  -- Exercise/activity burn
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, date)
);

alter table public.daily_metrics enable row level security;

create policy "Users can manage own daily metrics"
  on public.daily_metrics for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Foods (per-user food library)
create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  calories_per_100g numeric(8,2),   -- calories per 100g
  serving_size numeric(8,2) default 100,  -- default serving in grams
  serving_unit text default 'g',
  created_at timestamptz default now(),
  unique(user_id, name)
);

alter table public.foods enable row level security;

create policy "Users can manage own foods"
  on public.foods for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Food Entries (daily food intake log)
create table if not exists public.food_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null default current_date,
  food_id uuid not null references public.foods(id) on delete restrict,
  food_name text not null,            -- snapshot at time of entry
  quantity numeric(8,2) not null,     -- quantity in serving_unit
  calories numeric(8,2) not null,     -- calculated calories
  meal_type text default 'other',     -- breakfast/lunch/dinner/snack/other
  created_at timestamptz default now()
);

alter table public.food_entries enable row level security;

create policy "Users can manage own food entries"
  on public.food_entries for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Weight Logs (daily weight tracking)
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null default current_date,
  weight numeric(6,2) not null,
  unit text not null default 'kg',    -- kg or lbs
  notes text,
  created_at timestamptz default now(),
  unique(user_id, date)
);

alter table public.weight_logs enable row level security;

create policy "Users can manage own weight logs"
  on public.weight_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- Helpful view: daily summary
-- ============================================================
create or replace view public.daily_summary as
select
  dm.user_id,
  dm.date,
  dm.bmr,
  dm.active_calories,
  dm.bmr + dm.active_calories as tdee,
  coalesce(fe_agg.total_calories_in, 0) as calories_in,
  coalesce(fe_agg.total_calories_in, 0) - (dm.bmr + dm.active_calories) as net_surplus
from public.daily_metrics dm
left join (
  select user_id, date, sum(calories) as total_calories_in
  from public.food_entries
  group by user_id, date
) fe_agg on fe_agg.user_id = dm.user_id and fe_agg.date = dm.date;

