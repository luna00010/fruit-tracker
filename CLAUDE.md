# Fruit tracker

Web stranica na kojoj troje prijatelja (svi iPhone) bilježi koliko su voća pojeli i natječe se na ljestvici.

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

> Status: plan **odobren** (10.12.2026.). **Verzija 1 gotova** (koraci 0–7). SQL datoteke u `supabase/` pokreće korisnica ručno u SQL Editoru (`schema.sql`, `step7_undo_realtime.sql`). Sljedeće: **Verzija 2**.
> Objavljeno: https://luna00010.github.io/fruit-tracker/ (GitHub Pages iz `main`, root). Repo: https://github.com/luna00010/fruit-tracker (public). Svaki `git push` na `main` automatski ažurira stranicu.
> `js/app.js` je obična skripta (`defer`, bez ES modula) pa radi i bez servera. Ugrađeni pregled u Claude appu ne učitava vanjske skripte iz lokalne datoteke; za pravi test koristi Live Server.
> Igrači: 🦦 Luna (korisnica), 🕊️ Veca, 🐙 Robi.
> Tamni način: automatski prema postavci sustava (`prefers-color-scheme`), boje su CSS varijable u `:root`. Ručni prekidač možda kasnije.
> Git repo pokrenut (grana `main`). VS Code i Live Server (Ritwick Dey) instalirani.

### Supabase projekt
- Project URL: `https://vejcbterstothmkmalyr.supabase.co`
- Publishable key: `sb_publishable_WROboq1qmolj7Kmxq_ZVLw_Vzxf_57N` (javni, smije u kod)
- Pri izradi uključeno: Data API, automatski API pristup novim tablicama, automatski RLS. Tablice su zaključane dok ne napišemo RLS pravila.
- **Secret / service_role ključ nikad ne ide u kod ni u ovu datoteku.**

## Glavni princip

U bazu spremamo samo **događaje** ("osoba X pojela voće Y u trenutku T"). Ljestvica, bodovi, tjedne sezone, serije i značke se **računaju** iz tih događaja, pa V2/V3 ne traže prepravljanje baze, samo nove izračune.

### Tablice (V1)

| tablica   | stupci                                      |
|-----------|---------------------------------------------|
| `people`  | id, name, emoji                             |
| `fruits`  | id, name, emoji, points (u V1 svima 1)      |
| `eatings` | id, person_id, fruit_id, created_at         |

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

### Verzija 2: bodovi i sezone
- Bodovi po voću (jabuka 1, mango 3, nar 5... rjeđe voće = više bodova): stupac `fruits.points`.
- Tjedne sezone: ljestvica broji unose od ponedjeljka 00:00 (Europe/Zagreb). Pobjednik dobije titulu; prošli tjedan se računa pri otvaranju stranice, bez cron poslova.

### Verzija 3: zabava
- Serije (streak): dani zaredom s barem jednim voćem, računato iz `eatings`.
- "Voće tjedna": dvostruki bodovi (mala dodatna tablica).
- Značke: "Vitaminski ludak", "Egzotičar" (5 različitih vrsta), "Banana ovisnik".
- Slika kao dokaz (Supabase Storage); ostali je mogu osporiti (tablica `disputes`).
- Smiješne titule i kazne: zadnji na ljestvici dobije titulu ili plaća kavu.

### Kasnije (ako stignemo)
Profili (i prijava), grafovi, notifikacije.

## Sigurnost

U V1 nema prijave: svatko s linkom može upisivati. Za troje prijatelja to je prihvatljivo ako se link ne dijeli javno. Prijava dolazi uz profile.
