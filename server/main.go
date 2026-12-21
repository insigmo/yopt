// Command yopt-server finds torrent releases for the YOPT Lampa plugin.
//
// It keeps the public RuTor base in memory (so the TV box does not have to)
// and can also ask Jackett servers. It answers in Jackett's format. Video
// does not pass through it: the TV plays through its own TorrServer.
//
// Settings come from the environment:
//
//	YOPT_ADDR      listen address (default :9118)
//	YOPT_DATA      folder for the saved RuTor base (default ./data)
//	YOPT_KEY       apikey clients must send; empty leaves the server open
//	YOPT_JACKETT   extra Jackett servers: "url|apikey,url|apikey"
//	YOPT_RUTOR_URL where the RuTor base is downloaded from
//	YOPT_RUTOR     "off" to skip the RuTor base (about 1 GB of RAM)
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

const defaultRutorURL = "http://releases.yourok.ru/torr/rutor.ls"

func env(name, def string) string {
	if v := strings.TrimSpace(os.Getenv(name)); v != "" {
		return v
	}
	return def
}

func parseUpstreams(s string) []Upstream {
	var out []Upstream
	for _, part := range strings.Split(s, ",") {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		u, key, _ := strings.Cut(part, "|")
		u = strings.TrimSpace(u)
		if !strings.Contains(u, "://") {
			u = "http://" + u
		}
		out = append(out, Upstream{URL: u, Key: strings.TrimSpace(key)})
	}
	return out
}

func main() {
	client := &http.Client{Timeout: 10 * time.Minute}
	srv := &Server{
		Rutor:     NewRutorDB(env("YOPT_RUTOR_URL", defaultRutorURL), env("YOPT_DATA", "data"), client),
		Upstreams: parseUpstreams(os.Getenv("YOPT_JACKETT")),
		Client:    &http.Client{},
		Key:       os.Getenv("YOPT_KEY"),
		Timeout:   15 * time.Second,
		CacheTTL:  10 * time.Minute,
		Limit:     500,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if env("YOPT_RUTOR", "on") != "off" {
		go srv.Rutor.Run(ctx, 3*time.Hour)
	}

	addr := env("YOPT_ADDR", ":9118")
	hs := &http.Server{Addr: addr, Handler: srv.Handler(), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		<-ctx.Done()
		shut, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		hs.Shutdown(shut)
	}()
	if srv.Key == "" {
		log.Printf("YOPT_KEY is empty: anyone who can reach %s can search through it", addr)
	}
	log.Printf("listening on %s, %d Jackett upstream(s)", addr, len(srv.Upstreams))
	if err := hs.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
