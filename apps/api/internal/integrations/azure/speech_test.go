package azure

import (
	"context"
	"io"
	"net/http"
	"strings"
	"testing"
)

type transport func(*http.Request) (*http.Response, error)

func (f transport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }
func TestSpeechEscapesTextAndChecksProvider(t *testing.T) {
	client := &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
		b, _ := io.ReadAll(r.Body)
		if !strings.Contains(string(b), "&lt;script&gt;") || r.URL.Host != "eastus.tts.speech.microsoft.com" || r.Header.Get("Ocp-Apim-Subscription-Key") != "test" {
			t.Fatal("unsafe request")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader("ID3audio"))}, nil
	})}
	b, e := Synthesize(context.Background(), client, "test", "eastus", "en-US-JennyNeural", "<script>")
	if e != nil || string(b) != "ID3audio" {
		t.Fatal(e)
	}
	if ValidSettings("evil.example/", "en-US-JennyNeural") || ValidSettings("eastus", "bad\"voice") {
		t.Fatal("invalid settings accepted")
	}
	client.Transport = transport(func(r *http.Request) (*http.Response, error) {
		return &http.Response{StatusCode: 429, Body: io.NopCloser(strings.NewReader("secret provider details"))}, nil
	})
	if _, e = Synthesize(context.Background(), client, "test", "eastus", "en-US-JennyNeural", "text"); e == nil || strings.Contains(e.Error(), "secret") {
		t.Fatal("provider failure not sanitized")
	}
}
