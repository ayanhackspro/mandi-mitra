-- Mandi Mitra Postgres / Supabase schema (docs/04_data_model.md)

create table if not exists mandis (
  id text primary key,
  name_hi text not null,
  name_en text not null,
  district text,
  state text default 'MP',
  lat numeric,
  lng numeric,
  weekly_off smallint
);

create table if not exists crops (
  id text primary key,
  name_hi text not null,
  name_en text not null,
  unit text default 'quintal'
);

create table if not exists prices (
  id bigserial primary key,
  mandi_id text references mandis(id),
  crop_id text references crops(id),
  price_date date not null,
  modal_price_rs integer not null,
  min_price_rs integer,
  max_price_rs integer,
  arrivals_qtl numeric,
  source text not null,
  is_demo boolean default false,
  fetched_at timestamptz default now(),
  unique (mandi_id, crop_id, price_date, source)
);
create index if not exists prices_crop_date_idx on prices (crop_id, price_date desc);

create table if not exists villages (
  id text primary key,
  name_hi text not null,
  name_en text not null,
  district text,
  lat numeric,
  lng numeric
);

create table if not exists distances (
  village_id text references villages(id),
  mandi_id text references mandis(id),
  road_km numeric not null,
  primary key (village_id, mandi_id)
);

create table if not exists vehicles (
  id text primary key,
  name_hi text not null,
  name_en text not null,
  capacity_qtl numeric not null,
  base_cost_rs integer not null,
  per_km_rs numeric not null,
  round_trip boolean default true
);

create table if not exists deductions (
  id text primary key,
  name_hi text not null,
  name_en text not null,
  mode text check (mode in ('per_qtl', 'percent')),
  value numeric not null,
  enabled boolean default false
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  phone text unique,
  village_id text references villages(id),
  vehicle_id text references vehicles(id),
  language text default 'hi',
  created_at timestamptz default now()
);

create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  crop_id text references crops(id),
  mandi_id text references mandis(id),
  target_price_rs integer not null,
  direction text check (direction in ('at_or_above', 'at_or_below')) default 'at_or_above',
  active boolean default true,
  triggered_at timestamptz
);

create table if not exists slips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  crop_id text,
  mandi_id text,
  qty_qtl numeric,
  net_per_qtl_rs integer,
  total_rs integer,
  created_at timestamptz default now()
);
