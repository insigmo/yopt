// TorrServer client. TorrServer is the torrent engine the user already runs
// for Lampa (on the device or in the home network); it turns a torrent into
// an HTTP stream that the player reads directly.
// Uses Lampa's own TorrServer settings unless YOPT has its own address.
var TS = {
  net: null,
  found: '', // a TorrServer found on this device by detect()
  LOCAL: 'http://127.0.0.1:8090',

  base: function () {
    var own = Lampa.Storage.get('yopt_ts_url', '');
    if (own) return cleanUrl(own);
    var two = Lampa.Storage.get('torrserver_use_link', 'one') === 'two';
    return cleanUrl(Lampa.Storage.get(two ? 'torrserver_url_two' : 'torrserver_url', '')) || TS.found;
  },

  // Looks for TorrServer on this device (the TorrServe app on Android listens on
  // 127.0.0.1:8090), so nothing has to be set up when that app is installed.
  detect: function (cb) {
    if (TS.base()) return cb(TS.base());
    var net = new Lampa.Reguest();
    net.timeout(1500);
    net.silent(
      TS.LOCAL + '/echo',
      function () {
        TS.found = TS.LOCAL;
        cb(TS.found);
      },
      function () {
        cb('');
      },
      false,
      { dataType: 'text' }
    );
  },

  auth: function () {
    if (!bool(Lampa.Storage.get('torrserver_auth', false))) return null;
    var user = Lampa.Storage.get('torrserver_login', '');
    if (!user) return null;
    return { user: String(user), pass: String(Lampa.Storage.get('torrserver_password', '') || '') };
  },

  headers: function () {
    var headers = {};
    var a = TS.auth();
    if (a) headers.Authorization = 'Basic ' + btoa(unescape(encodeURIComponent(a.user + ':' + a.pass)));
    return headers;
  },

  // GET path?query from TorrServer, JSON answer.
  get: function (path, query, cb) {
    getJson(new Lampa.Reguest(), TS.base() + path + Util.qs(query), { dataType: 'json', headers: TS.headers() }, cb);
  },

  // TorrServer settings (BTSets), to tell whether its search is switched on.
  settings: function (cb) {
    TS.request('/settings', { action: 'get' }, cb);
  },

  post: function (body, cb) {
    TS.request('/torrents', body, cb);
  },

  request: function (path, body, cb) {
    if (!TS.net) TS.net = new Lampa.Reguest();
    var headers = TS.headers();
    TS.net.timeout(15000);
    TS.net.silent(
      TS.base() + path,
      function (json) {
        if (typeof json === 'string') {
          try {
            json = JSON.parse(json);
          } catch (e) {
            return cb(new Error('TorrServer: bad JSON'));
          }
        }
        cb(null, json || {});
      },
      function (xhr) {
        // "set" answers 200 with an empty body, which a JSON request reports as an error.
        if (xhr && xhr.status === 200) return cb(null, {});
        cb(new Error('TorrServer: HTTP ' + ((xhr && xhr.status) || 0)));
      },
      JSON.stringify(body),
      { dataType: 'json', headers: headers }
    );
  },

  // Turns on TorrServer's RuTor search. "set" replaces every setting, so the
  // current ones are read first and sent back with this one field changed.
  // TorrServer then downloads the RuTor base (about 500 MB of RAM).
  enableRutor: function (cb) {
    TS.settings(function (err, sets) {
      if (err) return cb(err);
      if (!sets || typeof sets !== 'object' || !('EnableRutorSearch' in sets)) {
        return cb(new Error('TorrServer: no RuTor search in this version'));
      }
      sets.EnableRutorSearch = true;
      TS.request('/settings', { action: 'set', sets: sets }, cb);
    });
  },

  add: function (torrent, movie, cb) {
    TS.post(
      {
        action: 'add',
        link: torrent.magnet || torrent.link,
        title: '[YOPT] ' + (movie.title || movie.name || torrent.title),
        poster: movie.poster_path ? 'https://image.tmdb.org/t/p/w300' + movie.poster_path : '',
        save_to_db: false
      },
      function (err, json) {
        if (err) return cb(err);
        if (!json.hash) return cb(new Error('TorrServer: no hash'));
        cb(null, String(json.hash).toLowerCase());
      }
    );
  },

  // Metadata comes from peers, so the file list may take a while.
  files: function (hash, timeout, cancelled, cb) {
    var until = Date.now() + timeout;
    function tick() {
      if (cancelled()) return;
      TS.post({ action: 'get', hash: hash }, function (err, json) {
        if (cancelled()) return;
        var stats = !err && json && json.file_stats;
        if (stats && stats.length) return cb(null, stats);
        if (Date.now() >= until) return cb(err || new Error('TorrServer: no peers'));
        setTimeout(tick, 1500);
      });
    }
    tick();
  },

  stream: function (hash, file) {
    var base = TS.base();
    var a = TS.auth();
    if (a) {
      base = base.replace(
        /^(https?:\/\/)/i,
        '$1' + encodeURIComponent(a.user) + ':' + encodeURIComponent(a.pass) + '@'
      );
    }
    return (
      base + '/stream/' + encodeURIComponent(file.name) +
      '?link=' + hash + '&index=' + file.id + '&play'
    );
  },

  abort: function () {
    if (TS.net) TS.net.clear();
  }
};
