CREATE TABLE vaults(id TEXT PRIMARY KEY, owner_hash TEXT NOT NULL, snapshot TEXT NOT NULL, rev INTEGER NOT NULL, updated INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE devices(token_hash TEXT PRIMARY KEY, vault_id TEXT NOT NULL REFERENCES vaults(id), created INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE pairs(code TEXT PRIMARY KEY, vault_id TEXT NOT NULL REFERENCES vaults(id), host_hash TEXT NOT NULL, expiry INTEGER NOT NULL, candidate TEXT, fingerprint TEXT, approved INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE TABLE limits(rate_key TEXT PRIMARY KEY, expires INTEGER NOT NULL, n INTEGER NOT NULL);
