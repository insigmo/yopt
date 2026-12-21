// Torrent search results: one shape for every parser, relevance check,
// de-duplication, and the facets (voice, quality, season) the tiles show.
var Torrents = {
  btih: function (magnet) {
    var m = String(magnet || '').match(/btih:([a-z0-9]{32,40})/i);
    return m ? m[1].toLowerCase() : '';
  },

  // Jackett, Lampa's parser and Prowlarr use different field names.
  normalize: function (r, from) {
    var t = {
      title: r.Title || r.title || '',
      tracker: r.Tracker || r.tracker || r.indexer || '',
      size: Torrents.bytes(r.Size || r.size),
      seeders: +(r.Seeders || r.seeders || r.Seed || 0) || 0,
      peers: +(r.Peers || r.peers || r.leechers || r.Peer || 0) || 0,
      magnet: r.MagnetUri || r.magnetUrl || r.Magnet || r.magnet || '',
      link: r.Link || r.downloadUrl || r.link || '',
      date: r.PublishDate || r.publishDate || r.CreateDate || '',
      from: from
    };
    // Lampa's parser puts a hash of the *title* in r.hash, so it is never read as an infohash.
    t.hash = String(r.InfoHash || r.infoHash || r.Hash || Torrents.btih(t.magnet) || '').toLowerCase();
    if (!t.magnet && /^magnet:/i.test(t.link)) t.magnet = t.link;
    t.rel = Release.parse(t.title);
    return t;
  },

  // Bytes from a number or a string such as "1.46 GiB" / "700 MB" / "2,3 ГБ".
  bytes: function (v) {
    if (typeof v === 'number') return isNaN(v) ? 0 : v;
    var m = String(v || '').replace(',', '.').match(/([\d.]+)\s*([kmgtкмгт])?/i);
    if (!m) return 0;
    var n = parseFloat(m[1]);
    if (isNaN(n)) return 0;
    var unit = (m[2] || '').toLowerCase();
    var pow = { k: 1, к: 1, m: 2, м: 2, g: 3, г: 3, t: 4, т: 4 }[unit] || 0;
    return Math.round(n * Math.pow(1024, pow));
  },

  key: function (t) {
    return t.hash || t.magnet || t.title + '|' + t.size;
  },

  // Adds new torrents to list in place, skipping ones already there.
  merge: function (list, incoming) {
    var seen = {};
    list.forEach(function (t) {
      seen[Torrents.key(t)] = true;
    });
    incoming.forEach(function (t) {
      var k = Torrents.key(t);
      if (seen[k] || !(t.magnet || t.link)) return;
      seen[k] = true;
      list.push(t);
    });
    return list;
  },

  relevant: function (movie, t) {
    var name = Util.norm(t.title);
    var titles = Util.titles(movie).filter(function (x) {
      return Util.norm(x).length >= 2;
    });
    var hit = titles.some(function (x) {
      return name.indexOf(Util.norm(x)) >= 0;
    });
    if (!hit) return false;

    var year = Util.year(movie);
    var years = t.rel.years;
    if (!year || !years.length) return true;
    if (Util.isSeries(movie)) {
      // A series release may span many years: accept any year from the premiere on.
      return years.some(function (y) {
        return y >= year - 1;
      });
    }
    return years.some(function (y) {
      return Math.abs(y - year) <= 1;
    });
  },

  // Counts for the filter tiles, most common first.
  facets: function (list) {
    var voices = {};
    var qualities = {};
    var seasons = {};
    list.forEach(function (t) {
      t.rel.voices.forEach(function (v) {
        var k = Util.norm(v);
        if (!voices[k]) voices[k] = { key: k, label: v, count: 0 };
        voices[k].count++;
      });
      if (t.rel.quality) qualities[t.rel.quality] = (qualities[t.rel.quality] || 0) + 1;
      t.rel.seasons.forEach(function (s) {
        seasons[s] = (seasons[s] || 0) + 1;
      });
    });
    var order = ['4K', '1080p', '720p', 'SD'];
    return {
      voices: Object.keys(voices)
        .map(function (k) {
          return voices[k];
        })
        .sort(function (a, b) {
          return b.count - a.count || (a.label < b.label ? -1 : 1);
        }),
      qualities: order.filter(function (q) {
        return qualities[q];
      }),
      seasons: Object.keys(seasons)
        .map(Number)
        .sort(function (a, b) {
          return a - b;
        })
    };
  },

  // filter: {voice: key|'', quality: label|'', season: n|0}
  filter: function (list, filter) {
    return list
      .filter(function (t) {
        if (filter.quality && t.rel.quality !== filter.quality) return false;
        if (filter.season && t.rel.seasons.length && t.rel.seasons.indexOf(filter.season) < 0) return false;
        if (filter.voice) {
          var ok = t.rel.voices.some(function (v) {
            return Util.norm(v) === filter.voice;
          });
          if (!ok) return false;
        }
        return true;
      })
      .sort(function (a, b) {
        return b.seeders - a.seeders || b.size - a.size;
      });
  },

  size: function (bytes) {
    if (!bytes) return '';
    var units = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = 0;
    var n = bytes;
    while (n >= 1024 && i < units.length - 1) {
      n /= 1024;
      i++;
    }
    return (n >= 10 || i < 3 ? Math.round(n) : Math.round(n * 10) / 10) + ' ' + units[i];
  },

  seasonsLabel: function (seasons) {
    if (!seasons.length) return '';
    if (seasons.length === 1) return 'S' + seasons[0];
    var contiguous = seasons[seasons.length - 1] - seasons[0] === seasons.length - 1;
    return contiguous ? 'S' + seasons[0] + '–' + seasons[seasons.length - 1] : 'S' + seasons.join(',');
  }
};
