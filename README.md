# Szabi Tervező 2026

Holiday planner: éves naptár nézet, szabi-típusok színnel, maradék-szabi összesítő, jegyzetek, login/account.

## Funkciók
- **Login / regisztráció** — per-user adat (JWT auth).
- **Éves naptár** (2026, hét hétfőtől). Desktop: mind a 12 hónap egy képernyőn. Mobil: lapozós havi nézet.
- **Minden napnak két FÜGGETLEN dimenziója** van (kattintásra állítható):
  1. **Szabadság-típus** (vagy egyik sem): 🔴 Kötelező · 🔵 Kivett · 🟡 Tervezett
  2. **Extra munka kapcsoló** 🟣 (+1 szabi) — független a szabitól
  - 🟢 Munkaszüneti nap (auto, HU 2026) háttérben.
  - Egy nap lehet egyszerre **kötelező szabi ÉS munka** → kiegyenlítik egymást (−1 levonás + 1 szerzett = 0). Naptárban a szabi adja a hátteret, a munka egy lila sarok-háromszög.
- **Kézi munkaszüneti napok**: a nap-szerkesztőben bármelyik nap felvehető saját munkaszüneti napként (pl. áthelyezett hídnap), névvel — user-enként tárolva, törölhető. A hivatalos (beégetett) napok nem törölhetők. Munkaszüneti napon dolgozni mindig limit nélkül +1 szabi (a hétvégi limit nem terheli).
- **Összesítő** felül: induló keret + szerzett − felhasznált = **maradék szabi**.
- **Extra munka**: hétvégén/munkaszüneti napon dolgozol → +1 szabi. Hétvégi munkának konfigurálható limitje van (default 5).
- **Jegyzetek**: minden naphoz (pl. „síelés”). Tételes lista nézet típusonként.
- **Többes kijelölés (drag)**: a „Többes kijelölés” módban végighúzva (egér vagy érintés, akár több hónapon át) több nap kijelölhető, majd a tömeges szerkesztőben egyszerre beállítható rájuk a szabi-típus / munka / jegyzet, vagy üríthetők. A hétvégi limitet a teljes batchre nézi.
- **Beállítások**: éves keret (pl. 22/23) és hétvégi limit.

## Számítás
- `total = induló keret + szerzett (extra munka)`
- `felhasznált = kötelező + kivett + tervezett` (munkaszüneti nap NEM von le)
- `maradék = total − felhasznált`

## Stack
- **server/** — Express + TypeScript + **Postgres** (node-postgres) + JWT
- **client/** — Vite + React + TypeScript + Tailwind

## Lokális fejlesztés
Kell egy Postgres. Leggyorsabb Dockerrel:
```bash
docker run -d --name hp_pg -e POSTGRES_PASSWORD=pw -e POSTGRES_DB=holiday -p 5433:5432 postgres:16-alpine
```
Majd:
```bash
npm run install:all
npm install            # root: concurrently

# server/.env (lásd server/.env.example)
echo 'DATABASE_URL=postgresql://postgres:pw@localhost:5433/holiday' > server/.env
echo 'JWT_SECRET=dev-secret' >> server/.env

# fejlesztés (API :4000 + web :5173)
npm run dev
```
Böngésző: http://localhost:5173 (a Vite proxyzza a `/api`-t a :4000-re).

## Deploy (ingyen) — front + API Renderen, DB Supabase/Neon
1. **Postgres — Supabase vagy Neon (free):** projekt létrehozás → connection string kimásolása.
2. **Render Blueprint:** a repo gyökerében a `render.yaml` egyszerre definiálja az **API**-t (web service) és a **frontendet** (static site). Render → *New → Blueprint* → válaszd a repót.
3. **Env-ek a Render dashboardon:**
   - API (`holiday-planner-api`): `DATABASE_URL` = a Postgres string, `JWT_SECRET` = (Render generálja), `CORS_ORIGIN` = a frontend URL.
   - Web (`holiday-planner-web`): `VITE_API_URL` = az API URL-je.
   - (Egymás URL-jét az első deploy után tudod beírni; utána re-deploy.)

Alternatíva a frontendhez: **Netlify** (`client/netlify.toml` készen áll, `VITE_API_URL` env-vel).

Megjegyzés: a Render free web service ~15 perc tétlenség után elalszik, az első kérés utána ~50s (hidegindítás). Személyes appnál ez rendben. (A statikus frontend nem alszik el.)
