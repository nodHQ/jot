CREATE TABLE reader_preferences (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 history_enabled boolean NOT NULL DEFAULT false
);
CREATE TABLE reader_follows (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('author','topic')),
 target text NOT NULL,
 PRIMARY KEY(user_id,kind,target)
);
CREATE TABLE reader_mutes (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 PRIMARY KEY(user_id,author_id)
);
CREATE TABLE reader_hidden_posts (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 PRIMARY KEY(user_id,post_id)
);
CREATE TABLE reading_history (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 progress double precision NOT NULL CHECK(progress>=0 AND progress<=1),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,post_id)
);
CREATE INDEX reading_history_recent ON reading_history(user_id,updated_at DESC,post_id);
-- Extract only document text, never attribute URLs or hidden draft fields.
CREATE FUNCTION jot_document_text(node jsonb) RETURNS text LANGUAGE plpgsql IMMUTABLE PARALLEL SAFE SET search_path FROM CURRENT AS $$
DECLARE result text := ''; child jsonb;
BEGIN
 IF node->>'type'='text' THEN RETURN COALESCE(node->>'text',''); END IF;
 FOR child IN SELECT value FROM jsonb_array_elements(COALESCE(node->'content','[]'::jsonb)) LOOP
  result := result || ' ' || jot_document_text(child);
 END LOOP;
 RETURN result;
END $$;
CREATE FUNCTION jot_search_document(snapshot jsonb) RETURNS tsvector LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path FROM CURRENT AS $$
 SELECT setweight(to_tsvector('simple',COALESCE(snapshot->>'title','')),'A') ||
 setweight(to_tsvector('simple',COALESCE(snapshot->>'subtitle','')),'B') ||
 setweight(to_tsvector('simple',jot_document_text(snapshot->'content')),'C')
$$;
CREATE INDEX posts_public_search ON posts USING gin(jot_search_document(published)) WHERE published IS NOT NULL;
