// Torrent parsers. Each runs in the client and asks its service directly.
//
// Parser contract:
//   id, name
//   enabled()           -> bool
//   search(movie, cb)   -> cb(err, [torrent])   torrent: Torrents.normalize(...)
//   abort()             optional
function bool(v) {
  return v === true || v === 'true';
}

function cleanUrl(u) {
  u = String(u || '').replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
  if (u && !/^https?:\/\//i.test(u)) u = 'http://' + u;
  return u;
}

function getJson(net, url, params, cb) {
  net.timeout(Settings.timeout());
  net.silent(
    url,
    function (json) {
      if (typeof json === 'string') {
        try {
          json = JSON.parse(json);
        } catch (e) {
          return cb(new Error('bad JSON'));
        }
      }
      cb(null, json);
    },
    function (xhr) {
      cb(new Error('HTTP ' + ((xhr && xhr.status) || 0)));
    },
    false,
    params || { dataType: 'json' }
  );
}

// Searches by every title (localized and original) and merges the answers.
function searchTitles(movie, one, cb) {
  var titles = Util.queries(movie);
  var year = Util.year(movie);
  Util.parallel(
    titles.map(function (t) {
      return function (done) {
        one(Util.isSeries(movie) || !year ? t : t + ' ' + year, done);
      };
    }),
    Settings.timeout(),
    null,
    function (results) {
      var list = [];
      var error = null;
      results.forEach(function (r) {
        if (r.error) error = r.error;
        else Torrents.merge(list, r.value || []);
      });
      if (!list.length && error) return cb(error);
      cb(null, list);
    }
  );
}

// The parser the user already set up in Lampa (Jackett, Prowlarr, ...).
function LampaParser() {
  this.id = 'lampa';
  this.name = 'Lampa';
  this.enabled = function () {
    return !!(Lampa.Parser && Lampa.Parser.get) &&
      bool(Lampa.Storage.get('parser_use', false)) &&
      bool(Lampa.Storage.get('yopt_lampa_parser', true));
  };
  // One Lampa parser call per title; the year is not added because Lampa
  // passes it to the parser separately.
  this.search = function (movie, cb) {
    var titles = Util.queries(movie);
    Util.parallel(
      titles.map(function (query) {
        return function (done) {
          var called = false;
          function once(err, list) {
            if (called) return;
            called = true;
            done(err, list);
          }
          try {
            Lampa.Parser.get(
              { search: query, search_one: titles[0], search_two: titles[1] || titles[0], movie: movie, page: 1 },
              function (data) {
                var raw = (data && (data.Results || data.results)) || [];
                once(
                  null,
                  raw.map(function (r) {
                    return Torrents.normalize(r, 'Lampa');
                  })
                );
              },
              function (e) {
                once(new Error('Lampa: ' + ((e && e.message) || e || 'error')));
              }
            );
          } catch (e) {
            once(e);
          }
        };
      }),
      Settings.timeout() * 2,
      null,
      function (results) {
        var list = [];
        var error = null;
        results.forEach(function (r) {
          if (r.error) error = r.error;
          else Torrents.merge(list, r.value || []);
        });
        cb(!list.length && error ? error : null, list);
      }
    );
  };
}

// Any server that answers Jackett's search API: Jackett itself and the YOPT
// search server (server/ in this repo).
function JackettApi(self, id, name, urlKey, keyKey) {
  var net = new Lampa.Reguest();
  self.id = id;
  self.name = name;
  function url() {
    return cleanUrl(Lampa.Storage.get(urlKey, ''));
  }
  self.enabled = function () {
    return !!url();
  };
  self.search = function (movie, cb) {
    var key = String(Lampa.Storage.get(keyKey, '') || '');
    searchTitles(
      movie,
      function (query, done) {
        getJson(
          net,
          url() + '/api/v2.0/indexers/all/results' + Util.qs({ apikey: key, Query: query }),
          null,
          function (err, json) {
            if (err) return done(new Error(name + ': ' + err.message));
            done(
              null,
              ((json && json.Results) || []).map(function (r) {
                return Torrents.normalize(r, name);
              })
            );
          }
        );
      },
      cb
    );
  };
  self.abort = function () {
    net.clear();
  };
}

function YoptServer() {
  JackettApi(this, 'yopt_server', 'YOPT', 'yopt_server_url', 'yopt_server_key');
}

function Jackett() {
  JackettApi(this, 'jackett', 'Jackett', 'yopt_jackett_url', 'yopt_jackett_key');
}

function Prowlarr() {
  var net = new Lampa.Reguest();
  this.id = 'prowlarr';
  this.name = 'Prowlarr';
  function url() {
    return cleanUrl(Lampa.Storage.get('yopt_prowlarr_url', ''));
  }
  this.enabled = function () {
    return !!(url() && Lampa.Storage.get('yopt_prowlarr_key', ''));
  };
  this.search = function (movie, cb) {
    var key = String(Lampa.Storage.get('yopt_prowlarr_key', '') || '');
    searchTitles(
      movie,
      function (query, done) {
        getJson(
          net,
          url() + '/api/v1/search' + Util.qs({ query: query, type: 'search', limit: 100, apikey: key }),
          null,
          function (err, json) {
            if (err) return done(new Error('Prowlarr: ' + err.message));
            done(
              null,
              (Object.prototype.toString.call(json) === '[object Array]' ? json : []).map(function (r) {
                return Torrents.normalize(r, 'Prowlarr');
              })
            );
          }
        );
      },
      cb
    );
  };
  this.abort = function () {
    net.clear();
  };
}

// TorrServer's own search: RuTor built in, plus Torznab indexers set up in
// TorrServer. Needs nothing but TorrServer itself.
function TorrServerSearch() {
  this.id = 'torrserver';
  this.name = 'TorrServer';
  this.enabled = function () {
    return !!TS.base() && bool(Lampa.Storage.get('yopt_ts_search', true));
  };
  this.search = function (movie, cb) {
    TS.settings(function (err, sets) {
      // Old TorrServer builds have no such fields: just try the search.
      var rutor = !sets || sets.EnableRutorSearch !== false;
      var torznab = !!(sets && sets.EnableTorznabSearch);
      if (!rutor && !torznab) {
        var off = new Error(Lang.t('yopt_ts_search_off'));
        off.code = 'ts_search_off';
        return cb(off);
      }
      var paths = [];
      if (rutor) paths.push('/search/');
      if (torznab) paths.push('/torznab/search/');
      searchTitles(
        movie,
        function (query, done) {
          Util.parallel(
            paths.map(function (path) {
              return function (d) {
                TS.get(path, { query: query }, d);
              };
            }),
            Settings.timeout(),
            null,
            function (results) {
              var list = [];
              var error = null;
              results.forEach(function (r) {
                if (r.error) return (error = r.error);
                var arr = Object.prototype.toString.call(r.value) === '[object Array]' ? r.value : [];
                Torrents.merge(
                  list,
                  arr.map(function (x) {
                    return Torrents.normalize(x, 'TorrServer');
                  })
                );
              });
              done(!list.length && error ? new Error('TorrServer: ' + error.message) : null, list);
            }
          );
        },
        cb
      );
    });
  };
}

var Sources = {
  list: [],

  register: function (parser) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === parser.id) return;
    this.list.push(parser);
  },

  active: function () {
    return this.list.filter(function (p) {
      return p.enabled();
    });
  },

  // onFound(parser, torrents) fires per parser as its answer arrives;
  // onDone(results, parsers) gets every result with its error, if any.
  searchAll: function (movie, onFound, onDone) {
    var act = this.active();
    Util.parallel(
      act.map(function (p) {
        return function (cb) {
          p.search(movie, cb);
        };
      }),
      Settings.timeout() * 2,
      function (r) {
        if (!r.error && r.value && r.value.length) onFound(act[r.index], r.value);
      },
      function (results) {
        onDone(results, act);
      }
    );
  },

  abort: function () {
    this.list.forEach(function (p) {
      if (p.abort) p.abort();
    });
  }
};
