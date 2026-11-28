package jobs

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"github.com/jot-project/jot/apps/api/internal/domain"
	"github.com/jot-project/jot/apps/api/internal/integrations/azure"
	"time"
)

func (s *Worker) narrate(ctx context.Context, j *Job) (string, error) {
	fail := func(message string) (string, error) {
		cleanup, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_, _ = s.DB.Exec(cleanup, `UPDATE narration SET status='failed' WHERE id=$1`, j.Payload["narrationId"])
		return "", permanentError{message}
	}
	if s.Config.SpeechTier != "F0" || s.Config.SpeechKey == "" {
		return fail("Free-tier narration is not configured")
	}
	if j.Attempts > 1 {
		return fail("Narration interrupted; device narration is available")
	}
	var raw []byte
	e := s.DB.QueryRow(ctx, `SELECT published FROM posts WHERE id=$1 AND published IS NOT NULL AND published->>'visibility'='public'`, j.Payload["postId"]).Scan(&raw)
	if e != nil || fmt.Sprintf("%x", sha256.Sum256(raw)) != j.Payload["hash"] {
		return fail("Published edition changed")
	}
	var snap domain.Snapshot
	if e = json.Unmarshal(raw, &snap); e != nil {
		return fail("Invalid published edition")
	}
	text := []rune(snap.Title + "\n" + snap.Subtitle + "\n" + domain.DocumentText(snap.Content))
	audio := []byte{}
	for len(text) > 0 {
		if e = s.validateJobLease(ctx, j); e != nil {
			return fail("Narration cancelled")
		}
		n := min(len(text), 3000)
		chunk := string(text[:n])
		text = text[n:]
		part, e := azure.Synthesize(ctx, s.Client, s.Config.SpeechKey, s.Config.SpeechRegion, j.Payload["voice"], chunk)
		if e != nil {
			return fail("Narration unavailable; use device narration")
		}
		audio = append(audio, part...)
		if len(audio) > 30<<20 {
			return fail("Narration too large")
		}
		if len(text) > 0 {
			select {
			case <-ctx.Done():
				return fail("Narration cancelled")
			case <-time.After(3100 * time.Millisecond):
			}
		}
	}
	if e = s.validateJobLease(ctx, j); e != nil {
		return fail("Narration cancelled")
	}
	_, e = s.DB.Exec(ctx, `UPDATE narration SET audio=$2,status='completed' WHERE id=$1`, j.Payload["narrationId"], audio)
	return "", e
}
func (s *Worker) runNarrationLane(ctx context.Context) {
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
		j, e := s.claimKind(ctx, "narration")
		if e != nil || j == nil {
			continue
		}
		jobCtx, cancel := context.WithTimeout(ctx, 4*time.Minute+30*time.Second)
		result, err := s.narrate(jobCtx, j)
		cancel()
		finishCtx, finish := context.WithTimeout(context.Background(), 5*time.Second)
		_ = s.Finish(finishCtx, j, result, err)
		finish()
	}
}
