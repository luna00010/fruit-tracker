// ===== POBJEDNICI I TITULE =====
// Sve se računa iz unosa, ništa se ne sprema u bazu.
// Titulu nosiš idući dan/tjedan: jučerašnji pobjednik je danas Gospodar/ica dana.

const WEEKDAYS = ["ned", "pon", "uto", "sri", "čet", "pet", "sub"];

// Ključ dana po lokalnom vremenu, npr. "2026-12-10" (takvi se nizovi dobro sortiraju)
function dayKey(date) {
  const d = new Date(date);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// Ponedjeljak u ponoć za zadani datum. getDay(): nedjelja = 0, ponedjeljak = 1...
function mondayOf(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

// "2026-12-08" → "pon 8.12."
function formatDay(key) {
  const [y, m, d] = key.split("-").map(Number);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d}.${m}.`;
}

// Grupiraj unose po ključu: { "2026-12-10": [unosi...], ... }
function groupBy(list, keyFn) {
  const groups = {};
  for (const item of list) {
    const key = keyFn(item);
    (groups[key] ??= []).push(item); // ??= : napravi prazan niz ako ga još nema
  }
  return groups;
}

// Ishod jednog razdoblja: tko je prvi, a tko zadnji.
// Izjednačeni dijele titulu; ako su svi jednaki, nema titula (null).
function decide(list, people, pointsOf) {
  const scores = people.map((p) => ({ person: p, points: 0 }));
  for (const e of list) {
    const s = scores.find((s) => s.person.id === e.person_id);
    if (s) s.points += pointsOf(e);
  }

  const values = scores.map((s) => s.points);
  const max = Math.max(...values);
  const min = Math.min(...values);
  if (max === min) return null;

  return {
    winners: scores.filter((s) => s.points === max),
    losers: scores.filter((s) => s.points === min),
  };
}

// "Gospodar"/"Gospodarica" + "dana"/"tjedna"
function masterTitle(person, period) {
  const base = person.gender === "m" ? "Gospodar" : "Gospodarica";
  return `${base} ${period === "day" ? "dana" : "tjedna"}`;
}

// Svi završeni dani i tjedni, od najnovijeg. Današnji dan i ovaj tjedan još traju.
function computeHistory(entries, people, pointsOf) {
  const now = new Date();
  const today = dayKey(now);
  const thisWeek = dayKey(mondayOf(now));

  const byDay = groupBy(entries, (e) => dayKey(e.created_at));
  const byWeek = groupBy(entries, (e) => dayKey(mondayOf(e.created_at)));

  const finished = (groups, current) =>
    Object.keys(groups)
      .filter((key) => key !== current)
      .sort()
      .reverse()
      .map((key) => ({ key, result: decide(groups[key], people, pointsOf) }));

  return { days: finished(byDay, today), weeks: finished(byWeek, thisWeek) };
}

// Tko trenutno nosi koju titulu: rezultat jučer i prošli tjedan
function currentTitles(history) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const lastMonday = mondayOf(new Date());
  lastMonday.setDate(lastMonday.getDate() - 7);

  const day = history.days.find((d) => d.key === dayKey(yesterday));
  const week = history.weeks.find((w) => w.key === dayKey(lastMonday));
  return { day: day?.result ?? null, week: week?.result ?? null };
}
