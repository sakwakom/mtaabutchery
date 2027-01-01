# Design Notes — MtaaButchery Editorial Warm

## Token Direction
- **Palette:** Warm stone parchment canvas (`#FBF9F4`), clean card surface (`#FFFFFF`), dark butcher-block charcoal primary (`#1C1917`), deep crimson-terracotta accent (`#991B1B` / `#B91C1C`), subtle warm borders (`#E5E0D8`).
- **Contrast Gate:** Theme Studio enforces `>= 7:1` contrast for body text against both `--bg` and `--surface`, and `>= 4.5:1` for `--primaryInk` on `--primary`.
- **Typography:** `Instrument Serif` (editorial display headings), `Plus Jakarta Sans` (body/UI), `JetBrains Mono` (prices, timestamps, slugs, tags).
- **Font Hosting Note:** Storefront and SSR pages currently reference Google Fonts CDN. If you require zero third-party font requests or strict offline/CSP self-hosting, download `.woff2` files for those three families into `/public/fonts/`, add `@font-face` rules to `/public/styles.css`, and remove the Google Fonts `<link>` tags.

## Universal Template v2.8 Alignment
- **Adopted:** Shared `/styles.css` tokens, opaque sticky navbar, pause/play ticker, editorial category cards cleanly separated from offers, offer-package split band, permanent `/products/:slug` pages, gated `/blog` with scheduled posts & share bar, dynamic `/sitemap.xml`, auth-gated `/api/admin/preview/:id`, section templates & Top/Up/Down/Bottom reorder, inline media upload on triplets, Recent Activity log, Desktop/Mobile (360px) Theme Studio preview toggle, and server-first C1 order basket with `409 unavailable` guard.
- **Intentionally Not Adopted:** Payment gateways/card checkout (C1 ceiling), fake email sending (honest `mailto:` fallback), fake user accounts, `alert`/`confirm`/`window.open` dialogs, React/Vite rewrite (kept lightweight plain Node.js + ES modules per brief).
