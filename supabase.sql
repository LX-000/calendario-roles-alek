create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date not null check (date between date '2027-01-01' and date '2027-12-31'),
  time time not null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists appointments_date_time_idx
  on public.appointments (date, time);

alter table public.appointments enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.appointments to anon;
grant select, insert, update, delete on table public.appointments to authenticated;

drop policy if exists "Appointments are public" on public.appointments;
create policy "Appointments are public"
  on public.appointments
  for select
  using (true);

drop policy if exists "Authenticated users can insert appointments" on public.appointments;
create policy "Authenticated users can insert appointments"
  on public.appointments
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update appointments" on public.appointments;
create policy "Authenticated users can update appointments"
  on public.appointments
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated users can delete appointments" on public.appointments;
create policy "Authenticated users can delete appointments"
  on public.appointments
  for delete
  to authenticated
  using (true);
