CREATE TABLE IF NOT EXISTS accounts (
 id bigserial PRIMARY KEY,
 email text UNIQUE NOT NULL,
 salt bytea NOT NULL,
 password_hash bytea NOT NULL
);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS yandex_id text UNIQUE;
ALTER TABLE accounts ALTER COLUMN salt DROP NOT NULL;
ALTER TABLE accounts ALTER COLUMN password_hash DROP NOT NULL;
CREATE TABLE IF NOT EXISTS login_sessions (
 access_digest bytea PRIMARY KEY,
 refresh_digest bytea UNIQUE NOT NULL,
 previous_refresh bytea,
 rotated_at timestamptz NOT NULL DEFAULT now(),
 account_id bigint NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 access_until timestamptz NOT NULL,
 refresh_until timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS oauth_attempts (
 state_digest bytea PRIMARY KEY,
 verifier text NOT NULL,
 expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS purchases (
 id uuid PRIMARY KEY,
 account_id bigint NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 coin text NOT NULL,
 name text NOT NULL,
 quantity double precision NOT NULL CHECK(quantity > 0),
 price double precision NOT NULL CHECK(price > 0),
 purchased_at timestamptz NOT NULL,
 version integer NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS purchases_owner_date ON purchases(account_id, purchased_at DESC);
