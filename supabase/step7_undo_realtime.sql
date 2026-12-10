-- Fruit tracker, korak 7: poništavanje unosa + uživo osvježavanje
-- Pokreni JEDNOM u Supabase → SQL Editor → New query → Run.

-- Poništi: smije se obrisati samo unos mlađi od 10 minuta
-- (dovoljno za krivi klik, a stare unose nitko ne može brisati)
grant delete on eatings to anon;

create policy "brisanje svjezih unosa" on eatings
  for delete to anon
  using (created_at > now() - interval '10 minutes');

-- Realtime: baza javlja stranici svaki novi ili obrisani unos
alter publication supabase_realtime add table eatings;
