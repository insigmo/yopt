// Per-title memory: last source, voice, season and episode.
// Lets "Watch" land straight on the episode to continue.
var Prefs = {
  KEY: 'yopt_choice',
  LIMIT: 300,

  key: function (movie) {
    return (Util.isSeries(movie) ? 'tv_' : 'mv_') + movie.id;
  },

  all: function () {
    var v = Lampa.Storage.get(this.KEY, '{}');
    if (typeof v === 'string') {
      try {
        v = JSON.parse(v);
      } catch (e) {
        v = {};
      }
    }
    return v && typeof v === 'object' ? v : {};
  },

  get: function (key) {
    return this.all()[key] || null;
  },

  set: function (key, patch) {
    var all = this.all();
    var cur = all[key] || {};
    for (var k in patch) if (patch.hasOwnProperty(k)) cur[k] = patch[k];
    cur.t = Date.now();
    all[key] = cur;

    var keys = Object.keys(all);
    if (keys.length > this.LIMIT) {
      keys.sort(function (a, b) {
        return (all[a].t || 0) - (all[b].t || 0);
      });
      for (var i = 0; i < keys.length - this.LIMIT; i++) delete all[keys[i]];
    }
    Lampa.Storage.set(this.KEY, all);
  }
};
