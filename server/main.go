// Command yopt-server is an optional resolver for the YOPT Lampa plugin.
//
// The plugin asks GET /resolve?tmdb=…&imdb=…&kp=…&type=movie|tv&title=…
// and gets {"entries": [...]}: voices, seasons, episodes and links (or a
// "resolve" address the device calls itself at play time). Video never
// passes through this server, it only answers JSON.
//
// It is useful where the device cannot ask a source directly (CORS in the
// browser, on Tizen and webOS) or where matching a title is heavy work.
// Sources are Go types implementing Provider (resolve.go); add yours to the
// list below.
//
// Settings come from the environment:
//
//	YOPT_ADDR     listen address (default :9118)
//	YOPT_KEY      key clients must send as ?key=; empty leaves the server open
//	YOPT_CATALOG  path to the JSON catalog file (default ./catalog.json)
//	YOPT_TTL      how long answers are cached (default 3h)
//	YOPT_TIMEOUT  how long all providers together may take (default 12s)
package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"
)

func env(name, def string) string {
	if v := strings.TrimSpace(os.Getenv(name)); v != "" {
		return v
	}
	return def
}

func duration(name string, def time.Duration) time.Duration {
	d, err := time.ParseDuration(env(name, def.String()))
	if err != nil || d <= 0 {
		log.Printf("%s: %v, using %s", name, err, def)
		return def
	}
	return d
}

func main() {
	providers := []Provider{
		&Catalog{Path: env("YOPT_CATALOG", "catalog.json")},
		// Add your providers here.
	}
	res := &Resolver{
		Providers: providers,
		Timeout:   duration("YOPT_TIMEOUT", 12*time.Second),
		TTL:       duration("YOPT_TTL", 3*time.Hour),
	}
	key := os.Getenv("YOPT_KEY")

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go func() {
		t := time.NewTicker(10 * time.Minute)
		defer t.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-t.C:
				res.Prune()
			}
		}
	}()

	addr := env("YOPT_ADDR", ":9118")
	hs := &http.Server{Addr: addr, Handler: Handler(res, key), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		<-ctx.Done()
		shut, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		hs.Shutdown(shut)
	}()
	if key == "" {
		log.Printf("YOPT_KEY is empty: anyone who can reach %s can use it", addr)
	}
	log.Printf("listening on %s, %d provider(s)", addr, len(providers))
	if err := hs.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
