package httpapi

import (
	"encoding/json"
	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jot-project/jot/apps/api/internal/domain"
	"net/http"
	"strings"
	"time"
)

type highlight struct {
	ID        string    `json:"id"`
	PostID    string    `json:"postId"`
	Quote     string    `json:"quote"`
	Prefix    string    `json:"prefix"`
	Suffix    string    `json:"suffix"`
	CreatedAt time.Time `json:"createdAt"`
	Detached  bool      `json:"detached"`
	Title     string    `json:"title"`
	Username  string    `json:"username"`
	Slug      string    `json:"slug"`
}

func (s *Server) highlights(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	if r.Method == "DELETE" {
		id := chi.URLParam(r, "highlight")
		if _, e := uuid.Parse(id); e != nil {
			notFound(w)
			return
		}
		tag, e := s.DB.Exec(r.Context(), `DELETE FROM highlights WHERE id=$1 AND user_id=$2`, id, u.ID)
		if e != nil {
			writeInternalError(w, e)
			return
		}
		if tag.RowsAffected() == 0 {
			notFound(w)
			return
		}
		writeJSON(w, 200, map[string]bool{"ok": true})
		return
	}
	if r.Method == "POST" {
		var in highlight
		if !decodeJSONBody(w, r, &in) {
			return
		}
		in.Quote = strings.TrimSpace(in.Quote)
		if _, e := uuid.Parse(in.PostID); e != nil || !validListText(in.Quote, 1, 4000) || !validListText(in.Prefix, 0, 100) || !validListText(in.Suffix, 0, 100) {
			writeError(w, 400, "Invalid passage", "validation")
			return
		}
		var raw []byte
		e := s.DB.QueryRow(r.Context(), `SELECT published FROM posts WHERE id=$1 AND published IS NOT NULL`, in.PostID).Scan(&raw)
		if isNotFound(e) {
			notFound(w)
			return
		}
		if e != nil {
			writeInternalError(w, e)
			return
		}
		var snap domain.Snapshot
		if e = json.Unmarshal(raw, &snap); e != nil {
			writeInternalError(w, e)
			return
		}
		if _, ok = domain.LocateQuote(domain.DocumentText(snap.Content), in.Quote, in.Prefix, in.Suffix); !ok {
			writeError(w, 409, "This passage changed or is ambiguous. Select it again with more context.", "anchor_changed")
			return
		}
		tag, e := s.DB.Exec(r.Context(), `INSERT INTO highlights(id,user_id,post_id,quote,prefix,suffix,edition_hash) SELECT $1,$2,id,$4,$5,$6,md5(published::text) FROM posts WHERE id=$3 AND published=$7::jsonb ON CONFLICT(user_id,post_id,quote,prefix,suffix) DO UPDATE SET edition_hash=excluded.edition_hash`, uuid.NewString(), u.ID, in.PostID, in.Quote, in.Prefix, in.Suffix, raw)
		if e != nil {
			writeInternalError(w, e)
			return
		}
		if tag.RowsAffected() == 0 {
			writeError(w, 409, "Published edition changed. Select the passage again.", "anchor_changed")
			return
		}
		writeJSON(w, 201, map[string]bool{"ok": true})
		return
	}
	post := r.URL.Query().Get("postId")
	if post != "" {
		if _, e := uuid.Parse(post); e != nil {
			notFound(w)
			return
		}
	}
	rows, e := s.DB.Query(r.Context(), `SELECT h.id,h.post_id,h.quote,h.prefix,h.suffix,h.created_at,p.published,u.username FROM highlights h JOIN posts p ON p.id=h.post_id JOIN users u ON u.id=p.author_id WHERE h.user_id=$1 AND p.published IS NOT NULL AND ($2='' OR h.post_id::text=$2) ORDER BY h.created_at DESC,h.id LIMIT 200`, u.ID, post)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	defer rows.Close()
	items := []highlight{}
	for rows.Next() {
		var h highlight
		var raw []byte
		if e = rows.Scan(&h.ID, &h.PostID, &h.Quote, &h.Prefix, &h.Suffix, &h.CreatedAt, &raw, &h.Username); e != nil {
			writeInternalError(w, e)
			return
		}
		var snap domain.Snapshot
		if e = json.Unmarshal(raw, &snap); e != nil {
			writeInternalError(w, e)
			return
		}
		_, attached := domain.LocateQuote(domain.DocumentText(snap.Content), h.Quote, h.Prefix, h.Suffix)
		h.Detached = !attached
		h.Title = snap.Title
		h.Slug = snap.Slug
		items = append(items, h)
	}
	if e = rows.Err(); e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]any{"items": items})
}
