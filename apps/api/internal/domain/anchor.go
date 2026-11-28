package domain

import "strings"

// LocateQuote requires a unique matching passage and its context. Never guess after edits.
func LocateQuote(text, quote, prefix, suffix string) (int, bool) {
	normalize := func(s string) string { return strings.Join(strings.Fields(s), " ") }
	text = normalize(text)
	quote = normalize(quote)
	prefix = normalize(prefix)
	suffix = normalize(suffix)
	if quote == "" {
		return -1, false
	}
	found := -1
	for from := 0; from <= len(text)-len(quote); {
		n := strings.Index(text[from:], quote)
		if n < 0 {
			break
		}
		at := from + n
		end := at + len(quote)
		if (prefix == "" || strings.HasSuffix(strings.TrimSpace(text[:at]), prefix)) && (suffix == "" || strings.HasPrefix(strings.TrimSpace(text[end:]), suffix)) {
			if found >= 0 {
				return -1, false
			}
			found = at
		}
		from = at + 1
	}
	return found, found >= 0
}
