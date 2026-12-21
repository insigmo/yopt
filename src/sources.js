// Source registry. Every adapter runs in the client and talks to its
// service directly; the plugin has no server of its own.
//
// Adapter contract (all callbacks are cb(err, value)):
//   id, name
//   enabled()                        -> bool
//   search(movie, cb)                -> [{id, title, year, series}]
//   info(item, cb)                   -> {voices: [{id, title}], seasons: [{id, number, title}]}
//   episodes(item, season, voice, cb)-> [{id, season, episode, title}]
//   stream(item, ref, voice, cb)     -> {url, quality: {label: url}, subtitles: [{label, url}]}
//                                       ref = episode, or null for a movie
//   abort()                          optional: drop requests in flight
var Sources = {
  list: [],

  register: function (adapter) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === adapter.id) return;
    this.list.push(adapter);
  },

  active: function () {
    return this.list.filter(function (a) {
      return a.enabled();
    });
  },

  get: function (id) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
    return null;
  },

  // onFound(adapter, items) fires per source as its answer arrives.
  searchAll: function (movie, onFound, onDone) {
    var act = this.active();
    Util.parallel(
      act.map(function (a) {
        return function (cb) {
          a.search(movie, cb);
        };
      }),
      Settings.timeout(),
      function (r) {
        if (!r.error && r.value && r.value.length) onFound(act[r.index], r.value);
      },
      function (results) {
        onDone(results);
      }
    );
  },

  abort: function () {
    this.list.forEach(function (a) {
      if (a.abort) a.abort();
    });
  }
};
