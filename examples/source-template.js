/* A YOPT source in one file. Copy it, fill in search(), host the file
   anywhere (GitHub Pages, your NAS), and put its address into
   Lampa → Settings → YOPT → Source scripts. Write it in ES5: old TV
   browsers run it as is.

   The example asks a JSON API of your own that knows titles by TMDB id:
     GET {url}/title/{tmdb}?type=tv
     -> { "voices": [ { "name": "Дубляж", "episodes": [ { "s": 1, "e": 1, "file": "/x.m3u8" } ] } ] }
   Change it to whatever your service answers. */
(function () {
  var source = {
    id: 'my_source',
    name: 'My source',
    description: 'What this source is, shown in settings',

    // Fields in Settings → YOPT under this source; ctx.cfg holds their values.
    settings: [
      { key: 'url', name: 'Address', placeholder: 'https://example.local' },
      { key: 'token', name: 'Token' }
    ],

    // Optional: the source is asked only when this returns true.
    enabled: function (cfg) {
      return !!cfg.url;
    },

    // ctx: movie, series, type ('movie'|'tv'), year, title, original,
    //      titles, queries (search strings, Turkish letters already plain),
    //      ids {tmdb, imdb, kp}, cfg, get(url, [opts], cb), post(url, body, [opts], cb),
    //      util, entries.
    // cb(err, entries) once. Entry shape: top of src/entries.js in the repo.
    search: function (ctx, cb) {
      var base = ctx.cfg.url.replace(/\/+$/, '');
      var headers = ctx.cfg.token ? { Authorization: 'Bearer ' + ctx.cfg.token } : undefined;

      ctx.get(base + '/title/' + ctx.ids.tmdb + '?type=' + ctx.type, { headers: headers }, function (err, data) {
        if (err) return cb(err);
        var out = [];
        (data.voices || []).forEach(function (v) {
          if (!ctx.series) {
            out.push({ voice: v.name, qualities: v.qualities, subtitles: v.subtitles });
            return;
          }
          (v.episodes || []).forEach(function (ep) {
            out.push({
              voice: v.name,
              season: ep.s,
              episode: ep.e,
              name: ep.title,
              // A link made only when the episode is about to play, on the
              // device itself (keeps links tied to the viewer's IP valid):
              resolve: function (done) {
                ctx.get(base + '/play' + ep.file, { headers: headers }, function (err, res) {
                  if (err) return done(err);
                  done(null, { qualities: res.qualities, subtitles: res.subtitles });
                });
              }
            });
          });
        });
        cb(null, out);
      });
    }
  };

  if (window.YOPT) window.YOPT.register(source);
  else (window.YOPT_PROVIDERS = window.YOPT_PROVIDERS || []).push(source);
})();
