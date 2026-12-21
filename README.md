# YOPT — Lampa plugin

Watch online from Lampa with the video going straight from the source to the player.
There is no server and no proxy: the plugin runs inside Lampa, sends every request itself
and hands the direct link to `Lampa.Player`. The only CPU it uses is the client's.

## Install

In Lampa: **Settings → Extensions → Add plugin**, then enter the URL of `dist/yopt.js`, for example:

```
https://cdn.jsdelivr.net/gh/insigmo/yopt@master/dist/yopt.js
```

Then open **Settings → YOPT** and fill in the source settings.

## How it works

1. A **Watch** button is added to every movie and series card.
2. All enabled sources are searched in parallel, by TMDB id first and then by title and year.
   Each source has a timeout (8 s by default), so a slow one never blocks the others.
3. Results are shown as tiles, not lists: a row of sources, a row of voices (when a
   source has more than one), a row of seasons, then a grid of episodes.
   A movie gets a single **Play** tile.
4. The plugin remembers the source, voice and season per title. Next time **Watch**
   lands straight on the episode to continue: the last one, or the next one if it was
   finished.
5. Progress uses Lampa's own timeline keys, so the marks match Lampa's native ones.
   A whole season goes to the player as a playlist, so the next episode starts by itself.

## Sources

| Source   | Settings          | Notes |
|----------|-------------------|-------|
| Jellyfin | server URL, token | Direct play (`static=true`): the server never transcodes. Dubs are audio tracks inside the file, switched in the player. Only external text subtitles are added; embedded ones are read by the player. |

Adding a source means adding one file under `src/` that implements the contract described
at the top of `src/sources.js` (`search`, `info`, `episodes`, `stream`), then registering it
in `src/main.js`.

### Network limits without a server

Every request comes from the device, so the source has to allow it:

- **Android app**: works with any source the device can reach.
- **Browser, Tizen, webOS**: the source must send CORS headers, and an `https` Lampa
  cannot call an `http` source (mixed content).

### Jellyfin token

The token is kept in Lampa's local storage and ends up in stream URLs, because a player
cannot send headers. Use the token of a dedicated non-admin user, not an admin API key.

## Develop

```
npm test        # builds dist/yopt.js and runs the tests
npm run build   # build only
```

Source lives in `src/`. The build joins it into one ES5 file and fails on ES2015+ syntax,
because Lampa runs on old TV browsers. Commit `dist/yopt.js` together with the source, since
users install it from the repository.

## License

GPL-3.0
