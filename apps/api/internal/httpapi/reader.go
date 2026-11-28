package httpapi

import (
	"github.com/google/uuid"
	"github.com/jot-project/jot/apps/api/internal/domain"
	"math"
	"net/http"
	"strings"
)

type readerFollow struct {
	Kind   string `json:"kind"`
	Target string `json:"target"`
}

func (s *Server) readerPreferences(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	if r.Method == "PUT" {
		var in struct {
			HistoryEnabled bool `json:"historyEnabled"`
		}
		if !decodeJSONBody(w, r, &in) {
			return
		}
		_, e := s.DB.Exec(r.Context(), `INSERT INTO reader_preferences(user_id,history_enabled) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET history_enabled=$2`, u.ID, in.HistoryEnabled)
		if e != nil {
			writeInternalError(w, e)
			return
		}
	}
	var enabled bool
	if e := s.DB.QueryRow(r.Context(), `SELECT COALESCE((SELECT history_enabled FROM reader_preferences WHERE user_id=$1),false)`, u.ID).Scan(&enabled); e != nil {
		writeInternalError(w, e)
		return
	}
	follows := []readerFollow{}
	rows, e := s.DB.Query(r.Context(), `SELECT kind,target FROM reader_follows WHERE user_id=$1 ORDER BY kind,target`, u.ID)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	for rows.Next() {
		var v readerFollow
		if e = rows.Scan(&v.Kind, &v.Target); e != nil {
			rows.Close()
			writeInternalError(w, e)
			return
		}
		follows = append(follows, v)
	}
	e = rows.Err()
	rows.Close()
	if e != nil {
		writeInternalError(w, e)
		return
	}
	muted := []domain.User{}
	rows, e = s.DB.Query(r.Context(), `SELECT u.id,u.username,u.name,u.bio,u.avatar FROM users u JOIN reader_mutes m ON m.author_id=u.id WHERE m.user_id=$1 ORDER BY u.username`, u.ID)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	for rows.Next() {
		var v domain.User
		if e = rows.Scan(&v.ID, &v.Username, &v.Name, &v.Bio, &v.Avatar); e != nil {
			rows.Close()
			writeInternalError(w, e)
			return
		}
		muted = append(muted, v)
	}
	e = rows.Err()
	rows.Close()
	if e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]any{"historyEnabled": enabled, "follows": follows, "muted": muted})
}
func (s *Server) readerAction(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	var in struct {
		Kind   string `json:"kind"`
		Target string `json:"target"`
		Active bool   `json:"active"`
	}
	if !decodeJSONBody(w, r, &in) {
		return
	}
	in.Target = strings.TrimSpace(in.Target)
	var query string
	switch in.Kind {
	case "author":
		var exists bool
		if e := s.DB.QueryRow(r.Context(), `SELECT EXISTS(SELECT 1 FROM users WHERE username=$1 AND id<>$2)`, in.Target, u.ID).Scan(&exists); e != nil {
			writeInternalError(w, e)
			return
		}
		if !exists {
			notFound(w)
			return
		}
		fallthrough
	case "topic":
		if in.Kind == "topic" && !domain.ValidTag(in.Target) {
			writeError(w, 400, "Invalid topic", "validation")
			return
		}
		if in.Active {
			query = `INSERT INTO reader_follows(user_id,kind,target) VALUES($1,$2,$3) ON CONFLICT DO NOTHING`
		} else {
			query = `DELETE FROM reader_follows WHERE user_id=$1 AND kind=$2 AND target=$3`
		}
		if _, e := s.DB.Exec(r.Context(), query, u.ID, in.Kind, in.Target); e != nil {
			writeInternalError(w, e)
			return
		}
	case "mute":
		if _, e := uuid.Parse(in.Target); e != nil || in.Target == u.ID {
			writeError(w, 400, "Invalid author", "validation")
			return
		}
		if in.Active {
			query = `INSERT INTO reader_mutes(user_id,author_id) SELECT $1,id FROM users WHERE id=$2 ON CONFLICT DO NOTHING`
		} else {
			query = `DELETE FROM reader_mutes WHERE user_id=$1 AND author_id=$2`
		}
		if _, e := s.DB.Exec(r.Context(), query, u.ID, in.Target); e != nil {
			writeInternalError(w, e)
			return
		}
	case "hide":
		if _, e := uuid.Parse(in.Target); e != nil {
			notFound(w)
			return
		}
		if in.Active {
			query = `INSERT INTO reader_hidden_posts(user_id,post_id) SELECT $1,id FROM posts WHERE id=$2 AND published IS NOT NULL AND published->>'visibility'='public' ON CONFLICT DO NOTHING`
		} else {
			query = `DELETE FROM reader_hidden_posts WHERE user_id=$1 AND post_id=$2`
		}
		if _, e := s.DB.Exec(r.Context(), query, u.ID, in.Target); e != nil {
			writeInternalError(w, e)
			return
		}
	default:
		writeError(w, 400, "Unknown reading action", "validation")
		return
	}
	writeJSON(w, 200, map[string]bool{"ok": true})
}
func (s *Server) readingHistory(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	if r.Method == "DELETE" {
		_, e := s.DB.Exec(r.Context(), `DELETE FROM reading_history WHERE user_id=$1`, u.ID)
		if e != nil {
			writeInternalError(w, e)
			return
		}
		writeJSON(w, 200, map[string]bool{"ok": true})
		return
	}
	if r.Method == "PUT" {
		var in struct {
			PostID   string  `json:"postId"`
			Progress float64 `json:"progress"`
		}
		if !decodeJSONBody(w, r, &in) {
			return
		}
		if _, e := uuid.Parse(in.PostID); e != nil || math.IsNaN(in.Progress) || in.Progress < 0 || in.Progress > 1 {
			writeError(w, 400, "Invalid reading position", "validation")
			return
		}
		// Serialize preference changes with writes so disabling history cannot race an insert.
		tx, e := s.DB.Begin(r.Context())
		if e != nil {
			writeInternalError(w, e)
			return
		}
		defer tx.Rollback(r.Context())
		var enabled bool
		e = tx.QueryRow(r.Context(), `SELECT history_enabled FROM reader_preferences WHERE user_id=$1 FOR UPDATE`, u.ID).Scan(&enabled)
		if isNotFound(e) || e == nil && !enabled {
			writeJSON(w, 200, map[string]bool{"recorded": false})
			return
		}
		if e != nil {
			writeInternalError(w, e)
			return
		}
		tag, e := tx.Exec(r.Context(), `INSERT INTO reading_history(user_id,post_id,progress) SELECT $1,id,$3 FROM posts WHERE id=$2 AND published IS NOT NULL AND published->>'visibility'='public' ON CONFLICT(user_id,post_id) DO UPDATE SET progress=$3,updated_at=now()`, u.ID, in.PostID, in.Progress)
		if e != nil {
			writeInternalError(w, e)
			return
		}
		if e = tx.Commit(r.Context()); e != nil {
			writeInternalError(w, e)
			return
		}
		writeJSON(w, 200, map[string]bool{"recorded": tag.RowsAffected() > 0})
		return
	}
	post := r.URL.Query().Get("postId")
	if _, e := uuid.Parse(post); e != nil {
		writeError(w, 400, "Choose an article", "validation")
		return
	}
	var progress float64
	e := s.DB.QueryRow(r.Context(), `SELECT h.progress FROM reading_history h JOIN reader_preferences pref ON pref.user_id=h.user_id JOIN posts p ON p.id=h.post_id WHERE h.user_id=$1 AND h.post_id=$2 AND pref.history_enabled AND p.published IS NOT NULL AND p.published->>'visibility'='public'`, u.ID, post).Scan(&progress)
	if e != nil && !isNotFound(e) {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]any{"progress": progress})
}
