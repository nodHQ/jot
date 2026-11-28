package azure

import (
	"bytes"
	"context"
	"fmt"
	"html"
	"io"
	"net/http"
	"regexp"
	"strings"
)

var regionPattern = regexp.MustCompile(`^[a-z][a-z0-9-]{1,40}$`)
var voicePattern = regexp.MustCompile(`^[a-z]{2,3}-[A-Z]{2}-[A-Za-z0-9]+Neural$`)

func ValidSettings(region, voice string) bool {
	return regionPattern.MatchString(region) && voicePattern.MatchString(voice)
}

// Synthesize only sends to the configured Azure region. Credentials never enter URLs or logs.
func Synthesize(ctx context.Context, client *http.Client, key, region, voice, text string) ([]byte, error) {
	if !ValidSettings(region, voice) || key == "" {
		return nil, fmt.Errorf("speech is not configured")
	}
	body := `<speak version="1.0" xml:lang="` + strings.Join(strings.Split(voice, "-")[:2], "-") + `"><voice name="` + voice + `">` + html.EscapeString(text) + `</voice></speak>`
	req, e := http.NewRequestWithContext(ctx, "POST", "https://"+region+".tts.speech.microsoft.com/cognitiveservices/v1", strings.NewReader(body))
	if e != nil {
		return nil, e
	}
	req.Header.Set("Ocp-Apim-Subscription-Key", key)
	req.Header.Set("Content-Type", "application/ssml+xml")
	req.Header.Set("X-Microsoft-OutputFormat", "audio-24khz-48kbitrate-mono-mp3")
	req.Header.Set("User-Agent", "Jot")
	res, e := client.Do(req)
	if e != nil {
		return nil, fmt.Errorf("speech request failed")
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, fmt.Errorf("speech provider returned %d", res.StatusCode)
	}
	audio, e := io.ReadAll(io.LimitReader(res.Body, 10<<20+1))
	if e != nil || len(audio) > 10<<20 || len(audio) == 0 {
		return nil, fmt.Errorf("invalid speech response")
	}
	if !bytes.HasPrefix(audio, []byte("ID3")) && !(len(audio) > 1 && audio[0] == 0xff && audio[1]&0xe0 == 0xe0) {
		return nil, fmt.Errorf("invalid audio format")
	}
	return audio, nil
}
