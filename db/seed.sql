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
  ('gram', 'चना', 'Gram', 'quintal')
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
      then (now() at time zone 'Asia/Kolkata')::date
      else (now() at time zone 'Asia/Kolkata')::date - 1
    end as price_date,
    case
      when (now() at time zone 'Asia/Kolkata')::time >= time '09:40'
      then ((now() at time zone 'Asia/Kolkata')::date + time '09:40') at time zone 'Asia/Kolkata'
      else (((now() at time zone 'Asia/Kolkata')::date - 1) + time '09:40') at time zone 'Asia/Kolkata'
    end as fetched_at
)
insert into prices (mandi_id, crop_id, price_date, modal_price_rs, min_price_rs, max_price_rs, source, is_demo, fetched_at)
select
  v.mandi_id,
  v.crop_id,
  b.price_date,
  v.modal_price_rs,
  v.modal_price_rs - 120,
  v.modal_price_rs + 110,
  'demo',
  true,
  b.fetched_at
from bulletin b
cross join (values
  ('sanwer', 'soy', 4720), ('indore', 'soy', 4810), ('dewas', 'soy', 4838), ('ujjain', 'soy', 4870), ('mandsaur', 'soy', 5010),
  ('sanwer', 'wheat', 2560), ('indore', 'wheat', 2635), ('dewas', 'wheat', 2690), ('ujjain', 'wheat', 2660), ('mandsaur', 'wheat', 2740),
  ('sanwer', 'gram', 5740), ('indore', 'gram', 5855), ('dewas', 'gram', 5810), ('ujjain', 'gram', 5875), ('mandsaur', 'gram', 5970)
) as v(mandi_id, crop_id, modal_price_rs)
on conflict (mandi_id, crop_id, price_date, source) do update set
  modal_price_rs = excluded.modal_price_rs,
  min_price_rs = excluded.min_price_rs,
  max_price_rs = excluded.max_price_rs,
  is_demo = excluded.is_demo,
  fetched_at = excluded.fetched_at;
