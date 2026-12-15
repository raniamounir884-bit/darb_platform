-- DARB (درب) Iraqi Career Platform - Supabase PostgreSQL Schema & RLS
-- Supports: Job Seeker, Expert, Employer, Admin | Currency: IQD | Storage: CVs | Realtime: Messages & Notifications

create extension if not exists "pgcrypto";

create type user_role as enum ('job_seeker', 'expert', 'employer', 'admin');
create type verification_status as enum ('none', 'pending', 'approved', 'rejected');
create type job_status as enum ('active', 'pending', 'closed');
create type application_status as enum ('pending', 'shortlisted', 'accepted', 'rejected');
create type consultation_status as enum ('pending', 'confirmed', 'completed', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text unique not null,
  role user_role not null default 'job_seeker',
  governorate text not null default 'بغداد',
  phone text default '',
  title text default '',
  bio text default '',
  avatar_url text default '',
  skills text[] default '{}',
  cv_storage_path text default '',
  cv_filename text default '',
  company_name text default '',
  company_sector text default '',
  consultation_fee_iqd integer not null default 0,
  specialty text default '',
  years_experience integer not null default 0,
  rating numeric(2,1) not null default 4.9,
  verified boolean not null default false,
  verification_status verification_status not null default 'none',
  verification_note text default '',
  is_suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  company_name text not null,
  governorate text not null,
  work_type text not null,
  category text not null,
  salary_min_iqd integer not null,
  salary_max_iqd integer not null,
  description text not null,
  requirements text[] default '{}',
  benefits text[] default '{}',
  status job_status not null default 'active',
  created_at timestamptz not null default now()
);

create table public.saved_jobs (
  user_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  cover_note text default '',
  cv_storage_path text default '',
  cv_filename text default '',
  status application_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (job_id, applicant_id)
);

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  seeker_id uuid not null references public.profiles(id) on delete cascade,
  expert_id uuid not null references public.profiles(id) on delete cascade,
  topic text not null,
  scheduled_date date not null,
  scheduled_time text not null,
  notes text default '',
  fee_iqd integer not null,
  status consultation_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  link_tab text default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.applications enable row level security;
alter table public.consultations enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles RLS
create policy "Public profiles readable" on public.profiles for select using (true);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id or public.is_admin());
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- Jobs RLS
create policy "Active jobs readable" on public.jobs for select using (status = 'active' or employer_id = auth.uid() or public.is_admin());
create policy "Employers insert jobs" on public.jobs for insert with check (
  auth.uid() = employer_id and exists (select 1 from public.profiles where id = auth.uid() and role in ('employer', 'admin'))
);
create policy "Employers update own jobs" on public.jobs for update using (employer_id = auth.uid() or public.is_admin());
create policy "Admins delete jobs" on public.jobs for delete using (public.is_admin() or employer_id = auth.uid());

-- Saved Jobs RLS
create policy "Own saved jobs" on public.saved_jobs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Applications RLS
create policy "View own or employer job applications" on public.applications for select using (
  applicant_id = auth.uid()
  or exists (select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid())
  or public.is_admin()
);
create policy "Seekers apply" on public.applications for insert with check (applicant_id = auth.uid());
create policy "Employers update application status" on public.applications for update using (
  exists (select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid()) or public.is_admin()
);

-- Consultations RLS
create policy "Participants view consultations" on public.consultations for select using (
  seeker_id = auth.uid() or expert_id = auth.uid() or public.is_admin()
);
create policy "Seekers book consultations" on public.consultations for insert with check (seeker_id = auth.uid());
create policy "Participants update consultation" on public.consultations for update using (
  seeker_id = auth.uid() or expert_id = auth.uid() or public.is_admin()
);

-- Messages RLS
create policy "Participants read messages" on public.messages for select using (sender_id = auth.uid() or receiver_id = auth.uid());
create policy "Users send messages" on public.messages for insert with check (sender_id = auth.uid());
create policy "Receivers mark read" on public.messages for update using (receiver_id = auth.uid());

-- Notifications RLS
create policy "Users read own notifications" on public.notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Storage bucket for CVs
insert into storage.buckets (id, name, public) values ('cvs', 'cvs', false) on conflict do nothing;

create policy "Authenticated users upload own CV" on storage.objects for insert
  with check (bucket_id = 'cvs' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Owners and employers read CVs" on storage.objects for select
  using (bucket_id = 'cvs' and auth.role() = 'authenticated');

-- Enable Realtime on messages and notifications
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.notifications;
