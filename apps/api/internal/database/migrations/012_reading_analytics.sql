CREATE TABLE post_reads (
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,viewer_key text NOT NULL,day date NOT NULL,
 PRIMARY KEY(post_id,viewer_key,day)
);
CREATE TABLE post_daily_stats (
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,day date NOT NULL,
 views bigint NOT NULL DEFAULT 0,reads bigint NOT NULL DEFAULT 0,PRIMARY KEY(post_id,day)
);
CREATE TABLE post_daily_referrals (
 post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,day date NOT NULL,source text NOT NULL,
 views bigint NOT NULL DEFAULT 0,PRIMARY KEY(post_id,day,source)
);
-- Start trend collection now; historical totals remain in posts.views without invented dates.
CREATE FUNCTION accumulate_reading_stats() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='post_views' THEN
  INSERT INTO post_daily_stats(post_id,day,views) VALUES(NEW.post_id,NEW.day,1) ON CONFLICT(post_id,day) DO UPDATE SET views=post_daily_stats.views+1;
 ELSE
  INSERT INTO post_daily_stats(post_id,day,reads) VALUES(NEW.post_id,NEW.day,1) ON CONFLICT(post_id,day) DO UPDATE SET reads=post_daily_stats.reads+1;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER post_views_daily AFTER INSERT ON post_views FOR EACH ROW EXECUTE FUNCTION accumulate_reading_stats();
CREATE TRIGGER post_reads_daily AFTER INSERT ON post_reads FOR EACH ROW EXECUTE FUNCTION accumulate_reading_stats();
