package httpapi

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jot-project/jot/apps/api/internal/domain"
	"github.com/jot-project/jot/apps/api/internal/integrations/azure"
	"net/http"
	"time"
)

func (s *Server) narrate(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if _, e := uuid.Parse(id); e != nil {
		notFound(w)
		return
	}
	var raw []byte
	e := s.DB.QueryRow(r.Context(), `SELECT published FROM posts WHERE id=$1 AND published IS NOT NULL AND published->>'visibility'='public'`, id).Scan(&raw)
	if isNotFound(e) {
		notFound(w)
		return
	}
	if e != nil {
		writeInternalError(w, e)
		return
	}
	hash := fmt.Sprintf("%x", sha256.Sum256(raw))
	voice := s.Config.SpeechVoice
	if voice == "" {
		voice = "en-US-JennyNeural"
	}
	var audio []byte
	var status string
	e = s.DB.QueryRow(r.Context(), `SELECT CASE WHEN n.status='pending' AND (n.created_at<now()-interval '10 minutes' OR EXISTS(SELECT 1 FROM jobs j WHERE j.payload->>'narrationId'=n.id::text AND j.status='failed')) THEN 'failed' ELSE n.status END,n.audio FROM narration n WHERE post_id=$1 AND content_hash=$2 AND voice=$3`, id, hash, voice).Scan(&status, &audio)
	if e == nil && status == "completed" && len(audio) > 0 {
		if r.Method == "GET" {
			w.Header().Set("Content-Type", "audio/mpeg")
			http.ServeContent(w, r, "article.mp3", time.Time{}, bytes.NewReader(audio))
			return
		}
		writeJSON(w, 200, map[string]any{"status": "completed", "url": "/api/posts/" + id + "/narration"})
		return
	}
	if r.Method == "GET" {
		notFound(w)
		return
	}
	if e != nil && !isNotFound(e) {
		writeInternalError(w, e)
		return
	}
	if s.Config.SpeechKey == "" || s.Config.SpeechTier != "F0" || !azure.ValidSettings(s.Config.SpeechRegion, voice) {
		writeJSON(w, 200, map[string]any{"status": "browser", "reason": "Server narration is not configured."})
		return
	}
	if e == nil {
		writeJSON(w, 200, map[string]any{"status": status})
		return
	}
	// A signed-in request starts shared generation; anyone can play a completed public edition.
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	var snap domain.Snapshot
	if e = json.Unmarshal(raw, &snap); e != nil {
		writeInternalError(w, e)
		return
	}
	text := snap.Title + "\n" + snap.Subtitle + "\n" + domain.DocumentText(snap.Content)
	if len([]rune(text)) > 100000 {
		writeJSON(w, 200, map[string]any{"status": "browser", "reason": "Use device narration for this long article."})
		return
	}
	tx, e := s.DB.Begin(r.Context())
	if e != nil {
		writeInternalError(w, e)
		return
	}
	defer tx.Rollback(r.Context())
	nid := uuid.NewString()
	tag, e := tx.Exec(r.Context(), `INSERT INTO narration(id,post_id,content_hash,voice) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING`, nid, id, hash, voice)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, 200, map[string]any{"status": "pending"})
		return
	}
	// Budget reservation includes all generated text. No automatic paid upgrade or retries.
	tag, e = tx.Exec(r.Context(), `INSERT INTO narration_budget(month,characters) VALUES(date_trunc('month',now() AT TIME ZONE 'UTC')::date,$1) ON CONFLICT(month) DO UPDATE SET characters=narration_budget.characters+$1 WHERE narration_budget.characters+$1<=450000`, len([]rune(text))+((len([]rune(text))+2999)/3000)*500)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	if tag.RowsAffected() == 0 {
		writeJSON(w, 200, map[string]any{"status": "browser", "reason": "Free narration budget reached. Device narration remains available."})
		return
	}
	_, e = tx.Exec(r.Context(), `INSERT INTO jobs(id,kind,user_id,payload,idempotency_key) VALUES($1,'narration',$2,$3,$4)`, uuid.NewString(), u.ID, encodeJSON(map[string]string{"narrationId": nid, "postId": id, "hash": hash, "voice": voice}), "narration:"+nid)
	if e != nil {
		writeInternalError(w, e)
		return
	}
	if e = tx.Commit(r.Context()); e != nil {
		writeInternalError(w, e)
		return
	}
	writeJSON(w, 202, map[string]any{"status": "pending"})
}
