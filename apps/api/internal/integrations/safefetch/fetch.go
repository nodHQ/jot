package safefetch

import (
	"context"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strings"
	"time"
)

var denied = []netip.Prefix{netip.MustParsePrefix("100.64.0.0/10"), netip.MustParsePrefix("192.0.0.0/24"), netip.MustParsePrefix("192.0.2.0/24"), netip.MustParsePrefix("198.18.0.0/15"), netip.MustParsePrefix("198.51.100.0/24"), netip.MustParsePrefix("203.0.113.0/24"), netip.MustParsePrefix("240.0.0.0/4"), netip.MustParsePrefix("2001:db8::/32")}

func PublicIP(addr netip.Addr) bool {
	addr = addr.Unmap()
	if !addr.IsGlobalUnicast() || addr.IsPrivate() || addr.IsLoopback() || addr.IsLinkLocalUnicast() {
		return false
	}
	for _, p := range denied {
		if p.Contains(addr) {
			return false
		}
	}
	return true
}
func ValidateURL(raw string) (*url.URL, error) {
	u, e := url.Parse(raw)
	if e != nil || len(raw) > 2000 || u.Hostname() == "" || u.User != nil || u.Scheme != "https" || u.Port() != "" && u.Port() != "443" {
		return nil, fmt.Errorf("Use a public HTTPS article URL")
	}
	if ip, e := netip.ParseAddr(u.Hostname()); e == nil && !PublicIP(ip) {
		return nil, fmt.Errorf("Private network URLs are not allowed")
	}
	return u, nil
}
func HTML(ctx context.Context, raw string) (string, string, error) {
	u, e := ValidateURL(raw)
	if e != nil {
		return "", "", e
	}
	transport := &http.Transport{Proxy: nil, ResponseHeaderTimeout: 8 * time.Second, DialContext: func(ctx context.Context, network, address string) (net.Conn, error) {
		host, port, e := net.SplitHostPort(address)
		if e != nil {
			return nil, e
		}
		ips, e := net.DefaultResolver.LookupNetIP(ctx, "ip", host)
		if e != nil || len(ips) == 0 {
			return nil, fmt.Errorf("Could not resolve article host")
		}
		for _, ip := range ips {
			if !PublicIP(ip) {
				return nil, fmt.Errorf("Private network access refused")
			}
		}
		dialer := net.Dialer{Timeout: 5 * time.Second}
		return dialer.DialContext(ctx, network, net.JoinHostPort(ips[0].String(), port))
	}}
	defer transport.CloseIdleConnections()
	client := &http.Client{Transport: transport, Timeout: 15 * time.Second, CheckRedirect: func(req *http.Request, via []*http.Request) error {
		if len(via) >= 5 {
			return fmt.Errorf("Too many redirects")
		}
		_, e := ValidateURL(req.URL.String())
		return e
	}}
	req, e := http.NewRequestWithContext(ctx, "GET", u.String(), nil)
	if e != nil {
		return "", "", e
	}
	req.Header.Set("Accept", "text/html")
	req.Header.Set("User-Agent", "Jot article importer")
	res, e := client.Do(req)
	if e != nil {
		return "", "", fmt.Errorf("Could not fetch the public article")
	}
	defer res.Body.Close()
	if res.StatusCode != 200 || !strings.Contains(strings.ToLower(res.Header.Get("Content-Type")), "text/html") {
		return "", "", fmt.Errorf("The URL did not return an HTML article")
	}
	data, e := io.ReadAll(io.LimitReader(res.Body, (2<<20)+1))
	if e != nil || len(data) > 2<<20 {
		return "", "", fmt.Errorf("Article exceeds the 2 MB import limit")
	}
	return string(data), res.Request.URL.String(), nil
}
