-- Run once in Supabase -> SQL Editor.

-- Who may use the app. A signed-up account sees nothing until it is listed here.
create table app_users (user_id uuid primary key references auth.users on delete cascade);
alter table app_users enable row level security;
create policy "see own access" on app_users for select to authenticated using (user_id = auth.uid());

create table duty_imports (
  id uuid primary key,
  file_name text not null,
  city text not null,
  row_count int not null default 0,
  created_at timestamptz not null default now()
);

create table pharmacies (
  id uuid primary key,
  city text not null,
  area text not null default 'Other',
  name text not null,
  name_ar text not null default '',
  address text not null default '',
  phones text[] not null default '{}',
  aliases text[] not null default '{}',
  notes text not null default '',
  match_status text not null default 'unchecked' check (match_status in ('unchecked','matched','review','not_found')),
  external_id text not null default '',
  external_name text not null default '',
  import_id uuid,
  updated_at timestamptz not null default now()
);
create index on pharmacies (city, area);
create index on pharmacies using gin (phones);

create table shifts (
  id uuid primary key,
  pharmacy_id uuid not null references pharmacies on delete cascade,
  import_id uuid not null references duty_imports on delete cascade,
  week_start date not null,
  week_end date not null check (week_end >= week_start),
  shift text not null check (shift in ('DAY','EXTENDED','FULL','NIGHT')),
  unique (pharmacy_id, week_start, week_end, shift)
);
create index on shifts (week_start, week_end);

alter table duty_imports enable row level security;
alter table pharmacies enable row level security;
alter table shifts enable row level security;

create policy "team" on duty_imports for all to authenticated
  using (exists (select 1 from app_users where user_id = auth.uid()))
  with check (exists (select 1 from app_users where user_id = auth.uid()));
create policy "team" on pharmacies for all to authenticated
  using (exists (select 1 from app_users where user_id = auth.uid()))
  with check (exists (select 1 from app_users where user_id = auth.uid()));
create policy "team" on shifts for all to authenticated
  using (exists (select 1 from app_users where user_id = auth.uid()))
  with check (exists (select 1 from app_users where user_id = auth.uid()));

-- One file is saved completely or not at all.
create function apply_import(import_row jsonb, pharmacy_rows jsonb, shift_rows jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  insert into duty_imports select * from jsonb_populate_record(null::duty_imports, import_row);

  insert into pharmacies (id, city, area, name, name_ar, address, phones, aliases, notes, match_status, external_id, external_name, import_id)
  select id, city, area, name, name_ar, address, phones, aliases, notes, match_status, external_id, external_name, import_id
  from jsonb_populate_recordset(null::pharmacies, pharmacy_rows)
  on conflict (id) do update set
    address = excluded.address, name_ar = excluded.name_ar, phones = excluded.phones,
    aliases = excluded.aliases, updated_at = now();

  insert into shifts select * from jsonb_populate_recordset(null::shifts, shift_rows)
  on conflict (pharmacy_id, week_start, week_end, shift) do nothing;
end $$;

create function delete_import(target uuid)
returns void language plpgsql security invoker set search_path = public as $$
begin
  delete from duty_imports where id = target;  -- its shifts go with it
  delete from pharmacies p
  where p.import_id = target and p.match_status <> 'matched'
    and not exists (select 1 from shifts s where s.pharmacy_id = p.id);
end $$;
