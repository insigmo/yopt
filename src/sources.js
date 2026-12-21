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

// Searches by every title (original and localized) and merges the answers.
function searchTitles(movie, one, cb) {
  var titles = Util.titles(movie).slice(0, 2);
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
  this.search = function (movie, cb) {
    var titles = Util.titles(movie);
    var called = false;
    function done(err, list) {
      if (called) return;
      called = true;
      cb(err, list);
    }
    try {
      Lampa.Parser.get(
        {
          search: titles[0],
          search_one: titles[1] || titles[0],
          search_two: titles[0],
          movie: movie,
          page: 1
        },
        function (data) {
          var raw = (data && (data.Results || data.results)) || [];
          done(
            null,
            raw.map(function (r) {
              return Torrents.normalize(r, 'Lampa');
            })
          );
        },
        function (e) {
          done(new Error('Lampa parser: ' + ((e && e.message) || e || 'error')));
        }
      );
    } catch (e) {
      done(e);
    }
  };
}

function Jackett() {
  var net = new Lampa.Reguest();
  this.id = 'jackett';
  this.name = 'Jackett';
  function url() {
    return cleanUrl(Lampa.Storage.get('yopt_jackett_url', ''));
  }
  this.enabled = function () {
    return !!url();
  };
  this.search = function (movie, cb) {
    var key = String(Lampa.Storage.get('yopt_jackett_key', '') || '');
    searchTitles(
      movie,
      function (query, done) {
        getJson(
          net,
          url() + '/api/v2.0/indexers/all/results' + Util.qs({ apikey: key, Query: query }),
          null,
          function (err, json) {
            if (err) return done(new Error('Jackett: ' + err.message));
            done(
              null,
              ((json && json.Results) || []).map(function (r) {
                return Torrents.normalize(r, 'Jackett');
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

  // onFound(parser, torrents) fires per parser as its answer arrives.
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
      onDone
    );
  },

  abort: function () {
    this.list.forEach(function (p) {
      if (p.abort) p.abort();
    });
  }
};
