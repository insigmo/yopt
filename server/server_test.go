package main

import (
	"bytes"
	"compress/flate"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

// rutorFile builds a rutor.ls the way TorrServer's base is stored.
func rutorFile(t *testing.T, records []map[string]any) []byte {
	t.Helper()
	js, err := json.Marshal(records)
	if err != nil {
		t.Fatal(err)
	}
	var buf bytes.Buffer
	zw, _ := flate.NewWriter(&buf, flate.BestSpeed)
	zw.Write(js)
	zw.Close()
	return buf.Bytes()
}

var sample = []map[string]any{
	{"Title": "Далекий город / Uzak Şehir [S01] (2024) WEB-DLRip | D", "Size": "1.46 GB", "CreateDate": "2025-01-10T00:00:00+03:00", "Seed": 7, "Hash": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "Categories": "Series"},
	{"Title": "Далекий город / Uzak Sehir [S01E01-30] (2024) WEBRip 1080p", "Size": "40,5 ГБ", "CreateDate": "2025-06-01T00:00:00+03:00", "Seed": 3, "Magnet": "magnet:?xt=urn:btih:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb&dn=x"},
	{"Title": "Отчуждение / Uzak (2002) WEB-DLRip", "Size": "700 MB", "CreateDate": "2012-01-01T00:00:00+03:00", "Hash": "cccccccccccccccccccccccccccccccccccccccc"},
	{"Title": "no hash at all", "Size": "1 MB"},
}

func loadedDB(t *testing.T) *RutorDB {
	t.Helper()
	db := NewRutorDB("", t.TempDir(), http.DefaultClient)
	if err := db.Load(bytes.NewReader(rutorFile(t, sample))); err != nil {
		t.Fatal(err)
	}
	return db
}

func titles(rs []Result) []string {
	out := []string{}
	for _, r := range rs {
		out = append(out, r.Title)
	}
	return out
}

func TestTokensFoldDiacriticsAndCase(t *testing.T) {
	got := tokens("Uzak Şehir / Далёкий город, Uzak!")
	if !reflect.DeepEqual(got, []string{"uzak", "sehir", "далекий", "город"}) {
		t.Fatalf("tokens = %q", got)
	}
	if q := queryTokens("Я и a 2 сезон"); !reflect.DeepEqual(q, []string{"2", "сезон"}) {
		t.Fatalf("queryTokens = %q", q)
	}
}

func TestParseSize(t *testing.T) {
	cases := map[string]int64{
		"706.17 MB": 740472914,
		"40,5 ГБ":   int64(40.5 * 1024 * 1024 * 1024),
		"12 KB":     12 * 1024,
		"":          0,
		"?":         0,
	}
	for in, want := range cases {
		if got := parseSize(in); got != want {
			t.Errorf("parseSize(%q) = %d, want %d", in, got, want)
		}
	}
}

func TestRutorSearchAllWordsAnySpelling(t *testing.T) {
	db := loadedDB(t)
	if db.Count() != 3 {
		t.Fatalf("count = %d, want 3 (record without hash skipped)", db.Count())
	}
	for _, q := range []string{"Uzak Şehir", "uzak sehir", "Далекий город", "далёкий ГОРОД"} {
		got := titles(db.Search(q, 0))
		if len(got) != 2 || !strings.Contains(got[0], "S01E01-30") {
			t.Errorf("Search(%q) = %q, want both series releases, newest first", q, got)
		}
	}
	if got := db.Search("Uzak", 0); len(got) != 3 {
		t.Errorf("Search(Uzak) = %d results, want 3", len(got))
	}
	if got := db.Search("Uzak Yok", 0); got != nil {
		t.Errorf("unknown word must match nothing, got %q", titles(got))
	}
	r := db.Search("город", 1)[0]
	if r.InfoHash != "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" || r.MagnetUri != "magnet:?xt=urn:btih:"+r.InfoHash ||
		r.Tracker != "RuTor" || r.Size != num(parseSize("40,5 ГБ")) || r.Seeders != 3 {
		t.Errorf("result fields: %+v", r)
	}
}

func TestRutorRefreshDownloadsSavesAndKeepsOldBaseOnBadDownload(t *testing.T) {
	good := rutorFile(t, sample)
	var serveBad atomic.Bool
	var hits atomic.Int32
	src := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hits.Add(1)
		if serveBad.Load() {
			w.Write([]byte("not deflate"))
			return
		}
		if r.Header.Get("If-Modified-Since") != "" {
			w.WriteHeader(http.StatusNotModified)
			return
		}
		w.Header().Set("Last-Modified", "Mon, 21 Dec 2026 17:03:09 GMT")
		w.Write(good)
	}))
	defer src.Close()

	dir := t.TempDir()
	db := NewRutorDB(src.URL, dir, src.Client())
	loaded, err := db.Refresh(context.Background())
	if err != nil || !loaded || db.Count() != 3 {
		t.Fatalf("first refresh: loaded=%v err=%v count=%d", loaded, err, db.Count())
	}
	if _, err := os.Stat(filepath.Join(dir, "rutor.ls")); err != nil {
		t.Fatal("base not saved:", err)
	}
	if loaded, err := db.Refresh(context.Background()); loaded || err != nil {
		t.Fatalf("unchanged base must not reload: loaded=%v err=%v", loaded, err)
	}

	serveBad.Store(true)
	os.Chtimes(filepath.Join(dir, "rutor.ls"), time.Unix(0, 0), time.Unix(0, 0))
	db2 := NewRutorDB(src.URL, dir, src.Client())
	if err := db2.LoadFile(); err != nil || db2.Count() != 3 {
		t.Fatalf("saved base: err=%v count=%d", err, db2.Count())
	}
	if _, err := db2.Refresh(context.Background()); err == nil {
		t.Fatal("broken download must be an error")
	}
	if db2.Count() != 3 {
		t.Fatal("broken download replaced the working base")
	}
	if err := db2.LoadFile(); err != nil {
		t.Fatal("saved base was overwritten by the broken download:", err)
	}
}

func get(t *testing.T, h http.Handler, target string) (*httptest.ResponseRecorder, []Result) {
	t.Helper()
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, target, nil))
	var body struct{ Results []Result }
	json.Unmarshal(rec.Body.Bytes(), &body)
	return rec, body.Results
}

func TestSearchMergesUpstreamsInJackettFormat(t *testing.T) {
	var asked atomic.Int32
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		asked.Add(1)
		if r.URL.Query().Get("apikey") != "jk" || r.URL.Query().Get("Query") != "Uzak Sehir" {
			t.Errorf("upstream got %s", r.URL.RawQuery)
		}
		// Same release as RuTor (more seeders) plus one of its own; Jackett
		// sends numbers as floats and strings sometimes.
		w.Write([]byte(`{"Results":[
			{"Title":"dup","Tracker":"NNM","Size":1.0e9,"Seeders":"50","MagnetUri":"magnet:?xt=urn:btih:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},
			{"Title":"own","Tracker":"Kinozal","Size":5,"Seeders":9,"Link":"http://jackett/dl/1","PublishDate":"2025-02-01"}
		]}`))
	}))
	defer up.Close()

	s := &Server{Rutor: loadedDB(t), Upstreams: []Upstream{{URL: up.URL + "/", Key: "jk"}}, Client: up.Client(),
		Timeout: 5 * time.Second, CacheTTL: time.Minute}
	h := s.Handler()

	rec, res := get(t, h, "/api/v2.0/indexers/all/results?apikey=&Query=Uzak%20Sehir")
	if rec.Code != 200 || rec.Header().Get("Access-Control-Allow-Origin") != "*" {
		t.Fatalf("code %d, CORS %q", rec.Code, rec.Header().Get("Access-Control-Allow-Origin"))
	}
	if got := titles(res); !reflect.DeepEqual(got, []string{"dup", "own", "Далекий город / Uzak Sehir [S01E01-30] (2024) WEBRip 1080p"}) {
		t.Fatalf("merged = %q", got)
	}
	if !strings.Contains(rec.Body.String(), `"Seeders":50`) {
		t.Errorf("numbers must go out as numbers: %s", rec.Body.String())
	}

	get(t, h, "/api/v2.0/indexers/all/results?Query=uzak%20sehir")
	if asked.Load() != 1 {
		t.Errorf("second search should come from the cache, upstream asked %d times", asked.Load())
	}
}

func TestFailedUpstreamStillAnswersAndIsNotCached(t *testing.T) {
	var asked atomic.Int32
	up := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		asked.Add(1)
		w.WriteHeader(http.StatusBadGateway)
	}))
	defer up.Close()
	s := &Server{Rutor: loadedDB(t), Upstreams: []Upstream{{URL: up.URL}}, Client: up.Client(),
		Timeout: 5 * time.Second, CacheTTL: time.Minute}
	h := s.Handler()
	for i := 0; i < 2; i++ {
		if _, res := get(t, h, "/api/v2.0/indexers/all/results?Query=Uzak"); len(res) != 3 {
			t.Fatalf("RuTor results must still come back, got %d", len(res))
		}
	}
	if asked.Load() != 2 {
		t.Errorf("a failed answer must not be cached; upstream asked %d times", asked.Load())
	}
}

func TestApiKeyAndPreflight(t *testing.T) {
	s := &Server{Rutor: loadedDB(t), Key: "secret", Timeout: time.Second}
	h := s.Handler()
	if rec, _ := get(t, h, "/api/v2.0/indexers/all/results?Query=Uzak"); rec.Code != http.StatusUnauthorized {
		t.Errorf("no key: %d", rec.Code)
	}
	if rec, res := get(t, h, "/api/v2.0/indexers/all/results?apikey=secret&Query=Uzak"); rec.Code != 200 || len(res) != 3 {
		t.Errorf("right key: %d, %d results", rec.Code, len(res))
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodOptions, "/api/v2.0/indexers/all/results", nil))
	if rec.Code != http.StatusNoContent || rec.Header().Get("Access-Control-Allow-Headers") != "*" {
		t.Errorf("preflight: %d %v", rec.Code, rec.Header())
	}
	if rec, _ := get(t, h, "/health"); !strings.Contains(rec.Body.String(), `"rutor":3`) {
		t.Errorf("health: %s", rec.Body.String())
	}
}

func TestParseUpstreams(t *testing.T) {
	got := parseUpstreams(" 192.168.1.5:9117|abc , https://j.example/ ,")
	want := []Upstream{{URL: "http://192.168.1.5:9117", Key: "abc"}, {URL: "https://j.example/"}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("%+v", got)
	}
}
