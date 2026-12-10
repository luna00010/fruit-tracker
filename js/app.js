// ===== PODACI =====
// Pune se iz baze pri pokretanju (vidi init na dnu).
let people = [];
let categories = [];
let activities = [];
let entries = []; // svaki unos je jedan događaj: tko, što i kada
let disputes = []; // osporavanja (👎): tko je osporio koji unos
let stats = {};    // po osobi: { streak, bestStreak, badges } (računa renderAll)

// ===== ELEMENTI STRANICE =====
const form = document.getElementById("entry-form");
const peopleBox = document.getElementById("people");
const categoriesBox = document.getElementById("categories");
const activitiesBox = document.getElementById("activities");
const periodsBox = document.getElementById("periods");
const board = document.getElementById("board");
const titlesList = document.getElementById("titles");
const historyBox = document.getElementById("history");
const badgesList = document.getElementById("badges");
const badgeLegend = document.getElementById("badge-legend");
const toast = document.getElementById("toast");
const feed = document.getElementById("feed");
const photoInput = document.getElementById("photo");
const photoPreview = document.getElementById("photo-preview");
const photoClear = document.getElementById("photo-clear");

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
// Osporavanja jednog unosa, ne računajući vlasnika
function disputesOf(entry) {
  return disputes.filter((d) => d.entry_id === entry.id && d.person_id !== entry.person_id);
}

// Odbijen = osporili su ga svi ostali (kod nas troje: oba prijatelja)
function isRejected(entry) {
  return disputesOf(entry).length >= people.length - 1;
}

// Koliko bodova vrijedi jedan unos
function pointsOf(entry) {
  const base = activityById[entry.activity_id]?.points ?? 0; // ?. : ako aktivnost ne postoji, 0
  if (isRejected(entry)) return 0;
  if (entry.photo_rule && !entry.photo_path) return base / 2; // bez slike = pola
  return base;
}

// 2.5 → "2,5" (hrvatski zapis decimala)
const fmt = (n) => n.toLocaleString("hr-HR");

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
          <span class="name">${s.emoji} ${s.name}${streakTag(s.id)}</span>
          <span class="count">${fmt(s.points)}</span>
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
    ? `${winIcon} ${result.winners.map((s) => `${who(s.person)} (${fmt(s.points)})`).join(", ")}` +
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

// ===== ZADNJI UNOSI (DOKAZI) =====
// Tko sam ja na ovom mobitelu (odabrana osoba u "Tko si?")
function myId() {
  return Number(new FormData(form).get("person"));
}

function timeLabel(date) {
  const d = new Date(date);
  const time = d.toLocaleTimeString("hr-HR", { hour: "2-digit", minute: "2-digit" });
  return dayKey(d) === dayKey(new Date()) ? time : `${formatDay(dayKey(d))} ${time}`;
}

function renderFeed() {
  const me = myId();
  const recent = [...entries]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 20); // zadnjih 20

  feed.innerHTML = recent
    .map((e) => {
      const person = people.find((p) => p.id === e.person_id);
      const activity = activityById[e.activity_id];
      if (!person || !activity) return "";

      const photo = e.photo_path
        ? `<a href="${photoUrl(e.photo_path)}" target="_blank"><img class="feed-photo" src="${photoUrl(e.photo_path)}" loading="lazy" alt="Dokaz"></a>`
        : `<div class="feed-photo feed-nophoto">${activity.emoji}</div>`;

      const count = disputesOf(e).length;
      const mine = disputes.some((d) => d.entry_id === e.id && d.person_id === me);
      // Svoj unos ne možeš osporiti, samo vidiš koliko ga je osporilo
      const button = e.person_id === me
        ? (count ? `<span class="dispute-count">👎 ${count}</span>` : "")
        : `<button type="button" class="dispute-btn ${mine ? "active" : ""}" data-entry="${e.id}">👎 ${count || ""}</button>`;

      const note = isRejected(e) ? " · ❌ odbijeno" : e.photo_rule && !e.photo_path ? " · bez slike" : "";

      return `
        <li class="feed-item ${isRejected(e) ? "rejected" : ""}">
          ${photo}
          <div class="feed-text">
            <b>${who(person)}</b> ${activity.emoji} ${activity.name}
            <small>${timeLabel(e.created_at)} · +${fmt(pointsOf(e))}${note}</small>
          </div>
          ${button}
        </li>`;
    })
    .join("") || "<li>Još nema unosa.</li>";
}

// Klik na 👎: osporiš, a drugi klik povlači osporavanje
feed.addEventListener("click", async (event) => {
  const btn = event.target.closest(".dispute-btn"); // klik je možda bio na tekstu unutar gumba
  if (!btn) return;
  const entryId = Number(btn.dataset.entry);
  const me = myId();
  const existing = disputes.find((d) => d.entry_id === entryId && d.person_id === me);

  btn.disabled = true;
  try {
    if (existing) {
      await removeDispute(existing.id);
      removeDisputeLocal(existing.id);
    } else {
      addDisputeLocal(await addDispute(entryId, me));
    }
  } catch (err) {
    console.error(err);
    showToast("⚠️ Nije uspjelo, pokušaj ponovno");
    btn.disabled = false;
  }
});

// ===== SERIJE I ZNAČKE =====
// "🔥 3" uz ime ako je serija barem 2 dana
function streakTag(personId) {
  const streak = stats[personId]?.streak ?? 0;
  return streak >= 2 ? ` <span class="streak">🔥 ${streak}</span>` : "";
}

function computeStats() {
  stats = {};
  for (const p of people) {
    const valid = entries.filter((e) => e.person_id === p.id && pointsOf(e) > 0);
    stats[p.id] = personStats(valid, activityById, categories);
  }
}

function renderBadges() {
  badgesList.innerHTML = people
    .map((p) => {
      const s = stats[p.id];
      const icons = s.badges.map((b) => `<span title="${b.name}">${b.emoji}</span>`).join("");
      return `
        <li>
          <div><b>${who(p)}</b> <small>🔥 ${s.streak} (najduža ${s.bestStreak})</small></div>
          <div class="badge-icons">${icons || "<small>još nijedna</small>"}</div>
        </li>`;
    })
    .join("");

  // Popis svih znački: opis i tko je ima
  badgeLegend.innerHTML = BADGES.map((b) => {
    const holders = people.filter((p) => stats[p.id].badges.includes(b)).map((p) => p.emoji).join(" ");
    return `
      <div class="history-row">
        <span>${b.emoji} <b>${b.name}</b><br><small>${b.desc}</small></span>
        <span class="who">${holders}</span>
      </div>`;
  }).join("");
}

// Sve što ovisi o unosima
function renderAll() {
  computeStats(); // prvo, jer ljestvica i značke koriste serije
  renderBoard();
  const history = computeHistory(entries, people, pointsOf);
  renderTitles(history);
  renderHistory(history);
  renderFeed();
  renderBadges();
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

function addDisputeLocal(row) {
  if (disputes.some((d) => d.id === row.id)) return;
  disputes.push(row);
  renderAll();
}

function removeDisputeLocal(id) {
  disputes = disputes.filter((d) => d.id !== id);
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

// Zapamti tko si na ovom mobitelu (localStorage = mala trajna memorija preglednika).
// try/catch: ako preglednik zabrani spremanje, aplikacija i dalje radi
function loadMe() {
  try { return localStorage.getItem("me"); } catch { return null; }
}
function saveMe(id) {
  try { localStorage.setItem("me", id); } catch {}
}

peopleBox.addEventListener("change", () => {
  saveMe(myId());
  renderFeed(); // 👎 gumbi ovise o tome tko si
});

// ===== SLIKA =====
function clearPhoto() {
  photoInput.value = "";
  photoPreview.hidden = true;
  photoClear.hidden = true;
  photoPreview.removeAttribute("src");
}

photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];
  if (!file) return clearPhoto();
  photoPreview.src = URL.createObjectURL(file);
  photoPreview.hidden = false;
  photoClear.hidden = false;
});
photoClear.addEventListener("click", clearPhoto);

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // inače bi preglednik ponovno učitao stranicu

  const data = new FormData(form);
  const personId = Number(data.get("person"));
  const activityId = Number(data.get("activity"));
  if (!activityId) return; // kategorija bez aktivnosti

  saveBtn.disabled = true; // spriječi dupli unos dok čekamo bazu
  try {
    // Ako je odabrana slika: smanji je i pošalji prije spremanja unosa
    let photoPath = null;
    const file = photoInput.files[0];
    if (file) {
      saveBtn.textContent = "Šaljem sliku… 📤";
      photoPath = await uploadPhoto(await compressImage(file));
    }

    const saved = await addEntry(personId, activityId, photoPath);
    addEntryLocal(saved);
    clearPhoto();

    const person = people.find((p) => p.id === personId);
    const activity = activityById[activityId];
    showToast(`${person.emoji} ${person.name} +${fmt(pointsOf(saved))} ${activity.emoji}`, {
      label: "Poništi",
      onClick: () => undoEntry(saved.id),
    });
  } catch (err) {
    console.error(err);
    showToast("⚠️ Nije spremljeno, pokušaj ponovno");
  } finally {
    saveBtn.disabled = false; // izvrši se uvijek, i nakon uspjeha i nakon greške
    saveBtn.textContent = "Gotovo! 💪";
  }
});

// ===== POKRETANJE =====
async function init() {
  try {
    // Svi upiti šalju se istovremeno; čekamo da stignu svi
    [people, categories, activities, entries, disputes] = await Promise.all([
      getPeople(),
      getCategories(),
      getActivities(),
      getEntries(),
      getDisputes(),
    ]);
  } catch (err) {
    console.error(err);
    board.innerHTML = "<li>⚠️ Nema veze s bazom. Pokušaj osvježiti stranicu.</li>";
    return;
  }

  activityById = Object.fromEntries(activities.map((a) => [a.id, a]));

  renderChoices(peopleBox, people, "person", (p) => `${p.emoji} ${p.name}`);
  // Odaberi osobu zapamćenu na ovom mobitelu
  const saved = peopleBox.querySelector(`input[value="${loadMe()}"]`);
  if (saved) saved.checked = true;
  renderChoices(categoriesBox, categories, "category", (c) => `<b>${c.emoji}</b>${c.name}`, "category");
  renderActivities();
  renderAll();

  // Uživo: unosi drugih odmah se vide na ljestvici
  onEntriesChange((payload) => {
    if (payload.eventType === "INSERT") addEntryLocal(payload.new);
    if (payload.eventType === "DELETE") removeEntryLocal(payload.old.id);
  });
  onDisputesChange((payload) => {
    if (payload.eventType === "INSERT") addDisputeLocal(payload.new);
    if (payload.eventType === "DELETE") removeDisputeLocal(payload.old.id);
  });

  // iPhone uspava stranicu u pozadini; kad se vratiš, ponovno učitaj unose
  // (i nacrtaj ljestvicu iznova, jer je u međuvremenu možda počeo novi dan)
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible") return;
    try {
      [entries, disputes] = await Promise.all([getEntries(), getDisputes()]);
      renderAll();
    } catch (err) {
      console.error(err);
    }
  });
}

init();
