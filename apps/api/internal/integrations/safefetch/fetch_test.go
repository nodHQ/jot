package safefetch

import (
	"net/netip"
	"testing"
)

func TestRejectsPrivateDestinations(t *testing.T) {
	for _, ip := range []string{"127.0.0.1", "10.1.2.3", "169.254.169.254", "100.100.100.200", "::1", "::ffff:127.0.0.1", "fc00::1", "198.18.0.1"} {
		if PublicIP(netip.MustParseAddr(ip)) {
			t.Fatal(ip)
		}
	}
	if !PublicIP(netip.MustParseAddr("1.1.1.1")) {
		t.Fatal("public address rejected")
	}
	for _, raw := range []string{"http://example.com", "https://a:b@example.com", "https://127.0.0.1", "https://example.com:8080"} {
		if _, e := ValidateURL(raw); e == nil {
			t.Fatal(raw)
		}
	}
}
