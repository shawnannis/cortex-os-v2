-- ============================================================
-- CORTEX OS — Supabase Schema
-- Run this in the Supabase SQL editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  avatar_url text,
  timezone text,
  created_at timestamptz default now()
);

alter table profiles enable row level security;
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- ============================================================
-- PROJECTS
-- ============================================================
create table if not exists projects (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  description text,
  status text not null default 'active' check (status in ('active','paused','completed','archived','idea')),
  priority text not null default 'medium' check (priority in ('critical','high','medium','low')),
  color text not null default '#4de048',
  tags text[] default '{}',
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  due_date date,
  last_touched_at timestamptz default now(),
  created_at timestamptz default now()
);

alter table projects enable row level security;
create policy "Users can manage own projects" on projects for all using (auth.uid() = user_id);

-- ============================================================
-- TASKS
-- ============================================================
create table if not exists tasks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  project_id uuid references projects on delete set null,
  title text not null,
  notes text,
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  priority text not null default 'medium' check (priority in ('critical','high','medium','low')),
  category text not null default 'dev' check (category in ('dev','design','research','chore','admin','personal','other')),
  is_today boolean not null default true,
  due_date date,
  due_time time,
  completed_at timestamptz,
  recurrence text check (recurrence in ('daily','weekly','monthly')),
  sort_order integer not null default 0,
  estimated_minutes integer,
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  time_spent_minutes integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz default now()
);

alter table tasks enable row level security;
create policy "Users can manage own tasks" on tasks for all using (auth.uid() = user_id);

create index tasks_user_today on tasks (user_id, is_today, deleted_at);
create index tasks_project on tasks (project_id, deleted_at);

-- ============================================================
-- IDEAS
-- ============================================================
create table if not exists ideas (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  content text,
  status text not null default 'raw' check (status in ('raw','developing','promoted','shelved')),
  tags text[] default '{}',
  linked_project_id uuid references projects on delete set null,
  sort_order integer default 0,
  deleted_at timestamptz,
  created_at timestamptz default now()
);

alter table ideas enable row level security;
create policy "Users can manage own ideas" on ideas for all using (auth.uid() = user_id);

-- ============================================================
-- DAILY LOGS
-- ============================================================
create table if not exists daily_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  log_date date not null,
  focus_score integer check (focus_score between 1 and 10),
  notes text,
  wins text[] default '{}',
  blockers text[] default '{}',
  created_at timestamptz default now(),
  unique (user_id, log_date)
);

alter table daily_logs enable row level security;
create policy "Users can manage own logs" on daily_logs for all using (auth.uid() = user_id);

-- ============================================================
-- MOMENTUM CHECKINS
-- ============================================================
create table if not exists momentum_checkins (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  checkin_date date not null,
  tasks_completed integer not null default 0,
  created_at timestamptz default now(),
  unique (user_id, checkin_date)
);

alter table momentum_checkins enable row level security;
create policy "Users can manage own checkins" on momentum_checkins for all using (auth.uid() = user_id);

-- ============================================================
-- HANDLE NEW USER TRIGGER
-- CRITICAL: Must include SET search_path = public, auth;
-- ============================================================
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end;
$$ language plpgsql security definer
set search_path = public, auth;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
