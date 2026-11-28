package httpapi

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jot-project/jot/apps/api/internal/domain"
)

type draftSnapshot struct {
	ID        int64            `json:"id"`
	Name      string           `json:"name"`
	Title     string           `json:"title"`
	Revision  int              `json:"revision"`
	CreatedAt time.Time        `json:"createdAt"`
	Snapshot  *domain.Snapshot `json:"snapshot,omitempty"`
}

func (s *Server) draftHistory(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	id := chi.URLParam(r, "id")
	if _, e := s.loadOwnedPost(r.Context(), id, u.ID); e != nil {
		if isNotFound(e) {
			notFound(w)
		} else {
			writeInternalError(w, e)
		}
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	version := chi.URLParam(r, "version")
	if version != "" {
		n, e := strconv.ParseInt(version, 10, 64)
		if e != nil || n < 1 {
			notFound(w)
			return
		}
		var item draftSnapshot
		var raw []byte
		e = s.DB.QueryRow(r.Context(), `SELECT id,name,snapshot->>'title',revision,created_at,snapshot FROM draft_snapshots WHERE post_id=$1 AND id=$2`, id, n).Scan(&item.ID, &item.Name, &item.Title, &item.Revision, &item.CreatedAt, &raw)
		if e != nil {
			if isNotFound(e) {
				notFound(w)
			} else {
				writeInternalError(w, e)
			}
			return
		}
		var snapshot domain.Snapshot
		if e = json.Unmarshal(raw, &snapshot); e != nil {
			writeInternalError(w, e)
			return
		}
		item.Snapshot = &snapshot
		writeJSON(w, 200, item)
		return
	}
	before := int64(9223372036854775807)
	if raw := r.URL.Query().Get("before"); raw != "" {
		n, e := strconv.ParseInt(raw, 10, 64)
		if e != nil || n < 1 {
			writeError(w, 400, "Invalid history cursor", "validation")
			return
		}
		before = n
	}
	rows, e := s.DB.Query(r.Context(), `SELECT id,name,snapshot->>'title',revision,created_at FROM draft_snapshots WHERE post_id=$1 AND id<$2 ORDER BY id DESC LIMIT 51`, id, before)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	defer rows.Close()
	items := []draftSnapshot{}
	for rows.Next() {
		var item draftSnapshot
		if e = rows.Scan(&item.ID, &item.Name, &item.Title, &item.Revision, &item.CreatedAt); e != nil {
			writeInternalError(w, e)
			return
		}
		items = append(items, item)
	}
	if e = rows.Err(); e != nil {
		writeInternalError(w, e)
		return
	}
	var next *int64
	if len(items) > 50 {
		items = items[:50]
		n := items[49].ID
		next = &n
	}
	writeJSON(w, 200, map[string]any{"items": items, "nextCursor": next})
}

func (s *Server) checkpoint(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	id := chi.URLParam(r, "id")
	p, e := s.loadOwnedPost(r.Context(), id, u.ID)
	if e != nil {
		if isNotFound(e) {
			notFound(w)
		} else {
			writeInternalError(w, e)
		}
		return
	}
	var in struct {
		Name     string `json:"name"`
		Revision int    `json:"revision"`
	}
	if !decodeJSONBody(w, r, &in) {
		return
	}
	in.Name = strings.TrimSpace(in.Name)
	if in.Name == "" || len([]rune(in.Name)) > 100 || strings.ContainsRune(in.Name, 0) {
		writeError(w, 400, "Checkpoint name must be 1–100 characters", "validation")
		return
	}
	var n int64
	e = s.DB.QueryRow(r.Context(), `INSERT INTO draft_snapshots(post_id,snapshot,revision,name) SELECT id,draft,revision,$3 FROM posts WHERE id=$1 AND author_id=$2 AND revision=$4 RETURNING id`, p.ID, u.ID, in.Name, in.Revision).Scan(&n)
	if isNotFound(e) {
		writeError(w, 409, "Draft revision changed", "revision_conflict")
		return
	}
	if e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 201, map[string]any{"id": n})
}

func (s *Server) deleteCheckpoint(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	id := chi.URLParam(r, "id")
	n, e := strconv.ParseInt(chi.URLParam(r, "version"), 10, 64)
	if e != nil {
		notFound(w)
		return
	}
	tag, e := s.DB.Exec(r.Context(), `DELETE FROM draft_snapshots d USING posts p WHERE d.post_id=p.id AND p.id=$1 AND p.author_id=$2 AND d.id=$3 AND d.name<>''`, id, u.ID, n)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	if tag.RowsAffected() == 0 {
		notFound(w)
		return
	}
	writeJSON(w, 200, map[string]bool{"ok": true})
}
