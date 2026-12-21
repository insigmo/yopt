// Built-in source: any HTTP service that answers with entries as JSON, for
// example the Go resolver in server/. One address per line or comma-separated.
//
// The address gets the title in the query string:
//   ?tmdb=…&imdb=…&kp=…&type=movie|tv&title=…&original_title=…&year=…
// or, when it has {tmdb} {imdb} {kp} {type} {title} {original_title} {year}
// in it, those are filled in instead.
//
// The answer is a list of entries (src/entries.js) or {entries: [...]}. An
// entry may carry "resolve": "https://…" instead of a link: the device asks
// that address itself at play time and gets {url | qualities, subtitles}
// back. That keeps links signed for the device's IP valid.
var Resolver = {
  id: 'resolver',
  name: 'Resolver',
  description: 'yopt_res_descr',
  settings: [
    { key: 'url', name: 'yopt_res_url', placeholder: 'http://192.168.1.10:9118/resolve' },
    { key: 'key', name: 'yopt_res_key', descr: 'yopt_res_key_descr' }
  ],

  enabled: function (cfg) {
    return !!cfg.url;
  },

  address: function (template, ctx, key) {
    var values = {
      tmdb: ctx.ids.tmdb,
      imdb: ctx.ids.imdb,
      kp: ctx.ids.kp,
      type: ctx.type,
      title: ctx.title,
      original_title: ctx.original,
      year: ctx.year || ''
    };
    if (/\{\w+\}/.test(template)) {
      var url = template.replace(/\{(\w+)\}/g, function (m, k) {
        return values.hasOwnProperty(k) ? encodeURIComponent(values[k]) : m;
      });
      if (key) url += (url.indexOf('?') >= 0 ? '&' : '?') + 'key=' + encodeURIComponent(key);
      return url;
    }
    if (key) values.key = key;
    var qs = Util.qs(values);
    return template + (template.indexOf('?') >= 0 ? '&' + qs.slice(1) : qs);
  },

  search: function (ctx, cb) {
    var urls = String(ctx.cfg.url)
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(function (u) {
        return /^https?:\/\//.test(u) ? u : 'http://' + u;
      });
    var out = [];
    var errors = [];
    var left = urls.length;
    if (!left) return cb(null, []);
    urls.forEach(function (u) {
      ctx.get(Resolver.address(u, ctx, ctx.cfg.key), function (err, data) {
        if (err) errors.push(err.message);
        else out = out.concat(Resolver.entries(ctx, data));
        if (--left) return;
        if (!out.length && errors.length) cb(new Error(errors.join('; ')));
        else cb(null, out);
      });
    });
  },

  entries: function (ctx, data) {
    // Arrays have an entries() method: check for an array first.
    var list = data && typeof data.length === 'number' ? data : data && data.entries;
    if (!list || !list.length) return [];
    return list.map(function (e) {
      if (e && typeof e.resolve === 'string') {
        var url = e.resolve;
        var copy = {};
        for (var k in e) if (e.hasOwnProperty(k)) copy[k] = e[k];
        copy.resolve = function (cb) {
          ctx.get(url, { headers: e.resolve_headers || undefined }, cb);
        };
        return copy;
      }
      return e;
    });
  }
};
