create table public.pods (
  id text primary key,
  name text not null,
  lead text
);

create table public.employees (
  id text primary key,
  name text not null,
  pod text references public.pods(id) on delete set null,
  preferred_weekly_off text,
  weekly_offs_per_week integer not null default 1
);

create table public.brands (
  id text primary key,
  name text not null
);

create table public.processes (
  id text primary key,
  name text not null,
  brand text not null references public.brands(id) on delete cascade
);

create table public.assignments (
  id text primary key,
  employee text not null references public.employees(id) on delete cascade,
  brand text not null references public.brands(id) on delete cascade,
  process text not null references public.processes(id) on delete cascade
);

create table public.coverage_rules (
  id text primary key,
  brand text not null references public.brands(id) on delete cascade,
  process text not null references public.processes(id) on delete cascade,
  calendar_type text not null,
  min_staff integer not null default 1,
  weekday_overrides jsonb not null default '{}'::jsonb
);

create table public.holidays (
  id text primary key,
  date date not null,
  name text not null
);

create table public.leaves (
  id text primary key,
  employee text not null references public.employees(id) on delete cascade,
  date date not null,
  status text not null
);

create table public.comp_offs (
  id text primary key,
  employee text not null references public.employees(id) on delete cascade,
  date date not null
);

create table public.roster_entries (
  id text primary key,
  employee text not null references public.employees(id) on delete cascade,
  date date not null,
  status text not null,
  constraint roster_entries_employee_date_unique unique (employee, date)
);

create index holidays_date_idx on public.holidays (date);
create index leaves_date_idx on public.leaves (date);
create index leaves_employee_idx on public.leaves (employee);
create index comp_offs_date_idx on public.comp_offs (date);
create index comp_offs_employee_idx on public.comp_offs (employee);
create index roster_entries_date_idx on public.roster_entries (date);
create index roster_entries_employee_idx on public.roster_entries (employee);
create index assignments_employee_idx on public.assignments (employee);
create index assignments_brand_idx on public.assignments (brand);
create index assignments_process_idx on public.assignments (process);
create index coverage_rules_brand_idx on public.coverage_rules (brand);
create index coverage_rules_process_idx on public.coverage_rules (process);

alter table public.pods enable row level security;
alter table public.employees enable row level security;
alter table public.brands enable row level security;
alter table public.processes enable row level security;
alter table public.assignments enable row level security;
alter table public.coverage_rules enable row level security;
alter table public.holidays enable row level security;
alter table public.leaves enable row level security;
alter table public.comp_offs enable row level security;
alter table public.roster_entries enable row level security;

-- Temporary demo access; authentication will replace these policies later.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'pods',
    'employees',
    'brands',
    'processes',
    'assignments',
    'coverage_rules',
    'holidays',
    'leaves',
    'comp_offs',
    'roster_entries'
  ] loop
    execute format(
      'create policy %I on public.%I for select to anon using (true)',
      table_name || '_anon_select',
      table_name
    );
    execute format(
      'create policy %I on public.%I for insert to anon with check (true)',
      table_name || '_anon_insert',
      table_name
    );
    execute format(
      'create policy %I on public.%I for update to anon using (true) with check (true)',
      table_name || '_anon_update',
      table_name
    );
    execute format(
      'create policy %I on public.%I for delete to anon using (true)',
      table_name || '_anon_delete',
      table_name
    );
  end loop;
end
$$;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.pods,
  public.employees,
  public.brands,
  public.processes,
  public.assignments,
  public.coverage_rules,
  public.holidays,
  public.leaves,
  public.comp_offs,
  public.roster_entries
to anon, authenticated;
