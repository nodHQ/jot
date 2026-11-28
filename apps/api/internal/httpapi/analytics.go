package httpapi

import (
	"encoding/csv"
	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jot-project/jot/apps/api/internal/security"
	"net/http"
	"net/url"
	"strconv"
	"time"
)

func (s *Server) readEvent(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if _, e := uuid.Parse(id); e != nil {
		notFound(w)
		return
	}
	var in struct {
		ActiveSeconds int    `json:"activeSeconds"`
		Referrer      string `json:"referrer"`
	}
	if !decodeJSONBody(w, r, &in) {
		return
	}
	if in.ActiveSeconds < 30 || in.ActiveSeconds > 86400 || len(in.Referrer) > 2000 {
		writeError(w, 400, "A read requires 30 active seconds", "validation")
		return
	}
	day := time.Now().UTC().Format(time.DateOnly)
	viewer := s.anonymousViewerKey(s.clientIP(r), day)
	var viewerID *string
	if u, ok := user(r); ok {
		viewer = security.HashToken("user:" + u.ID)
		viewerID = &u.ID
	}
	source := "direct"
	if parsed, e := url.Parse(in.Referrer); e == nil && (parsed.Scheme == "https" || parsed.Scheme == "http") && parsed.Hostname() != "" {
		source = parsed.Hostname()
	}
	_, e := s.DB.Exec(r.Context(), `WITH counted AS(INSERT INTO post_reads(post_id,viewer_key,day) SELECT id,$2,$4::date FROM posts WHERE id=$1 AND published IS NOT NULL AND author_id IS DISTINCT FROM $3::uuid ON CONFLICT DO NOTHING RETURNING post_id) INSERT INTO post_daily_referrals(post_id,day,source,views) SELECT post_id,$4::date,$5,1 FROM counted ON CONFLICT(post_id,day,source) DO UPDATE SET views=post_daily_referrals.views+1`, id, viewer, viewerID, day, source)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	w.WriteHeader(204)
}
func (s *Server) analytics(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	end := time.Now().UTC()
	start := end.AddDate(0, 0, -30)
	if raw := r.URL.Query().Get("from"); raw != "" {
		v, e := time.Parse(time.DateOnly, raw)
		if e != nil {
			writeError(w, 400, "Invalid start date", "validation")
			return
		}
		start = v
	}
	if raw := r.URL.Query().Get("to"); raw != "" {
		v, e := time.Parse(time.DateOnly, raw)
		if e != nil {
			writeError(w, 400, "Invalid end date", "validation")
			return
		}
		end = v
	}
	if start.After(end) || end.Sub(start) > 366*24*time.Hour {
		writeError(w, 400, "Choose a range of up to one year", "validation")
		return
	}
	type dayStats struct {
		Day   string `json:"day"`
		Views int64  `json:"views"`
		Reads int64  `json:"reads"`
	}
	rows, e := s.DB.Query(r.Context(), `SELECT d.day::text,sum(d.views),sum(d.reads) FROM post_daily_stats d JOIN posts p ON p.id=d.post_id WHERE p.author_id=$1 AND d.day BETWEEN $2::date AND $3::date GROUP BY d.day ORDER BY d.day`, u.ID, start, end)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	days := []dayStats{}
	for rows.Next() {
		var v dayStats
		if e = rows.Scan(&v.Day, &v.Views, &v.Reads); e != nil {
			rows.Close()
			writeInternalError(w, e)
			return
		}
		days = append(days, v)
	}
	e = rows.Err()
	rows.Close()
	if e != nil {
		writeInternalError(w, e)
		return
	}
	if r.URL.Query().Get("format") == "csv" {
		w.Header().Set("Content-Type", "text/csv; charset=utf-8")
		w.Header().Set("Content-Disposition", `attachment; filename="jot-analytics.csv"`)
		c := csv.NewWriter(w)
		_ = c.Write([]string{"date", "views", "reads"})
		for _, d := range days {
			_ = c.Write([]string{d.Day, strconv.FormatInt(d.Views, 10), strconv.FormatInt(d.Reads, 10)})
		}
		c.Flush()
		return
	}
	type referral struct {
		Source string `json:"source"`
		Reads  int64  `json:"reads"`
	}
	refs := []referral{}
	rows, e = s.DB.Query(r.Context(), `SELECT d.source,sum(d.views) FROM post_daily_referrals d JOIN posts p ON p.id=d.post_id WHERE p.author_id=$1 AND d.day BETWEEN $2::date AND $3::date GROUP BY d.source ORDER BY sum(d.views) DESC LIMIT 50`, u.ID, start, end)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	for rows.Next() {
		var v referral
		if e = rows.Scan(&v.Source, &v.Reads); e != nil {
			rows.Close()
			writeInternalError(w, e)
			return
		}
		refs = append(refs, v)
	}
	e = rows.Err()
	rows.Close()
	if e != nil {
		writeInternalError(w, e)
		return
	}
	var since time.Time
	if e = s.DB.QueryRow(r.Context(), `SELECT applied_at FROM schema_migrations WHERE version=12`).Scan(&since); e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 200, map[string]any{"days": days, "referrals": refs, "collectionStartedAt": since})
}
