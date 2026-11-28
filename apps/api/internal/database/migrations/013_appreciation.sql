-- Existing likes remain one appreciation, including for older clients.
ALTER TABLE likes ADD COLUMN amount smallint NOT NULL DEFAULT 1 CHECK(amount BETWEEN 1 AND 50);
