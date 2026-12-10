-- Fruit tracker: tablice, pravila pristupa i početni podaci (V1)
-- Pokreni JEDNOM u Supabase → SQL Editor → New query → Run.

-- ===== TABLICE =====
create table people (
  id    bigint generated always as identity primary key,  -- automatski 1, 2, 3...
  name  text not null unique,
  emoji text not null
);

create table fruits (
  id     bigint generated always as identity primary key,
  name   text not null unique,
  emoji  text not null,
  points int  not null default 1 check (points > 0)       -- za V2
);

-- Svaki redak = jedan pojedeni komad voća (događaj)
create table eatings (
  id         bigint generated always as identity primary key,
  person_id  bigint not null references people(id),        -- mora postojati u people
  fruit_id   bigint not null references fruits(id),
  created_at timestamptz not null default now()            -- baza sama upiše vrijeme
);

create index eatings_created_at_idx on eatings (created_at);  -- brže tjedne ljestvice (V2)

-- ===== PRAVA PRISTUPA =====
-- "anon" = stranica s publishable ključem (bez prijave)
grant select on people, fruits to anon;
grant select, insert on eatings to anon;

-- RLS: bez pravila (policy) nitko ne vidi ništa
alter table people  enable row level security;
alter table fruits  enable row level security;
alter table eatings enable row level security;

create policy "svi citaju osobe"  on people  for select to anon using (true);
create policy "svi citaju voce"   on fruits  for select to anon using (true);
create policy "svi citaju unose"  on eatings for select to anon using (true);
create policy "svi dodaju unose"  on eatings for insert to anon with check (true);
-- Nema update/delete: unos se ne može mijenjati ni brisati (poništavanje dolazi u koraku 7)

-- ===== POČETNI PODACI =====
insert into people (name, emoji) values
  ('Luna', '🦦'),
  ('Veca', '🕊️'),
  ('Robi', '🐙');

insert into fruits (name, emoji) values
  ('Jabuka', '🍎'), ('Banana', '🍌'), ('Naranča', '🍊'), ('Kruška', '🍐'),
  ('Grožđe', '🍇'), ('Jagode', '🍓'), ('Kivi', '🥝'), ('Breskva', '🍑'),
  ('Trešnje', '🍒'), ('Borovnice', '🫐'), ('Ananas', '🍍'), ('Mango', '🥭');
