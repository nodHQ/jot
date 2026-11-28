package httpapi

import (
	"context"
	"fmt"
	"testing"
)

func TestDraftHistoryIsolationRestoreAndRetention(t *testing.T) {
	s := testServer(t)
	_, owner := account(t, s)
	_, other := account(t, s)
	p := save(t, s, owner, newPost(t, s, owner), "Before publication", "old-slug")
	var history struct {
		Items []draftSnapshot `json:"items"`
	}
	path := "/api/posts/" + p.ID + "/draft-history"
	decodeResponse(t, request(t, s, "GET", path, nil, owner), 200, &history)
	old := history.Items[0].ID
	p = save(t, s, owner, p, "Live title", "live-slug")
	p = publishPost(t, s, owner, p)
	decodeResponse(t, request(t, s, "GET", path, nil, other), 404, nil)
	decodeResponse(t, request(t, s, "GET", path, nil, nil), 401, nil)
	decodeResponse(t, request(t, s, "POST", path, map[string]any{"name": "keep", "revision": p.Revision}, owner), 201, nil)
	decodeResponse(t, request(t, s, "POST", path+"/restore", map[string]any{"versionId": old, "revision": p.Revision - 1}, owner), 409, nil)
	decodeResponse(t, request(t, s, "POST", path+"/restore", map[string]any{"versionId": old, "revision": p.Revision}, owner), 200, &p)
	if p.Title != "Before publication" || p.Slug != "live-slug" || p.Published.Title != "Live title" {
		t.Fatal("restore must preserve live edition and reserved URL")
	}
	for i := 0; i < 105; i++ {
		p = save(t, s, owner, p, fmt.Sprintf("Edit %d", i), p.Slug)
	}
	var auto, named int
	if e := s.DB.QueryRow(context.Background(), `SELECT count(*) FILTER(WHERE name=''),count(*) FILTER(WHERE name<>'') FROM draft_snapshots WHERE post_id=$1`, p.ID).Scan(&auto, &named); e != nil {
		t.Fatal(e)
	}
	if auto != 100 || named != 1 {
		t.Fatalf("retention auto=%d named=%d", auto, named)
	}
	decodeResponse(t, request(t, s, "GET", path+"?before=oops", nil, owner), 400, nil)
}
