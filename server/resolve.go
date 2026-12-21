package main

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"
)

// Query is the title the plugin asks about. IDs come from the Lampa card.
type Query struct {
	TMDB          string `json:"tmdb,omitempty"`
	IMDB          string `json:"imdb,omitempty"`
	KP            string `json:"kp,omitempty"`
	Type          string `json:"type"` // "movie" or "tv"
	Title         string `json:"title,omitempty"`
	OriginalTitle string `json:"original_title,omitempty"`
	Year          int    `json:"year,omitempty"`
}

func (q Query) Series() bool { return q.Type == "tv" }

func (q Query) key() string {
	return strings.Join([]string{q.Type, q.TMDB, q.IMDB, q.KP, strings.ToLower(q.Title), strings.ToLower(q.OriginalTitle), fmt.Sprint(q.Year)}, "|")
}

// Subtitle is one subtitle file.
type Subtitle struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}

// Entry is one playable thing in one voice, the same shape the plugin reads
// (src/entries.js). Give URL or Qualities when the link works from any
// address. When the link is signed for the viewer's IP, give Resolve
// instead: the device calls that address itself at play time and gets
// {url | qualities, subtitles} back.
type Entry struct {
	Voice     string            `json:"voice"`
	Season    int               `json:"season,omitempty"`
	Episode   int               `json:"episode,omitempty"`
	Name      string            `json:"name,omitempty"`
	Quality   string            `json:"quality,omitempty"`
	URL       string            `json:"url,omitempty"`
	Qualities map[string]string `json:"qualities,omitempty"`
	Subtitles []Subtitle        `json:"subtitles,omitempty"`
	Headers   map[string]string `json:"headers,omitempty"`
	Resolve   string            `json:"resolve,omitempty"`
}

// Provider is one place the resolver looks. Find returns the entries it has
// for the title, or none. It must stop when ctx is done.
//
// To add a source: write a type with these two methods in its own file and
// add it to the list in main.go.
type Provider interface {
	Name() string
	Find(ctx context.Context, q Query) ([]Entry, error)
}

// Answer is what /resolve returns.
type Answer struct {
	Entries []Entry           `json:"entries"`
	Errors  map[string]string `json:"errors,omitempty"`
}

// Resolver asks all providers at once and caches answers for a while.
type Resolver struct {
	Providers []Provider
	Timeout   time.Duration
	TTL       time.Duration
	Now       func() time.Time

	mu    sync.Mutex
	cache map[string]cached
}

type cached struct {
	answer  Answer
	expires time.Time
}

func (r *Resolver) now() time.Time {
	if r.Now != nil {
		return r.Now()
	}
	return time.Now()
}

func (r *Resolver) Resolve(ctx context.Context, q Query) Answer {
	key := q.key()
	r.mu.Lock()
	if c, ok := r.cache[key]; ok && r.now().Before(c.expires) {
		r.mu.Unlock()
		return c.answer
	}
	r.mu.Unlock()

	ctx, cancel := context.WithTimeout(ctx, r.Timeout)
	defer cancel()

	type result struct {
		i       int
		entries []Entry
		err     error
	}
	ch := make(chan result, len(r.Providers))
	for i, p := range r.Providers {
		go func(i int, p Provider) {
			defer func() {
				if v := recover(); v != nil {
					ch <- result{i: i, err: fmt.Errorf("panic: %v", v)}
				}
			}()
			e, err := p.Find(ctx, q)
			ch <- result{i, e, err}
		}(i, p)
	}

	parts := make([][]Entry, len(r.Providers))
	var ans Answer
	failed := false
	for range r.Providers {
		res := <-ch
		if res.err != nil {
			if ans.Errors == nil {
				ans.Errors = map[string]string{}
			}
			ans.Errors[r.Providers[res.i].Name()] = res.err.Error()
			failed = true
			continue
		}
		parts[res.i] = valid(res.entries, q.Series())
	}
	// Provider order is the order of the list in main.go.
	for _, p := range parts {
		ans.Entries = append(ans.Entries, p...)
	}
	if ans.Entries == nil {
		ans.Entries = []Entry{}
	}

	// A failure is not cached, so the next request tries again.
	if !failed || len(ans.Entries) > 0 {
		r.mu.Lock()
		if r.cache == nil {
			r.cache = map[string]cached{}
		}
		r.cache[key] = cached{ans, r.now().Add(r.TTL)}
		r.mu.Unlock()
	}
	return ans
}

// Prune drops expired answers; main.go calls it now and then.
func (r *Resolver) Prune() {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := r.now()
	for k, c := range r.cache {
		if !now.Before(c.expires) {
			delete(r.cache, k)
		}
	}
}

func valid(in []Entry, series bool) []Entry {
	out := in[:0:0]
	for _, e := range in {
		if e.URL == "" && len(e.Qualities) == 0 && e.Resolve == "" {
			continue
		}
		if series && e.Episode <= 0 {
			continue
		}
		if series && e.Season <= 0 {
			e.Season = 1
		}
		out = append(out, e)
	}
	sort.SliceStable(out, func(a, b int) bool {
		if out[a].Season != out[b].Season {
			return out[a].Season < out[b].Season
		}
		return out[a].Episode < out[b].Episode
	})
	return out
}

var errBadQuery = errors.New("need tmdb, imdb, kp or title")
