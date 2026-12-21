// Pure helpers. No DOM, no network: everything here is unit-tested.
var FOLD = (function () {
  var map = {};
  var groups = {
    a: 'àáâãäåāăą', c: 'çćĉċč', d: 'ďđ', e: 'èéêëēĕėęě', g: 'ĝğġģ', h: 'ĥħ',
    i: 'ìíîïĩīĭįı', j: 'ĵ', k: 'ķ', l: 'ĺļľŀł', n: 'ñńņňŉ', o: 'òóôõöøōŏő',
    r: 'ŕŗř', s: 'śŝşšș', t: 'ţťŧț', u: 'ùúûüũūŭůűų', w: 'ŵ', y: 'ýÿŷ', z: 'źżž'
  };
  for (var base in groups) {
    var chars = groups[base];
    for (var i = 0; i < chars.length; i++) {
      map[chars[i]] = base;
      map[chars[i].toUpperCase()] = base.toUpperCase();
    }
  }
  map['İ'] = 'I';
  map['ß'] = 'ss';
  map['æ'] = 'ae';
  map['œ'] = 'oe';
  return map;
})();

var Util = {
  isSeries: function (movie) {
    return !!(movie && (movie.first_air_date || movie.number_of_seasons || movie.original_name));
  },

  year: function (movie) {
    var d = (movie && (movie.release_date || movie.first_air_date)) || '';
    var y = parseInt(String(d).slice(0, 4), 10);
    return isNaN(y) ? 0 : y;
  },

  // Original title first: it matches library metadata more often.
  titles: function (movie) {
    var list = [movie.original_title, movie.original_name, movie.title, movie.name];
    var out = [];
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (!t) continue;
      var n = Util.norm(t);
      if (!n || seen[n]) continue;
      seen[n] = true;
      out.push(String(t));
    }
    return out;
  },

  // Latin letters with marks -> plain ones: "Uzak Şehir" is "Uzak Sehir" on trackers.
  fold: function (s) {
    return String(s || '').replace(/[^\u0000-\u007f\u0400-\u04ff]/g, function (c) {
      return FOLD[c] || c;
    });
  },

  // What to send to search engines: the localized title first (Russian trackers
  // name releases by it), then the original one without diacritics.
  queries: function (movie) {
    var list = [movie.title || movie.name, movie.original_title || movie.original_name];
    var out = [];
    var seen = {};
    list.forEach(function (t) {
      if (!t) return;
      t = Util.fold(t);
      var k = Util.norm(t);
      if (!k || seen[k]) return;
      seen[k] = true;
      out.push(t);
    });
    return out;
  },

  norm: function (s) {
    return Util.fold(s)
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/[^a-z0-9а-яіїєґ]+/g, '');
  },

  // Same key Lampa itself uses, so progress is shared with native timelines.
  hash: function (movie, season, episode) {
    var orig = movie.original_title || movie.original_name || movie.title || movie.name || '';
    if (season) {
      return Lampa.Utils.hash([season, season > 10 ? ':' : '', episode, orig].join(''));
    }
    return Lampa.Utils.hash(orig);
  },

  qs: function (query) {
    var parts = [];
    for (var k in query) {
      if (!query.hasOwnProperty(k)) continue;
      var v = query[k];
      if (v === undefined || v === null || v === '') continue;
      parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
    }
    return parts.length ? '?' + parts.join('&') : '';
  },

  // Runs callback-style tasks at once. onEach fires per result as it arrives;
  // onDone fires once, when all finished or when the timeout cuts the rest.
  parallel: function (tasks, timeout, onEach, onDone) {
    var left = tasks.length;
    var finished = false;
    var results = [];
    var timer = null;

    function finish() {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      onDone(results);
    }

    if (!left) return finish();
    timer = setTimeout(finish, timeout);

    tasks.forEach(function (task, index) {
      var called = false;
      function done(err, value) {
        if (called || finished) return;
        called = true;
        var r = { index: index, error: err || null, value: value };
        results.push(r);
        if (onEach) onEach(r);
        left--;
        if (!left) finish();
      }
      try {
        task(done);
      } catch (e) {
        done(e);
      }
    });
  },

  quality: function (height) {
    if (height >= 2000) return '4K';
    if (height >= 1000) return '1080p';
    if (height >= 700) return '720p';
    if (height >= 400) return '480p';
    return 'SD';
  },

  pad: function (n) {
    return n < 10 ? '0' + n : String(n);
  }
};
