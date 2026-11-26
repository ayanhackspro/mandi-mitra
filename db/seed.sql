-- Idempotent Malwa demo seed for Neon Postgres (is_demo = true)

insert into mandis (id, name_hi, name_en, district, weekly_off) values
  ('sanwer', 'सांवेर', 'Sanwer', 'Indore', 0),
  ('indore', 'इंदौर', 'Indore', 'Indore', 0),
  ('dewas', 'देवास', 'Dewas', 'Dewas', 0),
  ('ujjain', 'उज्जैन', 'Ujjain', 'Ujjain', 0),
  ('mandsaur', 'मंदसौर', 'Mandsaur', 'Mandsaur', 0)
on conflict (id) do update set
  name_hi = excluded.name_hi,
  name_en = excluded.name_en,
  district = excluded.district,
  weekly_off = excluded.weekly_off;

insert into crops (id, name_hi, name_en, unit) values
  ('soy', 'सोयाबीन', 'Soybean', 'quintal'),
  ('wheat', 'गेहूँ', 'Wheat', 'quintal'),
  ('maize', 'मक्का', 'Maize', 'quintal')
on conflict (id) do update set
  name_hi = excluded.name_hi,
  name_en = excluded.name_en,
  unit = excluded.unit;

insert into villages (id, name_hi, name_en, district) values
  ('sanwer', 'सांवेर', 'Sanwer', 'Indore'),
  ('kshipra', 'क्षिप्रा', 'Kshipra', 'Indore'),
  ('hatod', 'हातोद', 'Hatod', 'Indore'),
  ('ghattiya', 'घट्टिया', 'Ghattiya', 'Ujjain'),
  ('hatpipliya', 'हाटपीपल्या', 'Hatpipliya', 'Dewas')
on conflict (id) do update set
  name_hi = excluded.name_hi,
  name_en = excluded.name_en,
  district = excluded.district;

insert into distances (village_id, mandi_id, road_km) values
  ('sanwer', 'sanwer', 6), ('sanwer', 'indore', 32), ('sanwer', 'ujjain', 36), ('sanwer', 'dewas', 40), ('sanwer', 'mandsaur', 165),
  ('kshipra', 'sanwer', 20), ('kshipra', 'indore', 26), ('kshipra', 'ujjain', 38), ('kshipra', 'dewas', 18), ('kshipra', 'mandsaur', 176),
  ('hatod', 'sanwer', 24), ('hatod', 'indore', 20), ('hatod', 'ujjain', 48), ('hatod', 'dewas', 56), ('hatod', 'mandsaur', 172),
  ('ghattiya', 'sanwer', 52), ('ghattiya', 'indore', 72), ('ghattiya', 'ujjain', 18), ('ghattiya', 'dewas', 54), ('ghattiya', 'mandsaur', 138),
  ('hatpipliya', 'sanwer', 62), ('hatpipliya', 'indore', 52), ('hatpipliya', 'ujjain', 68), ('hatpipliya', 'dewas', 28), ('hatpipliya', 'mandsaur', 204)
on conflict (village_id, mandi_id) do update set
  road_km = excluded.road_km;

insert into vehicles (id, name_hi, name_en, capacity_qtl, base_cost_rs, per_km_rs, round_trip) values
  ('trolley', 'ट्रॉली', 'Trolley', 30, 400, 13, true),
  ('pickup', 'पिकअप', 'Pickup', 15, 300, 12, true),
  ('truck', 'ट्रक', 'Truck', 100, 1200, 24, true)
on conflict (id) do update set
  name_hi = excluded.name_hi,
  name_en = excluded.name_en,
  capacity_qtl = excluded.capacity_qtl,
  base_cost_rs = excluded.base_cost_rs,
  per_km_rs = excluded.per_km_rs,
  round_trip = excluded.round_trip;

insert into deductions (id, name_hi, name_en, mode, value, enabled) values
  ('hamali', 'हमाली', 'Hamali', 'per_qtl', 12, false),
  ('tulai', 'तुलाई', 'Tulai', 'per_qtl', 5, false),
  ('commission', 'आढ़त', 'Commission', 'percent', 2, false)
on conflict (id) do update set
  name_hi = excluded.name_hi,
  name_en = excluded.name_en,
  mode = excluded.mode,
  value = excluded.value,
  enabled = excluded.enabled;

with bulletin as (
  select
    case
      when (now() at time zone 'Asia/Kolkata')::time >= time '09:40'
      then ((now() at time zone 'Asia/Kolkata')::date + time '09:40') at time zone 'Asia/Kolkata'
      else (((now() at time zone 'Asia/Kolkata')::date - 1) + time '09:40') at time zone 'Asia/Kolkata'
    end as base_fetched_at
),
days as (
  select generate_series(0, 29) as days_ago
),
base_prices as (
  select * from (values
    ('sanwer', 0, 'soy', 4720), ('indore', 1, 'soy', 4810), ('dewas', 2, 'soy', 4838), ('ujjain', 3, 'soy', 4870), ('mandsaur', 4, 'soy', 5010),
    ('sanwer', 0, 'wheat', 2560), ('indore', 1, 'wheat', 2635), ('dewas', 2, 'wheat', 2690), ('ujjain', 3, 'wheat', 2660), ('mandsaur', 4, 'wheat', 2740),
    ('sanwer', 0, 'maize', 2660), ('indore', 1, 'maize', 2741), ('dewas', 2, 'maize', 2700), ('ujjain', 3, 'maize', 2715), ('mandsaur', 4, 'maize', 2890)
  ) as v(mandi_id, mandi_idx, crop_id, base_rs)
),
calc as (
  select
    bp.mandi_id,
    bp.crop_id,
    ((b.base_fetched_at - (d.days_ago * interval '1 day')) at time zone 'Asia/Kolkata')::date as price_date,
    b.base_fetched_at - (d.days_ago * interval '1 day') as fetched_at,
    greatest(500, bp.base_rs + case
      when d.days_ago = 0 then 0
      when bp.crop_id = 'soy' then -(d.days_ago * 10) + (((d.days_ago * 7 + bp.mandi_idx * 3) % 5) - 2) * 5
      when bp.crop_id = 'wheat' then (((d.days_ago * 7 + bp.mandi_idx * 3) % 5) - 2) * 5
      else (least(d.days_ago, 14) * 12) + (((d.days_ago * 7 + bp.mandi_idx * 3) % 5) - 2) * 6
    end) as modal_price_rs
  from bulletin b
  cross join days d
  cross join base_prices bp
)
insert into prices (mandi_id, crop_id, price_date, modal_price_rs, min_price_rs, max_price_rs, source, is_demo, fetched_at)
select
  mandi_id,
  crop_id,
  price_date,
  modal_price_rs,
  modal_price_rs - 120,
  modal_price_rs + 110,
  'demo',
  true,
  fetched_at
from calc
on conflict (mandi_id, crop_id, price_date, source) do update set
  modal_price_rs = excluded.modal_price_rs,
  min_price_rs = excluded.min_price_rs,
  max_price_rs = excluded.max_price_rs,
  is_demo = excluded.is_demo,
  fetched_at = excluded.fetched_at;
