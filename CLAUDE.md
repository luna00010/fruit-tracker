# Novi List (prije: Fruit tracker)

Web aplikacija **Novi List** na kojoj troje prijatelja (svi iPhone) bilježi dobre navike (voće, trening, učenje, zdravlje...) i natječe se na ljestvici. Repo i URL i dalje se zovu `fruit-tracker`.

## Način rada (važno)

- Korisnica je studentica: zna C i malo HTML/CSS-a.
- Radimo korak po korak. Kod objašnjavaj normalno i kratko, bez previše osnova.
- Prvo pokaži primjer, pa teoriju.
- **Ništa ne piši (kod, datoteke) dok korisnica ne odobri plan/korak.**
- Komunikacija na hrvatskom.
- **Poruke kratke:** samo vrlo kratko reci što je napravljeno, bez dugih objašnjenja (osim ako pita).

## Tehnologija

- Čisti HTML, CSS i JavaScript, bez build alata i npm-a.
- Baza: **Supabase** (PostgreSQL, JS klijent iz preglednika). Alternativa je bila Firebase.
- Hosting: **GitHub Pages** (ili Netlify). Na iPhoneu: Safari → Share → Add to Home Screen.
- Mora lijepo raditi na mobitelu (iPhone Safari).

> Status: plan **odobren** (10.12.2026.). **Verzija 1 gotova** (koraci 0–7). SQL datoteke u `supabase/` pokreće korisnica ručno u SQL Editoru (`schema.sql`, `step7_undo_realtime.sql`). **V2 koraci 1–2 objavljeni.** **V2 koraci 1–5 objavljeni** (svi `supabase/v2_*.sql` pokrenuti). Sljedeće: minus bodovi (V2 korak 6).
> Objavljeno: https://luna00010.github.io/fruit-tracker/ (GitHub Pages iz `main`, root). Repo: https://github.com/luna00010/fruit-tracker (public). Svaki `git push` na `main` automatski ažurira stranicu.
> `js/app.js` je obična skripta (`defer`, bez ES modula) pa radi i bez servera. Ugrađeni pregled u Claude appu ne učitava vanjske skripte iz lokalne datoteke; za pravi test koristi Live Server.
> Igrači: 🦦 Luna (korisnica), 🕊️ Veca, 🐙 Robi. Oblik titule: Luna i Veca **gospodarica**, Robi **gospodar**.
> Prijedlog aktivnosti/bodova/titula za V2 poslan u razgovoru (voće 1–3, trening, učenje, zdravlje; bez slike = pola bodova; titule dana/tjedna, Lijenčina dana, Plaća kavu).
> Tamni način: automatski prema postavci sustava (`prefers-color-scheme`), boje su CSS varijable u `:root`. Ručni prekidač možda kasnije.
> Git repo pokrenut (grana `main`). VS Code i Live Server (Ritwick Dey) instalirani.

### Supabase projekt
- Project URL: `https://vejcbterstothmkmalyr.supabase.co`
- Publishable key: `sb_publishable_WROboq1qmolj7Kmxq_ZVLw_Vzxf_57N` (javni, smije u kod)
- Pri izradi uključeno: Data API, automatski API pristup novim tablicama, automatski RLS. Tablice su zaključane dok ne napišemo RLS pravila.
- **Secret / service_role ključ nikad ne ide u kod ni u ovu datoteku.**

## Glavni princip

U bazu spremamo samo **događaje** ("osoba X pojela voće Y u trenutku T"). Ljestvica, bodovi, tjedne sezone, serije i značke se **računaju** iz tih događaja, pa V2/V3 ne traže prepravljanje baze, samo nove izračune.

### Tablice (V2)

| tablica      | stupci                                                   |
|--------------|----------------------------------------------------------|
| `people`     | id, name, emoji                                          |
| `categories` | id, name, emoji, sort                                    |
| `activities` | id, category_id, name, emoji, points, active             |
| `entries`    | id, person_id, activity_id, created_at                   |

Stare V1 tablice `fruits` i `eatings` ostaju kao kopija (unosi preneseni u `entries`), aplikacija ih više ne koristi.
Nova aktivnost = novi red u `activities` (Table Editor), bez promjene koda. `active = false` je skriva.

## Struktura mape

```
fruit_tracker/
├── index.html          ← jedna stranica: unos + ljestvica
├── css/
│   └── style.css       ← mobilni izgled
├── js/
│   ├── config.js       ← Supabase URL i javni (anon) ključ
│   ├── db.js           ← SVA komunikacija s bazom (jedino mjesto)
│   └── app.js          ← logika sučelja (klikovi, prikaz)
├── assets/
│   └── icons/          ← ikona za početni zaslon iPhonea
├── manifest.json       ← da se ponaša kao aplikacija
└── README.md
```

## Faze

### Verzija 1: osnovno
- Unos: odabir osobe i voća, klik "pojeo sam".
- Ljestvica: tko je pojeo najviše.

Koraci:
0. Priprema: VS Code + Live Server, git repozitorij, Supabase račun.
1. Statični izgled: HTML + CSS s izmišljenim podacima (gumbi za osobe/voće, veliki gumb "Pojeo/la sam!", ljestvica). Test na mobitelu.
2. Interakcija bez baze: JS s lokalnim nizom, klik dodaje zapis i ponovno iscrtava ljestvicu (DOM, događaji).
3. Baza: u Supabaseu napraviti 3 tablice, upisati osobe i voće.
4. Čitanje iz baze: ljestvica iz Supabasea umjesto lokalnog niza.
5. Pisanje u bazu: gumb sprema zapis u `eatings`.
6. Objava: GitHub Pages, test na sva tri iPhonea, dodavanje na početni zaslon.
7. Dorada: gumb "poništi zadnji unos" i automatsko osvježavanje (Supabase realtime) kad netko drugi upiše.

### Verzija 2: produktivnost (odobreno 10.12.2026., zamjenjuje stari plan V2/V3)
Aplikacija više nije samo za voće nego za sve dobre navike (voće, trening, učenje...). Treba novo ime.

Koraci:
1. Aktivnosti umjesto voća: tablica `activities` (kategorija, emoji, bodovi), unosi u `entries`; prijenos postojećih `eatings`. UI: prvo kategorija, pa aktivnost.
2. Bodovi + ljestvica **Danas** (od ponoći) i **Tjedan** (od ponedjeljka 00:00, Europe/Zagreb). Sve se računa iz unosa, bez resetiranja i cron poslova.
3. Pobjednici i titule + povijest (`js/titles.js`). Titulu nosiš idući dan/tjedan. Titule: 🏆 **Gospodar / Gospodarica dana**, 👑 **Gospodar / Gospodarica tjedna** (NE kralj/kraljica), 🦥 **Lijenčina dana**, ☕ **Plaća specijalnu kavu** (zadnji u tjednu). Izjednačeni dijele titulu; svi jednaki = nema titula. Oblik po `people.gender` ('m'/'f').
4. Slika kao dokaz (Supabase Storage, bucket `photos`, javni; slika se smanji na 1280 px JPEG u `js/photo.js`). **Bez AI-ja:** unos vrijedi odmah, ostali ga mogu osporiti (👎, tablica `disputes`); ako ga ospore svi ostali, vrijedi 0. Bez slike = pola bodova, samo za unose s `photo_rule = true` (stari unosi imaju false). "Tko si?" se pamti u `localStorage` i određuje tko osporava.
5. Serije (streak) i značke (`js/badges.js`, popis `BADGES`; nova značka = novi objekt s `test` funkcijom). Broje se samo važeći unosi (`pointsOf > 0`). Serija traje do ponoći idućeg dana.
6. **Minus bodovi** (želja korisnice, kasnije): aktivnosti s negativnim bodovima (loše navike). Treba promijeniti `check (points > 0)` u `activities` na `points <> 0` i paziti da ljestvica/titule rade s negativnim zbrojem.

### Kasnije (ako stignemo)
Profili (i prijava), grafovi, notifikacije.

## Sigurnost

U V1 nema prijave: svatko s linkom može upisivati. Za troje prijatelja to je prihvatljivo ako se link ne dijeli javno. Prijava dolazi uz profile.
