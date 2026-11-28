package httpapi

import (
	"context"
	"testing"
)

func TestNarrationFallbackQuotaAndEditionIsolation(t *testing.T) {
	s := testServer(t)
	_, a := account(t, s)
	p := publishPost(t, s, a, save(t, s, a, newPost(t, s, a), "Listen here", "listen"))
	path := "/api/posts/" + p.ID + "/narration"
	var out struct {
		Status string `json:"status"`
	}
	decodeResponse(t, request(t, s, "POST", path, nil, nil), 200, &out)
	if out.Status != "browser" {
		t.Fatal(out)
	}
	s.Config.SpeechTier = "F0"
	s.Config.SpeechKey = "fake-test-key"
	s.Config.SpeechRegion = "eastus"
	s.Config.SpeechVoice = "en-US-JennyNeural"
	decodeResponse(t, request(t, s, "POST", path, nil, nil), 401, nil)
	decodeResponse(t, request(t, s, "POST", path, nil, a), 202, &out)
	decodeResponse(t, request(t, s, "POST", path, nil, a), 200, &out)
	var count, budget int
	if e := s.DB.QueryRow(context.Background(), `SELECT (SELECT count(*) FROM narration),(SELECT characters FROM narration_budget)`).Scan(&count, &budget); e != nil {
		t.Fatal(e)
	}
	if count != 1 || budget < 1 {
		t.Fatal(count, budget)
	}
	if _, e := s.DB.Exec(context.Background(), `UPDATE narration SET status='completed',audio=$1`, []byte("ID3test")); e != nil {
		t.Fatal(e)
	}
	decodeResponse(t, request(t, s, "GET", path, nil, nil), 200, nil)
	p = save(t, s, a, p, "New edition", p.Slug)
	p = publishPost(t, s, a, p)
	decodeResponse(t, request(t, s, "GET", path, nil, nil), 404, nil)
	if _, e := s.DB.Exec(context.Background(), `UPDATE narration_budget SET characters=450000`); e != nil {
		t.Fatal(e)
	}
	decodeResponse(t, request(t, s, "POST", path, nil, a), 200, &out)
	if out.Status != "browser" {
		t.Fatal(out)
	}
	if e := s.DB.QueryRow(context.Background(), `SELECT count(*) FROM narration`).Scan(&count); e != nil || count != 1 {
		t.Fatal("quota denial leaked pending generation", e, count)
	}
}
