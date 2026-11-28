package httpapi

import (
	"context"
	"github.com/jot-project/jot/apps/api/internal/domain"
	"testing"
)

func TestHighlightContextOwnershipAndDetachedEdition(t *testing.T) {
	s := testServer(t)
	_, a := account(t, s)
	_, b := account(t, s)
	_, c := account(t, s)
	p := newPost(t, s, a)
	p.Content = domain.Node{Type: "doc", Content: []domain.Node{{Type: "paragraph", Content: []domain.Node{{Type: "text", Text: "first same ending second same final"}}}}}
	p = publishPost(t, s, a, save(t, s, a, p, "Highlights", "highlights"))
	input := map[string]any{"postId": p.ID, "quote": "same", "prefix": "", "suffix": ""}
	decodeResponse(t, request(t, s, "POST", "/api/me/highlights", input, b), 409, nil)
	input["prefix"] = "first"
	input["suffix"] = "ending"
	decodeResponse(t, request(t, s, "POST", "/api/me/highlights", input, b), 201, nil)
	decodeResponse(t, request(t, s, "POST", "/api/me/highlights", input, b), 201, nil)
	var out struct {
		Items []highlight `json:"items"`
	}
	decodeResponse(t, request(t, s, "GET", "/api/me/highlights", nil, b), 200, &out)
	if len(out.Items) != 1 || out.Items[0].Detached {
		t.Fatal(out)
	}
	id := out.Items[0].ID
	decodeResponse(t, request(t, s, "DELETE", "/api/me/highlights/"+id, nil, c), 404, nil)
	decodeResponse(t, request(t, s, "GET", "/api/me/highlights", nil, c), 200, &out)
	if len(out.Items) != 0 {
		t.Fatal("private highlight leaked")
	}
	var hash string
	if e := s.DB.QueryRow(context.Background(), `SELECT edition_hash FROM highlights WHERE id=$1`, id).Scan(&hash); e != nil || hash == "" {
		t.Fatal("edition was not anchored", e)
	}
	p.Content = domain.Node{Type: "doc", Content: []domain.Node{{Type: "paragraph", Content: []domain.Node{{Type: "text", Text: "first revised ending second same final"}}}}}
	p = publishPost(t, s, a, save(t, s, a, p, p.Title, p.Slug))
	decodeResponse(t, request(t, s, "GET", "/api/me/highlights", nil, b), 200, &out)
	if len(out.Items) != 1 || !out.Items[0].Detached {
		t.Fatal("attached to the wrong occurrence", out)
	}
	decodeResponse(t, request(t, s, "DELETE", "/api/me/highlights/"+id, nil, b), 200, nil)
}
