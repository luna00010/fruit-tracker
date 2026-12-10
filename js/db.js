// SVA komunikacija s bazom je ovdje. Ostatak koda ne zna da postoji Supabase.

// "supabase" je globalni objekt iz CDN skripte u index.html
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const ENTRY_COLUMNS = "id, person_id, activity_id, created_at";

// Supabase vraća { data, error }; grešku bacimo dalje da je app.js uhvati
async function getPeople() {
  const { data, error } = await db.from("people").select("id, name, emoji, gender").order("id");
  if (error) throw error;
  return data;
}

async function getCategories() {
  const { data, error } = await db.from("categories").select("id, name, emoji").order("sort");
  if (error) throw error;
  return data;
}

// Sve aktivnosti, i skrivene: stari unosi i dalje trebaju njihove bodove
async function getActivities() {
  const { data, error } = await db
    .from("activities")
    .select("id, category_id, name, emoji, points, active")
    .order("id");
  if (error) throw error;
  return data;
}

async function getEntries() {
  const { data, error } = await db.from("entries").select(ENTRY_COLUMNS);
  if (error) throw error;
  return data;
}

// Spremi jedan unos; baza sama doda id i created_at, a mi dobijemo spremljeni redak natrag
async function addEntry(personId, activityId) {
  const { data, error } = await db
    .from("entries")
    .insert({ person_id: personId, activity_id: activityId })
    .select(ENTRY_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

// Obriši unos (Poništi). RLS dopušta samo unose mlađe od 10 minuta.
async function deleteEntry(id) {
  const { data, error } = await db.from("entries").delete().eq("id", id).select("id");
  if (error) throw error;
  // RLS ne javlja grešku, samo ne obriše ništa; zato provjerimo broj obrisanih redaka
  if (data.length === 0) throw new Error("Unos nije obrisan (stariji od 10 min?)");
}

// Uživo: callback se pozove za svaki novi (INSERT) ili obrisani (DELETE) unos, od bilo koga
function onEntriesChange(callback) {
  db.channel("entries-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "entries" }, callback)
    .subscribe();
}
