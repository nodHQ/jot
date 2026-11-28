package httpapi

import (
	"fmt"
	"testing"
)

func TestListsPrivacyBookmarksAndVisibility(t *testing.T) {
	s := testServer(t)
	_, a := account(t, s)
	_, b := account(t, s)
	p := publishPost(t, s, a, save(t, s, a, newPost(t, s, a), "Article", "article"))
	decodeResponse(t, request(t, s, "PUT", "/api/posts/"+p.ID+"/bookmark", map[string]bool{"active": true}, b), 200, nil)
	var ls struct {
		Items []readingList `json:"items"`
	}
	decodeResponse(t, request(t, s, "GET", "/api/lists", nil, b), 200, &ls)
	if len(ls.Items) != 1 || !ls.Items[0].Default {
		t.Fatal("bookmark did not create default list")
	}
	path := "/api/lists/" + ls.Items[0].ID
	decodeResponse(t, request(t, s, "GET", path, nil, a), 404, nil)
	decodeResponse(t, request(t, s, "GET", path, nil, nil), 404, nil)
	decodeResponse(t, request(t, s, "DELETE", path, nil, b), 400, nil)
	var l readingList
	decodeResponse(t, request(t, s, "POST", "/api/lists", map[string]any{"name": "Collection", "public": true}, b), 201, &l)
	path = "/api/lists/" + l.ID
	decodeResponse(t, request(t, s, "PUT", path+"/items", map[string]any{"postId": p.ID, "note": "Useful", "position": 1}, b), 200, nil)
	var detail struct {
		Posts []Post            `json:"posts"`
		Notes map[string]string `json:"notes"`
	}
	decodeResponse(t, request(t, s, "GET", path, nil, nil), 200, &detail)
	if len(detail.Posts) != 1 || detail.Notes[p.ID] != "Useful" {
		t.Fatal("public list item missing")
	}
	decodeResponse(t, request(t, s, "PUT", path+"/items", map[string]any{"postId": p.ID}, a), 404, nil)
	p.Visibility = "unlisted"
	p = saveSnapshot(t, s, a, p)
	p = publishPost(t, s, a, p)
	detail.Notes = nil
	decodeResponse(t, request(t, s, "GET", path, nil, nil), 200, &detail)
	if len(detail.Posts) != 0 || len(detail.Notes) != 0 {
		t.Fatal("unlisted item leaked through public list")
	}
	decodeResponse(t, request(t, s, "POST", path+"/responses", map[string]string{"body": "Nice collection"}, a), 200, nil)
	decodeResponse(t, request(t, s, "PUT", path, map[string]any{"name": "Now private", "public": false}, b), 200, nil)
	decodeResponse(t, request(t, s, "GET", path+"/responses", nil, a), 404, nil)
	decodeResponse(t, request(t, s, "GET", fmt.Sprintf("/api/lists/%s", l.ID), nil, nil), 404, nil)
}
