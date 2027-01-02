# UNIVERSAL SMALL-SITE TEMPLATE — AI agent build spec (v2.9)

**Lineage:** mtaa-media (architecture reference) + elab-chemicals-web (functional/UX reference only — **do not copy elab's fonts, brand styling, copy, or raw assets**) + the small-website blueprint + lessons R-91…R-114 + the approved UI/UX law set. Full findings: `baseline-review-elab-chemicals-and-mtaa-media.md`.

**Reference vs. clone rule (applies to every section):** `elab-chemicals-web` is a **pattern reference, never a visual clone target**. Agents MUST NOT copy elab's fonts, font pairings, colour palette, brand identity, terminology, screenshots, or verbatim copy into another project. Agents MUST adopt elab's **desirable capabilities** (admin shell structure, live count badges, Pages & Templates builder ergonomics, asset-picker triplets, JSON error envelopes, shared fetch/debounce helpers, catalogue/spec/fact-sheet/quote-box structure, saved-first C1 hand-off, and mega-menu spotlight mechanics) translated into the target project's own tokens, fonts, and owner vocabulary.

**Method:** green-book *discipline*, green-field *execution*, small-site *sizing*. Every MUST carries a **Why** and a **Check**. Choose the simplest architecture that meets the owner's requirements, but never trade away data integrity, security, accessibility, persistence, or honest verification. PostgreSQL is the default database for dynamic sites; backend and hosting are owner-approved choices.

**v2.3 changes (non-negotiables audit against the Mtaa Institute lessons M-01…M-28):** webhooks hardened into §6.1 · admin list search/filter, soft-delete trash with restore, session-expiry draft safety, signed-in shell (§7) · standard web features baseline (§8.1) · http→https + canonical-host redirects and cache policy (§6) · UTC discipline for scheduled publishing (§7.10.1) · JPEG orientation-before-encode and PowerShell/environment lessons folded into §17 (M-04, M-22, lessons-log 2026-12-30).

**v2.4 changes (the elab dashboard standard — patterns only, no font/brand cloning):** §7.12 codifies the adaptable elab admin patterns — shell with live count badges and role-gated tabs, the Pages & Templates page builder (starter-template gallery, Auto slug, DRAFT badge, typed section palette, numbered section cards with reorder/delete), asset-picker triplets, JSON-only error envelope with concise actionable error-copy tone, hover/focus/tooltip standards, and the shared-fetch-helper + debounce client conventions — and §8.2 codifies the catalogue/product page (gallery, fact-sheet documents, quote box, related products, Product JSON-LD). §5 gains the shell routes; §13 gains dashboard checks. *Source note:* elab-chemicals-web returned 404 on re-fetch (made private or removed); §7.12/§8.2 are codified from the December 30 source review plus the owner's screenshots — re-verify against the private repo when accessible.

**v2.5 changes (commerce stance resolved — owner decision 2027-01-01):** §1 now defines three commerce tiers. **C1 is the ceiling: prices display and orders compose on-site, but every order is handed off via WhatsApp or email — no payment integration, no card fields, no pay-now flows.** New §8.3 is the C1 contract: order model saved server-side *before* hand-off opens (hand-off is transport, not storage), wa.me/mailto generation from the saved record, integer-minor-unit totals per G11, delivery as owner-entered estimate, honest stock, commerce feature switch. This reconciles v2.6 Part B's basket/order features: basket and order composition stay; checkout/payment parts are out of scope. §13/§14 updated.

**v2.8 changes (learning consolidation — sources: the unified cross-project/Mtaa-Solar/MtaaButchery lessons, the newest Mtaa Solar project lessons of 2027-01-01, the v2.7 compliance-audit protocol, and the project AGENTS.md model):**
· **Storage is an owner-constraint decision (§3):** where no object store is approved (e.g. no payment card — R2 removed on Mtaa Solar), **PostgreSQL-backed media is the approved durable alternative**, bytes and metadata separate, identical validation, thumbnails in listings; removed providers are never reintroduced without approval (**§17.8 removal hygiene** — complete archives only; GitHub web upload does not delete; repo-wide search after removals; provenance naming).
· **§17.9 hosting/CI/code traps:** database chosen before building · Neon `channel_binding` stripped for lib/pq · SQL keywords (`primary`, `day`) quoted and tested · applied migrations immutable · silent fallbacks logged · boot test after every template/helper edit · real-DB HTTP tests incl. refusals · PowerShell traps (bracketed route filenames, unbraced arrow handlers, port-holder identification) · CSS scoping (`margin:auto` in grids, shared image selectors) · partial form posts update only their columns.
· **§17.10 owner-partnership rules:** secrets never in screenshots/pastes · reference site = layout request only · categories one screen each, business content separate from offers · deployment guided one screen at a time · imported catalogues validated (prices/descriptions drift).
· **§18 compliance audit protocol:** evidence statuses, applicability labels for inherited modules, P0/P1/P2 sequencing, lineage rule, no unverified readiness claims (the v2.7 audit format, now standard).
· **§19 project AGENTS.md contract:** inspect-first workflow; the checked-out repository is authoritative; never claim a check passed unless run.
· **§16 delivery:** eight-point handoff · scope-upfront rule · screenshots before "UI done" · deployment success ≠ production verification · one complete archive.
· **§7.1:** cards-not-rows lists, plain-language labels, feature switches gate admin tabs too, usage budgets shown, one shared stylesheet across public/admin/sign-in · **§7.2:** visual builder may reuse the public page in an iframe with an edit flag · **§8:** video is a conditional module (range requests + seek tests first), social feeds need owner tokens · **§8.3:** delivery belongs to branches (no coordinates → refuse, never guess) and one ordering path · **§15:** vendor the current template per project, one canonical lessons file, owner stack overrides examples · **§6:** reset honesty (single-use tokens, identical responses) · **§13:** CI browser-QA + secret-scan + removal-search checks. The cross-project lessons independently confirm v2.5's save-the-order-before-WhatsApp rule — kept.

**v2.9 changes (inspo-agnostic rewrite — features and architecture now described on their own terms):** every normative section is rewritten without naming the pattern sources; source projects appear only in the lineage, the reference-vs-clone rule and §20 Provenance. §7.12 is now "the standard dashboard"; §7.2/§8.2/§8.3/§9/§10.3/§10.6/§18/§19 scrubbed the same way. **New must-haves folded in** (from Part B/Part C of the build-proven must-have lists and the Final-round/Later-round lessons): dashboard overview analytics (7-day chart, category share, top items, recent orders — never invented numbers) · a **Site wording** screen for every public label, per-language · categories as first-class CRUD with photo + automatic menu link · size/variant prices, multi-image items, category move by dropdown and drag · dated offers on **one offers screen**; packages modelled as items with date-window visibility in one function · fuzzy catalogue search · order operations (status filters, search, notes, customers grouped by phone, server-side basket pricing, thank-you card) · per-day opening hours with timezone order gate, dated holidays, map-pin delivery check · booking forms (LATER) · env password change overrides reset · embeds never supply follower/like counts · mobile header in normal flow (menu, search, basket) with 360px **and** 390px screenshots · footer spec (centred, logo/menu/contacts/social/map) · social links below content, never hero-level · migrations rehearsed on a copy of live data · restore proven into an **empty** database with commands in `scripts/` · handoff written incrementally · §17.9 trap: check which template file holds a block before scripted edits.

---

## 0. How an agent uses this

1. Ask the owner only what §1 lists, in one message. Never invent facts, clients, prices or results; label every placeholder.
2. Build in §12 order. A step is done only when its check passes.
3. Read a file before editing it. Patches: literal replacements, anchors that tolerate whitespace, validated before writing, saved to a file (§14, R-92/R-93/R-94).
4. Read the supplied `lessons.md`, `universal.txt`, existing project lessons and this spec before implementation. Create `docs/lessons.md` (or preserve the project's established lessons filename) on day 1. Append a dated entry in the same delivery as every production bug, near-miss, review finding, or new reusable rule. Never overwrite or silently rewrite the historical log.
5. Close every delivery with: **done / not done / not tested**, and what needs a human look (§16).
6. Before any feature, re-read the matching section here. If the task touches money, access, identity, personal data, persistence, uploads or state and this file does not cover it, inspect the relevant project context and ask the owner before making a consequential assumption.

---

## 1. Fit, owner decisions and inputs

**Use for:** brochure, portfolio, agency, catalogue, blog, lead capture, small institutional and service websites with an owner-managed dashboard.

**Commerce stance — three tiers, decided per project, no ambiguity (§8.3):** **C0** enquiry only (default) · **C1** prices display + quote basket + composed orders **handed off via WhatsApp or email** — the site never holds money, never collects card data, never shows a pay-now flow · **C2** on-site payments (checkout) — out of scope for this template entirely; when a niche truly needs to charge on-site, graduate to a maintained commerce stack. C1 is the ceiling of this document.

**Do not assume:** one server, one process, one editor, one database, Go, Node.js, a particular cloud host, or an ephemeral/persistent disk. Determine these from the owner's requirements and codebase.

**Ask once, in one concise message:** business name + one-line offer; page list; content types the owner edits; contact channels; brand colours/fonts/logo; domain; preferred backend (Go, Node.js, or open to recommendation); hosting preference/budget; expected editors and traffic; languages; required integrations; whether the site needs accounts, payments, private files, scheduled/background work or other persistent workflows.

**Backend choice is an owner decision.** Go and Node.js are both valid. Explain material trade-offs and recommend one only after inspecting the requirements. Use one backend by default. A second process/language is allowed only where a concrete requirement justifies it and the owner approves it. Do not force a Node proxy + Go API, or any framework, as a universal skeleton.

**Production-grade starting point:** begin with a premium, secure, accessible, responsive, maintainable production-grade design and architecture. "Small site" means right-sized complexity, not low quality or disposable engineering.

## 2. Golden rules — mandatory invariants

These rules apply to every project unless a rule explicitly states a narrow scope. "Small" is not an exemption from persistence, security, data integrity, accessibility or operational correctness.

| # | Rule | Why | Check |
|---|---|---|---|
| G1 | PostgreSQL is the default database for every dynamic website. JSON and JSONB complement PostgreSQL; they do not replace it. Use relational columns/tables for core entities and JSONB for flexible settings, Theme Studio configuration, page-section/block settings and extensible metadata. | File-backed authoritative state is fragile across instances, hosting platforms and concurrent writes; JSON-only data models make integrity and querying harder. | Fresh environment provisions PostgreSQL; migrations create schema; restart and multi-instance tests preserve data. Inspect schema and confirm JSONB is used only where flexible structure is appropriate. |
| G2 | No authoritative production content, users, sessions, leads, media metadata or business records in process memory or a local JSON file. Local files may be fixtures, import/export packages, caches or explicitly temporary data only. | Process memory disappears; local files may be ephemeral and are not shared across instances. | Restart/redeploy and run against two app instances; persisted records remain consistent in PostgreSQL. |
| G3 | Every schema change is a versioned, repeatable migration. Preserve IDs, relationships, content, settings, publication state and media references. Never silently discard owner data. | Ad-hoc schema edits and destructive migrations lose production content. | Apply migrations to an empty DB and a realistic previous-version DB; verify constraints, counts, relationships and rollback/restore procedure. |
| G4 | Database writes use transactions and constraints. Use parameterised queries and a repository/data-access boundary. Use locks/advisory locks only where the actual workflow requires serialisation across processes. | Partial writes, injection and cross-instance races corrupt state. | Integration tests cover transaction rollback, uniqueness, foreign keys, idempotency and concurrent mutation paths. |
| G5 | No fabricated facts, clients, prices, accreditation, testimonials, dates or results. Missing content stays missing; sample content is explicitly labelled in the data and visibly labelled to visitors. | Visitors can mistake invented material for real claims. | Fresh install shows honest empty states; sample pages show a visible sample banner; contact details use reserved `.example` values until replaced. |
| G6 | Secrets come from environment variables or a managed secret store only. No fallback literals, chat messages, source files or git history. Fail clearly when required secrets are absent or invalid. | Hard-coded or placeholder secrets cause exposure and misleading boot failures. | Boot with missing secrets fails with actionable instructions; secret scan and repository review are clean. |
| G7 | Authentication uses secure session tokens; store only token hashes where applicable. Passwords for real user accounts use Argon2id or scrypt with per-user salts. Never fake accounts or imply an invite was sent when no email provider exists. | Weak credential storage and dishonest invite UX compromise trust and access. | Tests verify password hash format, session expiry/revocation and invite acceptance; no-provider path explicitly offers mailto/copy text and says email service is not configured. |
| G8 | Every mutation follows one central security wrapper: validate trusted origin/CSRF, authenticate/authorise, validate input, execute handler. Do not let browser-supplied paths or roles determine server authority. | Incorrect ordering can expose write endpoints or bypass validation. | Unauthenticated write → 401; authenticated wrong-origin write → 403; role/ownership tests cover protected resources. |
| G9 | Public writes use server-side validation, rate limits, honeypot where appropriate, length/body limits, consent text when personal data is collected, and idempotency keys for repeatable submissions. | Bots, double submits and oversized payloads abuse the service. | Duplicate key produces one record; rate-limit boundary tests cover allowed and rejected requests; exact max body accepted and one byte over rejected. |
| G10 | Every outbound call has a bounded timeout. Retries, exponential backoff, circuit breakers, queues and asynchronous workflows are added only where the failure mode and business need justify them. Retries must be bounded and safe for idempotency. | Hung dependencies and unsafe retries can exhaust capacity or duplicate work. | Tests or fault-injection prove timeouts and safe retry behaviour; no unbounded retry loops. |
| G11 | Money that is computed or summed uses integer minor units and explicit currency. Display-only prices remain owner-entered text. | Floating-point arithmetic and ambiguous currency produce incorrect totals. | Any calculation uses integer arithmetic and tests rounding, currency and boundary cases. |
| G12 | API arrays are never `null`; return empty arrays for empty collections. Normalise nested collections before serialisation and keep defensive frontend guards. | A `null` array can crash dashboards that expect `.length`, iteration or mapping. | Empty database API response contains `[]` for every collection; dashboard renders zero-state without console errors. |
| G13 | Every admin mutation gives immediate, truthful feedback. Success is visible; failure explains what failed. A failed action must never look successful and a successful action must never be silent. | Silent saves and generic errors destroy owner trust and hide data loss. | Save/delete/upload/publish/discard/reset/duplicate/mark-read tests assert success and error feedback. |
| G14 | Read files before editing. Use bounded, whitespace-tolerant patches; validate anchors and expected counts; save patch scripts; never rely on brittle regex replacement alone. | Unbounded or unverified patches corrupt unrelated code. | Review diff; run formatter, compiler, linter and tests after each coherent patch. |
| G15 | Every fixed bug gets a regression test; use property-based tests for the bug's input space where practical and appropriate. | A one-off fix can leave adjacent edge cases broken or regress later. | Test reproduces the original failure and relevant boundaries; property test covers the invariant when useful. |
| G16 | Health and readiness are distinct. Health reports process health; readiness checks required live dependencies such as PostgreSQL and essential storage, not a retired JSON file. | A process can be running while unable to serve requests. | Health remains process-level; readiness fails when a required dependency is unavailable and recovers when restored. |
| G17 | All user-facing interfaces are accessible, keyboard-usable, responsive and tested at narrow mobile widths. Preserve visible focus and respect reduced motion. | Visual polish without accessibility excludes users and causes interaction failures. | Automated checks plus real-browser keyboard and 360px-width checks; contrast tests enforce the project's target. |

**JSON/JSONB rule:** JSON is acceptable for seed fixtures, import/export, static content bundles and portable configuration. PostgreSQL JSONB is appropriate for flexible Theme Studio tokens/presets, page-builder section/block settings and metadata whose shape legitimately varies. Core entities, ownership, statuses, relationships, dates and searchable business fields remain typed relational columns with keys, constraints and indexes.

**Do not cargo-cult infrastructure.** Redis, queues, Kubernetes, microservices, service discovery, API gateways, load balancers, circuit breakers and distributed locks are not default requirements. Add them when measured scale, deployment topology, availability or workflow semantics justify them. Reverse proxies, TLS termination and a suitable process manager are normal deployment concerns where the platform requires them.

## 3. Architecture

**Choose the architecture after discovery.** Go or Node.js may be the primary backend. Prefer one application process and one clear backend boundary unless a second process solves a demonstrated need. Server-rendered HTML with progressive enhancement is a valid default; a SPA is not required.

```text
Browser
  └── HTTPS → hosting ingress / reverse proxy / platform router
                 └── Go OR Node.js application
                       ├── PostgreSQL (authoritative relational data + JSONB)
                       ├── object storage (persistent uploads/media)
                       └── approved external services (bounded timeouts)
```

- The owner chooses the backend, or explicitly asks for a recommendation. Document the decision and why.
- Do not assume a local filesystem is persistent. Uploads and other durable files use an object-storage adapter in hosted environments. Local disk may be used for local development only where appropriate.
- **Storage backend is an owner-constraint decision.** Prefer an object-storage adapter when the owner approves a provider. Where none is available or approved (e.g. no payment card — one project removed its R2 dependency for exactly this reason), **PostgreSQL-backed media is the approved durable alternative**: bytes and metadata as separate concerns, identical content validation and serving rules, thumbnails/bounded previews in listings, reference-counted deletion as everywhere else. Never reintroduce a removed provider without explicit approval — removals follow §17.8.
- Keep one source of truth per concern: validation rules, ranking/visibility, contact details, feature switches, media usage and theme tokens must be shared across all surfaces that consume them.
- Use a clear separation between routes/controllers, domain logic, persistence/repositories, storage adapters, templates/views and static assets. Avoid needless layers.
- Keep the public API private behind the application/proxy where applicable. Expose only required routes.
- A two-process architecture is permitted when justified, documented and owner-approved; never add it merely because an old template diagram used it.

Example adaptable structure:

```text
cmd/ or src/          application entry points
internal/ or app/     domain, services, validation, auth
db/                   versioned migrations, seeds, query/repository code
web/ or templates/    server-rendered views and static assets
storage/              storage interface + local/object-storage adapters
docs/                 SECURITY.md, DESIGN_NOTES.md, lessons.md, operations/runbook
tests/                unit, integration, browser and regression tests
Dockerfile            when container deployment is selected
README.md             setup, configuration, migrations, tests and deployment
.env.example          variable names and safe example values only
```

**Inspect before changing architecture:** identify language/runtime versions, framework, database adapter, migration tool, existing queues, sessions, uploads, scheduled jobs, error/logging utilities, build system, deployment target and all write operations. Do not replace working flows just to match this example.

## 4. Data layer — PostgreSQL first

- PostgreSQL is required from the first dynamic-data implementation, in local development, automated tests, demo/staging and production. Do not defer it until traffic grows or a JSON file becomes large.
- Model core entities in relational tables with stable IDs, foreign keys, unique/check constraints, appropriate indexes and explicit publication/ownership/status columns.
- Use JSONB for genuinely flexible structures: Theme Studio theme drafts/published themes, semantic colour tokens, typography selections, page-section and post-block settings, builder configuration and extensible metadata. Do not put the entire application database into one JSONB document.
- Keep database access behind a small repository/data-access layer. Use parameterised queries. Keep transactions at the service/workflow boundary.
- Migrations are versioned, repeatable and safe to run in each environment. Use advisory locks only when required to serialise schema migration, seeding or content mutation across instances. Document lock scope and lock IDs. **Migrations are rehearsed against a copy of live data, not only against an empty database.**
- High-frequency or independently mutable operations (sessions, auth failures, rate-limit counters, idempotency records, lead inserts) should use targeted SQL operations rather than reading and rewriting a full content snapshot.
- Empty collections serialise as `[]`, never `null`. Normalise nested arrays before API output.
- Fresh database boot must seed only explicitly labelled sample content when appropriate. Seeding is idempotent. A first boot must not require an old JSON file to exist.
- Existing JSON-backed projects must provide an explicit import/migration command. Preserve IDs, relationships, content, theme settings, publication states, old slugs and media references; verify record counts and representative records before switching authority to PostgreSQL. Keep a pre-migration backup and a documented rollback/restore route.
- Runtime JSON files are never the production source of truth. JSON remains valid for fixtures, seed packages, import/export and generated snapshots that are clearly non-authoritative.
- Never assume a listening local PostgreSQL service belongs to the project. Identify the service, port and database before connecting; do not reset credentials on an unrelated service.
- Reject placeholder database URLs. Validate connection strings before boot; managed PostgreSQL providers may require TLS such as `sslmode=require`. Never expose database credentials in logs.
- Database failures must be returned/handled explicitly. A snapshot or query error must not silently render empty content or seed defaults; return an appropriate server error and log a safe diagnostic.

## 5. API contract

| Route | Auth | Purpose |
|---|---|---|
| `POST /api/login`, `POST /api/logout` | none / session | session |
| `GET /api/site` | none | published content only |
| `GET /api/admin/content` | session | everything, plus the rule table |
| `PUT /api/admin/{type}` | session | create/update/delete (`op`), depth+size limits enforced server-side |
| `POST /api/leads` | none; rate limited; idempotency key | enquiries |
| `POST /api/admin/upload`; `GET/DELETE /api/admin/media` | session | files |
| `GET /api/admin/preview/{id}` | session | any draft rendered exactly as it would publish |
| `POST /api/webhooks/{provider}` | signature (no session) | provider callbacks — HMAC-verified per §6.1 |
| `GET /api/admin/activity`, `/flags`, `/profile` | session | dashboard shell data: audit feed, feature switches, signed-in profile — the shell is server-fed (§7.12) |

Errors: `{"error": "...", "errors": [{"path": "title", "label": "Title", "message": "Title is required"}]}` — `path` must let the UI find the field. Codes: 400 unreadable, 401, 403, 409 duplicate, 413, 422 rules, 429.

---

## 6. Security (MUST, sized small)

- Admin email + password (12+) from env, constant-time compare (G5, G6).
- Random session token (≥24 bytes); store only its hash; 8 h expiry; prune expired sessions on every write. Cookie `HttpOnly; SameSite=Strict; Secure` on https.
- **Lockout per visitor** (5 failures / 15 min keyed by the client IP from the trusted source below), **never global** — mtaa's shared list let a stranger lock the owner out. **Degradation to watch:** behind a proxy that is not configured as trusted, every visitor shares one address and the lockout silently becomes global again — set the trusted-proxy flag at deploy (e.g. `TRUST_PROXY=1` behind Cloudflare, with ingress locked to Cloudflare) and re-run the two-visitor check after any ingress change. *Check:* six bad sign-ins from IP A; IP B still signs in — repeated behind the production proxy before go-live.
- Check `Origin` on every non-GET; Node proxies an explicit allow-list of API paths; the browser never chooses an API path.
- Escape all output including attributes and JSON inlined in `<script>` (`<` → `\u003c`). Never insert owner text as raw HTML.
- Limit every request body (one shared limit constant for the same payload at both layers — review M4). Validate on the server even if the browser already did.
- **Trust exactly one IP source**, chosen at deploy time: direct → socket address; Cloudflare-locked → `CF-Connecting-IP`. Never raw `X-Forwarded-For` (review E6).
- Uploads: detect type from content (magic bytes), allow-list extensions, size caps per kind, random hex filename, **no SVG/HTML uploads**, serve with `nosniff`. **Strip EXIF/GPS from JPG/PNG/WebP, keeping JPEG rotation** — at upload time *and* via a one-off maintenance command for files uploaded before the rule existed; disclose the residuals in the delivery note: videos and PDFs keep their metadata, and copies already downloaded cannot be recalled.
- Headers: nosniff, frame-ancestors `'self'`, Referrer-Policy, HSTS on https. Admin and login pages `noindex`.
- Public forms: rate limit, honeypot field, length limits, consent text where personal data is collected (check local law).
- Webhooks: **non-negotiables in §6.1** — no exceptions, including "temporary" integrations.
- Password reset (when it exists): one-time tokens, single use, expiry, and **identical responses whether or not the email matches** — no account enumeration. Without an email sender, ship the honest mailto/copy hand-off (G7) and never expose a reset promise. An env password change **overrides** any outstanding reset link.
- Redirect `http→https` and every non-canonical host to the one canonical origin (301). Static assets: hashed filenames + `Cache-Control: immutable`; HTML: short TTL or no-cache.
- `GET /healthz` (process up) and `/readyz` (required dependencies, including PostgreSQL, reachable) for the process manager.

**LATER — only on their trigger:** TOTP two-step (second editor); signed URLs + watermarked three-tier media pipeline (private masters / public previews / restricted renditions) and AES-128 HLS (private client files); Cloudflare-only ingress; granular RBAC and append-only audit ledger when multiple roles or compliance needs require them. PostgreSQL is not a LATER item.

### 6.1 Webhooks — non-negotiables (inbound and outbound)

1. **Verify before parsing.** The HMAC signature is computed over the raw, unparsed request body exactly as received and compared in constant time. A missing or invalid signature → `401`; nothing is processed and nothing trusted.
2. **No secret, no endpoint.** The signing secret comes from env (G6); boot fails or the route returns 503-until-configured. An unverified webhook endpoint never ships, not even behind a feature switch.
3. **Replay window.** Where the provider signs a timestamp, reject deliveries outside ±5 minutes; where it does not, key idempotency on the delivery id (rule 5).
4. **Event allow-list.** Handle only known event types. Unknown types are acknowledged `200` and logged — providers retry failures indefinitely otherwise.
5. **Idempotent by delivery id.** Providers retry; side effects key on the delivery/event id so a replayed delivery changes nothing (same discipline as G9).
6. **Ack fast, work small.** Return 2xx after the minimal durable work. Anything heavier waits for a justified queue (§2 — do not add a queue just for this).
7. **Log safely.** Event type, id and status only — never the secret and never full payloads containing personal data.

*Check:* tampered body → 401 · same delivery twice → one effect · secret unset → endpoint disabled at boot · unknown event → 200 + a log line.

---

## 7. Dashboard — WordPress-grade, small-site-sized

Target: the owner runs the whole site without a developer — **every page, section, menu, image (logo, favicon, hero), and blog post can be added, edited, deleted** from here. One block engine powers pages *and* posts; one rule table powers every form.

Layout: sidebar grouped (Overview, Inbox, Pages, Blog, Portfolio/Services, Media, Menus, Settings); full-height background with a sticky scrolling inner list. Page `overflow: hidden` breaks sticky — use `overflow: clip` (§14 trap R-111; verify by scrolling in a browser).

### 7.1 Every form and list (all screens)
- **One canonical validation/rule table** in the chosen backend, served to the UI: red `*` on required fields, live character counters (characters, not bytes), and identical messages on client and server.
- Errors: red outline on the field, reason under it, summary at top with jump links. Success or failure message after every save, delete, upload; it survives a reload.
- Confirm destructive actions; **Delete lives far from Save** (§10.5). Reorder: drag plus Top / Up / Down / Bottom buttons. Long lists paginate or cap with "see more".
- Business limits (e.g. 8 homepage slots) warn when ticked, enforced by the server. Password show/hide; visible labels; keyboard usable; login form neumorphic (§10.4).
- **Admin lists search, filter and sort server-side** once past ~20 records; the query string carries the state so filtered views survive reload and are shareable. Empty lists say so and offer the action that fills them ("Add your first page") — never a blank panel.
- **Session expiry never destroys work.** On a mid-edit 401: warn, keep the draft locally, offer sign-in again, restore the draft on return. Owner input is never silently discarded (pairs with R-95: stale servers fail with a clear message, not a stack trace).
- **Cards, not rows:** record lists render as grids of cards (image, title, Edit, Delete) with pop-up editing — plain expanding rows are not a dashboard. One screen per category, reachable from a collapsible grouped sidebar. Labels are plain words — raw field names (`photo_id`, `button_url`) never reach an owner-facing form.
- **Feature switches gate the admin too:** a disabled module (blog, commerce) hides its admin tab, not only its public surfaces (R-101 on both sides).
- **Server-enforced budgets show usage:** limits like "8 favourites" are enforced server-side and the UI displays used and remaining slots.
- **One stylesheet for all chrome:** public, admin and sign-in share the CSS — a visual fix applied to one surface must reach the others, verified on all three.

### 7.2 Pages and sections (the WordPress "Pages" equivalent)
- Any page at `/{slug}`: create, edit, delete; `draft | published | archived` status — **delete is soft by default**: owner content moves to archived (trash) and is restorable from a Trash filter/view; permanent purge is a separate, confirmed action. Rename with an automatic 301 from the old address; per-page meta title, description, share image, canonical, noindex.
- A page body is an **ordered list of typed sections** (blocks): hero, text+image split, feature cards, steps, FAQ, pricing, gallery, quote/testimonial band, embed/video with poster fallback, contact band. Each type has named fields + rules; every picture field carries an alt.
- Sections are added, edited, deleted, reordered, shown/hidden independently. The homepage is a page whose sections the owner can reorder and hide (the ordered-sections pattern).
- **Section templates:** "Add section" opens a library of pre-filled, ready-to-edit section types (shipped in `seed/`, labelled as samples). The owner can save a configured section into the library and reuse it on any page. Templates never render publicly.
- **Page templates:** the new-page dialog offers starting patterns (Landing, Service, About, Blank) that pre-populate a section stack, plus **"duplicate existing page"** and "save this page as a template".
- **Preview:** any draft renders exactly as it would publish on an admin-only route — the same render function, no separate preview code path (R-112). A visual builder MAY additionally reuse the public page in an iframe with an edit flag for signed-in users — the public render stays the only renderer.

### 7.3 Blog (rich, dynamic)
- Full CRUD at `/blog/{slug}`; statuses `draft | scheduled | published | archived` (`in_review` only when a second editor exists). A scheduled post carries `publishAt` and renders public only when due — a render-time check, no cron. Drafts are 404 to the public even with the URL; admin preview shows them.
- Content uses the **same section engine as pages** — one validator, one renderer, no bespoke blog markup.
- Taxonomy: one category per post (category pages exist), free tags, author with a profile, `featured` flag drives the homepage strip and related lists — all ranked by the one shared ranking function.
- Per-post SEO: meta title/description, share image (falls back to the hero image), canonical, noindex; slug validated by rule; **renaming keeps a 301 from every previous slug** (store old slugs on the post).
- Surfaces: index with fixed count + "see more", category page, related posts, prev/next, reading time, share bar, hero image with alt, sidebar with related posts + CTA. The blog visibility switch removes the menu link, the homepage section, sidebars **and** the routes (R-101).
- No comments (§14): contact and WhatsApp are the conversation.

### 7.4 Media
Library: upload, preview, replace, delete with "used in" blocking and a say-where list; logo, favicon, hero images and every picture field choose from the library through one picker; alt text required; EXIF stripped at upload (§6).

### 7.5 Menus and settings
Nested menu editor (drag + buttons) with validated links, dropdowns and the mega-menu spotlight column configurable. Settings: contacts, social links and feature switches — each switch checked at every surface that renders the feature (R-101). Logo and favicon live under Branding. Enquiry inbox: read/unread, saved copy of every lead, reply hand-off to mailto/WhatsApp. A **Site wording** screen exposes every public label and string for editing, with per-language fields when multilingual — moving text between stores silently drops translations.

---

### 7.6 Navigation and separation of concerns — mandatory

The owner dashboard MUST keep distinct concerns in distinct destinations. Required areas (or clear equivalents): **Overview, Pages, Blog, Media, Inbox, Appearance, Branding, Users, Settings**. Add **Menus** where navigation is owner-managed.

- **Appearance** is Theme Studio only: colour tokens, presets, fonts, live preview, draft/publish/discard/reset.
- **Branding** is separate: site name, tagline, one-line offer, logo and favicon.
- **Users** is separate: editor invites/team management. Never bundle it into Appearance or Settings.
- **Settings** contains contact details, social links and feature switches.
- Overview shows useful counts and unread inbox count. Inbox supports read/unread and reply hand-off to email/WhatsApp. Where real data exists, Overview adds a 7-day activity chart, category share, top items and recent orders — never charts of invented numbers (G5).
- The admin shell shows the signed-in account and a **Sign out** action on every screen; expired sessions route to sign-in with a return-to path, never a dead end.

### 7.7 Editing interaction — mandatory

- Every Edit action opens a modal/dialog; never render the editor inline below a list.
- Each modal has a clear title, close button, Esc close, backdrop close, Save inside the modal and destructive actions separated from Save.
- Section editing opens its own modal from the page editor. Media selection opens a picker modal.
- All owner-facing image fields use the Media picker. No raw Image URL text fields.
- Reorder controls support drag where practical and keyboard-accessible Top / Up / Down / Bottom actions.
- Disabled controls explain why. Destructive actions require confirmation.

### 7.8 Mutation feedback and validation — mandatory everywhere

- Every mutation (save, update, delete, duplicate, upload, publish, discard, reset, mark read) MUST show a toast or equivalent persistent, accessible feedback.
- Success uses a clear success state; failure uses a clear error state and says what failed, not merely "Error".
- Server validation errors use `{error, errors:[{path,label,message}]}` with stable field paths.
- On validation failure the UI clears old errors, highlights the invalid field, shows its message below the field, shows a form-level summary and focuses the first invalid field.
- Optimistic UI must roll back on failure. No silent mutation.

### 7.9 Media library — mandatory

- Upload requires meaningful alt text for images. Default image allow-list is JPEG and PNG; add WebP only when the full sanitisation/metadata pipeline supports it. Detect file type from content, enforce per-kind size caps, use random storage keys, reject SVG/HTML uploads unless a separately reviewed safe pipeline is explicitly required, and serve with `X-Content-Type-Options: nosniff`.
- Strip EXIF/GPS metadata from supported image formats while preserving required image orientation. Provide a one-off maintenance command for legacy media uploaded before the rule. Disclose formats not stripped and the fact that previously downloaded copies cannot be recalled.
- Compute SHA-256 over the sanitised/stripped image bytes and reject duplicate uploads with 409. Store the hash and provide a migration/backfill for legacy records.
- Track usage across site logo, favicon, share image, pages, posts, sections, section items and every content block. The server is authoritative.
- Media cards show "In use" and where used. Reuse is allowed; deleting in-use media is blocked in UI and API (409 with `usedIn`). Bulk delete applies only to unused media.
- Media picker shows the current selection and usage state.

### 7.10 Admin dashboard must-haves — mandatory contract

Every future website dashboard MUST implement this contract. These are required for owner-managed sites, not optional polish.

#### 7.10.1 Blog — WordPress-grade minimum

- Post fields: title, slug, status (`draft | published | scheduled | archived`), `publishAt`, excerpt, category, tags, author, featured, hero image + alt, share image, meta title/description, noindex, sample, sections and blocks.
- Shared content block types: paragraph (safe `[label](url)` links and `**bold**`), H2/H3 heading, Media-picker image with required alt + caption, quote + attribution, ordered/unordered list and divider. Blocks can be reordered and deleted.
- Public posts render hero, sections, blocks and share actions (WhatsApp, X, Facebook, Email, Copy link).
- Draft posts are 404 publicly; admin preview renders drafts using the same render path as publication. Scheduled posts become public at `publishAt` without requiring a restart or cron when render-time checks are sufficient. Old slugs 301. Times are stored and compared in **UTC** and displayed in the site's local timezone — a timezone mismatch silently publishes posts early or late.
- Turning Blog off removes its nav link, homepage section, sidebars and public routes everywhere. Rich WYSIWYG, galleries and embeds are later enhancements, not a reason to omit the basic block contract.

#### 7.10.2 Theme Studio, Branding and settings

- Theme Studio exposes 10 semantic colour tokens: `bg`, `surface`, `surfaceAlt`, `text`, `muted`, `primary`, `primaryInk`, `accent`, `line`, `ring`; four usable presets; heading/body font selectors; desktop/mobile preview; draft, publish, discard, reset and restore-default workflows.
- Preview uses the same templates and tokens as public pages. Unsaved drafts never affect visitors. Publish updates all public routes without a restart.
- Validate HEX, palette and font identifiers server-side. Reject arbitrary CSS, JavaScript, executable values and unapproved external font URLs. Malformed theme data falls back to the approved default and never blocks public rendering.
- Contrast validation checks applicable text/surface pairs, buttons, links, focus rings and form errors. Enforce the project's 7:1 text contrast target and block publication of failing combinations. Test every preset.
- Theme configuration persists in PostgreSQL JSONB and remains independent of content, routes, menus, SEO and publication state.
- Branding stores site name, tagline, one-line offer, logo and favicon. Logo/favicon use the Media picker. Social URLs (Facebook, X, Instagram, LinkedIn, YouTube, TikTok) render in the public footer.
- Feature switches use labelled toggle controls, not naked checkboxes. Verify each switch on every surface that renders the feature.

#### 7.10.3 Dashboard interaction and visual rules

- Buttons have a clear hover response (approximately scale 1.04) and pressed response (approximately 0.97), without causing layout shift. Visible focus rings are never removed.
- Admin tooltips/hints are concise (maximum six words) and available to keyboard users where relevant.
- Destructive controls are visually separated from Save. Disabled controls explain why.
- "No index" includes an explanation such as "(hide from search engines)".
- Forms have visible labels, keyboard support, loading states and natural-width action buttons. Avoid oversized full-width Save buttons without a design reason.
- Mega menus remain reachable across hover gaps, support `:focus-within`/keyboard interaction, and collapse to an accessible mobile accordion.

#### 7.10.4 Backend and rendering invariants

- JSON arrays are never `null`: initialise/normalise `Pages`, `Posts`, `Media`, `Leads`, `Sections`, `Items`, `Blocks`, `Tags`, `OldSlugs` and any other collection before encoding.
- Server validates block types and image-block alt text; reject unknown block types.
- Media usage checks include post blocks and all other image references; never rely on frontend-only usage logic.
- Duplicate upload checks hash the stripped bytes before storage.
- In Go templates, register every custom template function in `template.FuncMap` before `ParseFS`/template parsing. Boot-test after changing template functions; missing functions can panic at startup.
- Escape all content and attributes. Use a safe URL allow-list for rich-text links. JSON-LD must escape `<` as `\u003c`.
- If no email provider exists, invite UI creates a `mailto:` draft and copyable invite text and explicitly says no email service is configured. Do not create fake accounts. Real accounts require a users schema, secure password hashing, invite acceptance and per-user sessions.

#### 7.10.5 Acceptance checks

- Boot succeeds; public home, `/admin`, `/login`, `/healthz` and `/readyz` respond appropriately.
- Every admin mutation shows correct success/error feedback. Invalid form save shows red/invalid field state, field message, summary and focus.
- Uploading the same image twice: second request returns 409 and a clear error toast.
- Media used in a post block or page section cannot be deleted through UI or API; bulk delete affects only unused media.
- Blog blocks render correctly; safe links work; bold works; image alt/caption are present. Drafts are private; preview works; scheduled publication and old-slug redirects work.
- Appearance publish persists after reload and restart; malformed theme falls back safely. Branding persists; footer social links render.
- Blog switch off removes link, section, sidebar and route.
- No raw image URL fields remain in owner-facing editors; all image selections use Media picker.
- Tooltips/hints stay within six words; focus remains visible; mega menu remains keyboard- and pointer-reachable.

### 7.11 Theme Studio — detailed specification

Every owner-managed website must include a first-class **Appearance (Theme Studio)** area and a separate **Branding** area in its dashboard. Owners must be able to change the visual identity without editing source code or redeploying.

### Colour management

Expose individual colour pickers and validated HEX inputs for all 10 semantic tokens: page background (`bg`), surface (`surface`), secondary surface (`surfaceAlt`), primary text (`text`), secondary text (`muted`), primary brand (`primary`), primary button text (`primaryInk`), accent (`accent`), borders (`line`) and focus/interaction (`ring`). All components consume central semantic tokens; hardcoded component-level brand colours are prohibited.

### Presets

Provide four one-click starting presets: Mtaa Green (natural), Solar Navy (premium/corporate), Earth Energy (warm/organic), and Modern Charcoal (minimal/technical). Presets populate all colour roles; owners can customise individual tokens and save a custom theme. Every preset must pass accessibility validation.

### Typography

Provide independent heading and body selectors from the approved font pool in §10.2, plus deterministic system fallbacks. Only offer a font when its actual licensed asset is present and verified; do not expose a missing font such as Mtaa Sans or a CSS-referenced but unfetched font such as Roboto. Self-host selected WOFF2 assets where licensing permits; never depend on an external font service for core rendering. Use `font-display: swap`, sensible fallback stacks and no more than two primary families plus monospace.

### Live preview and publication

Preview desktop and mobile navigation, hero, headings, body, buttons, links, cards, forms and footer before publication. Unsaved changes must not affect public visitors. Provide draft save, publish, discard/reset and restore-default workflows. The preview must use the same templates and semantic tokens as production. Publishing updates all public routes without a server restart.

### Persistence and security

Persist theme configuration in PostgreSQL JSONB through a transaction. Do not use a local JSON file as the authoritative store. Validate palette identifiers, font identifiers and every HEX value server-side. Reject arbitrary CSS, JavaScript, external font URLs and executable values. A malformed theme must never prevent public pages rendering. Theme configuration must survive process restart and be independent of content, menus, URLs, SEO metadata and publication state.

### Accessibility

Run contrast validation for applicable text/surface pairs, primary and accent buttons, links, focus states and form errors. Validate accent-on-primary and focus-ring visibility as well as foreground/background pairs. Enforce the template's 7:1 text contrast target. Display contrast ratios and block publishing of failing combinations; preserve visible keyboard focus and reduced-motion support. Test every preset.

### Architecture

`Owner dashboard → Theme configuration → Server validation → Persistent store → Central theme stylesheet → Every public page`. Theme settings are not page content. A rebrand must not change content, routes, SEO, media or functionality.

### Acceptance checks

- Every public page consumes central design tokens.
- No hardcoded brand colours remain in component styles.
- All presets render and pass contrast checks.
- Font choices use local assets or deterministic system fallbacks.
- Unsaved preview does not change public visitors' theme.
- Publishing applies globally without restarting the server.
- Reload and restart preserve the selected theme.
- Invalid HEX, palette and font values are rejected server-side.
- Desktop and mobile previews match published rendering.
- Reset restores the approved default theme.
- Existing content, navigation, SEO and CMS workflows remain unchanged.

### Lessons log

Separate visual identity from content and application logic. A website owner may need to rebrand after launch; hardcoded design values make this expensive and inconsistent. All visual identity must use central semantic tokens and a persistent owner-managed Theme Studio. Test by changing, publishing, reloading and restarting, then verify every public route and confirm content, navigation, SEO and functionality remain intact.

### 7.12 Dashboard anatomy — the standard (MUST)

The owner-facing dashboard baseline, distilled from production builds (§20 Provenance). Every project with a dashboard implements this; it is the standard, not a nice-to-have.

**Shell**

- Fixed left sidebar with the **signed-in account email at the very top**; items: Dashboard Overview, then one item per business area, then Staff & Permissions (role-gated) and My Profile.
- **Live count badges** on content tabs (e.g. Products & Catalog `46`, Quote Requests `1`) — numbers come from the server payload, never hardcoded in the client, and update after every mutation (G13).
- The active item is visually filled; every item is keyboard-reachable; role-gated items are **hidden, not merely disabled**, for accounts without the capability (client hiding is cosmetic — the server enforces RBAC on each route).
- Minimum tab set for a catalogue niche: **Overview · Products & Catalog · Quote Requests · Editorial & Blog · Pages & Templates · Menus & Spotlights · Site & Branches · Staff & Permissions · My Profile** — adapt labels to the niche, never drop the concerns (see §7.6).

**Pages & Templates — the page builder**

- Two panes: left = saved pages plus the **starter-template gallery**; right = the builder for the open page.
- **Starter-template gallery:** named cards, each with a one-line owner-language description and a one-click create (+). Minimum four per project, in the owner's vocabulary — for example: *About/Story Split* — "hero + left/right photo split + key value cards + CTA banner"; *Solutions/Services Grid* — "hero banner + multi-card capability grid + featured product showcase"; *Compliance & Policy Guide* — "expandable principles/FAQs + optional read-only PDF viewer"; *Campaign/Industry Landing* — "high-conversion hero + featured products + direct CTA banner".
- **Empty states teach:** "No custom pages saved yet. Pick a starter template below to create one." — every empty panel names its fix (§7.1).
- **Builder header:** page title; slug field with an **Auto** button that regenerates the slug from the title; a **DRAFT/PUBLISHED status badge always visible** beside the builder name; the public reference path shown in monospace (`/about-split-7482` — slug + short id).
- **Typed section palette:** one `+` button per section type — the reference row: `+ Text · + Split Photo · + Grid Cards · + Accordions · + Products · + CTA Banner · + PDF` — chosen from the §7.2 type list per project; a click appends the section instantly and opens it for inline edit. No modal detour to add a section.
- **Section cards:** numbered with a type label (`#1 · SPLIT-MEDIA`); the card header carries **up/down reorder arrows and a visually distinct red delete** (confirmed); per-type fields sit inline in the card (label, title, media-position select, body textarea with an instructive placeholder).
- **Hero/banner groups** with a labelled field per line (company/eyebrow line, breadcrumb line, heading, description); optional fields read "(Optional)" on the label.

**Asset-picker triplets (every image field)**

- The asset-picker triplet: current selection as a **thumbnail button** + a **monospace path readout** (`/images/… or https://…`) + **Upload** + **Library** actions side by side. Upload and Library are the primary flow (M-08 Media picker); the path field is display, not hand-typed input.

**Feedback and error copy**

- One wrapper guarantees **JSON errors, never HTML error pages** inside the dashboard (G8; one server-side auth wrapper for every admin route).
- Error copy is short, actionable, honest. The reference tone: "Unauthorized. Please sign in again." · "Forbidden: insufficient permissions." · "Blocked by CSRF origin check." · "Invalid email or password." (never "user not found" — no account enumeration) · "Enter a valid email and password."
- Every mutation reports success/error naming the action (G13); validation highlights the field and focuses it (§7.8); destructive actions confirm (§7.7).

**Hover, focus and machine values**

- Every interactive control has a visible hover state (~150 ms transitions); buttons hover-scale ≈ 1.04 and press ≈ 0.97 without layout shift (M-14); focus rings are never removed.
- `title` tooltips ≤ 6 words on admin controls (M-15); disabled controls say why (§10.5).
- **Monospace for machine values only:** slugs, reference paths, file paths, ids, DRAFT badges — never body text (§10.6).

**Client conventions (the hooks layer)**

- **One shared JSON fetch helper** for every admin call: JSON headers, same-origin credentials, bounded timeout (G10), and one place that maps status codes to the `{ok, error, errors}` envelope. Components never open raw `fetch` individually.
- **Debounce every input that triggers work** (slug auto-generation, search) — one debounce utility, reused everywhere.
- Optimistic UI where safe, with rollback on failure (§7.8).
- The shell is server-fed from one bootstrap read: counts, feature switches (flags), profile, capabilities. No hardcoded nav counts, no client-only role checks.

**Server surface the shell assumes**

- `/api/admin/activity` (audit feed) · `/flags` (feature switches) · `/profile` · `/site` · `/users` · `/invites` · `/media` · `/pages` · `/products` · `/quotes` — each with server-side capability checks. This route set is the reference map.

## 8. Public site

- Pages: home, one per service/category, portfolio/catalogue, a permanent page per item, contact, blog (§7.3), 404. Short readable URLs; renames/removals 301-redirect; **match routes on whole segments** (`/blog` must not catch `/blogs-and-seo` — R-107).
- Service page order: hero → problem/what we do/why it matters → details → pricing beside its own section → proof → questions → related services → contact form. A short plain answer near the top (AI-extractable).
- Lists show a fixed number with "see more"; ranked by the one shared function. Cards open a pop-up **and** link to the item's own page; the pop-up reads the same source as the pages (R-112).
- Contact: email + WhatsApp/phone, prefilled message, saved copy of the enquiry.
- Media: lazy load; autoplay only muted and on screen, with a **visible pause control, default playing, hover pauses temporarily and always resumes** (R-102); respect reduced motion. Carousels pause on hover and resume. Framed third-party sites may refuse: always a picture fallback; embed checks read `frame-ancestors` values the way a browser does (R-110). The hero may be an image, video or YouTube embed — poster fallback mandatory (video is a conditional module, see below). Social feeds need the owner's API token — pasted post links are the approved no-setup fallback — and **embeds cannot supply follower or like counts: never display invented counts** (G5). Video is a **conditional module**: upload validation, durable storage, range requests (`http.ServeContent`-style), poster fallback and browser seek tests before any support claim. Social feeds need the owner's API token — pasted post links are the approved no-setup fallback.
- Design base: colour variables, one type pair, 4/8 px spacing, contrast 7:1 (R-103), focus visible, works at 360 px, `[hidden]{display:none!important}` (R-108). Compile CSS for production; never ship the Tailwind play CDN.

### Standard web features — the baseline (non-negotiable)

- `<html lang>` matches the site language; one `<h1>` per page; landmark elements (header/nav/main/footer); a **skip-to-content** link as the first focusable element; form fields carry `autocomplete` (name, email, tel).
- **Favicon set** from Branding: favicon.ico + 32px/180px PNG + apple-touch-icon + `theme-color` — no default-blank tab icon.
- **Custom 404** (search or top links + a CTA) and a plain **500** page rendered from the same templates. A stack trace or framework error page never reaches a visitor.
- **Visible breadcrumbs** on nested pages, matching the BreadcrumbList JSON-LD (§9).
- Images always declare `width`/`height` (no layout shift); `srcset`/`sizes` when sized variants exist; lazy-load below the fold.
- One URL form per route: trailing-slash and non-canonical-host variants 301 to the canonical one (§6).
- Nothing user-critical depends on a third-party script or font CDN; server-rendered features work with JavaScript disabled (progressive enhancement).
- Dates render in the site's timezone from UTC storage; every public page carries meta description, canonical and OG tags (§9).
- **Footer:** centred maximum width; full logo, short menu, contacts, social links and an optional map embed.
- A **labelled back-to-top** control on long pages; social links render below content — never at hero level; forms sit on plain backgrounds.
- Multilingual scope: per-language content fields, right-to-left mirror support when an RTL language is in scope, `hreflang` on alternates.

### Catalogue & product pages (mandatory shape when the site lists items)

Trigger: the owner sells, quotes or lists products/services (§1 decides). Then both sides of the catalogue module are mandatory.

**Admin — Products & Catalog**

- Product CRUD on the rule table: name, auto-generated slug, category/taxonomy, summary, description, spec table (key/value pairs), gallery images (Media picker, alt required), attached documents (PDF fact sheets / SDS / TDS via media), status + featured flags, related products. Items carry **size/variant choices with per-variant display prices**, several gallery images and (conditionally, §8) video; items move between categories by dropdown and drag.
- **Categories are first-class:** add, rename, reorder, delete when empty, a category photo (Media picker), and an automatic menu link when a category is created.
- The tab feeds the shell count badge; per-product draft/publish; bulk actions limited to safe operations (§7.1).

**Public — permanent product page at `/products/{slug}`**

- Gallery with thumbnails and lightbox (§10.9 #6); images declare width/height.
- Spec table with right-aligned, tabular-num values (§10.6).
- **Documents block: downloadable fact sheets (SDS/TDS/datasheets) with clear download actions** — for technical and B2B niches this is the trust content.
- **"Quote this product" box**: opens the enquiry prefilled with the product context (`/contact?product=x`), and when the RFQ basket module is on, adds the product to the basket (§8 funnel step 4, LATER trigger).
- Related products; visible breadcrumbs matching BreadcrumbList; `Product` JSON-LD; permanent OG image (§9; LATER: generated, watermarked).
- Catalogue index: server-side **fuzzy** search (debounced client), category filters, fixed count + "see more", cards open the pop-up **and** the product page (§8).

### Orders and quote hand-off — the C1 tier (§1; no on-site payments)

Prices show, orders compose, and the owner receives them **via WhatsApp or email**. No payment integration, no card fields, no "pay now", no site-held funds — that is C2 and it is out of scope.

**Order model (saved, not just sent)**

- A quote/order record: reference (`RFQ-7482` style — prefix + short id), customer contact (name, phone, email, optional region), **line items** (product ref, quantity, unit price as the owner's display string), optional delivery zone + estimate, note, **channel** (`whatsapp | email`), status `pending | handled` with handledBy/handledAt/notes.
- Submitted like any public write (G9): rate limited, honeypot, idempotency key, body limits. **The record is saved server-side first**; the hand-off message is generated *from the saved record*, never from client state. A lost WhatsApp message must never lose an order.
- Orders land in the same enquiry inbox with read/unread and handled/notes workflow (§7) — the inbox copy is the source of truth.

**Hand-off (transport only)**

- **WhatsApp:** `wa.me` deep link with the full order text prefilled — reference, line items, quantities, total, delivery estimate, customer contact. Watch URL length; if the text exceeds WhatsApp's practical link size, shorten the message and keep the full record in the inbox (offer the email channel).
- **Email:** `mailto:` draft with the same content; when an email provider exists (LATER), the server sends it and says so honestly (G7 no-provider rule — never imply a send that did not happen).
- **One generator, one source:** hand-off text is rendered from the saved record by the same function everywhere (R-112). The message matches the inbox record line-for-line.

**Order operations (admin)**

- The orders list filters by status, searches, and keeps notes per order; **customers group by phone number** so repeat buyers are one record.
- **Basket pricing is computed server-side** — the client displays what the server computed, never its own math.
- After hand-off the customer sees a **thank-you card** with the order reference.

**Totals and money (G11 wired in)**

- Unit prices are the owner's display strings. The **moment anything is summed** — line extension, basket total, delivery estimate — it is integer minor units with an explicit currency, converted to display once at the edge. No float math, no string arithmetic, no hidden rounding.
- Delivery/shipping is an **estimate** composed into the order: zones and rates are owner-entered data (never invented — G5), computed in integer minor units, and labelled "estimate" wherever shown.

**Honest stock and the commerce switch**

- If stock is shown, it is real data with honest states (in stock / out of stock / made to order). No fake scarcity, no countdown pressure (G4).
- The whole module sits behind a feature switch: **off = no prices, no basket, no order buttons on any surface** (R-101). Unit prices display exactly as the owner typed them (§17.5); only computed totals use the G11 pipeline.

**Offers and packages (one home)**

- Dated offers and package deals are managed on **one offers screen** and applied to items — never re-entered per item.
- A package/bundle is modelled as an item, so it reuses the basket, pricing and pages; its date-window visibility is enforced in one place (a single query/function) and hidden by date.

**Delivery and branches (when delivery exists)**

- Delivery radius and coordinates belong to the **branch**; an order records its branch. A branch without coordinates **refuses delivery** rather than guessing (G5). Delivery eligibility is checked by the customer's **map pin** within the branch radius.
- **Per-day opening hours** with a timezone-aware open/closed check gate order times; dated holidays close ordering with a custom message, and the ticker announces it.
- **One ordering path:** one basket button, one side panel, one product page — duplicate entry points confuse customers and owners alike.
- Scheduled order/notification email (if any) runs from a secret-protected endpoint; free cron timing is approximate — never promise minute precision.

*Check:* same idempotency key twice → one order · the WhatsApp/email hand-off text matches the saved record line-for-line · a product deleted before hand-off → basket blocks or resolves with a clear message, never a silent drop · totals verified as integer math by test · switch off removes every commerce surface.

### Conversion — the business layer (every niche)

The site exists to produce enquiries, so the funnel is specified, not left to taste:
1. **Land** — specific headline, oversized CTA, the actual product shown, a share image that survives WhatsApp, sub-second load.
2. **Understand** — the service-page order above; a short plain AI answer near the top so AI search can quote the offer.
3. **Trust** — only real work and real figures (G4); outcome metrics in tabular nums; team, branches and a document library where the niche needs them.
4. **Act, low friction** — floating WhatsApp/Call/Email dock; every surface ends in a CTA; the chosen context travels into the form (`/contact?service=x` prefills the message); LATER: an RFQ quote basket for catalogue niches.
5. **Capture reliably** — idempotency key + honeypot + rate limit (G8); saved copy of every enquiry; consent text where personal data is collected.
6. **Follow up** — inbox with read/unread, reply hand-off to mailto/WhatsApp prefilled with the enquiry; LATER: handled/notes states and an owner email alert.
7. **Re-sell** — "pairs well with"/related strip on every service page, featured work and blog on the homepage, offers in the ticker, the mega-menu spotlight column for what to push now.
8. **Measure** — privacy-light first-party view counts and PageSpeed in the dashboard; no cookie-banner analytics (§14).

Not in this class of site: online checkout held by the site (§1 — C1 hands orders off via WhatsApp/email; only C2, out of scope, takes payments), comments, newsletter pop-ups, fake scarcity or filler badges (G4, §10.6). When a niche needs on-site payments, graduate to C2 outside this template — taking the green-book money rules (G11) with it.

---

## 9. SEO and AI answers

Unique title and description per page; one `h1`; canonical; Open Graph with a **permanent** image (never an expiring URL); JSON-LD (`Organization`, `BreadcrumbList`, `Service`/`CreativeWork`, `FAQPage`); `sitemap.xml` with all public pages; `robots.txt`; alt text everywhere. Same HTML for visitors and crawlers; `SITE_URL` set to the real domain. LATER on trigger: generated, watermarked OG images, `<image:image>` sitemap entries.

---

## 10. UI system

### 10.1 Design tokens — five, one screen, never hand-typed values

| Token | Rule |
|---|---|
| 1 Colour roles | Named by job, not hue: `--bg, --surface, --text, --muted, --primary` (+ `--accent`, `--ring`). Swap the roles → dark mode for free. Gray is tinted slightly blue. In dark mode, desaturate brand colours and tint text instead of pure black. |
| 2 Spacing | Every gap is a multiple of 4 (4/8/16/24/32). More side padding than top. Headings: more space above than below. Stack text spaced by the smaller text's height. |
| 3 Type | Exactly four sizes; never one in between. Headline line-height tighter than body. Button text ≈ half the button's height. `font-variant-numeric: tabular-nums` wherever digits align. |
| 4 Radius | Two radii. Nested corners: **outer = inner + padding** (⇔ inner = outer − padding). |
| 5 Shadows | Two levels: small for cards, large for anything that floats. Layer 2–3 small shadows; one big shadow looks fake. |

Light mode is the default theme; dark mode is a role swap, not a redesign.

**Colour scheme library.** Pick a scheme by niche, tweak within the hue, keep every value as a role token — never a raw hex in a component. Every pair `text/surface` and `primary-on-surface` must pass the 7:1 script (R-103).

| Scheme | Niche | bg | surface | text | muted | primary | accent |
|---|---|---|---|---|---|---|---|
| Capital Green | VC, finance | `#07100C` | `#0D1B14` | `#F2F7F4` | `#9DB4A8` | `#0CFDA3` | `#0CFDA3` |
| Paper Blue | SaaS, product | `#F7F9FC` | `#FFFFFF` | `#0E1B2C` | `#4A5D74` | `#2E6BE6` | `#1B4FB8` |
| Ink Square | IT, tech (radius 0) | `#FFFFFF` | `#F4F5F7` | `#0A0A0A` | `#52565E` | `#0A0A0A` | `#2563EB` |
| Consult Teal | consulting, professional | `#FAFBFA` | `#FFFFFF` | `#10221E` | `#47635C` | `#0E7C6B` | `#B45309` |
| Lime Night | gym, sport, portfolio | `#0A0C08` | `#12160E` | `#F4F7EE` | `#A3B194` | `#B7F04A` | `#B7F04A` |
| Navy Violet | energy, hardware | `#F6F7FB` | `#FFFFFF` | `#131A2E` | `#4C5674` | `#3B2FB8` | `#7C5CFF` |
| Studio Mono | photography, art | `#0B0B0B` | `#141414` | `#FAFAFA` | `#9C9C9C` | `#FAFAFA` | `#F5D90A` |
| Ice Cyan | media, creative agency | `#F5FAFF` | `#FFFFFF` | `#10303F` | `#3E596B` | `#005873` | `#00C2FD` |
| Lab Navy Red | supplier, industrial | `#FFFFFF` | `#F8FAFC` | `#111827` | `#4B5563` | `#C81E2B` | `#165B9C` |
| Editorial Warm | editorial, craft, personal | `#FBF9F4` | `#FFFFFF` | `#1C1917` | `#6B6257` | `#1C1917` | `#C2410C` |

**Mock-screen rule:** before the owner picks, render the **same one-screen wireframe** (nav + hero + card row + form) in every candidate scheme — role tokens swapped, nothing else changed — and deliver all boards side by side. The chosen board's tokens become `:root`; the others are deleted, not kept "just in case".

### 10.2 Fonts

**Approved pool** (from the specimen sheet and the ten reference design systems, minus the banned list):

| Role | Approved | License | Notes |
|---|---|---|---|
| Headings, sans | **Satoshi**, **General Sans**, **Geist**, **Archivo**, **Manrope**, **DM Sans**, **Fustat** | Fontshare FFL (Satoshi, General Sans) · OFL (rest) | pick one per project; weights 400/600/700 only |
| Headings, condensed | **Teko**, **Oswald** | OFL | sport/event niches; uppercase, hero H1 |
| Headings, serif accent | **Instrument Serif** | OFL | editorial niches; headline-only, pairs with a sans body |
| Body | **Geist**, **Satoshi**, **General Sans**, **DM Sans**, **Manrope**, **Fustat**, **Roboto** | OFL / Fontshare | 14–16 px body; system stack is always the fallback |
| Mono / labels | **Geist Mono**, then system mono | OFL | mono only where needed — numbers, code, small labels |

**Proven pairings** (from the reference systems, substitutions applied): Capital → Archivo + Geist body · SaaS → Manrope + Geist body · Tech → DM Sans throughout · Consulting → Geist throughout · Sport → Teko + Roboto body · Solar → Archivo + Geist body · Portfolio → Fustat throughout · Editorial → Instrument Serif + Satoshi body.

**Conflict resolution:** Inter, Outfit and Playfair Display appear in the reference cards but sit on the banned list (AI-overused, usage-vs-designer score). The ban stands — substitute from the pool above (Inter → Geist/DM Sans, Outfit → Archivo/Satoshi, Playfair → Instrument Serif). A client-supplied brand font is allowed only if it is not on the banned list, and the choice is recorded in `docs/DESIGN_NOTES.md`.

**Shipping rules:** maximum two families + one mono; self-host WOFF2 with `font-display: swap` (no font CDN at runtime); preload only the headline face; the system stack always follows the web font in `font-family`.

### 10.3 Navbar — final approved spec

- **Fixed to the top, full width, opaque** surface colour. **No floating pill, no translucency, no `backdrop-filter: blur`.** (History: the floating translucent pill was built, then explicitly reverted by the owner on 2026-12-29 — do not reintroduce without a request.)
- Inner container: rounded corners (radius token), **8 px padding**, hairline border + `shadow-sm` for separation from the page.
- Item separation: 44 px min-height items, hover background `--surface-alt`, small gaps, clear active state.
- **Mega menu** on hover *and* keyboard focus: panel **flush with the full width of the nav container**, three link columns (grouped sub-items) + a **fourth "spotlight" column that visually supports the highlighted item** (image, one-line pitch, CTA — a data-driven spotlight rule). Esc closes; focus is manageable by keyboard; mobile collapses to an accordion with the spotlight as the first card. Server-rendered from menu data; no fetch on first paint.
- **Mobile header in normal flow:** menu button, search and basket as flow elements sized for thumbs — never a cramped copy of the desktop bar.

### 10.4 Login form — neumorphism

Extruded/pressed look on a same-hue surface: dual opposing box-shadows (light top-left, dark bottom-right).

```css
:root { --neu-bg:#e8edf3; --neu-dark:rgba(163,177,198,.55); --neu-light:rgba(255,255,255,.85); }
.neu-card { background:var(--neu-bg); border-radius:var(--radius-card);
            box-shadow: 8px 8px 16px var(--neu-dark), -8px -8px 16px var(--neu-light); }
.neu-input { background:var(--neu-bg); border:0;
             box-shadow: inset 4px 4px 8px var(--neu-dark), inset -4px -4px 8px var(--neu-light); }
.neu-btn   { box-shadow: 5px 5px 10px var(--neu-dark), -5px -5px 10px var(--neu-light); }
.neu-btn:active { box-shadow: inset 3px 3px 6px var(--neu-dark), inset -3px -3px 6px var(--neu-light); }
```

Every element keeps its five parts: **shadow, fill, border (hairline, optional), label, focus ring.** Non-negotiable: text contrast ≥ 7:1 against `--neu-bg`; the focus ring is never removed for the style; errors show as coloured text + ring, not a border lost in shadow; recompute both shadow tokens for dark mode. Labels sit **above** fields (placeholders disappear when typing).

### 10.5 Buttons

1. Tap target ≥ 44 px tall, even if the visual is smaller.
2. The label says the action ("Create workspace", never "Submit").
3. One primary button per screen; Cancel is ghost.
4. While loading: keep the width, swap the label for a spinner, ignore the second click (`aria-busy`, disabled).
5. Focus ring always visible; never ship `outline: none`.
6. A disabled button says why ("Name your workspace first").
7. **Delete is far from Save** — destructive actions in their own zone, behind a confirm.

### 10.6 Typography, layout, copy

Left-align long paragraphs. Labels in sentence case. Body text regular weight; bold sparingly. On coloured backgrounds tint the text instead of black. Same hue across every shade. Align mixed text sizes on the baseline, not the centre. Right-align numbers in tables with tabular nums. `text-wrap: balance` on headlines. Don't centre long text. Delete filler badges; drop redundant labels; unitalicize random words; remove embellishments; one consistent icon set (one weight, one style — a guard script enforces it). Make headlines specific (outcome + audience, not "Welcome to our site"). Show the actual product — real work and screenshots, not abstract art. Enlarge the main feature. Group with spacing, not boxes. Emphasise the CTA with `--accent`, used sparingly; on landing pages the CTA is bigger than feels natural. Every empty state has a CTA. Items without photos get a calm placeholder, not a repeated pattern. Patterned backgrounds stay small and faint and never sit behind forms. Headings, footer and columns share a centred maximum width. Multilingual content stores per-language fields — moving text between stores silently drops translations.

### 10.7 Motion — the 12 principles, sized for the web

| Principle | UI translation |
|---|---|
| Squash & stretch | press scales buttons to ~0.97; cards compress subtly on grab |
| Anticipation | a 40 ms wind-up before a large panel opens |
| Staging | one focal element per transition; dim the surroundings |
| Pose to pose | animate between defined key states, not everything at once |
| Follow through | drawers overshoot ~2 % then settle |
| Slow in & slow out | ease-out entries, ease-in exits; never linear for UI |
| Arcs | toasts/flyouts travel slight arcs |
| Secondary action | underline slide, icon nudge — supports, never competes |
| Snappy timing | 150–250 ms; hovers < 100 ms; nothing > 400 ms |
| Exaggerated feedback | error shake (2 iterations), success check pop |
| Solid drawing | scale, don't distort; keep radii during transforms |
| Appeal | one easing token + one duration token reused everywhere |

All motion dies under `prefers-reduced-motion`. Loading states exist for every async action (skeletons, not spinners where layout is known); animate only useful feedback.

### 10.8 UX laws

Fitts — primary actions big and reachable; bigger hit areas (≥44 px, full-row clicks on list rows). Hick — ≤7 top-level nav groups; mega menu groups decisions; dashboard uses progressive disclosure. Miller — chunk to ≤4 items per visual group. **Doherty — acknowledge every action in < 400 ms**: optimistic UI for save/delete with rollback on failure (snappy timing is a law, not a luxury). Postel — accept sloppy input (trim spaces, tolerant phone formats), emit strict validated data; the server validates regardless. Jakob — conventional placements (logo left, CTA right, login top-right); familiarity over novelty. Frequency of use — order the dashboard by what the owner does daily (inbox first).

### 10.9 Motion patterns — the seven, ruled

Judged against the small-site constraints: mobile-first audience, one vanilla-JS budget, reduced-motion always wins, reading speed beats decoration.

| Pattern | Verdict | Rule |
|---|---|---|
| **1 · Section transitions** | **Add** | Sections hand off instead of blinking in: one reveal token, transform varied by section role — headings rise 12 px, media scales 0.98→1, card rows stagger 40 ms per child, alternating sections enter from left/right. Trigger once per section via IntersectionObserver; never re-animate on scroll-back. |
| **2 · Page transitions** | **Add, as progressive enhancement** | MPA sites get continuity from the View Transitions API: `@view-transition { navigation: auto; }` cross-fade, plus `view-transition-name` on the hero media for shared-element continuity. Fallback is the normal page load — never a client-side router. Back/forward must keep working. |
| **3 · Parallax** | **Cap hard** | Hero and feature imagery only, ≤2 layers, ≤24 px drift, `transform` only (no scroll listeners per element — one rAF-throttled listener or pure CSS). Never on body text; dies under reduced motion. If it janks on a mid-range phone, delete it. |
| **4 · Scroll animations** | **Add, with variety** | Motion tied to scroll *progress*, not one fade-up per div. Scroll-linked only where progress is the meaning: reading-progress bar, sticky-step reveals, gallery scrub. Use CSS `animation-timeline: view()/scroll()` where supported; IntersectionObserver fallback. Same-effect-everywhere is a defect. |
| **5 · Cursor interactions** | **Reject** | No custom, magnetic or decorated cursors: the audience is touch-first (no cursor exists there), replacement cursors break pointer expectations and add input latency. The approved equivalent — elements answer the pointer: `cursor: pointer` only on true clickables, hover states reveal function, cards press 0.97. Listed in §14 as a do-not-add. |
| **6 · Media showcase** | **Add** | Media is staged like the main event: fixed aspect-ratio frames (no layout shift), gallery lightbox with Esc/arrows/swipe, captions and alt visible, hover zoom ≤ 1.03, video always has a poster and plays on click or muted-autoplay per §8. Hero media is the section's focal point — full-bleed inside the container, not one tile in a grid. |
| **7 · Micro-interactions** | **Add** | Tiny feedback on every state change: link underline slide, input focus ring + label nudge, copy button → "Copied ✓", accordion height ease, filter chip toggle, toast on form success, skeleton shimmer. Budget per interaction: ≤ 250 ms, `transform`/`opacity` only, ≤ 3 animated properties. |

---

## 11. Operations and deployment

- Before choosing a host, inspect every write and execution requirement: database, sessions, uploads, files, background jobs, scheduled tasks, caches, queues, temporary files and generated assets. Classify each as temporary, persistent or externally managed.
- Verify the selected platform supports the application's runtime, process model, network access, persistent database, object storage, scheduled work and required timeouts. Never declare production-ready until every write has a durable, intentional destination.
- PostgreSQL is the authoritative database in every hosted environment. Use separate databases/credentials for local, demo/staging and production. Do not share production secrets or data with a public demo.
- Persistent media/uploads use object storage in hosted environments where app disks are ephemeral or multiple instances are possible. Use a storage interface so local development can use a local adapter and hosted environments can use the selected provider (for example Cloudflare R2 or an equivalent S3-compatible service).
- A free public demo may use a sleeping/ephemeral app host only if cold starts are acceptable and all durable state lives in PostgreSQL/object storage. Clearly disclose demo limitations. Do not use a free demo tier as a production availability promise.
- Example deployment choice when compatible and approved: Render for app hosting + Neon PostgreSQL + Cloudflare R2 for durable media. Verify current platform limits, runtime compatibility, environment variables and service availability before implementation. This is a recommendation, not a universal mandate.
- Production may use a paid managed runtime or VPS with reverse proxy/TLS, PostgreSQL, object storage, backups, monitoring and a process manager. Keep the same application code and migration path between demo and production; do not require a platform-specific rewrite.
- Provide `.env.example` with names and safe placeholders only. Document each variable, required/optional status and environment. Never paste real secrets into chat, docs, logs or git.
- Reject placeholder connection strings. Validate DB connectivity before app boot; document provider-specific TLS requirements. Never assume an unrelated local service is the project's database.
- `GET /healthz` reports process health. `/readyz` checks PostgreSQL and other required dependencies. Do not use a stale database check.
- Logs are structured, useful and secret-safe. Include request/correlation IDs, error context and latency where appropriate. Do not log passwords, tokens, session cookies, full payment data or sensitive personal data.
- Backups include PostgreSQL and object-storage references/data according to the recovery objective. Store backups outside the project/runtime, define retention, test restoration before launch and document recovery steps. **A restore is only proven by restoring into an empty database — and `scripts/` holds the backup and restore commands** so the owner can run them without an agent present.
- Run maintenance commands in a fixed, safe sequence: stop/disable conflicting writers where needed → backup → run migration/maintenance → verify → restore service. A failed backup aborts destructive maintenance.
- Keep a deployment runbook: build, migrations, health checks, rollback, backup/restore, secrets, storage, DNS/TLS and known free-tier limitations.

## 12. Build order

| Step | Build | Passes when |
|---|---|---|
| 1 | Inspect requirements, codebase and hosting constraints; create lessons log and decision notes | Runtime, backend choice, all writes, persistence needs and risks are documented; owner decisions are recorded |
| 2 | PostgreSQL schema, migrations, repository/data-access layer and seed strategy | Fresh DB and upgrade DB migrations pass; constraints and persistence tests pass |
| 3 | Application skeleton, auth, validation, health/readiness and storage interface | Boot fails clearly without required secrets/DB; health and readiness behave correctly; no fake fallback data |
| 4 | Dashboard navigation, forms, modal editing and shared rules | All edit actions use modals; validation and mutation feedback work consistently |
| 5 | Media library, object storage adapter and usage tracking | Upload limits/type/metadata/hash rules pass; in-use media cannot be deleted |
| 6 | Pages, section/block engine, templates and public site | Create/edit/reorder/hide/preview works; responsive public routes render |
| 7 | Blog, enquiries, settings, menus, Theme Studio and Branding | Draft/scheduled/publication rules pass; theme persists; media picker is used everywhere |
| 8 | Security, SEO, accessibility, performance and browser QA | Automated and real-browser checks pass; sitemap/robots/structured data validate |
| 9 | Deployment, backups, monitoring and runbook | Demo/staging is deployed and smoke-tested; production readiness is not claimed without production verification |

## 13. Acceptance checks

- Run the relevant formatter, compiler/type checker, linter, unit tests, integration tests and browser tests for the chosen stack. Examples: `gofmt`, `go vet`, `go test ./...`, `tsc --noEmit`, ESLint and `node --check` only where applicable. Do not run irrelevant commands merely to fill a checklist.
- Build and boot from a clean environment using documented setup instructions. Test fresh PostgreSQL migrations and seeded/empty states.
- Verify database persistence across restart/redeploy and, where the deployment topology allows, across multiple app instances. Confirm no authoritative state depends on process maps or local JSON.
- Verify all API collection fields return arrays, never null; empty dashboards render without JS errors.
- Verify authentication, origin/CSRF checks, per-visitor rate limits, session expiry, idempotency, request limits and upload validation.
- Verify database connection failure makes readiness fail; no silent empty-content fallback or unintended reseeding occurs.
- Verify migrations preserve IDs, relationships, content, theme, publication state, old slugs and media references. Test restore/rollback procedure.
- Verify object storage uploads persist after app restart/redeploy; signed URL behaviour, access policy and deletion semantics where used.
- Verify admin mutations show accurate feedback; validation errors identify and focus the invalid field.
- Verify modal editing, keyboard controls, media picker, duplicate upload rejection, media in-use enforcement, bulk delete and post-block media references.
- Verify blog draft privacy, admin preview, scheduled publishing, redirects and feature-switch removal from every public surface.
- Verify Theme Studio preview isolation, contrast validation, publish/discard/reset, persistence after restart and malformed-theme fallback.
- Verify SEO: unique metadata, canonical, Open Graph permanent image, sitemap, robots, JSON-LD escaping and correct public/private indexing.
- Verify 360px mobile layout, keyboard navigation, focus rings, contrast, reduced motion, no horizontal overflow, no console errors and real-browser sticky/mega-menu/lightbox behaviour. **Screenshots at 360 px and 390 px** — the mobile header (menu, search, basket in normal flow) is checked at both.
- Verify webhooks per §6.1: tampered body → 401, replayed delivery → one effect, missing secret → endpoint disabled at boot, unknown event → acknowledged and logged.
- Verify the standard web features per §8.1: favicon set, custom 404 and 500, breadcrumbs, skip link, canonical redirects, image width/height, and that nothing user-critical needs a third-party CDN.
- Verify soft delete: archived owner content is restorable; permanent purge is separate and confirmed; in-use media deletion stays blocked (§7.9).
- Verify the dashboard shell per §7.12: count badges equal server counts and update after mutations; role-gated tabs are hidden without the capability; the whole shell is keyboard-reachable with a visible active state; the signed-in account and Sign out are present on every screen.
- Verify the page builder per §7.12: every starter template creates a page; every palette button appends its section type; sections reorder with arrows and delete confirms; the DRAFT/PUBLISHED badge tracks saved state; Auto regenerates the slug from the title; image fields work through Upload/Library only, with the path shown read-only.
- Verify product pages per §8.2 (catalogue niches): lightbox gallery, document downloads, quote box prefills the enquiry with the product, related products render, Product JSON-LD parses.
- Verify the order hand-off per §8.3 (C1 niches): the record is saved before the hand-off opens; WhatsApp/email text matches the saved record line-for-line; totals are integer minor units with explicit currency; duplicate idempotency key → one order; the commerce switch off removes prices, basket and order buttons from every surface; no card fields or pay-now flows exist anywhere.
- CI includes the browser QA pass (desktop + 360px screenshots, keyboard, focus, reduced motion) and secret scanning; a boot test runs after every template/helper change; removals are verified by repository-wide search (§17.8); the handoff follows the eight-point report (§16).
- Verify every referenced font file exists, is the intended family/weight and is distinct where expected. Remove broken `@font-face` declarations; do not ship CSS referencing missing assets. Check licensing and self-host where permitted.
- Verify platform configuration matches the app runtime and all writes have durable destinations. A config file is not proof of deployment. A deployed URL is not proof of correct operation.
- Report exactly what was not tested (devices, browsers, OS, email/WhatsApp hand-off, third-party credentials, production provider configuration).

## 14. Do NOT add (and traps already met)

**Do not add** without a stated trigger: React/SPA, microservices, queues, Redis, Kubernetes, DRM, advanced page-builder canvas, roles for one user, cookie-banner analytics, blog comments, revision histories (soft-delete trash with restore **is** required per §7.2; full revision history is not), custom/animated cursors, scroll-hijacking, full-page loading splash screens, distributed idempotency infrastructure, generic PATCH endpoints, audit tables, OAuth or multi-currency, **payment gateways, card-collection fields and pay-now flows (C1 hands orders off via WhatsApp/email; on-site payments are C2 and out of scope — §1, §8.3)**. PostgreSQL, migrations, durable object storage where needed, basic idempotency and secure session handling are not optional add-ons for dynamic sites. Add retries/backoff, queues, RBAC, audit trails, caching, load balancing and other distributed patterns only when a real requirement justifies them.

**Traps (lessons R-91…R-114 — each one already cost a day once):** deliver only a started artifact · regex patches corrupt code → literal replacements + syntax check · patch scripts must be saved files, all-or-nothing, whitespace-tolerant anchors · a client treats API fields as optional; stale APIs are caught by version warning, not stack traces · replace within bounded regions · prefix routes catch wrong pages · a utility class overrides `hidden` · global overflow breaks sticky · embed checks must read headers as browsers do · every reader of a data source shares one function · empty data renders as an honest empty state · a feature flag is checked on **every** surface · autoplay has a pause control and resumes · colours are checked by script, not eye · archives carry full ignore lists · supplied documents are read in full and the adopted/not-adopted list goes in `docs/DESIGN_NOTES.md` · invented values are labelled and confirmed · cleared fields stay cleared · menu-depth limits are tested at the boundary · sanitise elements before joining · copied prototype markup is filled by script — reproduce every dynamic part · the delivery states what was verified and what was not · every round closes with done / not done and the log appended · bracketed route filenames break under PowerShell — use plain names · an unbraced arrow handler aborts the whole script · `localhost` vs `127.0.0.1` mismatches CSRF origins · `margin:auto` inside a grid centres vertically · a shared image selector also hits placeholder icons — scope it · a form that posts some columns must update only those · free cron timing is approximate · partial update zips leave stale files; GitHub web upload does not delete.

## 15. Lessons log — append-only engineering memory

Every project creates `docs/lessons.md` (or preserves the existing `lessons.md` / `docs/lessons-log.md` name). Read supplied `lessons.md`, `universal.txt`, prior project lessons and this spec before work begins.

**Append-only:** one dated entry per production bug, near-miss, review finding or reusable pattern. Required format:

`Context → Root cause → Rule emerged (stable ID) → Test/verification → Status`

- Do not delete, rewrite or silently reconcile historical entries. If a rule changes, append a new entry explaining the superseding decision and why.
- A rule without a test/verification is a TODO, not a proven invariant.
- Every bug fix adds a regression test. Add property-based tests for the invariant/input space where practical.
- Append the lesson in the same delivery as the fix. Update the rule in this universal template when it is genuinely universal, not merely project-specific.
- Keep IDs stable and unique. Do not reuse IDs for a different rule.
- Record status honestly: implemented, partially implemented, pending, deferred, resolved or verified.
- Keep operational lessons, platform-specific commands and project-specific facts in the project log; promote only generalisable rules into this template.
- At the start of a new agent session, read the project lesson log. Do not assume memory from a previous chat or agent run is available.
- **Vendor the current approved universal template into every project repo.** A project running an older template copy (one project held v2.2 while v2.7 existed) produces audits against the wrong standard.
- **One canonical consolidated lessons file per project.** When several logs exist (cross-project, project, owner-pasted), merge them with sources preserved — never let lineages drift silently.
- The owner's approved stack (host, database, storage provider) **overrides** provider-specific examples inherited from other projects or template parts.

## 16. Delivery protocol

Every delivery ends with three explicit lists: **done / not done / not tested**. Also state:

- What was verified by machine (commands and outcomes), and what was verified manually in a browser/device.
- What still needs a human look (layout on real devices, animations, print, contrast, content accuracy, email/WhatsApp hand-off).
- Every placeholder, sample or unverified fact, visibly labelled.
- The selected backend, database, hosting and storage decisions, with assumptions and trade-offs.
- Whether the work is **code-complete**, **deployment-configured**, **deployed**, or **production-verified**. These are different states. Never claim a public deployment or provider integration without actual evidence.
- Any required owner action, including provisioning accounts, setting secrets in provider dashboards, DNS, consent or content approval.
- Append lessons-log entries in the same delivery.
- **Say at the start of a pass what it will and will not cover** — then do the whole agreed list, or name the deferred items up front, never at the end.
- **Show screenshots before calling UI work finished** — passing tests have not caught stretched placeholders or an oversized phone header.
- **Deployment success is not production verification.** After persistence or media changes, verify: auth, CRUD flows, restart/redeploy survival, media upload/retrieve/delete, public URLs, migrations/backups, and safe error paths — then report.
- **The handoff is an eight-point report:** what changed and why · files added/changed/**deleted** · migrations and env vars required · checks actually executed with results · checks **not** executed and why · manual owner steps · known limitations and risks · deployment verification and rollback.
- **Write the handoff as you go** — decisions, errors, unverified items — not after the conversation gets long.
- Ship **one complete project archive**, not partial update zips — partial zips are how stale files and duplicate definitions survive (§17.8).

## 17. Mandatory implementation lessons promoted from project history

The following are now universal MUSTs because repeated failures demonstrated that they are cross-project risks. Project-specific details remain in each project's lessons log.

### 17.1 Runtime, patching and boot integrity

- **MUST** inspect the full target file and relevant call sites before editing. Use bounded, validated patches; preserve struct/object formatting and surrounding whitespace.
- **MUST** run the language formatter after structural edits. For Go, run `gofmt`; for TypeScript/JavaScript, run the configured formatter and type/lint checks.
- **MUST** compile/build the entire repository, including deployment adapters, serverless entry points and auxiliary packages. A partial package build is not enough.
- **MUST** register every custom Go template function before parsing templates. Test boot after any template helper change.
- **MUST** verify every template/stylesheet font reference resolves to a real, correct font asset. Do not ship duplicate variable-font files pretending to be different weights or missing font families.
- **MUST** use shell syntax appropriate to the user's actual shell. Document PowerShell commands separately from Bash commands; do not mix syntax. Environment variables set in a terminal are scoped to that terminal unless explicitly persisted. Keep PowerShell blocks single-construct (`else` never on its own line); check `$LASTEXITCODE` after builds that exit 0 silently; boot requirements (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DATABASE_URL`) must be set in the same terminal session that runs the process (M-04, M-22).
- **MUST NOT** kill, reset or reconfigure an unrelated local service because it happens to use the expected port. Identify process, service, port and database first.

### 17.2 API and data shape

- **MUST** return empty arrays, not JSON `null`, for every collection. Normalise nested collections such as sections, items, tags, old slugs and blocks before encoding.
- **MUST** add frontend defensive guards such as `items || []` as a second line of defence, not as a substitute for correct API contracts.
- **MUST** treat database/query errors explicitly. Never convert an error into an empty content response or default seed.
- **MUST** seed only an empty database and make seeding idempotent. A new database boot must work without a legacy JSON file. JSON import is an optional migration path only when legacy data exists.
- **MUST** test idempotency keys by submitting the same key more than once and verifying only one logical record is created.

### 17.3 Media integrity and safety

- **MUST** apply EXIF orientation before re-encoding: stripping metadata and re-encoding in separate passes has silently lost JPEG rotation. Orientation bake and metadata strip happen in one pass (lessons-log 2026-12-30; §7.9).
- **MUST** calculate duplicate hashes from sanitised image bytes, not filenames.
- **MUST** backfill hashes for legacy media records where duplicate detection is required across the existing library.
- **MUST** calculate media usage on the server across every reference, including post blocks. UI badges and disabled buttons are convenience only; the API must reject deletion of in-use media with a conflict response identifying `usedIn`.
- **MUST** use the Media picker for every owner-facing image selection, including logo, favicon, section/item images, post hero/share images and content blocks.
- **MUST** keep media reusable and allow bulk deletion only for unused media.
- **MUST** show meaningful alt text requirements, type/size restrictions and safe upload feedback.

### 17.4 Owner dashboard trust and usability

- **MUST** keep Appearance, Branding, Users and Settings separate.
- **MUST** use modal editing for every Edit action, with title, close button, Esc/backdrop close and Save inside the modal.
- **MUST** give every mutation immediate success/error feedback. Error messages must identify the failed action and, for validation, the exact field.
- **MUST** use real toggle switches for feature flags, not naked checkboxes. Verify a feature switch across every public/admin surface.
- **MUST** make tooltips/hints concise (maximum six words) and keep keyboard focus visible.
- **MUST** ensure menus remain pointer- and keyboard-reachable, including hover-gap bridges or equivalent safe interaction.
- **MUST** use honest invite behaviour when no email service exists. A mailto/copy fallback is not a delivered email and must not create a fake account.

### 17.5 Sample content, pricing and user claims

- **MUST** mark unverified/sample pages and show a visible public banner until facts are verified.
- **MUST** use reserved `.example` contact details for placeholders.
- **MUST** treat display-only prices as text. Never compute totals from strings. Any actual pricing calculation uses integer minor units and explicit currency.
- **MUST** preserve owner-cleared fields as cleared. Defaults may fill fields that never existed, not fields the owner deliberately removed.
- **MUST** keep sample seed data labelled, load it once and never write sample defaults back over owner content.

### 17.6 Public navigation, content and interactions

- **MUST** match routes on whole path segments; `/blog` must not accidentally capture `/blogs-and-seo`.
- **MUST** preserve old URLs with redirects after renames where appropriate.
- **MUST** make feature switches remove a feature from all relevant surfaces, not only its navigation link.
- **MUST** make every reader of shared data use one canonical source/function. Do not duplicate ranking, visibility, contact or feature-flag logic across pages.
- **MUST** use the same render logic for public content and admin preview where possible, with access control around drafts.
- **MUST** keep contact prefill/context on every relevant page, not only the homepage.
- **MUST** provide a picture/poster fallback for third-party embeds that refuse framing; check `frame-ancestors` semantics rather than assuming every CSP string is a simple exact match.
- **MUST** keep autoplay muted, in-view and controllable with a visible pause control; respect reduced motion and ensure temporary hover pauses resume correctly.
- **MUST** preserve browser back/forward behaviour when using progressive View Transitions; never require a client-side router for a server-rendered site.
- **MUST** use `[hidden]{display:none!important}` or an equivalent robust rule where utility classes could otherwise override hidden state.
- **MUST** test sticky elements in a real browser; ancestor `overflow:hidden` can break sticky positioning.

### 17.7 Theme Studio rules

- **MUST** use central semantic tokens across every public component. No component-level hardcoded brand colours.
- **MUST** keep Theme Studio separate from page content, branding metadata, menus, routes and SEO.
- **MUST** validate palette, HEX and font identifiers on the server; never accept arbitrary CSS/JS or external font URLs.
- **MUST** isolate unsaved draft preview from public visitors and persist published theme across restart.
- **MUST** fall back to the approved default when theme data is malformed; a broken theme must not take the public site down.
- **MUST** validate contrast programmatically, not by eye alone. The 7:1 text contrast target is the default project standard unless a stricter applicable standard is required.

### 17.8 Removal and archive hygiene

- **MUST** ship complete project archives; partial update zips leave stale files that still compile and still ship — an obsolete `r2.go` once re-declared `Object` and broke the production build.
- **MUST**, when removing a feature or provider, search the repository for its implementation, imports, configuration, environment variables, dependencies, tests and documentation; **delete obsolete files explicitly and commit the deletions**. GitHub web upload adds and replaces files — it does not delete omitted ones.
- **MUST** run repository-wide searches for a removed provider's package and symbols after removal; never keep two competing definitions of the same domain type.
- **MUST** name the exact baseline archive for any audit or handoff, and record code changes separately from document changes (provenance).

### 17.9 Hosting, CI and code traps

- **MUST** choose the database before building — JSON files and local disks do not survive serverless hosting.
- **MUST** handle provider quirks: Neon connection strings carry `channel_binding` (strip it for lib/pq); `primary` and `day` are SQL keywords — quote or alias them; **every query runs in a test**.
- **MUST** never edit an applied migration; use expand/migrate/contract for changes.
- **MUST** log when falling back — a silent fallback once hid a broken theme query.
- **MUST** boot the app after every template/helper edit — template errors appear only at start-up.
- **MUST** test each save through HTTP against a real database, including the refusal cases; syntax and contrast checks are not behaviour tests.
- **MUST** survive Windows/PowerShell reality: bracketed route filenames (`[key].js`) break — use plain route files and normalize trailing slashes; wrap multi-statement arrow handlers in `{ }` (an unbraced body once aborted a whole admin script); identify a port-holder by its `OwningProcess` command line before stopping anything.
- **MUST** scope CSS: `.card img` also hits placeholder icons; `margin:auto` inside a grid centres vertically (admin headings once drifted to mid-page).
- **MUST** post only the columns a form contains — full-row updates wipe saved values the form did not include.
- **MUST** check which template file holds a block before scripting an edit — the same block can live in more than one file.

### 17.10 Working with the owner

- **MUST** never screenshot or paste a password, connection string or secret; never keep a sample password live anywhere.
- **MUST** treat a reference site or screenshot as a **layout request**: match structure and behaviour with the owner's own art, words and photos.
- **MUST** keep categories one screen each, and business content separate from promotional offers; "everything editable" means every word, image, section and label, edited where the owner sees it.
- **MUST** guide deployment one screen at a time and check the screenshot before the next step.
- **MUST** validate imported catalogue data — prices differed between sources and descriptions fused into names in one real import; reconcile before publishing.

## 18. Compliance audit protocol (per project, before every production claim)

The v2.7 compliance-audit format is the model; every project gets this before claiming production readiness. An audit is evidence-based, never aspirational:

- **Statuses:** Implemented (code + test/static evidence) · Partial (exists, material cases or verification missing) · Not implemented · Not tested (may exist, evidence absent) · Conditional/N-A (requires an owner-adopted capability). Nothing is "done" because it is documented.
- **Applicability labels:** modules inherited from other builds (commerce, branches, booking) are marked *applicable* / *potentially applicable after owner approval* / *not applicable* — an inherited feature list is not a mandate to reshape the product.
- **Sequencing:** P0 deployment blockers → P1 contract parity → P2 release quality and optional modules. Storage and deployment manifests are configured **after** the adapters they configure exist and are tested.
- **Lineage rule:** the audit names its exact code baseline archive and comparison sources; template-copy drift inside a project is itself a finding.
- **The final status states done / not done / not tested** and never certifies deployment-readiness unless §11 and §13 verification actually ran: fresh migrations, two-instance consistency, dependency-outage tests, a real restore, ingress tests, browser evidence, and owner review of business claims.

## 19. Project AGENTS.md — repo-level universal instructions (mandatory)

Every project repository carries an `AGENTS.md` with the following contract:

- **Mission** — the smallest complete change that solves the stated problem, preserving working behaviour.
- **Inspect-first workflow** — repo structure and git state, `lessons.md`, README, tests; identify the real runtime, routing, templates, persistence, migrations, media and deployment config; trace the complete affected flow; **the checked-out repository is authoritative — not old chats, screenshots or archives**.
- **Constraints** — architecture preserved unless a measured reason; PostgreSQL default; JSONB only where genuinely flexible; no reintroduced removed providers; no assumed durable disk.
- **Data/migration safety** — no destructive change without approval, backup and a reviewed plan; expand/migrate/contract; parameterized SQL; idempotent retries.
- **Security** — salted modern password hashing; secrets from env; secure cookies + CSRF; server-side authorization on every protected operation; content-validated uploads; no leaked stack traces or secrets in logs.
- **Testing/verification** — regression test per bug fix; **never state that tests, builds or deployments passed unless run and observed; otherwise report *not run* with the reason**.
- **Change protocol** — no unrelated refactors; explicit deletion accounting; removal searches (§17.8); preserve working flows.
- **Learning loop** — capture the error → root cause → smallest responsible fix → regression test → search for similar failures → update `lessons.md`.

`AGENTS.md` holds the universal rules; `lessons.md` holds the project's — keep the two consistent.

## 20. Provenance and the no-cloning rule

This document describes required features and architecture **on their own terms**. Its rules were distilled from production builds and reviews — mtaa-media, elab-chemicals-web, the Mtaa Institute / Mtaa Solar / MtaaButchery builds, the supplied playbooks and lessons logs (R-91…R-114, M-01…M-28) — but **no source project is a visual or brand reference**.

- **Reference vs. clone:** pattern sources contribute *capabilities* only — dashboard anatomy, page-builder ergonomics, asset-picker triplets, error-envelope shape, catalogue/documents/quote structure, the saved-first order hand-off, mega-menu spotlight mechanics. Agents MUST NOT copy any source project's fonts, font pairings, colour palette, brand identity, terminology, screenshots or verbatim copy. Every capability is expressed in the target project's own tokens, fonts and owner vocabulary (§10.1 scheme library, §10.2 font pool).
- Where a section names a "reference" row, set, tone or route map, it is stating the **capability floor** — adapt names, content and styling to the niche.
- §7.12/§8.2 were codified from a source review plus owner screenshots after the elab repository became unavailable (404, 2026-12-30); re-verify against the private repo when accessible.
- Incident references in the rules (e.g. an obsolete `r2.go`, a drifted template copy) are recorded as history, not as models to imitate.
