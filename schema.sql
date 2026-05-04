-- Eureka-Photos schema. Apply once: psql "$DATABASE_URL" -f schema.sql

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$ BEGIN
  CREATE TYPE media_kind AS ENUM ('image', 'video');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE vote_choice AS ENUM ('yes', 'no', 'edit');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS photos (
  id SERIAL PRIMARY KEY,
  drive_file_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  kind media_kind NOT NULL,
  width INT,
  height INT,
  duration_ms INT,
  folder_id TEXT NOT NULL,
  folder_path TEXT NOT NULL,
  thumbnail_link TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_photos_folder ON photos(folder_id);
CREATE INDEX IF NOT EXISTS idx_photos_kind ON photos(kind);

CREATE TABLE IF NOT EXISTS votes (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  photo_id INT REFERENCES photos(id) ON DELETE CASCADE,
  choice vote_choice NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, photo_id)
);
CREATE INDEX IF NOT EXISTS idx_votes_photo ON votes(photo_id);
