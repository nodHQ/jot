package httpapi

import (
	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jot-project/jot/apps/api/internal/domain"
	"net/http"
	"strings"
	"time"
)

type readingList struct {
	ID          string    `json:"id"`
	UserID      string    `json:"userId"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Public      bool      `json:"public"`
	Default     bool      `json:"isDefault"`
	CreatedAt   time.Time `json:"createdAt"`
}

const listColumns = `id,user_id,name,description,public,is_default,created_at`

func scanList(row scanner) (readingList, error) {
	var v readingList
	e := row.Scan(&v.ID, &v.UserID, &v.Name, &v.Description, &v.Public, &v.Default, &v.CreatedAt)
	return v, e
}
func (s *Server) accessibleList(w http.ResponseWriter, r *http.Request, owner bool) (readingList, bool) {
	id := chi.URLParam(r, "list")
	if _, e := uuid.Parse(id); e != nil {
		notFound(w)
		return readingList{}, false
	}
	u, logged := user(r)
	v, e := scanList(s.DB.QueryRow(r.Context(), `SELECT `+listColumns+` FROM reading_lists WHERE id=$1`, id))
	if isNotFound(e) || e == nil && ((!v.Public || owner) && (!logged || u.ID != v.UserID)) {
		notFound(w)
		return v, false
	}
	if e != nil {
		writeInternalError(w, e)
		return v, false
	}
	return v, true
}
func (s *Server) lists(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	if r.Method == "POST" {
		var in struct {
			Name        string `json:"name"`
			Description string `json:"description"`
			Public      bool   `json:"public"`
		}
		if !decodeJSONBody(w, r, &in) {
			return
		}
		in.Name = strings.TrimSpace(in.Name)
		if !validListText(in.Name, 1, 100) || !validListText(in.Description, 0, 1000) {
			writeError(w, 400, "Use a name up to 100 and description up to 1000 characters", "validation")
			return
		}
		v, e := scanList(s.DB.QueryRow(r.Context(), `INSERT INTO reading_lists(id,user_id,name,description,public) VALUES($1,$2,$3,$4,$5) RETURNING `+listColumns, uuid.NewString(), u.ID, in.Name, in.Description, in.Public))
		if e != nil {
			writeInternalError(w, e)
			return
		}
		writeJSON(w, 201, v)
		return
	}
	rows, e := s.DB.Query(r.Context(), `SELECT `+listColumns+` FROM reading_lists l WHERE user_id=$1 OR(public AND EXISTS(SELECT 1 FROM saved_reading_lists s WHERE s.list_id=l.id AND s.user_id=$1)) ORDER BY created_at DESC,id LIMIT 200`, u.ID)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	items, e := pgx.CollectRows(rows, func(row pgx.CollectableRow) (readingList, error) { return scanList(row) })
	if e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]any{"items": items})
}
func validListText(value string, min, max int) bool {
	return len([]rune(value)) >= min && len([]rune(value)) <= max && !strings.ContainsRune(value, 0)
}
func (s *Server) listDetail(w http.ResponseWriter, r *http.Request) {
	v, ok := s.accessibleList(w, r, r.Method != "GET")
	if !ok {
		return
	}
	if r.Method == "DELETE" {
		if v.Default {
			writeError(w, 400, "The default Reading list cannot be deleted", "validation")
			return
		}
		if _, e := s.DB.Exec(r.Context(), `DELETE FROM reading_lists WHERE id=$1`, v.ID); e != nil {
			writeInternalError(w, e)
			return
		}
		writeJSON(w, 200, map[string]bool{"ok": true})
		return
	}
	if r.Method == "PUT" {
		var in struct {
			Name        string `json:"name"`
			Description string `json:"description"`
			Public      bool   `json:"public"`
		}
		if !decodeJSONBody(w, r, &in) {
			return
		}
		in.Name = strings.TrimSpace(in.Name)
		if !validListText(in.Name, 1, 100) || !validListText(in.Description, 0, 1000) {
			writeError(w, 400, "Invalid list name or description", "validation")
			return
		}
		if v.Default && in.Public {
			writeError(w, 400, "The default Reading list stays private", "validation")
			return
		}
		if _, e := s.DB.Exec(r.Context(), `UPDATE reading_lists SET name=$2,description=$3,public=$4,updated_at=now() WHERE id=$1`, v.ID, in.Name, in.Description, in.Public); e != nil {
			writeInternalError(w, e)
			return
		}
		writeJSON(w, 200, map[string]bool{"ok": true})
		return
	}
	// Hold the list's visibility stable while reading its articles and notes.
	tx, e := s.DB.Begin(r.Context())
	if e != nil {
		writeInternalError(w, e)
		return
	}
	defer tx.Rollback(r.Context())
	v, e = scanList(tx.QueryRow(r.Context(), `SELECT `+listColumns+` FROM reading_lists WHERE id=$1 FOR SHARE`, v.ID))
	if isNotFound(e) {
		notFound(w)
		return
	}
	if e != nil {
		writeInternalError(w, e)
		return
	}
	reader, logged := user(r)
	if !v.Public && (!logged || reader.ID != v.UserID) {
		notFound(w)
		return
	}
	rows, e := tx.Query(r.Context(), publicSummarySelect+`JOIN reading_list_items li ON li.post_id=p.id WHERE li.list_id=$1 AND p.published IS NOT NULL AND (NOT $2 OR p.published->>'visibility'='public') ORDER BY li.position,p.id LIMIT 500`, v.ID, v.Public)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	posts := []domain.PostSummary{}
	for rows.Next() {
		p, e := scanPostSummary(rows)
		if e != nil {
			rows.Close()
			writeInternalError(w, e)
			return
		}
		posts = append(posts, p)
	}
	e = rows.Err()
	rows.Close()
	if e != nil {
		writeInternalError(w, e)
		return
	}
	notes := map[string]string{}
	rows, e = tx.Query(r.Context(), `SELECT li.post_id,li.note FROM reading_list_items li JOIN posts p ON p.id=li.post_id WHERE li.list_id=$1 AND p.published IS NOT NULL AND (NOT $2 OR p.published->>'visibility'='public')`, v.ID, v.Public)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	for rows.Next() {
		var id, n string
		if e = rows.Scan(&id, &n); e != nil {
			rows.Close()
			writeInternalError(w, e)
			return
		}
		notes[id] = n
	}
	e = rows.Err()
	rows.Close()
	if e != nil {
		writeInternalError(w, e)
		return
	}
	if e = tx.Commit(r.Context()); e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]any{"list": v, "posts": posts, "notes": notes})
}
func (s *Server) listItem(w http.ResponseWriter, r *http.Request) {
	v, ok := s.accessibleList(w, r, true)
	if !ok {
		return
	}
	var in struct {
		PostID   string `json:"postId"`
		Note     string `json:"note"`
		Position int    `json:"position"`
	}
	if !decodeJSONBody(w, r, &in) {
		return
	}
	if _, e := uuid.Parse(in.PostID); e != nil {
		notFound(w)
		return
	}
	if !validListText(in.Note, 0, 2000) || in.Position < 0 || in.Position > 100000 {
		writeError(w, 400, "Invalid list item", "validation")
		return
	}
	tx, e := s.DB.Begin(r.Context())
	if e != nil {
		writeInternalError(w, e)
		return
	}
	defer tx.Rollback(r.Context())
	if r.Method == "DELETE" {
		_, e = tx.Exec(r.Context(), `DELETE FROM reading_list_items WHERE list_id=$1 AND post_id=$2`, v.ID, in.PostID)
		if e == nil && v.Default {
			_, e = tx.Exec(r.Context(), `DELETE FROM bookmarks WHERE user_id=$1 AND post_id=$2`, v.UserID, in.PostID)
		}
	} else {
		var exists bool
		e = tx.QueryRow(r.Context(), `SELECT EXISTS(SELECT 1 FROM posts WHERE id=$1 AND published IS NOT NULL AND (NOT $2 OR published->>'visibility'='public'))`, in.PostID, v.Public).Scan(&exists)
		if e == nil && !exists {
			notFound(w)
			return
		}
		if e == nil {
			_, e = tx.Exec(r.Context(), `INSERT INTO reading_list_items(list_id,post_id,note,position) VALUES($1,$2,$3,$4) ON CONFLICT(list_id,post_id) DO UPDATE SET note=$3,position=$4`, v.ID, in.PostID, in.Note, in.Position)
		}
		if e == nil && v.Default {
			_, e = tx.Exec(r.Context(), `INSERT INTO bookmarks(user_id,post_id) VALUES($1,$2) ON CONFLICT DO NOTHING`, v.UserID, in.PostID)
		}
	}
	if e != nil {
		writeInternalError(w, e)
		return
	}
	if e = tx.Commit(r.Context()); e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]bool{"ok": true})
}
func (s *Server) saveList(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	v, ok := s.accessibleList(w, r, false)
	if !ok {
		return
	}
	var e error
	if r.Method == "DELETE" {
		_, e = s.DB.Exec(r.Context(), `DELETE FROM saved_reading_lists WHERE user_id=$1 AND list_id=$2`, u.ID, v.ID)
	} else {
		if !v.Public {
			notFound(w)
			return
		}
		_, e = s.DB.Exec(r.Context(), `INSERT INTO saved_reading_lists(user_id,list_id) VALUES($1,$2) ON CONFLICT DO NOTHING`, u.ID, v.ID)
	}
	if e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]bool{"ok": true})
}
func (s *Server) listResponses(w http.ResponseWriter, r *http.Request) {
	v, ok := s.accessibleList(w, r, false)
	if !ok {
		return
	}
	if !v.Public {
		notFound(w)
		return
	}
	if r.Method == "POST" {
		u, ok := requireUser(w, r)
		if !ok {
			return
		}
		var in struct {
			Body string `json:"body"`
		}
		if !decodeJSONBody(w, r, &in) {
			return
		}
		in.Body = strings.TrimSpace(in.Body)
		if !validListText(in.Body, 1, 4000) {
			writeError(w, 400, "Response must be 1–4000 characters", "validation")
			return
		}
		var blocked bool
		if e := s.DB.QueryRow(r.Context(), `SELECT EXISTS(SELECT 1 FROM comment_blocks WHERE author_id=$1 AND blocked_user_id=$2)`, v.UserID, u.ID).Scan(&blocked); e != nil {
			writeInternalError(w, e)
			return
		}
		if blocked {
			writeError(w, 403, "Responses are unavailable", "blocked")
			return
		}
		if _, e := s.DB.Exec(r.Context(), `INSERT INTO reading_list_responses(id,list_id,user_id,body) VALUES($1,$2,$3,$4)`, uuid.NewString(), v.ID, u.ID, in.Body); e != nil {
			writeInternalError(w, e)
			return
		}
	}
	rows, e := s.DB.Query(r.Context(), `SELECT c.id,c.body,c.created_at,u.id,u.username,u.name,u.bio,u.avatar FROM reading_list_responses c JOIN users u ON u.id=c.user_id JOIN reading_lists l ON l.id=c.list_id AND l.public WHERE c.list_id=$1 AND NOT EXISTS(SELECT 1 FROM comment_blocks b WHERE b.author_id=$2 AND b.blocked_user_id=c.user_id) ORDER BY c.created_at DESC,c.id LIMIT 100`, v.ID, v.UserID)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	items, e := pgx.CollectRows(rows, func(row pgx.CollectableRow) (domain.Comment, error) {
		var c domain.Comment
		e := row.Scan(&c.ID, &c.Body, &c.CreatedAt, &c.Author.ID, &c.Author.Username, &c.Author.Name, &c.Author.Bio, &c.Author.Avatar)
		return c, e
	})
	if e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]any{"items": items})
}
