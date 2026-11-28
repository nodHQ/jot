CREATE TABLE reading_lists (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name text NOT NULL CHECK(length(name) BETWEEN 1 AND 100),
 description text NOT NULL DEFAULT '' CHECK(length(description)<=1000),
 public boolean NOT NULL DEFAULT false, is_default boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX reading_lists_default ON reading_lists(user_id) WHERE is_default;
CREATE INDEX reading_lists_owner ON reading_lists(user_id,created_at DESC,id);
CREATE TABLE reading_list_items (
 list_id uuid NOT NULL REFERENCES reading_lists(id) ON DELETE CASCADE,
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 note text NOT NULL DEFAULT '' CHECK(length(note)<=2000),
 position integer NOT NULL DEFAULT 0,
 PRIMARY KEY(list_id,post_id)
);
CREATE TABLE saved_reading_lists (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 list_id uuid NOT NULL REFERENCES reading_lists(id) ON DELETE CASCADE,
 PRIMARY KEY(user_id,list_id)
);
CREATE TABLE reading_list_responses (
 id uuid PRIMARY KEY,list_id uuid NOT NULL REFERENCES reading_lists(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body text NOT NULL CHECK(length(body) BETWEEN 1 AND 4000),created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO reading_lists(id,user_id,name,is_default) SELECT gen_random_uuid(),id,'Reading list',true FROM users;
INSERT INTO reading_list_items(list_id,post_id) SELECT l.id,b.post_id FROM bookmarks b JOIN reading_lists l ON l.user_id=b.user_id AND l.is_default;
CREATE FUNCTION sync_default_reading_list() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE list_uuid uuid;
BEGIN
 IF TG_OP='DELETE' THEN
  DELETE FROM reading_list_items WHERE post_id=OLD.post_id AND list_id IN(SELECT id FROM reading_lists WHERE user_id=OLD.user_id AND is_default);
  RETURN OLD;
 END IF;
 INSERT INTO reading_lists(id,user_id,name,is_default) VALUES(gen_random_uuid(),NEW.user_id,'Reading list',true) ON CONFLICT(user_id) WHERE is_default DO NOTHING;
 SELECT id INTO list_uuid FROM reading_lists WHERE user_id=NEW.user_id AND is_default;
 INSERT INTO reading_list_items(list_id,post_id) VALUES(list_uuid,NEW.post_id) ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE TRIGGER bookmarks_sync_list AFTER INSERT OR DELETE ON bookmarks FOR EACH ROW EXECUTE FUNCTION sync_default_reading_list();
