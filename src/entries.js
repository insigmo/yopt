// What sources return, in one shape. Pure: no DOM, no network, unit-tested.
//
// A source answers a search with a flat list of raw entries. One entry is one
// playable thing in one voice:
//
//   {
//     voice:     'LostFilm',          // dub / voice-over / audio track; '' = original
//     season:    1, episode: 2,       // series only
//     name:      'Pilot',             // episode title, optional
//     quality:   '1080p',             // label for the tile, optional
//     url:       'https://…/a.m3u8',  // a ready link, or
//     qualities: { '1080p': url, '720p': url },
//     subtitles: [{ label: 'Русские', url: 'https://…/ru.vtt' }],
//     headers:   { Referer: '…' },    // passed to the player where it supports them
//     resolve:   function (cb) {}     // or a link that is only made at play time:
//                                     //   cb(err, { url | qualities, subtitles, headers })
//   }
//
// The core groups entries by source + voice, then by season and episode.
var Entries = {
  // '4K' 2160, '1080p' 1080, 'FHD' 1080, '720' 720…; 0 when unknown.
  height: function (label) {
    var s = String(label || '').toLowerCase();
    if (/4k|uhd|2160/.test(s)) return 2160;
    if (/1440|2k/.test(s)) return 1440;
    if (/fhd|full ?hd/.test(s)) return 1080;
    var m = s.match(/(\d{3,4})\s*[pi]?/);
    if (m) return parseInt(m[1], 10);
    if (/\bhd\b/.test(s)) return 720;
    if (/\bsd\b/.test(s)) return 480;
    return 0;
  },

  label: function (label) {
    var h = Entries.height(label);
    if (h >= 2000) return '4K';
    if (h >= 1400) return '1440p';
    if (h) return h + 'p';
    return String(label || '');
  },

  // {'720p': a, '1080p': b} -> [{label:'1080p', url:b}, {label:'720p', url:a}]
  qualities: function (map) {
    var out = [];
    if (!map || typeof map !== 'object') return out;
    if (Object.prototype.toString.call(map) === '[object Array]') {
      map.forEach(function (q) {
        if (q && q.url) out.push({ label: Entries.label(q.label || q.quality), url: String(q.url) });
      });
    } else {
      for (var k in map) if (map.hasOwnProperty(k) && map[k]) out.push({ label: Entries.label(k), url: String(map[k]) });
    }
    out.sort(function (a, b) {
      return Entries.height(b.label) - Entries.height(a.label);
    });
    return out;
  },

  // The link to start with: the best one not above the preferred height.
  pick: function (list, preferred) {
    if (!list.length) return null;
    var want = Entries.height(preferred);
    if (want) {
      for (var i = 0; i < list.length; i++) if (Entries.height(list[i].label) <= want) return list[i];
    }
    return list[0];
  },

  voiceKey: function (voice) {
    return Util.norm(voice) || 'original';
  },

  // Raw entry from a source -> checked entry, or null when it cannot be played.
  normalize: function (source, raw, series) {
    if (!raw || typeof raw !== 'object') return null;
    var qs = Entries.qualities(raw.qualities);
    var hasLink = !!raw.url || qs.length > 0 || typeof raw.resolve === 'function';
    if (!hasLink) return null;

    var e = {
      source: source.id,
      sourceName: source.name || source.id,
      voice: String(raw.voice || '').replace(/\s+/g, ' ').trim(),
      name: raw.name ? String(raw.name) : '',
      url: raw.url ? String(raw.url) : '',
      qualities: qs,
      subtitles: Entries.subtitles(raw.subtitles),
      headers: raw.headers && typeof raw.headers === 'object' ? raw.headers : null,
      resolve: typeof raw.resolve === 'function' ? raw.resolve : null,
      quality: Entries.label(raw.quality || (qs[0] && qs[0].label) || ''),
      season: 0,
      episode: 0
    };
    if (series) {
      e.episode = parseInt(raw.episode, 10) || 0;
      e.season = parseInt(raw.season, 10) || 1;
      if (!e.episode) return null;
    }
    e.group = e.source + '|' + Entries.voiceKey(e.voice);
    return e;
  },

  subtitles: function (list) {
    if (!list || !list.length) return [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s && s.url) out.push({ label: String(s.label || s.lang || 'Sub ' + (i + 1)), url: String(s.url) });
    }
    return out;
  },

  // Voice groups for the top row: one tile per source + voice.
  groups: function (entries) {
    var map = {};
    var out = [];
    entries.forEach(function (e) {
      var g = map[e.group];
      if (!g) {
        g = map[e.group] = {
          key: e.group,
          source: e.source,
          sourceName: e.sourceName,
          voice: e.voice,
          height: 0,
          quality: '',
          count: 0,
          seasons: [],
          episodes: {}
        };
        out.push(g);
      }
      var h = Entries.height(e.quality);
      if (h > g.height) {
        g.height = h;
        g.quality = e.quality;
      } else if (!g.quality && e.quality) g.quality = e.quality;
      var ek = e.season + ':' + e.episode;
      if (!g.episodes[ek]) {
        g.episodes[ek] = true;
        g.count++;
      }
      if (e.season && g.seasons.indexOf(e.season) < 0) g.seasons.push(e.season);
    });
    out.forEach(function (g) {
      g.seasons.sort(function (a, b) {
        return a - b;
      });
      delete g.episodes;
    });
    // Most episodes first, then the best picture; ties keep arrival order.
    return out
      .map(function (g, i) {
        return { g: g, i: i };
      })
      .sort(function (a, b) {
        return b.g.count - a.g.count || b.g.height - a.g.height || a.i - b.i;
      })
      .map(function (x) {
        return x.g;
      });
  },

  // Episodes of one group and season, by number, one per number.
  episodes: function (entries, group, season) {
    var seen = {};
    return entries
      .filter(function (e) {
        if (e.group !== group || e.season !== season || seen[e.episode]) return false;
        seen[e.episode] = true;
        return true;
      })
      .sort(function (a, b) {
        return a.episode - b.episode;
      });
  },

  // Seasons in one group.
  seasons: function (entries, group) {
    var out = [];
    entries.forEach(function (e) {
      if (e.group === group && out.indexOf(e.season) < 0) out.push(e.season);
    });
    return out.sort(function (a, b) {
      return a - b;
    });
  },

  // Entries of one group for a movie (several versions of the same voice).
  versions: function (entries, group) {
    return entries.filter(function (e) {
      return e.group === group;
    });
  },

  // A resolved stream -> what Lampa's player takes.
  stream: function (entry, res, preferred) {
    res = res || {};
    var qs = Entries.qualities(res.qualities);
    if (!qs.length) qs = entry.qualities.slice();
    var url = res.url ? String(res.url) : '';
    var first = Entries.pick(qs, preferred);
    if (first) url = first.url;
    if (!url) url = entry.url;
    var quality = null;
    if (qs.length > 1) {
      quality = {};
      qs.forEach(function (q) {
        quality[q.label] = q.url;
      });
    }
    var subs = Entries.subtitles(res.subtitles);
    return {
      url: url,
      quality: quality,
      subtitles: subs.length ? subs : entry.subtitles,
      headers: res.headers || entry.headers || null
    };
  }
};
