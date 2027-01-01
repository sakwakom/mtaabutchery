CREATE TABLE IF NOT EXISTS site_state (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  version INT NOT NULL DEFAULT 5,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  theme_json JSONB NOT NULL,
  draft_theme_json JSONB,
  branding_json JSONB NOT NULL,
  settings_json JSONB NOT NULL,
  menus_json JSONB NOT NULL,
  schedule_json JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 0,
  show_in_nav BOOLEAN NOT NULL DEFAULT TRUE,
  archived BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES categories(id),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT 'per kg',
  price_minor INT NOT NULL CHECK (price_minor >= 0),
  offer_price_minor INT CHECK (offer_price_minor IS NULL OR offer_price_minor >= 0),
  on_offer BOOLEAN NOT NULL DEFAULT FALSE,
  currency TEXT NOT NULL DEFAULT 'KES',
  image_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  primary_media_id TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  sample BOOLEAN NOT NULL DEFAULT FALSE,
  price_status TEXT NOT NULL DEFAULT 'approved',
  source_ref TEXT NOT NULL DEFAULT 'savory.ke'
);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  message TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  basket_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_minor INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
