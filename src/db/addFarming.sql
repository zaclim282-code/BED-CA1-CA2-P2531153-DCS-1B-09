-- Add the farming tables to databases created before farming was introduced.
CREATE TABLE IF NOT EXISTS player_farms (
  farm_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id TEXT NOT NULL REFERENCES crops(crop_id),
  planted_at INTEGER NOT NULL,
  ready_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS player_inventory (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id TEXT NOT NULL REFERENCES crops(crop_id),
  seed_quantity INTEGER NOT NULL DEFAULT 0 CHECK (seed_quantity >= 0),
  mango_quantity INTEGER NOT NULL DEFAULT 0 CHECK (mango_quantity >= 0),
  PRIMARY KEY (user_id, crop_id)
);

CREATE TABLE IF NOT EXISTS player_discoveries (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id TEXT NOT NULL REFERENCES crops(crop_id),
  discovered_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, crop_id)
);
