// SVA komunikacija s bazom je ovdje. Ostatak koda ne zna da postoji Supabase.

// "supabase" je globalni objekt iz CDN skripte u index.html
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const ENTRY_COLUMNS = "id, person_id, activity_id, created_at, photo_path, photo_rule";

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
// photoPath: ime slike u spremištu ili null
async function addEntry(personId, activityId, photoPath = null) {
  const { data, error } = await db
    .from("entries")
    .insert({ person_id: personId, activity_id: activityId, photo_path: photoPath })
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

// ===== SLIKE =====
// Pošalji sliku u spremište "photos" pod nasumičnim imenom; vrati to ime
async function uploadPhoto(blob) {
  const path = `${crypto.randomUUID()}.jpg`;
  const { error } = await db.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

// Javni link na sliku
function photoUrl(path) {
  return db.storage.from("photos").getPublicUrl(path).data.publicUrl;
}

// ===== OSPORAVANJA =====
async function getDisputes() {
  const { data, error } = await db.from("disputes").select("id, entry_id, person_id");
  if (error) throw error;
  return data;
}

async function addDispute(entryId, personId) {
  const { data, error } = await db
    .from("disputes")
    .insert({ entry_id: entryId, person_id: personId })
    .select("id, entry_id, person_id")
    .single();
  if (error) throw error;
  return data;
}

async function removeDispute(id) {
  const { error } = await db.from("disputes").delete().eq("id", id);
  if (error) throw error;
}

function onDisputesChange(callback) {
  db.channel("disputes-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "disputes" }, callback)
    .subscribe();
}
