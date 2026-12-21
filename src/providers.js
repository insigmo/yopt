// The source registry. YOPT itself knows no video site: every place it can
// play from is a provider, built in (src/jellyfin.js, src/resolver.js) or
// loaded from a separate script listed in Settings → YOPT → Source scripts.
//
// A provider is an object:
//
//   {
//     id:       'mysource',            // unique, [a-z0-9_]
//     name:     'My source',           // shown on tiles
//     settings: [                      // optional fields in Settings → YOPT
//       { key: 'url', name: 'Address', placeholder: 'http://…', descr: '…' },
//       { key: 'token', name: 'Token' }
//     ],
//     enabled:  function (cfg) { return !!cfg.url; },  // optional
//     search:   function (ctx, cb) { cb(null, [entries]); }
//   }
//
// search() gets a ctx (see Providers.context) and answers once with a flat
// list of entries in the shape described at the top of src/entries.js.
//
// A separate script registers itself with either line, whichever loads first:
//
//   window.YOPT ? YOPT.register(p) : (window.YOPT_PROVIDERS = window.YOPT_PROVIDERS || []).push(p);
var Providers = {
  list: [],
  requests: [],
  loaded: {},

  register: function (p) {
    if (!p || typeof p.search !== 'function') throw new Error('YOPT provider needs search(ctx, cb)');
    p.id = String(p.id || p.name || 'p' + Providers.list.length)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');
    p.name = p.name || p.id;
    for (var i = 0; i < Providers.list.length; i++) {
      if (Providers.list[i].id === p.id) {
        Providers.list[i] = p;
        Settings.provider(p);
        return p;
      }
    }
    Providers.list.push(p);
    Settings.provider(p);
    return p;
  },

  // Values of a provider's own settings, by key.
  config: function (p) {
    var cfg = {};
    (p.settings || []).forEach(function (f) {
      var v = Lampa.Storage.get(Settings.key(p, f.key), f['default'] === undefined ? '' : f['default']);
      cfg[f.key] = typeof v === 'string' ? v.trim() : v;
    });
    return cfg;
  },

  on: function (p) {
    var v = Lampa.Storage.get(Settings.key(p, 'on'), true);
    return v !== false && v !== 'false';
  },

  active: function () {
    return Providers.list.filter(function (p) {
      if (!Providers.on(p)) return false;
      if (typeof p.enabled !== 'function') return true;
      try {
        return !!p.enabled(Providers.config(p));
      } catch (e) {
        return false;
      }
    });
  },

  // Everything a provider needs to look a title up, plus a network helper
  // that runs on the device (so links signed for the device's IP stay valid).
  context: function (p, movie) {
    var series = Util.isSeries(movie);
    var ids = {
      tmdb: movie.id ? String(movie.id) : '',
      imdb: movie.imdb_id || (movie.external_ids && movie.external_ids.imdb_id) || '',
      kp: String(movie.kinopoisk_id || movie.kp_id || '')
    };
    return {
      movie: movie,
      series: series,
      type: series ? 'tv' : 'movie',
      year: Util.year(movie),
      title: movie.title || movie.name || '',
      original: movie.original_title || movie.original_name || '',
      titles: Util.titles(movie),
      queries: Util.queries(movie),
      ids: ids,
      cfg: Providers.config(p),
      timeout: Settings.timeout(),
      get: function (url, opts, cb) {
        if (typeof opts === 'function') {
          cb = opts;
          opts = {};
        }
        Providers.request(url, opts || {}, cb);
      },
      post: function (url, body, opts, cb) {
        if (typeof opts === 'function') {
          cb = opts;
          opts = {};
        }
        opts = opts || {};
        opts.body = body;
        Providers.request(url, opts, cb);
      },
      util: Util,
      entries: Entries
    };
  },

  // opts: { headers, body (object -> JSON, string as is), text: true for a non-JSON answer, timeout }
  request: function (url, opts, cb) {
    var net = new Lampa.Reguest();
    Providers.requests.push(net);
    net.timeout(opts.timeout || Settings.timeout());
    var params = {};
    if (opts.headers) params.headers = opts.headers;
    if (opts.text) params.dataType = 'text';
    var body = opts.body;
    if (body && typeof body === 'object') body = JSON.stringify(body);
    var done = false;
    function finish(err, value) {
      if (done) return;
      done = true;
      var i = Providers.requests.indexOf(net);
      if (i >= 0) Providers.requests.splice(i, 1);
      cb(err, value);
    }
    net.silent(
      url,
      function (data) {
        if (!opts.text && typeof data === 'string') {
          try {
            data = JSON.parse(data);
          } catch (e) {
            return finish(new Error('not JSON'));
          }
        }
        finish(null, data);
      },
      function (xhr) {
        var code = xhr && xhr.status;
        finish(new Error(code ? 'HTTP ' + code : 'no answer (network or CORS)'));
      },
      body || false,
      params
    );
  },

  // All active providers at once. onEach(provider, entries) per answer;
  // onDone(results, providers) when all answered or the time ran out.
  searchAll: function (movie, onEach, onDone) {
    var series = Util.isSeries(movie);
    var list = Providers.active();
    var tasks = list.map(function (p) {
      return function (done) {
        p.search(Providers.context(p, movie), function (err, raw) {
          if (err) return done(err);
          var out = [];
          (raw || []).forEach(function (r) {
            var e = Entries.normalize(p, r, series);
            if (e) out.push(e);
          });
          done(null, out);
        });
      };
    });
    Util.parallel(
      tasks,
      Settings.timeout() + 5000,
      function (r) {
        if (!r.error) onEach(list[r.index], r.value);
      },
      function (results) {
        onDone(results, list);
      }
    );
    return list;
  },

  abort: function () {
    Providers.requests.forEach(function (n) {
      try {
        n.clear();
      } catch (e) {}
    });
    Providers.requests = [];
  },

  // Plays-time link: resolve() when the entry has one, with a time limit.
  resolve: function (entry, cb) {
    if (!entry.resolve) return cb(null, {});
    var done = false;
    var timer = setTimeout(function () {
      finish(new Error('timeout'));
    }, Settings.timeout() + 5000);
    function finish(err, res) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cb(err, res || {});
    }
    try {
      entry.resolve(finish);
    } catch (e) {
      finish(e);
    }
  },

  // Source scripts from settings, one URL per line or comma-separated.
  urls: function () {
    return String(Lampa.Storage.get('yopt_scripts', '') || '')
      .split(/[\s,]+/)
      .filter(function (u) {
        return /^https?:\/\//.test(u);
      });
  },

  loadScripts: function () {
    Providers.urls().forEach(function (url) {
      if (Providers.loaded[url]) return;
      Providers.loaded[url] = true;
      if (Lampa.Utils && Lampa.Utils.putScriptAsync) {
        Lampa.Utils.putScriptAsync([url], function () {});
        return;
      }
      var s = document.createElement('script');
      s.src = url;
      (document.head || document.body).appendChild(s);
    });
  },

  // Providers queued by scripts that loaded before YOPT.
  drain: function () {
    var q = window.YOPT_PROVIDERS;
    if (q && q.length) {
      q.slice().forEach(function (p) {
        try {
          Providers.register(p);
        } catch (e) {
          if (window.console) console.error('YOPT', e);
        }
      });
    }
    // Later pushes register at once.
    window.YOPT_PROVIDERS = {
      push: function (p) {
        Providers.register(p);
      },
      length: 0
    };
  }
};
