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

CREATE TABLE IF NOT EXISTS worktracker.personal_workspace (
  member_id integer PRIMARY KEY REFERENCES worktracker.members(id),
  revision integer NOT NULL DEFAULT 0,
  content jsonb NOT NULL DEFAULT '{"goals":[],"projects":[],"tasks":[],"entries":[]}',
  updated_by integer REFERENCES worktracker.members(id), updated_at timestamptz DEFAULT now(),
  CHECK (NOT jsonb_path_exists(content, '$.goals[*] ? (@.scope != "Personal")'))
);
CREATE TABLE IF NOT EXISTS worktracker.personal_files (
  member_id integer NOT NULL REFERENCES worktracker.personal_workspace(member_id),
  entry_id text NOT NULL, name text NOT NULL, bytes bytea NOT NULL,
  PRIMARY KEY (member_id,entry_id)
);
