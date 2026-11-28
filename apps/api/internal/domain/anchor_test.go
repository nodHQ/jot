package domain

import "testing"

func TestLocateQuote(t *testing.T) {
	for _, v := range []struct {
		text, quote, prefix, suffix string
		ok                          bool
	}{{"aaa", "aa", "", "", false}, {"hello  world", "hello world", "", "", true}, {"same same", "same", "", "", false}, {"before same after same", "same", "before", "after", true}, {"edited passage", "original passage", "", "", false}, {"one quote end", "quote", "missing", "", false}} {
		_, ok := LocateQuote(v.text, v.quote, v.prefix, v.suffix)
		if ok != v.ok {
			t.Fatalf("%+v got %v", v, ok)
		}
	}
}
