ALTER TABLE highlights ADD COLUMN edition_hash text NOT NULL DEFAULT '';
UPDATE highlights h SET edition_hash=md5(p.published::text) FROM posts p WHERE p.id=h.post_id AND p.published IS NOT NULL;
