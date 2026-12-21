package main

import (
	"context"
	"encoding/json"
	"os"
	"strings"
	"sync"
	"time"
)

// Catalog is the example provider: a JSON file you fill yourself, for
// example with links to your own NAS or a CDN you have the rights to.
// It is read again when the file changes.
//
//	[
//	  {"tmdb": "603", "type": "movie", "entries": [
//	    {"voice": "Дубляж", "qualities": {"1080p": "http://nas/matrix.mkv"}}
//	  ]},
//	  {"imdb": "tt12345", "type": "tv", "title": "Sen Çal Kapımı", "entries": [
//	    {"voice": "Оригинал", "season": 1, "episode": 1, "url": "http://nas/s1e1.mkv"}
//	  ]}
//	]
//
// A record matches by TMDB, IMDb or Kinopoisk id, else by title and year.
type Catalog struct {
	Path string

	mu      sync.Mutex
	mod     time.Time
	records []record
}

type record struct {
	Query
	Titles  []string `json:"titles,omitempty"`
	Entries []Entry  `json:"entries"`
}

func (c *Catalog) Name() string { return "catalog" }

func (c *Catalog) load() ([]record, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	st, err := os.Stat(c.Path)
	if err != nil {
		return nil, err
	}
	if st.ModTime().Equal(c.mod) && c.records != nil {
		return c.records, nil
	}
	b, err := os.ReadFile(c.Path)
	if err != nil {
		return nil, err
	}
	var recs []record
	if err := json.Unmarshal(b, &recs); err != nil {
		return nil, err
	}
	c.records, c.mod = recs, st.ModTime()
	return recs, nil
}

func (c *Catalog) Find(ctx context.Context, q Query) ([]Entry, error) {
	recs, err := c.load()
	if err != nil {
		return nil, err
	}
	var out []Entry
	for _, r := range recs {
		if r.Type != "" && q.Type != "" && r.Type != q.Type {
			continue
		}
		if matches(r, q) {
			out = append(out, r.Entries...)
		}
	}
	return out, nil
}

func matches(r record, q Query) bool {
	if r.TMDB != "" && r.TMDB == q.TMDB || r.IMDB != "" && r.IMDB == q.IMDB || r.KP != "" && r.KP == q.KP {
		return true
	}
	if r.TMDB != "" && q.TMDB != "" || r.IMDB != "" && q.IMDB != "" {
		return false // both have ids and they differ
	}
	if r.Year != 0 && q.Year != 0 && abs(r.Year-q.Year) > 1 {
		return false
	}
	names := append([]string{r.Title, r.OriginalTitle}, r.Titles...)
	for _, n := range names {
		n = fold(n)
		if n != "" && (n == fold(q.Title) || n == fold(q.OriginalTitle)) {
			return true
		}
	}
	return false
}

// fold lowercases and keeps letters and digits; Turkish and other Latin
// letters with marks become plain ones ("Sen Çal Kapımı" = "sencalkapimi").
func fold(s string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(s) {
		if m, ok := plain[r]; ok {
			r = m
		}
		switch {
		case r == 'ё':
			b.WriteRune('е')
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9', r >= 'а' && r <= 'я':
			b.WriteRune(r)
		}
	}
	return b.String()
}

var plain = func() map[rune]rune {
	m := map[rune]rune{}
	for base, chars := range map[rune]string{
		'a': "àáâãäåāăą", 'c': "çćĉċč", 'e': "èéêëēĕėęě", 'g': "ĝğġģ", 'i': "ìíîïĩīĭįı",
		'n': "ñńņň", 'o': "òóôõöøōŏő", 's': "śŝşšș", 'u': "ùúûüũūŭůűų", 'y': "ýÿŷ", 'z': "źżž",
	} {
		for _, c := range chars {
			m[c] = base
		}
	}
	return m
}()

func abs(n int) int {
	if n < 0 {
		return -n
	}
	return n
}
