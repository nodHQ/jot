package httpapi

import (
	"github.com/jot-project/jot/apps/api/internal/integrations/safefetch"
	"net/http"
	"time"
)

func (s *Server) importArticle(w http.ResponseWriter, r *http.Request) {
	u, ok := requireUser(w, r)
	if !ok {
		return
	}
	if !s.limiter.allow("import:"+u.ID, time.Now(), 10, time.Hour) {
		writeError(w, 429, "Import limit reached; try later", "rate_limit")
		return
	}
	var in struct {
		URL string `json:"url"`
	}
	if !decodeJSONBody(w, r, &in) {
		return
	}
	html, url, e := safefetch.HTML(r.Context(), in.URL)
	if e != nil {
		writeError(w, 400, e.Error(), "import_failed")
		return
	}
	writeJSON(w, 200, map[string]string{"html": html, "sourceUrl": url})
}
