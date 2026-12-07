CREATE TABLE IF NOT EXISTS users(id uuid PRIMARY KEY, email text UNIQUE NOT NULL, password_hash text NOT NULL);
CREATE TABLE IF NOT EXISTS designs(id uuid PRIMARY KEY, owner uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, name text NOT NULL CHECK(length(name) BETWEEN 1 AND 100), data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
