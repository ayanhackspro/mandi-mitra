# 04. Data Model

```sql
create table mandis (
  id text primary key,              -- 'ujjain'
  name_hi text not null, name_en text not null,
  district text, state text default 'MP',
  lat numeric, lng numeric,
  weekly_off smallint               -- 0=Sun..6=Sat, nullable; verify per mandi
);

create table crops (
  id text primary key,              -- 'soy','wheat','gram'
  name_hi text not null, name_en text not null,
  unit text default 'quintal'
);

create table prices (
  id bigserial primary key,
  mandi_id text references mandis(id),
  crop_id text references crops(id),
  price_date date not null,
  modal_price_rs integer not null,  -- Rs per quintal
  min_price_rs integer, max_price_rs integer,
  arrivals_qtl numeric,
  source text not null,             -- 'agmarknet'|'data.gov.in'|'demo'
  is_demo boolean default false,
  fetched_at timestamptz default now(),
  unique (mandi_id, crop_id, price_date, source)
);
create index on prices (crop_id, price_date desc);

create table villages (
  id uuid primary key default gen_random_uuid(),
  name text, district text, lat numeric, lng numeric
);

create table distances (
  village_id uuid references villages(id),
  mandi_id text references mandis(id),
  road_km numeric not null,
  primary key (village_id, mandi_id)
);

create table vehicles (
  id text primary key,              -- 'trolley','pickup','truck'
  capacity_qtl numeric not null,
  base_cost_rs integer not null,    -- loading, driver, fixed
  per_km_rs numeric not null,
  round_trip boolean default true
);

create table deductions (
  id text primary key,              -- 'hamali','tulai','commission'
  mode text check (mode in ('per_qtl','percent')),
  value numeric not null,
  enabled boolean default false     -- off by default, confirm local rules
);

create table users (
  id uuid primary key default gen_random_uuid(),
  phone text unique,                -- optional, for alerts
  village_id uuid references villages(id),
  vehicle_id text references vehicles(id),
  language text default 'hi',
  created_at timestamptz default now()
);

create table alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  crop_id text references crops(id),
  mandi_id text references mandis(id),
  target_price_rs integer not null,
  direction text check (direction in ('at_or_above','at_or_below')) default 'at_or_above',
  active boolean default true,
  triggered_at timestamptz
);

create table slips (                -- optional history of shared estimates
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  crop_id text, mandi_id text, qty_qtl numeric,
  net_per_qtl_rs integer, total_rs integer,
  created_at timestamptz default now()
);
```

Notes: prices are integer rupees per quintal. Keep `source` and `is_demo` on every row so the UI can label data honestly.
