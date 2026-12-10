-- V2, korak 3: oblik titule po osobi + nove aktivnosti
-- Pokreni JEDNOM u Supabase → SQL Editor → New query → Run.

-- Rod za titule: 'f' = Gospodarica, 'm' = Gospodar
alter table people
  add column gender char(1) not null default 'f' check (gender in ('m', 'f'));

update people set gender = 'm' where name = 'Robi';

-- Nove aktivnosti u kategoriji Učenje
insert into activities (category_id, name, emoji, points)
select c.id, a.name, a.emoji, a.points
from (values
  ('Čitanje 30 min',   '📖', 3),
  ('Odslušan podcast', '🎧', 2)
) as a(name, emoji, points)
join categories c on c.name = 'Učenje';
