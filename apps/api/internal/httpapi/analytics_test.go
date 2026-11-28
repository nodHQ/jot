package httpapi

import (
	"context"
	"strings"
	"testing"
)

func TestReadAnalyticsConsentIndependenceAndDeduplication(t *testing.T) {
	s := testServer(t)
	_, a := account(t, s)
	_, b := account(t, s)
	p := publishPost(t, s, a, save(t, s, a, newPost(t, s, a), "Reading metrics", "metrics"))
	path := "/api/posts/" + p.ID + "/read"
	decodeResponse(t, request(t, s, "POST", path, map[string]any{"activeSeconds": 29}, b), 400, nil)
	for i := 0; i < 2; i++ {
		decodeResponse(t, request(t, s, "POST", path, map[string]any{"activeSeconds": 30, "referrer": "https://example.org/private?secret=never-store"}, b), 204, nil)
	}
	decodeResponse(t, request(t, s, "POST", path, map[string]any{"activeSeconds": 60}, a), 204, nil)
	var reads, history int
	var source string
	if e := s.DB.QueryRow(context.Background(), `SELECT (SELECT count(*) FROM post_reads WHERE post_id=$1),(SELECT count(*) FROM reading_history),(SELECT source FROM post_daily_referrals WHERE post_id=$1)`, p.ID).Scan(&reads, &history, &source); e != nil {
		t.Fatal(e)
	}
	if reads != 1 || history != 0 || source != "example.org" {
		t.Fatalf("reads=%d history=%d source=%s", reads, history, source)
	}
	w := request(t, s, "GET", "/api/me/analytics", nil, a)
	decodeResponse(t, w, 200, nil)
	if !strings.Contains(w.Body.String(), `"reads":1`) || strings.Contains(w.Body.String(), "secret") {
		t.Fatal(w.Body.String())
	}
	w = request(t, s, "GET", "/api/me/analytics", nil, b)
	decodeResponse(t, w, 200, nil)
	if strings.Contains(w.Body.String(), "example.org") {
		t.Fatal("another author's analytics leaked")
	}
	decodeResponse(t, request(t, s, "GET", "/api/me/analytics?from=2026-12-01&to=2026-01-01", nil, a), 400, nil)
	decodeResponse(t, request(t, s, "GET", "/api/me/analytics?format=csv", nil, a), 200, nil)
}

func TestAppreciationCompatibilityAndIdempotency(t *testing.T) {
	s := testServer(t)
	_, a := account(t, s)
	_, b := account(t, s)
	p := publishPost(t, s, a, save(t, s, a, newPost(t, s, a), "Appreciation", "appreciation"))
	path := "/api/posts/" + p.ID
	decodeResponse(t, request(t, s, "PUT", path+"/like", map[string]any{"active": true}, b), 200, nil)
	for i := 0; i < 2; i++ {
		decodeResponse(t, request(t, s, "PUT", path+"/appreciation", map[string]any{"amount": 50}, b), 200, nil)
	}
	var result struct {
		Likes        int  `json:"likes"`
		Appreciation int  `json:"appreciation"`
		Liked        bool `json:"liked"`
	}
	decodeResponse(t, request(t, s, "GET", path+"/engagement", nil, b), 200, &result)
	if result.Likes != 50 || result.Appreciation != 50 || !result.Liked {
		t.Fatal(result)
	}
	decodeResponse(t, request(t, s, "PUT", path+"/like", map[string]any{"active": true}, b), 200, nil)
	decodeResponse(t, request(t, s, "PUT", path+"/appreciation", map[string]any{"amount": 51}, b), 400, nil)
	decodeResponse(t, request(t, s, "PUT", path+"/like", map[string]any{"active": false}, b), 200, nil)
	decodeResponse(t, request(t, s, "GET", path+"/engagement", nil, b), 200, &result)
	if result.Likes != 0 || result.Appreciation != 0 || result.Liked {
		t.Fatal(result)
	}
}
