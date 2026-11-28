package httpapi

import (
	"context"
	"github.com/jot-project/jot/apps/api/internal/domain"
	"testing"
)

func TestReaderConsentFeedsAndSearch(t *testing.T) {
	s := testServer(t)
	author, a := account(t, s)
	reader, b := account(t, s)
	p := newPost(t, s, a)
	p.Content = domain.Node{Type: "doc", Content: []domain.Node{{Type: "paragraph", Content: []domain.Node{{Type: "text", Text: "quokka migration details"}}}}}
	p = save(t, s, a, p, "Technical article", "technical")
	p = publishPost(t, s, a, p)
	var result struct {
		Posts []domain.PostSummary `json:"posts"`
	}
	decodeResponse(t, request(t, s, "GET", "/api/posts?q=quokka", nil, nil), 200, &result)
	if len(result.Posts) != 1 {
		t.Fatal("body full text search missing")
	}
	p.Content = domain.Node{Type: "doc", Content: []domain.Node{{Type: "paragraph", Content: []domain.Node{{Type: "text", Text: "secretdraft"}}}}}
	p = save(t, s, a, p, p.Title, p.Slug)
	decodeResponse(t, request(t, s, "GET", "/api/posts?q=secretdraft", nil, nil), 200, &result)
	if len(result.Posts) != 0 {
		t.Fatal("draft leaked into public search")
	}
	record := func() {
		decodeResponse(t, request(t, s, "PUT", "/api/me/history", map[string]any{"postId": p.ID, "progress": 0.5}, b), 200, nil)
	}
	count := func() int {
		var n int
		if e := s.DB.QueryRow(context.Background(), `SELECT count(*) FROM reading_history WHERE user_id=$1`, reader.ID).Scan(&n); e != nil {
			t.Fatal(e)
		}
		return n
	}
	record()
	if count() != 0 {
		t.Fatal("history without consent")
	}
	decodeResponse(t, request(t, s, "PUT", "/api/me/reading", map[string]bool{"historyEnabled": true}, b), 200, nil)
	record()
	var position struct {
		Progress float64 `json:"progress"`
	}
	decodeResponse(t, request(t, s, "GET", "/api/me/history?postId="+p.ID, nil, b), 200, &position)
	if position.Progress != 0.5 {
		t.Fatal("resume position missing")
	}
	if count() != 1 {
		t.Fatal("history not recorded")
	}
	decodeResponse(t, request(t, s, "PUT", "/api/me/reading", map[string]bool{"historyEnabled": false}, b), 200, nil)
	decodeResponse(t, request(t, s, "DELETE", "/api/me/history", nil, b), 200, nil)
	record()
	if count() != 0 {
		t.Fatal("history recorded while paused")
	}
	decodeResponse(t, request(t, s, "PUT", "/api/me/reading/actions", map[string]any{"kind": "author", "target": author.Username, "active": true}, b), 200, nil)
	w := request(t, s, "GET", "/api/posts?sort=following", nil, b)
	decodeResponse(t, w, 200, &result)
	if len(result.Posts) != 1 {
		t.Fatal("followed author missing")
	}
	if w.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("private feed cached: %s", w.Header().Get("Cache-Control"))
	}
	decodeResponse(t, request(t, s, "PUT", "/api/me/reading/actions", map[string]any{"kind": "mute", "target": author.ID, "active": true}, b), 200, nil)
	decodeResponse(t, request(t, s, "GET", "/api/posts?sort=following", nil, b), 200, &result)
	if len(result.Posts) != 0 {
		t.Fatal("muted author leaked")
	}
}
