// ===== PODACI =====
// Zasad su u memoriji i nestanu kad osvježiš stranicu.
// U koraku 4 dolaze iz baze, u istom obliku kao tablice people, fruits i eatings.

const people = [
  { id: 1, name: "Luna", emoji: "🦦" },
  { id: 2, name: "Veca", emoji: "🕊️" },
  { id: 3, name: "Robi", emoji: "🐙" },
];

const fruits = [
  { id: 1, name: "Jabuka", emoji: "🍎" },
  { id: 2, name: "Banana", emoji: "🍌" },
  { id: 3, name: "Naranča", emoji: "🍊" },
  { id: 4, name: "Kruška", emoji: "🍐" },
  { id: 5, name: "Grožđe", emoji: "🍇" },
  { id: 6, name: "Jagode", emoji: "🍓" },
  { id: 7, name: "Kivi", emoji: "🥝" },
  { id: 8, name: "Breskva", emoji: "🍑" },
  { id: 9, name: "Trešnje", emoji: "🍒" },
  { id: 10, name: "Borovnice", emoji: "🫐" },
  { id: 11, name: "Ananas", emoji: "🍍" },
  { id: 12, name: "Mango", emoji: "🥭" },
];

// Svaki unos je jedan događaj: tko, što i kada.
const eatings = [];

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
form.addEventListener("submit", (event) => {
  event.preventDefault(); // inače bi preglednik ponovno učitao stranicu

  const data = new FormData(form);
  const personId = Number(data.get("person"));
  const fruitId = Number(data.get("fruit"));

  eatings.push({ person_id: personId, fruit_id: fruitId, created_at: new Date() });

  renderBoard();

  const person = people.find((p) => p.id === personId);
  const fruit = fruits.find((f) => f.id === fruitId);
  showToast(`${person.emoji} ${person.name} +1 ${fruit.emoji}`);
});

// ===== POKRETANJE =====
renderChoices(peopleBox, people, "person", (p) => `${p.emoji} ${p.name}`);
renderChoices(fruitsBox, fruits, "fruit", (f) => `<b>${f.emoji}</b>${f.name}`);
renderBoard();
