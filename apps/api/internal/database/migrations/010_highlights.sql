CREATE TABLE highlights (
 id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 quote text NOT NULL CHECK(length(quote) BETWEEN 1 AND 4000),
 prefix text NOT NULL DEFAULT '' CHECK(length(prefix)<=100),
 suffix text NOT NULL DEFAULT '' CHECK(length(suffix)<=100),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,post_id,quote,prefix,suffix)
);
CREATE INDEX highlights_library ON highlights(user_id,created_at DESC,id);
