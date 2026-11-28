CREATE TABLE narration (
 id uuid PRIMARY KEY,post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 content_hash text NOT NULL,voice text NOT NULL,status text NOT NULL DEFAULT 'pending',
 audio bytea,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(post_id,content_hash,voice)
);
CREATE TABLE narration_budget(month date PRIMARY KEY,characters integer NOT NULL DEFAULT 0 CHECK(characters>=0));
