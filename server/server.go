package main

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"sync"
	"time"
)

// Upstream is a Jackett (or Jackett-compatible) server searched alongside RuTor.
type Upstream struct {
	URL string
	Key string
}

// Server answers searches in Jackett's format: Lampa's own parser and the
// plugin both read it as a Jackett. It only finds releases; video never
// passes through it.
type Server struct {
	Rutor     *RutorDB
	Upstreams []Upstream
	Client    *http.Client
	Key       string        // required apikey, empty = open
	Timeout   time.Duration // per upstream
	CacheTTL  time.Duration
	Limit     int // max results per answer

	mu    sync.Mutex
	cache map[string]cached
}

type cached struct {
	at      time.Time
	results []Result
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/v2.0/indexers/{indexer}/results", s.search)
	mux.HandleFunc("/health", s.health)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		fmt.Fprintln(w, "YOPT search server. Jackett-compatible: /api/v2.0/indexers/all/results?Query=...")
	})
	return cors(mux)
}

// cors lets Lampa (any origin, often file:// on TVs) call the server.
func cors(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		h.ServeHTTP(w, r)
	})
}

func (s *Server) authorized(r *http.Request) bool {
	if s.Key == "" {
		return true
	}
	got := r.URL.Query().Get("apikey")
	return subtle.ConstantTimeCompare([]byte(got), []byte(s.Key)) == 1
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func (s *Server) health(w http.ResponseWriter, r *http.Request) {
	updated := ""
	if t := s.Rutor.Updated(); !t.IsZero() {
		updated = t.UTC().Format(time.RFC3339)
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"rutor":         s.Rutor.Count(),
		"rutor_updated": updated,
		"upstreams":     len(s.Upstreams),
	})
}

func (s *Server) search(w http.ResponseWriter, r *http.Request) {
	if !s.authorized(r) {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "bad apikey"})
		return
	}
	q := strings.TrimSpace(r.URL.Query().Get("Query"))
	if q == "" {
		q = strings.TrimSpace(r.URL.Query().Get("query"))
	}
	if q == "" {
		writeJSON(w, http.StatusOK, map[string]any{"Results": []Result{}})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"Results": s.find(r.Context(), q)})
}

// find merges RuTor and every upstream, deduplicated by infohash, cached.
func (s *Server) find(ctx context.Context, q string) []Result {
	key := normalize(q)
	s.mu.Lock()
	if c, ok := s.cache[key]; ok && time.Since(c.at) < s.CacheTTL {
		s.mu.Unlock()
		return c.results
	}
	s.mu.Unlock()

	lists := make([][]Result, len(s.Upstreams)+1)
	lists[0] = s.Rutor.Search(q, 0)
	var wg sync.WaitGroup
	failed := false
	var failMu sync.Mutex
	for i, u := range s.Upstreams {
		wg.Add(1)
		go func(i int, u Upstream) {
			defer wg.Done()
			res, err := s.ask(ctx, u, q)
			if err != nil {
				failMu.Lock()
				failed = true
				failMu.Unlock()
				return
			}
			lists[i+1] = res
		}(i, u)
	}
	wg.Wait()

	results := merge(lists)
	if s.Limit > 0 && len(results) > s.Limit {
		results = results[:s.Limit]
	}
	// An upstream that failed is asked again next time instead of being
	// cached as "nothing found".
	if !failed && s.CacheTTL > 0 {
		s.mu.Lock()
		if s.cache == nil {
			s.cache = map[string]cached{}
		}
		for k, c := range s.cache {
			if time.Since(c.at) >= s.CacheTTL {
				delete(s.cache, k)
			}
		}
		s.cache[key] = cached{at: time.Now(), results: results}
		s.mu.Unlock()
	}
	return results
}

func (s *Server) ask(ctx context.Context, u Upstream, q string) ([]Result, error) {
	ctx, cancel := context.WithTimeout(ctx, s.Timeout)
	defer cancel()
	addr := strings.TrimRight(u.URL, "/") + "/api/v2.0/indexers/all/results?apikey=" +
		url.QueryEscape(u.Key) + "&Query=" + url.QueryEscape(q)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, addr, nil)
	if err != nil {
		return nil, err
	}
	resp, err := s.Client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("upstream %s: HTTP %d", u.URL, resp.StatusCode)
	}
	var body struct{ Results []Result }
	if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
		return nil, fmt.Errorf("upstream %s: %w", u.URL, err)
	}
	return body.Results, nil
}

// merge drops duplicates (keeping the copy with more seeders) and sorts by
// seeders, then by date.
func merge(lists [][]Result) []Result {
	pos := map[string]int{}
	var out []Result
	for _, l := range lists {
		for _, r := range l {
			if r.MagnetUri == "" && r.Link == "" {
				continue
			}
			k := r.key()
			if i, ok := pos[k]; ok {
				if r.Seeders > out[i].Seeders {
					out[i] = r
				}
				continue
			}
			pos[k] = len(out)
			out = append(out, r)
		}
	}
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].Seeders != out[j].Seeders {
			return out[i].Seeders > out[j].Seeders
		}
		return out[i].PublishDate > out[j].PublishDate
	})
	return out
}
