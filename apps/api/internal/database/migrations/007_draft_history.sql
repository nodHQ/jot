CREATE TABLE draft_snapshots (
 id bigserial PRIMARY KEY,
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 snapshot jsonb NOT NULL,
 revision integer NOT NULL,
 name text NOT NULL DEFAULT '' CHECK (length(name)<=100),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX draft_snapshots_post ON draft_snapshots(post_id,id DESC);
INSERT INTO draft_snapshots(post_id,snapshot,revision) SELECT id,draft,revision FROM posts;

-- Capture persisted drafts transactionally, including the state before a restore.
CREATE FUNCTION capture_draft_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' OR NEW.draft IS DISTINCT FROM OLD.draft THEN
  INSERT INTO draft_snapshots(post_id,snapshot,revision) VALUES(NEW.id,NEW.draft,NEW.revision);
  DELETE FROM draft_snapshots WHERE post_id=NEW.id AND name='' AND id NOT IN
   (SELECT id FROM draft_snapshots WHERE post_id=NEW.id AND name='' ORDER BY id DESC LIMIT 100);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER posts_capture_draft AFTER INSERT OR UPDATE OF draft ON posts
 FOR EACH ROW EXECUTE FUNCTION capture_draft_snapshot();
