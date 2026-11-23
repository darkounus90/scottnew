-- Additive: existing accounts, passwords and roles remain unchanged.
ALTER TABLE admins ADD COLUMN google_subject text UNIQUE;
CREATE TABLE google_login_flows (
 token_hash text PRIMARY KEY,
 state_hash text NOT NULL,
 verifier text NOT NULL,
 nonce text NOT NULL,
 expires_at timestamptz NOT NULL
);
CREATE INDEX ON google_login_flows(expires_at);
