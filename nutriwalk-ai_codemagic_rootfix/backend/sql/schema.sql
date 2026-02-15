create table if not exists meal_photos (
  photo_id text primary key,
  user_id text not null,
  storage_path text not null,
  content_type text not null default 'image/jpeg',
  created_at timestamptz not null default now()
);

create table if not exists meal_ai_runs (
  run_id bigserial primary key,
  photo_id text not null references meal_photos(photo_id) on delete cascade,
  user_id text not null,
  provider text not null,
  confidence numeric not null,
  raw_response jsonb,
  latency_ms int,
  created_at timestamptz not null default now()
);

create table if not exists meal_ai_items (
  item_id bigserial primary key,
  run_id bigint not null references meal_ai_runs(run_id) on delete cascade,
  label text not null,
  confidence numeric not null,
  portion_json jsonb,
  nutrition_json jsonb,
  normalized_food_id text,
  created_at timestamptz not null default now()
);
