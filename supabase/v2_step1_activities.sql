-- V2, korak 1: kategorije i aktivnosti umjesto samo voća + prijenos starih unosa
-- Pokreni JEDNOM u Supabase → SQL Editor → New query → Run.
-- Stare tablice (fruits, eatings) ostaju netaknute kao sigurnosna kopija.

-- ===== TABLICE =====
create table categories (
  id    bigint generated always as identity primary key,
  name  text not null unique,
  emoji text not null,
  sort  int  not null default 0             -- redoslijed na ekranu
);

create table activities (
  id          bigint generated always as identity primary key,
  category_id bigint not null references categories(id),
  name        text not null unique,
  emoji       text not null,
  points      int  not null check (points > 0),
  active      boolean not null default true  -- false = skrivena, a stari unosi ostaju
);

-- Svaki redak = jedna odrađena aktivnost (događaj)
create table entries (
  id          bigint generated always as identity primary key,
  person_id   bigint not null references people(id),
  activity_id bigint not null references activities(id),
  created_at  timestamptz not null default now()
);

create index entries_created_at_idx on entries (created_at);

-- ===== PRAVA PRISTUPA =====
grant select on categories, activities to anon;
grant select, insert, delete on entries to anon;

alter table categories enable row level security;
alter table activities enable row level security;
alter table entries    enable row level security;

create policy "svi citaju kategorije" on categories for select to anon using (true);
create policy "svi citaju aktivnosti" on activities for select to anon using (true);
create policy "svi citaju unose"      on entries    for select to anon using (true);
create policy "svi dodaju unose"      on entries    for insert to anon with check (true);
create policy "brisanje svjezih unosa" on entries
  for delete to anon
  using (created_at > now() - interval '10 minutes');

-- Uživo osvježavanje
alter publication supabase_realtime add table entries;

-- ===== POČETNI PODACI =====
insert into categories (name, emoji, sort) values
  ('Voće',     '🍎', 1),
  ('Trening',  '🏋️', 2),
  ('Učenje',   '📚', 3),
  ('Zdravlje', '💧', 4);

-- (select id from categories where name = ...) = id kategorije po imenu
insert into activities (category_id, name, emoji, points)
select c.id, a.name, a.emoji, a.points
from (values
  ('Voće', 'Jabuka', '🍎', 1), ('Voće', 'Banana', '🍌', 1),
  ('Voće', 'Naranča', '🍊', 1), ('Voće', 'Kruška', '🍐', 1),
  ('Voće', 'Grožđe', '🍇', 2), ('Voće', 'Jagode', '🍓', 2),
  ('Voće', 'Kivi', '🥝', 2), ('Voće', 'Breskva', '🍑', 2),
  ('Voće', 'Trešnje', '🍒', 2), ('Voće', 'Borovnice', '🫐', 3),
  ('Voće', 'Ananas', '🍍', 3), ('Voće', 'Mango', '🥭', 3),
  ('Voće', 'Nar', '🔴', 3),

  ('Trening', 'Trening 30 min', '🏋️', 5),
  ('Trening', '10.000 koraka', '🚶', 3),
  ('Trening', 'Trčanje 5 km', '🏃', 6),
  ('Trening', 'Istezanje / joga 15 min', '🧘', 2),

  ('Učenje', 'Učenje 1 sat', '📚', 4),
  ('Učenje', 'Predavanje / vježbe', '🎓', 2),
  ('Učenje', 'Predan labos / zadaća', '✅', 5),

  ('Zdravlje', '2 L vode', '💧', 2),
  ('Zdravlje', 'Obrok s povrćem', '🥦', 2),
  ('Zdravlje', '8 h sna', '😴', 3),
  ('Zdravlje', 'Dan bez slatkiša', '🙅', 3)
) as a(category, name, emoji, points)
join categories c on c.name = a.category;

-- ===== PRIJENOS STARIH UNOSA =====
-- Voće se spoji po imenu; vrijeme unosa ostaje isto
insert into entries (person_id, activity_id, created_at)
select e.person_id, a.id, e.created_at
from eatings e
join fruits f on f.id = e.fruit_id
join activities a on a.name = f.name
order by e.created_at;
