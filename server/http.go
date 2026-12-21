package main

import (
	"crypto/subtle"
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
)

// Handler serves GET /resolve and GET /health. CORS is open so the plugin
// works from Lampa in a browser, on Tizen and on webOS.
func Handler(r *Resolver, key string) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, _ *http.Request) {
		w.Write([]byte("ok"))
	})
	mux.HandleFunc("/resolve", func(w http.ResponseWriter, req *http.Request) {
		v := req.URL.Query()
		if key != "" && subtle.ConstantTimeCompare([]byte(v.Get("key")), []byte(key)) != 1 {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "bad key"})
			return
		}
		q := Query{
			TMDB:          strings.TrimSpace(v.Get("tmdb")),
			IMDB:          strings.TrimSpace(v.Get("imdb")),
			KP:            strings.TrimSpace(v.Get("kp")),
			Type:          v.Get("type"),
			Title:         strings.TrimSpace(v.Get("title")),
			OriginalTitle: strings.TrimSpace(v.Get("original_title")),
		}
		q.Year, _ = strconv.Atoi(v.Get("year"))
		if q.Type != "tv" {
			q.Type = "movie"
		}
		if q.TMDB == "" && q.IMDB == "" && q.KP == "" && q.Title == "" && q.OriginalTitle == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": errBadQuery.Error()})
			return
		}
		writeJSON(w, http.StatusOK, r.Resolve(req.Context(), q))
	})
	return cors(mux)
}

func cors(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "*")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodGet {
			http.Error(w, "GET only", http.StatusMethodNotAllowed)
			return
		}
		h.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(v)
}
