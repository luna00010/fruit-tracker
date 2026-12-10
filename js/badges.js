// ===== SERIJE (STREAK) I ZNAČKE =====
// Sve se računa iz unosa (koristi dayKey, mondayOf i groupBy iz titles.js).
// Broje se samo unosi koji vrijede (nisu odbijeni).

const DAY_MS = 24 * 60 * 60 * 1000;

// "2026-12-10" → broj dana od 1970. (Math.round pazi na pomicanje sata)
function dayNumber(key) {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(new Date(y, m - 1, d).getTime() / DAY_MS);
}

// Sortirani brojevi dana u kojima osoba ima barem jedan unos
function activeDays(list) {
  const keys = new Set(list.map((e) => dayKey(e.created_at)));
  return [...keys].map(dayNumber).sort((a, b) => a - b);
}

// Trenutna serija: dani zaredom do danas. Ako danas još nema unosa,
// serija i dalje traje od jučer (imaš vremena do ponoći).
function currentStreak(list) {
  const days = new Set(activeDays(list));
  let day = dayNumber(dayKey(new Date()));
  if (!days.has(day)) day--;
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day--;
  }
  return streak;
}

// Najduža serija ikad
function bestStreak(list) {
  const days = activeDays(list);
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

// Najveća vrijednost fn(grupa) među grupama (0 ako grupa nema)
function maxOfGroups(groups, fn) {
  return Math.max(0, ...Object.values(groups).map(fn));
}

const perDay = (list) => groupBy(list, (e) => dayKey(e.created_at));
const perWeek = (list) => groupBy(list, (e) => dayKey(mondayOf(e.created_at)));

// Svaka značka: emoji, ime, opis i test koji dobije "c" (podatke jedne osobe)
const BADGES = [
  {
    emoji: "🍊", name: "Vitaminski ludak", desc: "5 voća u jednom danu",
    test: (c) => maxOfGroups(perDay(c.inCategory("Voće")), (g) => g.length) >= 5,
  },
  {
    emoji: "🥭", name: "Egzotičar", desc: "5 različitih vrsta voća u jednom tjednu",
    test: (c) => maxOfGroups(perWeek(c.inCategory("Voće")), (g) => new Set(g.map((e) => e.activity_id)).size) >= 5,
  },
  {
    emoji: "🍌", name: "Banana ovisnik", desc: "10 banana ukupno",
    test: (c) => c.named("Banana").length >= 10,
  },
  {
    emoji: "🔥", name: "U plamenu", desc: "Serija od 7 dana zaredom",
    test: (c) => c.bestStreak >= 7,
  },
  {
    emoji: "💪", name: "Mašina", desc: "5 treninga u jednom tjednu",
    test: (c) => maxOfGroups(perWeek(c.inCategory("Trening")), (g) => g.length) >= 5,
  },
  {
    emoji: "🧠", name: "Mozgić", desc: "10 unosa iz učenja ukupno",
    test: (c) => c.inCategory("Učenje").length >= 10,
  },
  {
    emoji: "💧", name: "Vodenjak", desc: "5 puta popijena 2 L vode",
    test: (c) => c.named("2 L vode").length >= 5,
  },
  {
    emoji: "🌈", name: "Svestrano", desc: "Sve kategorije u jednom danu",
    test: (c) => maxOfGroups(perDay(c.list), (g) => new Set(g.map(c.categoryOf)).size) >= c.categoryCount,
  },
  {
    emoji: "📸", name: "Paparazzo", desc: "10 unosa sa slikom",
    test: (c) => c.list.filter((e) => e.photo_path).length >= 10,
  },
  {
    emoji: "🌅", name: "Ranoranilac", desc: "Unos prije 7 ujutro",
    test: (c) => c.list.some((e) => new Date(e.created_at).getHours() < 7),
  },
];

// Sve za jednu osobu: serije i osvojene značke.
// list = njezini važeći unosi; activityById i categories dolaze iz app.js
function personStats(list, activityById, categories) {
  const categoryName = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const categoryOf = (e) => activityById[e.activity_id]?.category_id;

  const c = {
    list,
    categoryOf,
    categoryCount: categories.length,
    bestStreak: bestStreak(list),
    inCategory: (name) => list.filter((e) => categoryName[categoryOf(e)] === name),
    named: (name) => list.filter((e) => activityById[e.activity_id]?.name === name),
  };

  return {
    streak: currentStreak(list),
    bestStreak: c.bestStreak,
    badges: BADGES.filter((b) => b.test(c)),
  };
}
