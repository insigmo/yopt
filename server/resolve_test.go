package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"
)

type fake struct {
	name    string
	entries []Entry
	err     error
	calls   int
	wait    time.Duration
}

func (f *fake) Name() string { return f.name }
func (f *fake) Find(ctx context.Context, q Query) ([]Entry, error) {
	f.calls++
	if f.wait > 0 {
		select {
		case <-time.After(f.wait):
		case <-ctx.Done():
			return nil, ctx.Err()
		}
	}
	return f.entries, f.err
}

func TestResolveMergesInOrderDropsBadAndCaches(t *testing.T) {
	a := &fake{name: "a", entries: []Entry{
		{Voice: "A", Season: 1, Episode: 2, URL: "u2"},
		{Voice: "A", Episode: 1, URL: "u1"}, // season defaults to 1
		{Voice: "A", Season: 1, Episode: 3}, // no link
		{Voice: "A", Season: 1, URL: "x"},   // no episode
	}}
	b := &fake{name: "b", entries: []Entry{{Voice: "B", Season: 1, Episode: 1, Resolve: "http://r"}}}
	now := time.Unix(0, 0)
	r := &Resolver{Providers: []Provider{a, b}, Timeout: time.Second, TTL: time.Hour, Now: func() time.Time { return now }}

	ans := r.Resolve(context.Background(), Query{Type: "tv", TMDB: "7"})
	if len(ans.Entries) != 3 || ans.Entries[0].URL != "u1" || ans.Entries[0].Season != 1 || ans.Entries[2].Voice != "B" {
		t.Fatalf("entries: %+v", ans.Entries)
	}
	r.Resolve(context.Background(), Query{Type: "tv", TMDB: "7"})
	if a.calls != 1 {
		t.Fatalf("cache missed: %d calls", a.calls)
	}
	now = now.Add(2 * time.Hour)
	r.Prune()
	r.Resolve(context.Background(), Query{Type: "tv", TMDB: "7"})
	if a.calls != 2 {
		t.Fatalf("expired answer reused: %d calls", a.calls)
	}
}

func TestResolveErrorsAndTimeoutAreReportedNotCached(t *testing.T) {
	bad := &fake{name: "bad", err: errors.New("down")}
	slow := &fake{name: "slow", wait: time.Second}
	r := &Resolver{Providers: []Provider{bad, slow}, Timeout: 50 * time.Millisecond, TTL: time.Hour}
	ans := r.Resolve(context.Background(), Query{Type: "movie", TMDB: "1"})
	if len(ans.Entries) != 0 || ans.Errors["bad"] != "down" || ans.Errors["slow"] == "" {
		t.Fatalf("answer: %+v", ans)
	}
	r.Resolve(context.Background(), Query{Type: "movie", TMDB: "1"})
	if bad.calls != 2 {
		t.Fatal("a failed answer was cached")
	}
}

func TestCatalogMatchesByIdOrTitleAndReloads(t *testing.T) {
	path := filepath.Join(t.TempDir(), "catalog.json")
	write := func(s string) {
		if err := os.WriteFile(path, []byte(s), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	write(`[
	  {"tmdb": "603", "type": "movie", "entries": [{"voice": "Дубляж", "url": "m"}]},
	  {"type": "tv", "title": "Sen Çal Kapımı", "year": 2020, "entries": [{"voice": "TR", "season": 1, "episode": 1, "url": "e"}]}
	]`)
	c := &Catalog{Path: path}
	got, err := c.Find(context.Background(), Query{Type: "movie", TMDB: "603"})
	if err != nil || len(got) != 1 || got[0].Voice != "Дубляж" {
		t.Fatalf("by id: %v %+v", err, got)
	}
	got, _ = c.Find(context.Background(), Query{Type: "tv", TMDB: "9", OriginalTitle: "Sen Cal Kapimi", Year: 2021})
	if len(got) != 1 {
		t.Fatalf("by folded title: %+v", got)
	}
	got, _ = c.Find(context.Background(), Query{Type: "tv", OriginalTitle: "Sen Cal Kapimi", Year: 2015})
	if len(got) != 0 {
		t.Fatal("matched a different year")
	}
	got, _ = c.Find(context.Background(), Query{Type: "movie", TMDB: "604"})
	if len(got) != 0 {
		t.Fatal("matched a different id")
	}

	time.Sleep(20 * time.Millisecond)
	write(`[{"tmdb": "603", "entries": [{"voice": "A", "url": "1"}, {"voice": "B", "url": "2"}]}]`)
	os.Chtimes(path, time.Now().Add(time.Minute), time.Now().Add(time.Minute))
	got, _ = c.Find(context.Background(), Query{Type: "movie", TMDB: "603"})
	if len(got) != 2 {
		t.Fatalf("not reloaded: %+v", got)
	}
}

func TestHandler(t *testing.T) {
	p := &fake{name: "p", entries: []Entry{{Voice: "A", URL: "u"}}}
	h := Handler(&Resolver{Providers: []Provider{p}, Timeout: time.Second, TTL: time.Minute}, "secret")

	get := func(url string) (*httptest.ResponseRecorder, Answer) {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, url, nil))
		var a Answer
		json.Unmarshal(rec.Body.Bytes(), &a)
		return rec, a
	}
	if rec, _ := get("/resolve?tmdb=1"); rec.Code != http.StatusUnauthorized {
		t.Fatalf("no key: %d", rec.Code)
	}
	if rec, _ := get("/resolve?key=secret"); rec.Code != http.StatusBadRequest {
		t.Fatalf("empty query: %d", rec.Code)
	}
	rec, a := get("/resolve?key=secret&tmdb=1&type=movie")
	if rec.Code != 200 || len(a.Entries) != 1 || rec.Header().Get("Access-Control-Allow-Origin") != "*" {
		t.Fatalf("answer: %d %+v %v", rec.Code, a, rec.Header())
	}
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodOptions, "/resolve", nil))
	if rec.Code != http.StatusNoContent {
		t.Fatalf("preflight: %d", rec.Code)
	}
}

func TestFold(t *testing.T) {
	if fold("Sen Çal Kapımı") != "sencalkapimi" || fold("Ёлки 2") != "елки2" {
		t.Fatal(fold("Sen Çal Kapımı"), fold("Ёлки 2"))
	}
}
