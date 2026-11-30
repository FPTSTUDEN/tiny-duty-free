CREATE TABLE categories (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  slug  TEXT NOT NULL UNIQUE,
  name  TEXT NOT NULL,
  -- Filename in /public/ui/ shown on the home page tile.
  icon  TEXT NOT NULL DEFAULT '',
  -- Tile colour: teal | orange | olive | mustard | brown
  tone  TEXT NOT NULL DEFAULT 'teal',
  blurb TEXT NOT NULL DEFAULT '',
  sort  INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE products ADD COLUMN category_id INTEGER REFERENCES categories(id);
-- Original price. When greater than price_cents the product is "on sale".
ALTER TABLE products ADD COLUMN compare_at_cents INTEGER CHECK (compare_at_cents IS NULL OR compare_at_cents > 0);
-- One bullet per line.
ALTER TABLE products ADD COLUMN details TEXT NOT NULL DEFAULT '';

CREATE INDEX idx_products_category ON products(category_id, active);
