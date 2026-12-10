// ===== PODACI =====
// Pune se iz baze pri pokretanju (vidi init na dnu).
let people = [];
let categories = [];
let activities = [];
let entries = []; // svaki unos je jedan događaj: tko, što i kada

// ===== ELEMENTI STRANICE =====
const form = document.getElementById("entry-form");
const peopleBox = document.getElementById("people");
const categoriesBox = document.getElementById("categories");
const activitiesBox = document.getElementById("activities");
const periodsBox = document.getElementById("periods");
const board = document.getElementById("board");
const titlesList = document.getElementById("titles");
const historyBox = document.getElementById("history");
const toast = document.getElementById("toast");

// Brzo traženje po id-u: activityById[5] → aktivnost s id 5
let activityById = {};

// ===== CRTANJE GUMBA ZA ODABIR =====
// Od niza objekata napravi HTML s radio gumbima.
function renderChoices(container, items, groupName, makeLabel, className = "") {
  container.innerHTML = items
    .map((item, i) => `
      <label class="choice ${className}">
        <input type="radio" name="${groupName}" value="${item.id}" ${i === 0 ? "checked" : ""}>
        <span>${makeLabel(item)}</span>
      </label>`)
    .join("");
}

// Prikaži aktivnosti samo iz odabrane kategorije (skrivene preskoči)
function renderActivities() {
  const categoryId = Number(new FormData(form).get("category"));
  const list = activities.filter((a) => a.category_id === categoryId && a.active);
  renderChoices(
    activitiesBox,
    list,
    "activity",
    (a) => `<b>${a.emoji}</b>${a.name}<small class="pts">+${a.points}</small>`,
    "activity"
  );
}

// ===== RAZDOBLJA =====
// Početak današnjeg dana (ponoć po lokalnom vremenu mobitela)
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// Početak tjedna: ponedjeljak u ponoć. getDay(): nedjelja = 0, ponedjeljak = 1...
function startOfWeek() {
  const d = startOfToday();
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  return d;
}

function selectedPeriodStart() {
  const period = periodsBox.querySelector("input:checked").value;
  return period === "week" ? startOfWeek() : startOfToday();
}

// ===== LJESTVICA =====
// Koliko bodova vrijedi jedan unos
function pointsOf(entry) {
  return activityById[entry.activity_id]?.points ?? 0; // ?. : ako aktivnost ne postoji, 0
}

// Zbroji bodove po osobi od zadanog trenutka i vrati osobe sortirane od najboljeg.
function computeScores(since) {
  const scores = people.map((p) => ({ ...p, points: 0 }));

  for (const e of entries) {
    if (new Date(e.created_at) < since) continue;
    const s = scores.find((s) => s.id === e.person_id);
    if (s) s.points += pointsOf(e);
  }

  scores.sort((a, b) => b.points - a.points);
  return scores;
}

function renderBoard() {
  const scores = computeScores(selectedPeriodStart());
  const max = scores[0].points || 1; // || 1 da ne dijelimo s 0
  const medals = ["🥇", "🥈", "🥉"];

  board.innerHTML = scores
    .map((s) => {
      // Isti broj = isto mjesto (izjednačeni dobiju istu medalju)
      const rank = scores.findIndex((x) => x.points === s.points);
      const medal = s.points > 0 ? medals[rank] ?? "" : "";
      const pct = (s.points / max) * 100;
      return `
        <li style="--pct: ${pct}%">
          <span class="medal">${medal}</span>
          <span class="name">${s.emoji} ${s.name}</span>
          <span class="count">${s.points}</span>
          <span class="bar"></span>
        </li>`;
    })
    .join("");
}

// ===== TITULE I POVIJEST =====
const who = (p) => `${p.emoji} ${p.name}`;

function renderTitles(history) {
  const { day, week } = currentTitles(history);
  const rows = [];
  // Svaki nositelj ima svoj red (izjednačeni dijele titulu)
  if (week) {
    for (const s of week.winners) rows.push(["👑", masterTitle(s.person, "week"), who(s.person)]);
    for (const s of week.losers) rows.push(["☕", "Plaća specijalnu kavu", who(s.person)]);
  }
  if (day) {
    for (const s of day.winners) rows.push(["🏆", masterTitle(s.person, "day"), who(s.person)]);
    for (const s of day.losers) rows.push(["🦥", "Lijenčina dana", who(s.person)]);
  }

  titlesList.innerHTML = rows.length
    ? rows.map(([icon, title, holder]) =>
        `<li><span class="title">${icon} ${title}</span><span class="holder">${holder}</span></li>`).join("")
    : "<li>Još nema titula. Prve se dijele nakon ponoći 🌙</li>";
}

// Jedan red povijesti: pobjednici (s bodovima) · zadnji
function historyRow(when, result, winIcon, loseIcon) {
  const text = result
    ? `${winIcon} ${result.winners.map((s) => `${who(s.person)} (${s.points})`).join(", ")}` +
      ` · ${loseIcon} ${result.losers.map((s) => who(s.person)).join(", ")}`
    : "izjednačeno 🤝";
  return `<div class="history-row"><span class="when">${when}</span><span class="who">${text}</span></div>`;
}

function renderHistory(history) {
  const days = history.days.slice(0, 7);   // zadnjih 7 dana
  const weeks = history.weeks.slice(0, 4); // zadnja 4 tjedna
  if (!days.length) {
    historyBox.innerHTML = "<p>Povijest počinje sutra.</p>";
    return;
  }
  historyBox.innerHTML =
    "<h3>Dani</h3>" +
    days.map((d) => historyRow(formatDay(d.key), d.result, "🏆", "🦥")).join("") +
    (weeks.length
      ? "<h3>Tjedni</h3>" +
        weeks.map((w) => historyRow(`od ${formatDay(w.key).split(" ")[1]}`, w.result, "👑", "☕")).join("")
      : "");
}

// Sve što ovisi o unosima
function renderAll() {
  renderBoard();
  const history = computeHistory(entries, people, pointsOf);
  renderTitles(history);
  renderHistory(history);
}

// ===== PORUKA POTVRDE =====
let toastTimer;
// action (neobavezno): { label, onClick } → gumb u poruci, npr. "Poništi"
function showToast(text, action) {
  toast.textContent = text;
  if (action) {
    const btn = document.createElement("button");
    btn.className = "toast-btn";
    btn.textContent = action.label;
    btn.addEventListener("click", () => {
      toast.classList.remove("show");
      action.onClick();
    });
    toast.append(btn);
  }
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), action ? 5000 : 2000);
}

// ===== PROMJENE LOKALNOG NIZA =====
// Isti unos može stići dvaput (naš insert + realtime obavijest), zato provjera po id-u
function addEntryLocal(row) {
  if (entries.some((e) => e.id === row.id)) return;
  entries.push(row);
  renderAll();
}

function removeEntryLocal(id) {
  entries = entries.filter((e) => e.id !== id);
  renderAll();
}

async function undoEntry(id) {
  try {
    await deleteEntry(id);
    removeEntryLocal(id);
    showToast("↩️ Poništeno");
  } catch (err) {
    console.error(err);
    showToast("⚠️ Poništavanje nije uspjelo");
  }
}

// ===== UNOS =====
const saveBtn = form.querySelector(".eat-btn");

// Promjena kategorije → nove aktivnosti (event "change" se "penje" s radio gumba do diva)
categoriesBox.addEventListener("change", renderActivities);
periodsBox.addEventListener("change", renderBoard);

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // inače bi preglednik ponovno učitao stranicu

  const data = new FormData(form);
  const personId = Number(data.get("person"));
  const activityId = Number(data.get("activity"));
  if (!activityId) return; // kategorija bez aktivnosti

  saveBtn.disabled = true; // spriječi dupli unos dok čekamo bazu
  try {
    const saved = await addEntry(personId, activityId);
    addEntryLocal(saved);

    const person = people.find((p) => p.id === personId);
    const activity = activityById[activityId];
    showToast(`${person.emoji} ${person.name} +${activity.points} ${activity.emoji}`, {
      label: "Poništi",
      onClick: () => undoEntry(saved.id),
    });
  } catch (err) {
    console.error(err);
    showToast("⚠️ Nije spremljeno, pokušaj ponovno");
  } finally {
    saveBtn.disabled = false; // izvrši se uvijek, i nakon uspjeha i nakon greške
  }
});

// ===== POKRETANJE =====
async function init() {
  try {
    // Svi upiti šalju se istovremeno; čekamo da stignu svi
    [people, categories, activities, entries] = await Promise.all([
      getPeople(),
      getCategories(),
      getActivities(),
      getEntries(),
    ]);
  } catch (err) {
    console.error(err);
    board.innerHTML = "<li>⚠️ Nema veze s bazom. Pokušaj osvježiti stranicu.</li>";
    return;
  }

  activityById = Object.fromEntries(activities.map((a) => [a.id, a]));

  renderChoices(peopleBox, people, "person", (p) => `${p.emoji} ${p.name}`);
  renderChoices(categoriesBox, categories, "category", (c) => `<b>${c.emoji}</b>${c.name}`, "category");
  renderActivities();
  renderAll();

  // Uživo: unosi drugih odmah se vide na ljestvici
  onEntriesChange((payload) => {
    if (payload.eventType === "INSERT") addEntryLocal(payload.new);
    if (payload.eventType === "DELETE") removeEntryLocal(payload.old.id);
  });

  // iPhone uspava stranicu u pozadini; kad se vratiš, ponovno učitaj unose
  // (i nacrtaj ljestvicu iznova, jer je u međuvremenu možda počeo novi dan)
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible") return;
    try {
      entries = await getEntries();
      renderAll();
    } catch (err) {
      console.error(err);
    }
  });
}

init();
