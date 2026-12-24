# YOPT — Lampa plugin

A **Watch** screen for Lampa where you pick the voice, season and episode from tiles, and
playback starts from a direct link. YOPT itself knows no video site. It plays from
**sources** that you plug in:

- **Jellyfin / Emby**, built in: your own media library. Each audio track of a file becomes
  a voice; several versions of one file (1080p, 4K) become the player's quality list.
- **Resolver**, built in: any HTTP service that answers with entries as JSON, for example
  the Go resolver in `server/`.
- **Source scripts**: separate `.js` files you write and host yourself. Each one registers
  a source with `YOPT.register(...)`. Template: [`examples/source-template.js`](examples/source-template.js).
  Ready-made: [`examples/sources/balancers.js`](examples/sources/balancers.js) — balancer APIs
  set by an address template (`{kp}`, `{imdb}`, `{tmdb}`, `{title}`, `{token}`…) in Settings → YOPT;
  the token can go in a header, and missing Kinopoisk/IMDb ids are looked up in Wikidata.

The torrent version (search through TorrServer, Jackett, RuTor) is kept on the
[`torrent`](https://github.com/insigmo/yopt/tree/torrent) branch.

## Install

In Lampa: **Settings → Extensions → Add plugin**, then enter:

```
https://insigmo.github.io/y.js
```

Older TVs and Android boxes may not accept the github.io certificate; on those use:

```
https://cdn.jsdelivr.net/gh/insigmo/yopt/y.js
```

Then open **Settings → YOPT** and set up at least one source.

## The screen

1. A **Watch · YOPT** button is added to every movie and series card.
2. All enabled sources are asked at once. A slow source never blocks the others; when
   nothing is found the screen says what each source answered.
3. Tiles:
   - **Continue**: one press plays the episode (or movie voice) you stopped at;
   - **Voice**: one tile per source + voice, with its best quality and episode count. The
     voice with the most episodes is chosen first;
   - **Season** and **Episodes** for a series, with Lampa's progress bar on each episode.
     For a movie, Enter on a voice tile plays it.
4. A season goes to the player as a playlist. Links for the other episodes are only made
   when the player reaches them.
5. Per title the plugin remembers the voice, season and episode. Progress uses Lampa's own
   timeline keys, so the marks match Lampa's native ones.

## Writing a source

A source is an object passed to `YOPT.register`:

```js
YOPT.register({
  id: 'my_source',
  name: 'My source',
  settings: [{ key: 'url', name: 'Address' }],   // fields in Settings → YOPT
  enabled: function (cfg) { return !!cfg.url; },  // optional
  search: function (ctx, cb) {
    // ctx.ids {tmdb, imdb, kp}, ctx.series, ctx.year, ctx.titles, ctx.queries,
    // ctx.cfg (your settings), ctx.get(url, [opts], cb), ctx.post(url, body, [opts], cb)
    cb(null, [
      { voice: 'Дубляж', season: 1, episode: 1, qualities: { '1080p': 'https://…', '720p': 'https://…' } },
      { voice: 'Оригинал', season: 1, episode: 1, resolve: function (done) { done(null, { url: 'https://…' }); } }
    ]);
  }
});
```

An entry has a `voice` (empty means original), `season` and `episode` for a series, and a
link: `url`, `qualities`, or `resolve(cb)` for a link that is made only at play time.
Optional: `name`, `quality`, `subtitles: [{label, url}]`, `headers`. The full contract is
at the top of [`src/entries.js`](src/entries.js) and [`src/providers.js`](src/providers.js).

`ctx.queries` holds search strings with Turkish and other marked Latin letters made plain
("Sen Çal Kapımı" → "Sen Cal Kapimi"), the localized title first.

Requests made with `ctx.get` run on the device. A link signed for the viewer's IP therefore
stays valid, and no proxy is needed.

A script registers itself with either line, whichever runs first:

```js
if (window.YOPT) YOPT.register(source);
else (window.YOPT_PROVIDERS = window.YOPT_PROVIDERS || []).push(source);
```

Put the script's address into **Settings → YOPT → Source scripts** (comma-separated for
several) and restart Lampa. Sources may also be loaded as separate Lampa plugins.

## Resolver (optional)

`server/` holds a small Go service. It answers `GET /resolve` with JSON only; video never
passes through it. It helps where the device cannot ask a source directly (CORS in the
browser, on Tizen and webOS) or where matching titles is heavy work. Answers are cached
(3 hours by default).

```
GET /resolve?tmdb=…&imdb=…&kp=…&type=movie|tv&title=…&original_title=…&year=…[&key=…]
-> {"entries": [ …same entries as above… ], "errors": {"provider": "message"}}
```

An entry from the resolver may carry `"resolve": "https://…"` instead of a link. The
device then calls that address itself at play time and gets `{url | qualities, subtitles}`.

Sources are Go types with `Name()` and `Find(ctx, Query)` (see `server/resolve.go`), listed
in `server/main.go`. The built-in one is `Catalog`, a JSON file you fill yourself
(`server/catalog.example.json`), matched by TMDB/IMDb/Kinopoisk id or by title and year.

```sh
cd server
cp catalog.example.json catalog.json   # edit it
docker compose up -d --build
```

In Lampa: **Settings → YOPT → Resolver → Address** `http://<host>:9118/resolve`. Set
`YOPT_KEY` when the server can be reached from the internet, and enter the same key in
Lampa. Without Docker: `go build` in `server/` and run the binary; settings are at the top
of `server/main.go`.

## Network limits

Every request from the plugin comes from the device, so each service must accept it:

- **Android app**: works with anything the device can reach.
- **Browser, Tizen, webOS**: the service must send CORS headers (the resolver does), and an
  `https` Lampa cannot call an `http` address (mixed content).

## Develop

```
npm install
npm test        # builds dist/yopt.js, runs unit tests and a jsdom UI test
npm run build   # build only
cd server && go test ./...
```

Source lives in `src/`. The build joins it into one ES5 file and fails on ES2015+ syntax,
because Lampa runs on old TV browsers. Commit `dist/yopt.js` together with the source, since
users install it from the repository.

| File | Role |
|------|------|
| `src/entries.js` | entry shape, qualities, voice groups, seasons, episodes |
| `src/providers.js` | source registry, request helper, source scripts |
| `src/jellyfin.js` | Jellyfin / Emby source |
| `src/resolver.js` | JSON resolver source |
| `src/component.js` | the tile screen and playback |
| `src/settings.js` | Settings → YOPT, one block per source |

## License

GPL-3.0
