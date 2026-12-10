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
  const { data, error } = await db.from("eatings").select("person_id, fruit_id, created_at");
  if (error) throw error;
  return data;
}

// Spremi jedan unos; baza sama doda id i created_at, a mi dobijemo spremljeni redak natrag
async function addEating(personId, fruitId) {
  const { data, error } = await db
    .from("eatings")
    .insert({ person_id: personId, fruit_id: fruitId })
    .select("person_id, fruit_id, created_at")
    .single();
  if (error) throw error;
  return data;
}
