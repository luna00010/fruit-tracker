// SVA komunikacija s bazom je ovdje. Ostatak koda ne zna da postoji Supabase.

// "supabase" je globalni objekt iz CDN skripte u index.html
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Supabase vraća { data, error }; grešku bacimo dalje da je app.js uhvati
async function getPeople() {
  const { data, error } = await db.from("people").select("id, name, emoji").order("id");
  if (error) throw error;
  return data;
}

async function getFruits() {
  const { data, error } = await db.from("fruits").select("id, name, emoji, points").order("id");
  if (error) throw error;
  return data;
}

async function getEatings() {
  const { data, error } = await db.from("eatings").select("id, person_id, fruit_id, created_at");
  if (error) throw error;
  return data;
}

// Spremi jedan unos; baza sama doda id i created_at, a mi dobijemo spremljeni redak natrag
async function addEating(personId, fruitId) {
  const { data, error } = await db
    .from("eatings")
    .insert({ person_id: personId, fruit_id: fruitId })
    .select("id, person_id, fruit_id, created_at")
    .single();
  if (error) throw error;
  return data;
}

// Obriši unos (Poništi). RLS dopušta samo unose mlađe od 10 minuta.
async function deleteEating(id) {
  const { data, error } = await db.from("eatings").delete().eq("id", id).select("id");
  if (error) throw error;
  // RLS ne javlja grešku, samo ne obriše ništa; zato provjerimo broj obrisanih redaka
  if (data.length === 0) throw new Error("Unos nije obrisan (stariji od 10 min?)");
}

// Uživo: callback se pozove za svaki novi (INSERT) ili obrisani (DELETE) unos, od bilo koga
function onEatingsChange(callback) {
  db.channel("eatings-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "eatings" }, callback)
    .subscribe();
}
