# Security Controls & Residuals

## Implemented Controls
1. **Authentication & Session Revocation (`lib/security.js`, `api/login.js`, `api/logout.js`):**
   - Password verification uses `scrypt` / timing-safe comparison.
   - Sessions use signed HTTP-only cookies (`SameSite=Lax`, `Secure` in production/HTTPS) with 24-byte random nonces.
   - `POST /api/logout` calls `revokeSessionCookie(req)` to record revoked token hashes in memory until expiry (and `db/migrations/003_sessions_media_bytes_ratelimits.sql` defines the durable `sessions` table for multi-instance PostgreSQL deployments).
2. **CSRF & Origin Checking:**
   - State-changing endpoints (`/api/leads`, `/api/newsletter`, `/api/login`, `/api/logout`, `/api/admin/*`) enforce `isSameOrigin(req)` checking `Origin` against the request `Host` (and `TRUST_PROXY=1` forwarded host when enabled).
3. **Admin Surface Hardening:**
   - Admin studio lives at non-guessable `/bone`; `/admin` and `/admin/*` return `404`.
   - `/bone`, `/api/admin/*`, and `/api/admin/preview/:id` emit `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`.
   - `robots.txt` and dynamic `/sitemap.xml` never expose `/bone` or `/admin`.
   - Legacy `.bak` files have been deleted and dotfile/source requests return `404`.
4. **Upload Security (`lib/media.js`, `api/admin/upload.js`):**
   - Accepts only JPG and PNG verified by magic bytes (size capped at 5 MB).
   - Strips EXIF/APP/COM metadata before saving and computes SHA-256 + image `width`/`height` dimensions.
   - Media in use across products, categories, pages, posts, branding, or spotlight returns `409` on delete.
5. **Rendering & Injection Safety (`lib/render.js`, `public/index.html`, `public/admin.html`):**
   - HTML escaping (`esc()`), URL allowlist (`safeUrl()`), and JSON-LD `<` escaping (`\u003c`).
   - CSP `frame-ancestors 'self'` in `vercel.json` and zero `alert()`/`confirm()`/`prompt()`/`window.open()`.
6. **Commerce Integrity (`api/leads.js`, `lib/rules.js`):**
   - Server recalculates order totals in integer minor units from the live catalog.
   - Archived/removed catalog items return `409` with `{ unavailable }` rather than silently dropping line items.
   - Idempotency keys deduplicate retried submissions (`200` on replay).

## Known Residuals (Action Required Before Public Production)
- **Distributed revocation & rate limits:** When running multiple server instances, wire `sessions` and `rate_limits` SQL tables from migration `003` into live queries instead of the single-process in-memory maps.
- **Credentials:** Set strong `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SESSION_SECRET` in production environment variables.
- **Transport:** Set `TRUST_PROXY=1` and `FORCE_HTTPS=1` behind your production TLS terminator.
- **Media durability:** Set `MEDIA_STORAGE_MODE=postgres` (or integrate an S3/R2 bucket) on ephemeral serverless/container hosts so uploads survive restarts.
- **Email provider:** No SMTP/Resend/Postmark provider is configured; admin invites honestly fall back to `mailto:` and copyable draft text.
