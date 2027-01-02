# MtaaButchery — Craft Kenyan Butchery & Spice Shop

Lightweight, production-structured storefront and CMS dashboard for **MtaaButchery** (Nairobi, Kenya), built with Node.js (`>=20`, ES modules), plain HTML/CSS/JS, and PostgreSQL (`pg`).

## Architecture
- **Storefront (`public/index.html`, `public/styles.css`):** Editorial Warm design system, category-ordered fresh cuts, offer packages, seasoning ratio calculator, EAT (`Africa/Nairobi`) working hours, server-first C1 order basket (saved before WhatsApp/email hand-off), and gated journal preview.
- **Shared Router (`lib/router.js`):** Used identically by `server.js` (local/container) and `api/index.js` (single Vercel serverless function — fits on Vercel Hobby's 12-function limit and shares one warm Neon connection pool).
- **Route Handlers (`handlers/`):** Health/readiness, catalog, sitemap, auth/session revocation, orders, newsletter, EXIF-stripped media uploads, draft preview, and CMS CRUD.
- **Admin Studio (`views/admin.html`, served at `/bone`):** Non-guessable admin URL kept outside `public/` so Vercel Edge CDN never serves it directly (`/admin` and `/admin.html` return 404).

## Deploy Demo: Neon (Database) + Vercel (App)

### 1. Set up Neon PostgreSQL
1. Create a free project in **Neon** and copy your **pooled** connection string (`...-pooler...neon.tech/...?sslmode=require`).
2. From your local machine, run all 5 migrations and seed the starter catalog against Neon:
   ```bash
   # macOS / Linux
   DATABASE_URL="postgresql://USER:PASS@HOST-pooler.neon.tech/neondb?sslmode=require" npm run db:migrate
   DATABASE_URL="postgresql://USER:PASS@HOST-pooler.neon.tech/neondb?sslmode=require" npm run db:seed

   # Windows PowerShell
   $env:DATABASE_URL="postgresql://USER:PASS@HOST-pooler.neon.tech/neondb?sslmode=require"
   npm run db:migrate
   npm run db:seed
   ```
   *(You can also run migrations `001`–`005` directly inside Neon's SQL Editor in order, then run `npm run db:seed`.)*

### 2. Deploy to Vercel
1. Push your repo to GitHub and import it in **Vercel** (`Framework Preset: Other`, `Build Command: npm run check`, `Output Directory: public`).
2. Add these **Environment Variables** in Vercel Project Settings (Production & Preview):
   - `DATABASE_URL` — your Neon pooled connection string (`?sslmode=require`)
   - `STORE_MODE` — `postgres`
   - `MEDIA_STORAGE_MODE` — `postgres` *(required on Vercel so uploaded photos persist in Neon's `media_bytes` table instead of ephemeral disk)*
   - `NODE_ENV` — `production`
   - `TRUST_PROXY` — `1`
   - `FORCE_HTTPS` — `1`
   - `ADMIN_PATH` — `/bone`
   - `ADMIN_EMAIL` — your owner email
   - `ADMIN_PASSWORD` — a strong unique password
   - `SESSION_SECRET` — long random string (e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `SITE_URL` — your Vercel demo URL (e.g. `https://your-demo.vercel.app`)
   - `PG_POOL_MAX` — `3`
3. Deploy! Then verify:
   - `GET /readyz` returns `200` (`Neon` connected)
   - `GET /` loads the storefront
   - `GET /api/search?q=ribeye` returns fuzzy matches (`[]` on empty)
   - `GET /item/tomahawk-reserve` & `GET /products/21-day-dry-aged-tomahawk` render item pages
   - `GET /bone` opens the Admin Studio
   - `GET /admin` returns `404`
   - `GET /sitemap.xml` returns XML without `/bone` or `/admin`

## Backup & Restore
```bash
node scripts/backup-pg.mjs backup.json
DATABASE_URL="postgresql://..." STORE_MODE=postgres node scripts/restore-pg.mjs backup.json
```

## Verification Commands
```bash
npm run check   # Node syntax check across server, router, api/index, lib, handlers, scripts
npm run lint    # Syntax check + secret scan + SVG viewBox & dialog safety check
npm test        # Property, template, & unit tests (tests/properties.test.mjs)
```

## Commerce Ceiling (C1)
Orders are saved server-side first using integer minor-unit math (`KES` cents) and availability checks (`409 unavailable` if an item was removed/archived), then handed off via prefilled WhatsApp or email links. No payment gateway or card data is handled.
