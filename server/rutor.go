package main

import (
	"compress/flate"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

// RutorDB keeps the public RuTor release base in memory with a word index.
// The base is the one TorrServer uses (a deflate-compressed JSON array);
// holding it here keeps that memory off the TV box.
type RutorDB struct {
	url    string
	path   string
	client *http.Client

	mu      sync.RWMutex
	entries []rutorEntry
	index   map[string][]uint32
	updated time.Time
}

type rutorEntry struct {
	title string
	size  int64
	date  string
	seed  int32
	peer  int32
	hash  string
	cat   string
}

// rutorRecord is one element of rutor.ls (TorrServer's TorrentDetails).
type rutorRecord struct {
	Title      string
	Categories string
	Size       string
	CreateDate string
	Seed       num
	Peer       num
	Magnet     string
	Hash       string
}

func NewRutorDB(url, dataDir string, client *http.Client) *RutorDB {
	return &RutorDB{url: url, path: filepath.Join(dataDir, "rutor.ls"), client: client}
}

// Load replaces the base with the one read from r.
func (db *RutorDB) Load(r io.Reader) error {
	zr := flate.NewReader(r)
	defer zr.Close()
	dec := json.NewDecoder(zr)
	if _, err := dec.Token(); err != nil {
		return fmt.Errorf("rutor: read array start: %w", err)
	}

	var entries []rutorEntry
	index := make(map[string][]uint32)
	for dec.More() {
		var rec rutorRecord
		if err := dec.Decode(&rec); err != nil {
			return fmt.Errorf("rutor: decode record %d: %w", len(entries), err)
		}
		hash := strings.ToLower(rec.Hash)
		if hash == "" {
			if m := btih.FindStringSubmatch(rec.Magnet); m != nil {
				hash = strings.ToLower(m[1])
			}
		}
		if hash == "" || rec.Title == "" {
			continue
		}
		id := uint32(len(entries))
		entries = append(entries, rutorEntry{
			title: rec.Title,
			size:  parseSize(rec.Size),
			date:  rec.CreateDate,
			seed:  int32(rec.Seed),
			peer:  int32(rec.Peer),
			hash:  hash,
			cat:   rec.Categories,
		})
		for _, t := range tokens(rec.Title) {
			index[t] = append(index[t], id)
		}
	}

	db.mu.Lock()
	db.entries = entries
	db.index = index
	db.updated = time.Now()
	db.mu.Unlock()
	return nil
}

// Count and Updated report the loaded base.
func (db *RutorDB) Count() int {
	db.mu.RLock()
	defer db.mu.RUnlock()
	return len(db.entries)
}

func (db *RutorDB) Updated() time.Time {
	db.mu.RLock()
	defer db.mu.RUnlock()
	return db.updated
}

// Search returns releases whose title holds every word of query.
func (db *RutorDB) Search(query string, limit int) []Result {
	words := queryTokens(query)
	if len(words) == 0 {
		return nil
	}
	db.mu.RLock()
	defer db.mu.RUnlock()

	lists := make([][]uint32, 0, len(words))
	for _, w := range words {
		ids := db.index[w]
		if len(ids) == 0 {
			return nil
		}
		lists = append(lists, ids)
	}
	sort.Slice(lists, func(i, j int) bool { return len(lists[i]) < len(lists[j]) })
	ids := lists[0]
	for _, l := range lists[1:] {
		ids = intersect(ids, l)
		if len(ids) == 0 {
			return nil
		}
	}

	out := make([]Result, 0, len(ids))
	for _, id := range ids {
		e := db.entries[id]
		out = append(out, Result{
			Title:        e.title,
			Tracker:      "RuTor",
			Size:         num(e.size),
			Seeders:      num(e.seed),
			Peers:        num(e.peer),
			MagnetUri:    "magnet:?xt=urn:btih:" + e.hash,
			InfoHash:     e.hash,
			PublishDate:  e.date,
			CategoryDesc: e.cat,
		})
	}
	// Newest first: the dump's seed counts are mostly stale.
	sort.SliceStable(out, func(i, j int) bool { return out[i].PublishDate > out[j].PublishDate })
	if limit > 0 && len(out) > limit {
		out = out[:limit]
	}
	return out
}

// intersect merges two ascending id lists.
func intersect(a, b []uint32) []uint32 {
	out := make([]uint32, 0, min(len(a), len(b)))
	for i, j := 0, 0; i < len(a) && j < len(b); {
		switch {
		case a[i] < b[j]:
			i++
		case a[i] > b[j]:
			j++
		default:
			out = append(out, a[i])
			i++
			j++
		}
	}
	return out
}

// LoadFile loads the base saved on disk, if any.
func (db *RutorDB) LoadFile() error {
	f, err := os.Open(db.path)
	if err != nil {
		return err
	}
	defer f.Close()
	return db.Load(f)
}

// Refresh downloads the base when the server has a newer one and loads it.
// It reports whether a new base was loaded.
func (db *RutorDB) Refresh(ctx context.Context) (bool, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, db.url, nil)
	if err != nil {
		return false, err
	}
	if fi, err := os.Stat(db.path); err == nil && db.Count() > 0 {
		req.Header.Set("If-Modified-Since", fi.ModTime().UTC().Format(http.TimeFormat))
	}
	resp, err := db.client.Do(req)
	if err != nil {
		return false, fmt.Errorf("rutor: download: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotModified {
		return false, nil
	}
	if resp.StatusCode != http.StatusOK {
		return false, fmt.Errorf("rutor: download: HTTP %d", resp.StatusCode)
	}

	if err := os.MkdirAll(filepath.Dir(db.path), 0o755); err != nil {
		return false, err
	}
	tmp := db.path + ".tmp"
	out, err := os.Create(tmp)
	if err != nil {
		return false, err
	}
	_, err = io.Copy(out, resp.Body)
	if cerr := out.Close(); err == nil {
		err = cerr
	}
	if err != nil {
		os.Remove(tmp)
		return false, fmt.Errorf("rutor: save: %w", err)
	}

	// Load the new file before replacing the old one, so a broken download
	// never takes the working base away.
	f, err := os.Open(tmp)
	if err != nil {
		return false, err
	}
	err = db.Load(f)
	f.Close()
	if err != nil {
		os.Remove(tmp)
		return false, err
	}
	if err := os.Rename(tmp, db.path); err != nil {
		return true, err
	}
	if lm, err := http.ParseTime(resp.Header.Get("Last-Modified")); err == nil {
		os.Chtimes(db.path, lm, lm)
	}
	return true, nil
}

// Run loads the saved base, then refreshes it every interval until ctx ends.
func (db *RutorDB) Run(ctx context.Context, every time.Duration) {
	if err := db.LoadFile(); err != nil && !errors.Is(err, os.ErrNotExist) {
		log.Printf("rutor: saved base: %v", err)
	} else if err == nil {
		log.Printf("rutor: %d releases from the saved base", db.Count())
	}
	for {
		if loaded, err := db.Refresh(ctx); err != nil {
			log.Printf("rutor: %v", err)
		} else if loaded {
			log.Printf("rutor: %d releases loaded", db.Count())
		}
		select {
		case <-ctx.Done():
			return
		case <-time.After(every):
		}
	}
}
