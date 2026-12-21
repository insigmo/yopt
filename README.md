# YOPT — Lampa plugin

Torrents in Lampa the way Zona shows them: search several sources at once, then pick the
voice, quality, season and episode from tiles instead of long lists.

There is no server of its own and no proxy. The plugin runs inside Lampa and sends every
request itself: search goes to your torrent parsers, playback goes through the TorrServer
you already use with Lampa, and the player reads the stream straight from TorrServer.

## Install

In Lampa: **Settings → Extensions → Add plugin**, then enter:

```
https://insigmo.github.io/y.js
```

If Lampa says it could not check the plugin, the device could not download it. Check that the
address starts with `https://`. Older TVs and Android boxes may not accept the github.io certificate;
on those, use this address instead:

```
https://cdn.jsdelivr.net/gh/insigmo/yopt/y.js
```

What it needs:

- **A torrent engine.** You do not have to run a server; any of these works:
  - **Android without anything extra:** opening a release hands it to an installed torrent app
    (TorrServe, Ace Stream…) through Lampa's own Android hand-off. The app plays it and you pick
    the file there.
  - **The TorrServe app on the same Android device:** found by itself at `127.0.0.1:8090`, no
    settings. Then episodes are picked from tiles inside Lampa, with progress and auto-next.
  - **TorrServer elsewhere**, set in Lampa's settings (Settings → TorrServer), both addresses and
    the login are picked up, or a separate address in Settings → YOPT.

  Tizen, webOS and the browser cannot run a torrent engine themselves, so there a TorrServer
  address is needed.
- **At least one torrent source**:
  - TorrServer's own RuTor search. It is off by default; when it is off the plugin offers a
    button that turns it on. TorrServer then keeps the RuTor base in memory, about 500 MB of RAM
    on the device it runs on;
  - the parser already set up in Lampa (Settings → Parser: Jackett, Prowlarr…), on by default;
  - and/or your own Jackett or Prowlarr in Settings → YOPT.

Both addresses are small loaders. The short one lives in the [insigmo.github.io](https://github.com/insigmo/insigmo.github.io)
repository, the other is `y.js` here. Each pulls the plugin from GitHub Pages first and falls
back to jsDelivr, whose copy can lag behind by a few hours. This repository publishes `dist/` to
GitHub Pages on every push that changes it and clears the jsDelivr cache
(`.github/workflows/pages.yml`), so updates reach users within a minute or two.

## How it works

1. A **Watch** button is added to every movie and series card.
2. All sources are searched in parallel, by the original and the localized title (plus the
   year for movies). Results show up as soon as each source answers; a slow source never
   blocks the others. Releases for other titles or other years are dropped.
3. Release names are read for quality (4K/1080p/720p/SD, HDR, WEB-DL, BDRip…), voices
   (LostFilm, HDRezka, Кубик в Кубе, Дубляж, MVO… and rutracker codes D/P/A) and seasons
   (`S01-04`, `Сезон: 1-4`, `2 сезон`…).
4. The screen is made of tiles:
   - **Continue**: one press plays the episode you stopped at;
   - **Voice**, **Quality**, **Season** filter rows, each with an **All** tile and counts;
   - a grid of **releases**, sorted by seeders, with tracker, size and seeders on each tile.
5. Opening a release adds it to TorrServer and reads its file list. A series becomes a grid
   of **episode** tiles (season row on top when the release holds several), with Lampa's
   progress bar on each. A movie with one file plays at once; several files show as tiles.
6. A season goes to the player as a playlist, so the next episode starts by itself.
7. Per title the plugin remembers the voice, quality, release and episode. Progress uses
   Lampa's own timeline keys, so the marks match Lampa's native ones.

## Network limits without a server

Every request comes from the device, so each service must accept it:

- **Android app**: works with anything the device can reach.
- **Browser, Tizen, webOS**: Jackett/Prowlarr/TorrServer must send CORS headers, and an
  `https` Lampa cannot call an `http` address (mixed content).

## Search server (optional)

`server/` holds a small Go server that finds releases for the plugin. It
only searches: video never passes through it, the TV still plays through
its own TorrServer.

- It keeps the public RuTor base (about 365,000 releases) in memory and
  refreshes it every 3 hours, so the TV box does not have to hold it.
  It takes about 250 MB of RAM, and a search answers in under a millisecond.
- It can also ask Jackett servers and merges their answers, removing
  duplicates by infohash. The RuTor base lacks many series (for example
  recent Turkish ones), which are often only on trackers that need an
  account; add those trackers to Jackett.
- It answers in Jackett's format, so Lampa's own parser can use it too.

Run it on any always-on machine (PC, NAS, VPS) with Docker:

```sh
cd server
docker compose up -d --build
```

`compose.yml` starts Jackett next to it. Add trackers in Jackett at
`http://<host>:9117`, put Jackett's API key into `YOPT_JACKETT`, and run
`docker compose up -d` again. Without Docker: `go build` in `server/`
and run the binary. Settings are read from the environment variables listed
at the top of `server/main.go`.

In Lampa, open Settings → YOPT and set **YOPT server: URL** to
`http://<host>:9118`. If you set `YOPT_KEY`, enter the same key there.
Set a key when the server can be reached from the internet.

## Develop

```
npm install
npm test        # builds dist/yopt.js, runs unit tests and a jsdom UI test
npm run build   # build only
```

Source lives in `src/`. The build joins it into one ES5 file and fails on ES2015+ syntax,
because Lampa runs on old TV browsers. Commit `dist/yopt.js` together with the source, since
users install it from the repository.

| File | Role |
|------|------|
| `src/release.js` | reads release names: quality, voices, seasons, years |
| `src/torrents.js` | one result shape for all parsers, relevance, filters, facets |
| `src/sources.js` | parsers: Lampa's parser, Jackett, Prowlarr |
| `src/torrserver.js` | TorrServer: add, file list, stream links |
| `src/files.js` | finds season and episode numbers in file names |
| `src/component.js` | the tile screen |

A new parser implements `search(movie, cb)` returning `Torrents.normalize(...)` results
(contract at the top of `src/sources.js`) and is registered in `src/main.js`.

## License

GPL-3.0
