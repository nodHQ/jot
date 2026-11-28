package httpapi

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/jot-project/jot/apps/api/internal/config"
)

func TestPublicOriginRequiresAuthenticatedProxy(t *testing.T) {
	secret := strings.Repeat("a", 64)
	s := NewServer(nil, config.Config{Origin: "https://jot.example", APIProxySecret: secret, TrustedProxyCIDRs: "fd12::/16"})
	for _, tc := range []struct {
		name, method, path, peer string
		tokens                   []string
		want                     int
	}{
		{"direct public", "GET", "/api/config", "100.64.0.2:1234", nil, 403},
		{"wrong token", "GET", "/api/config", "100.64.0.2:1234", []string{"wrong"}, 403},
		{"frontend", "GET", "/api/config", "100.64.0.2:1234", []string{secret}, 204},
		{"duplicate token", "GET", "/api/config", "100.64.0.2:1234", []string{secret, secret}, 403},
		{"private frontend during migration", "GET", "/api/config", "[fd12::2]:1234", nil, 204},
		{"health probe", "GET", "/api/health", "100.64.0.2:1234", nil, 204},
		{"health cannot bypass writes", "POST", "/api/health", "100.64.0.2:1234", nil, 403},
	} {
		t.Run(tc.name, func(t *testing.T) {
			r := httptest.NewRequest(tc.method, tc.path, nil)
			r.RemoteAddr = tc.peer
			r.Header.Set("Origin", "https://jot.example")
			for _, token := range tc.tokens {
				r.Header.Add("X-Jot-Proxy-Token", token)
			}
			w := httptest.NewRecorder()
			s.security(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(204) })).ServeHTTP(w, r)
			if w.Code != tc.want {
				t.Fatalf("got %d want %d", w.Code, tc.want)
			}
		})
	}
}

func TestAuthenticatedProxyClientAddress(t *testing.T) {
	secret := strings.Repeat("a", 64)
	s := NewServer(nil, config.Config{APIProxySecret: secret})
	for _, tc := range []struct {
		name, token string
		addresses   []string
		want        string
	}{
		{"visitor", secret, []string{"203.0.113.8"}, "203.0.113.8"},
		{"IPv6 visitor", secret, []string{"2001:db8::8"}, "2001:db8::8"},
		{"mapped IPv4", secret, []string{"::ffff:203.0.113.8"}, "203.0.113.8"},
		{"direct spoof", "wrong", []string{"203.0.113.8"}, "100.64.0.2"},
		{"missing visitor", secret, nil, "100.64.0.2"},
		{"duplicate visitor", secret, []string{"203.0.113.8", "1.2.3.4"}, "100.64.0.2"},
		{"chain rejected", secret, []string{"203.0.113.8,1.2.3.4"}, "100.64.0.2"},
		{"zone rejected", secret, []string{"fe80::1%eth0"}, "100.64.0.2"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			r := httptest.NewRequest("GET", "/api/config", nil)
			r.RemoteAddr = "100.64.0.2:1234"
			r.Header.Set("X-Jot-Proxy-Token", tc.token)
			r.Header.Set("X-Real-IP", "9.9.9.9")
			for _, value := range tc.addresses {
				r.Header.Add("X-Vercel-Forwarded-For", value)
			}
			if got := s.clientIP(r); got != tc.want {
				t.Fatalf("got %s want %s", got, tc.want)
			}
		})
	}
}
