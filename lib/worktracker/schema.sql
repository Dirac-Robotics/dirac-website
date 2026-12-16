CREATE SCHEMA IF NOT EXISTS worktracker;
CREATE TABLE IF NOT EXISTS worktracker.members (
  id integer PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL,
  google_sub text UNIQUE, active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS worktracker.workspace (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  revision integer NOT NULL DEFAULT 0,
  content jsonb NOT NULL DEFAULT '{"goals":[],"projects":[],"tasks":[],"entries":[]}',
  updated_by integer REFERENCES worktracker.members(id), updated_at timestamptz DEFAULT now()
);
INSERT INTO worktracker.workspace(singleton) VALUES (true) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS worktracker.files (
  entry_id text PRIMARY KEY, name text NOT NULL, bytes bytea NOT NULL
);
CREATE TABLE IF NOT EXISTS worktracker.config (key text PRIMARY KEY, value text NOT NULL);
