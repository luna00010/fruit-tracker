// ===== PODACI =====
// Pune se iz baze pri pokretanju (vidi init na dnu).
let people = [];
let fruits = [];
let eatings = []; // svaki unos je jedan događaj: tko, što i kada

// ===== ELEMENTI STRANICE =====
const form = document.getElementById("entry-form");
const peopleBox = document.getElementById("people");
const fruitsBox = document.getElementById("fruits");
const board = document.getElementById("board");
const toast = document.getElementById("toast");

// ===== CRTANJE GUMBA ZA ODABIR =====
// Od niza objekata napravi HTML s radio gumbima (isti oblik kao u koraku 1).
function renderChoices(container, items, groupName, makeLabel) {
  container.innerHTML = items
    .map((item, i) => `
      <label class="choice ${groupName}">
        <input type="radio" name="${groupName}" value="${item.id}" ${i === 0 ? "checked" : ""}>
        <span>${makeLabel(item)}</span>
      </label>`)
    .join("");
}

// ===== LJESTVICA =====
// Prebroji unose po osobi i vrati osobe sortirane od najboljeg.
function computeScores() {
  const scores = people.map((p) => ({ ...p, count: 0 }));

  for (const e of eatings) {
    const s = scores.find((s) => s.id === e.person_id);
    s.count++;
  }

  scores.sort((a, b) => b.count - a.count);
  return scores;
}

function renderBoard() {
  const scores = computeScores();
  const max = scores[0].count || 1; // || 1 da ne dijelimo s 0 na početku
  const medals = ["🥇", "🥈", "🥉"];

  board.innerHTML = scores
    .map((s) => {
      // Isti broj = isto mjesto (izjednačeni dobiju istu medalju)
      const rank = scores.findIndex((x) => x.count === s.count);
      // Medalja samo ako je nešto pojeo (?? "": izvan top 3 nema medalje)
      const medal = s.count > 0 ? medals[rank] ?? "" : "";
      const pct = (s.count / max) * 100;
      return `
        <li style="--pct: ${pct}%">
          <span class="medal">${medal}</span>
          <span class="name">${s.emoji} ${s.name}</span>
          <span class="count">${s.count}</span>
          <span class="bar"></span>
        </li>`;
    })
    .join("");
}

// ===== PORUKA POTVRDE =====
let toastTimer;
function showToast(text) {
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
}

// ===== UNOS =====
const eatBtn = form.querySelector(".eat-btn");

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // inače bi preglednik ponovno učitao stranicu

  const data = new FormData(form);
  const personId = Number(data.get("person"));
  const fruitId = Number(data.get("fruit"));

  eatBtn.disabled = true; // spriječi dupli unos dok čekamo bazu
  try {
    const saved = await addEating(personId, fruitId);
    eatings.push(saved);
    renderBoard();

    const person = people.find((p) => p.id === personId);
    const fruit = fruits.find((f) => f.id === fruitId);
    showToast(`${person.emoji} ${person.name} +1 ${fruit.emoji}`);
  } catch (err) {
    console.error(err);
    showToast("⚠️ Nije spremljeno, pokušaj ponovno");
  } finally {
    eatBtn.disabled = false; // izvrši se uvijek, i nakon uspjeha i nakon greške
  }
});

// ===== POKRETANJE =====
async function init() {
  try {
    // Sva tri upita šalju se istovremeno; čekamo da stignu svi
    [people, fruits, eatings] = await Promise.all([getPeople(), getFruits(), getEatings()]);
  } catch (err) {
    console.error(err);
    board.innerHTML = "<li>⚠️ Nema veze s bazom. Pokušaj osvježiti stranicu.</li>";
    return;
  }

  renderChoices(peopleBox, people, "person", (p) => `${p.emoji} ${p.name}`);
  renderChoices(fruitsBox, fruits, "fruit", (f) => `<b>${f.emoji}</b>${f.name}`);
  renderBoard();
}

init();
