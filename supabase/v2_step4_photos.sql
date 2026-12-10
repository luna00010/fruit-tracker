-- V2, korak 4: slika kao dokaz + osporavanje
-- Pokreni JEDNOM u Supabase → SQL Editor → New query → Run.

-- ===== SLIKE UZ UNOSE =====
-- photo_path = ime datoteke u spremištu "photos" (null = bez slike)
alter table entries add column photo_path text;

-- Pravilo "bez slike = pola bodova" vrijedi samo za NOVE unose:
-- postojeći redovi dobiju false, a svi novi true
alter table entries add column photo_rule boolean not null default false;
alter table entries alter column photo_rule set default true;

-- ===== SPREMIŠTE ZA SLIKE (Supabase Storage) =====
-- Javno za čitanje (slika se otvara preko linka), najviše 5 MB, samo JPEG
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg']);

create policy "svi dodaju slike" on storage.objects
  for insert to anon
  with check (bucket_id = 'photos');

-- ===== OSPORAVANJA (👎) =====
create table disputes (
  id         bigint generated always as identity primary key,
  entry_id   bigint not null references entries(id) on delete cascade,  -- obriše se s unosom
  person_id  bigint not null references people(id),
  created_at timestamptz not null default now(),
  unique (entry_id, person_id)          -- svatko može osporiti isti unos samo jednom
);

grant select, insert, delete on disputes to anon;
alter table disputes enable row level security;

create policy "svi citaju osporavanja"  on disputes for select to anon using (true);
create policy "svi osporavaju"          on disputes for insert to anon with check (true);
create policy "svi povlace osporavanje" on disputes for delete to anon using (true);

alter publication supabase_realtime add table disputes;
