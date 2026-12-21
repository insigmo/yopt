/* YOPT — Lampa plugin. Built file, edit src/ instead. */
(function () {
'use strict';

// ---- lang.js ----
// Interface strings. Lampa picks the language from its own settings.
var STRINGS = {
  yopt_watch: { ru: 'Смотреть · YOPT', uk: 'Дивитися · YOPT', en: 'Watch · YOPT' },
  yopt_title: { ru: 'Смотреть', uk: 'Дивитися', en: 'Watch' },
  yopt_continue: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' },
  yopt_voice: { ru: 'Озвучка', uk: 'Озвучення', en: 'Voice' },
  yopt_original: { ru: 'Оригинал', uk: 'Оригінал', en: 'Original' },
  yopt_season: { ru: 'Сезон', uk: 'Сезон', en: 'Season' },
  yopt_episodes: { ru: 'Серии', uk: 'Серії', en: 'Episodes' },
  yopt_eps: { ru: 'сер.', uk: 'сер.', en: 'ep.' },
  yopt_searching: { ru: 'Ищу в источниках…', uk: 'Шукаю в джерелах…', en: 'Searching the sources…' },
  yopt_nothing: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', en: 'Nothing found' },
  yopt_retry: { ru: 'Искать снова', uk: 'Шукати знову', en: 'Search again' },
  yopt_searched: { ru: 'Искал', uk: 'Шукав', en: 'Searched' },
  yopt_error: { ru: 'Ошибка', uk: 'Помилка', en: 'Error' },
  yopt_no_link: { ru: 'Источник не дал ссылку', uk: 'Джерело не дало посилання', en: 'The source gave no link' },
  yopt_no_sources: {
    ru: 'Нет включённых источников. Настройки → YOPT: укажите Jellyfin/Emby, свой резолвер или скрипт источника.',
    uk: 'Немає увімкнених джерел. Налаштування → YOPT: вкажіть Jellyfin/Emby, свій резолвер або скрипт джерела.',
    en: 'No source is on. Settings → YOPT: set Jellyfin/Emby, your resolver or a source script.'
  },
  yopt_timeout: { ru: 'Таймаут запросов', uk: 'Таймаут запитів', en: 'Request timeout' },
  yopt_scripts: { ru: 'Скрипты источников', uk: 'Скрипти джерел', en: 'Source scripts' },
  yopt_scripts_descr: {
    ru: 'Адреса .js-файлов с источниками, через запятую. Подключаются после перезапуска Lampa.',
    uk: 'Адреси .js-файлів із джерелами, через кому. Підключаються після перезапуску Lampa.',
    en: 'Addresses of .js source files, comma-separated. Loaded after Lampa restarts.'
  },
  yopt_source_on: { ru: 'Включён', uk: 'Увімкнено', en: 'On' },
  yopt_jf_descr: {
    ru: 'Ваша медиатека. Звуковые дорожки файла становятся озвучками.',
    uk: 'Ваша медіатека. Звукові доріжки файлу стають озвученнями.',
    en: 'Your media library. Audio tracks of a file become voices.'
  },
  yopt_jf_url: { ru: 'Адрес сервера', uk: 'Адреса сервера', en: 'Server URL' },
  yopt_jf_key: { ru: 'API-ключ', uk: 'API-ключ', en: 'API key' },
  yopt_jf_key_descr: {
    ru: 'Панель управления → API-ключи → +',
    uk: 'Панель керування → API-ключі → +',
    en: 'Dashboard → API Keys → +'
  },
  yopt_res_descr: {
    ru: 'Свой сервис, который отвечает списком озвучек и ссылок в JSON (например, server/ из репозитория).',
    uk: 'Власний сервіс, що відповідає списком озвучень і посилань у JSON (наприклад, server/ з репозиторію).',
    en: 'Your own service that answers with voices and links as JSON (for example server/ in the repo).'
  },
  yopt_res_url: { ru: 'Адрес', uk: 'Адреса', en: 'URL' },
  yopt_res_key: { ru: 'Ключ', uk: 'Ключ', en: 'Key' },
  yopt_res_key_descr: {
    ru: 'Если на сервере задан YOPT_KEY',
    uk: 'Якщо на сервері задано YOPT_KEY',
    en: 'When the server has YOPT_KEY set'
  }
};

var Lang = {
  init: function () {
    Lampa.Lang.add(STRINGS);
  },
  t: function (key) {
    return Lampa.Lang.translate(key);
  }
};

// ---- util.js ----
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

// ---- prefs.js ----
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

// ---- settings.js ----
// Settings → YOPT: common options, the list of source scripts, then one
// block per provider (an on/off switch plus the fields the provider asks for).
var Settings = {
  ready: false,
  added: {},

  timeout: function () {
    var v = parseInt(Lampa.Storage.get('yopt_timeout', '15000'), 10);
    return v > 0 ? v : 15000;
  },

  quality: function () {
    return String(Lampa.Storage.get('video_quality_default', '1080') || '1080');
  },

  key: function (p, field) {
    return 'yopt_' + p.id + '_' + field;
  },

  init: function () {
    if (!Lampa.SettingsApi) return;
    Lampa.SettingsApi.addComponent({ component: 'yopt', name: 'YOPT', icon: ICON });

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_scripts', type: 'input', values: '', placeholder: 'https://…/source.js', default: '' },
      field: { name: Lang.t('yopt_scripts'), description: Lang.t('yopt_scripts_descr') },
      onChange: function () {
        Providers.loadScripts();
      }
    });
    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: {
        name: 'yopt_timeout',
        type: 'select',
        values: { 8000: '8 s', 15000: '15 s', 30000: '30 s' },
        default: '15000'
      },
      field: { name: Lang.t('yopt_timeout') }
    });
    Settings.ready = true;
  },

  // Called for each provider as it registers, built in or loaded later.
  provider: function (p) {
    if (!Settings.ready || Settings.added[p.id]) return;
    Settings.added[p.id] = true;
    var text = function (s) {
      return s && STRINGS[s] ? Lang.t(s) : s || '';
    };

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: Settings.key(p, 'title'), type: 'title' },
      field: { name: p.name }
    });
    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: Settings.key(p, 'on'), type: 'trigger', default: true },
      field: { name: Lang.t('yopt_source_on'), description: text(p.description) }
    });
    (p.settings || []).forEach(function (f) {
      Lampa.SettingsApi.addParam({
        component: 'yopt',
        param: {
          name: Settings.key(p, f.key),
          type: f.values ? 'select' : 'input',
          values: f.values || '',
          placeholder: f.placeholder || '',
          default: f['default'] === undefined ? '' : f['default']
        },
        field: { name: text(f.name || f.key), description: text(f.descr) }
      });
    });
  }
};

// ---- entries.js ----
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

// ---- providers.js ----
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

// ---- jellyfin.js ----
// Built-in source: your own Jellyfin or Emby library. Each audio track of a
// file becomes a voice; several versions of one file (1080p, 4K) become the
// player's quality list.
//
// The default audio track plays the file as is. Another track goes through
// the server's HLS with the video copied, so only the audio is converted.
var Jellyfin = {
  id: 'jellyfin',
  name: 'Jellyfin / Emby',
  description: 'yopt_jf_descr',
  settings: [
    { key: 'url', name: 'yopt_jf_url', placeholder: 'http://192.168.1.10:8096' },
    { key: 'key', name: 'yopt_jf_key', descr: 'yopt_jf_key_descr' }
  ],

  enabled: function (cfg) {
    return !!(cfg.url && cfg.key);
  },

  base: function (cfg) {
    var b = String(cfg.url || '').replace(/\/+$/, '');
    return /^https?:\/\//.test(b) ? b : 'http://' + b;
  },

  search: function (ctx, cb) {
    var base = Jellyfin.base(ctx.cfg);
    var key = ctx.cfg.key;
    function api(path, q, next) {
      q.api_key = key;
      ctx.get(base + path + Util.qs(q), next);
    }

    Jellyfin.find(ctx, api, function (err, item) {
      if (err) return cb(err);
      if (!item) return cb(null, []);
      if (ctx.series) {
        api('/Shows/' + item.Id + '/Episodes', { Fields: 'MediaSources' }, function (err, data) {
          if (err) return cb(err);
          var out = [];
          ((data && data.Items) || []).forEach(function (ep) {
            if (ep.LocationType === 'Virtual' || !ep.IndexNumber) return;
            Jellyfin.entries(base, key, ep, ep.MediaSources || []).forEach(function (e) {
              e.season = ep.ParentIndexNumber || 1;
              e.episode = ep.IndexNumber;
              e.name = ep.Name || '';
              out.push(e);
            });
          });
          cb(null, out);
        });
      } else {
        api('/Items/' + item.Id + '/PlaybackInfo', {}, function (err, info) {
          if (err) return cb(err);
          cb(null, Jellyfin.entries(base, key, item, (info && info.MediaSources) || []));
        });
      }
    });
  },

  // The library item for this card: by TMDB/IMDb id, else by title and year.
  find: function (ctx, api, cb) {
    var type = ctx.series ? 'Series' : 'Movie';
    var queries = ctx.queries.slice(0, 2);
    var best = null;
    var i = 0;
    function next() {
      if (best || i >= queries.length) return cb(null, best);
      var q = queries[i++];
      api(
        '/Items',
        { Recursive: true, IncludeItemTypes: type, SearchTerm: q, Fields: 'ProviderIds,ProductionYear', Limit: 30 },
        function (err, data) {
          if (err) return cb(err);
          best = Jellyfin.match(ctx, (data && data.Items) || []);
          next();
        }
      );
    }
    next();
  },

  match: function (ctx, items) {
    var titles = ctx.titles.map(Util.norm);
    var byName = null;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var ids = it.ProviderIds || {};
      if (ctx.ids.tmdb && String(ids.Tmdb || ids.tmdb || '') === ctx.ids.tmdb) return it;
      if (ctx.ids.imdb && String(ids.Imdb || ids.imdb || '') === ctx.ids.imdb) return it;
      var nameOk = titles.indexOf(Util.norm(it.Name)) >= 0 || titles.indexOf(Util.norm(it.OriginalTitle)) >= 0;
      var yearOk = !ctx.year || !it.ProductionYear || Math.abs(it.ProductionYear - ctx.year) <= 1;
      if (nameOk && yearOk && !byName) byName = it;
    }
    return byName;
  },

  // One entry per audio language/title; versions of the file become qualities.
  entries: function (base, key, item, sources) {
    var byVoice = {};
    var order = [];
    sources.forEach(function (src) {
      var streams = src.MediaStreams || [];
      var video = null;
      var audios = [];
      streams.forEach(function (s) {
        if (s.Type === 'Video' && !video) video = s;
        if (s.Type === 'Audio') audios.push(s);
      });
      var q = video && video.Height ? Util.quality(video.Height) : '';
      var subs = Jellyfin.subtitles(base, key, item, src, streams);
      var def = src.DefaultAudioStreamIndex;
      if (def === undefined || def === null) def = audios.length ? audios[0].Index : -1;
      if (!audios.length) audios = [{ Index: -1 }];

      audios.forEach(function (a) {
        var voice = Jellyfin.voice(a);
        var k = Util.norm(voice) || 'original';
        var url =
          a.Index === def || a.Index < 0
            ? base + '/Videos/' + item.Id + '/stream' + Util.qs({ static: 'true', MediaSourceId: src.Id, api_key: key })
            : base +
              '/Videos/' +
              item.Id +
              '/master.m3u8' +
              Util.qs({
                MediaSourceId: src.Id,
                AudioStreamIndex: a.Index,
                VideoCodec: 'h264,hevc',
                AudioCodec: 'aac,ac3',
                AllowVideoStreamCopy: 'true',
                AllowAudioStreamCopy: 'true',
                DeviceId: 'yopt',
                PlaySessionId: item.Id + '_' + a.Index,
                api_key: key
              });
        var e = byVoice[k];
        if (!e) {
          // No quality label: the core takes the best of the qualities.
          e = byVoice[k] = { voice: voice, qualities: {}, subtitles: subs };
          order.push(k);
        }
        var label = q || 'Video';
        if (!e.qualities[label]) e.qualities[label] = url;
      });
    });
    return order.map(function (k) {
      return byVoice[k];
    });
  },

  // "Дубляж", "LostFilm" (the track title) when set, else the language.
  voice: function (a) {
    var t = a.Title || '';
    if (t && !/^(stereo|mono|surround|\d\.\d)/i.test(t)) return t;
    var lang = String(a.Language || '').toLowerCase();
    var names = { rus: 'Русский', ru: 'Русский', ukr: 'Українська', uk: 'Українська', eng: 'English', en: 'English', tur: 'Türkçe', tr: 'Türkçe' };
    return names[lang] || a.DisplayLanguage || a.Language || a.DisplayTitle || '';
  },

  subtitles: function (base, key, item, src, streams) {
    var out = [];
    streams.forEach(function (s) {
      if (s.Type !== 'Subtitle' || !s.IsTextSubtitleStream) return;
      out.push({
        label: s.Title || s.DisplayTitle || s.Language || 'Sub',
        url: base + '/Videos/' + item.Id + '/' + src.Id + '/Subtitles/' + s.Index + '/0/Stream.vtt?api_key=' + encodeURIComponent(key)
      });
    });
    return out;
  }
};

// ---- resolver.js ----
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

// ---- component.js ----
// The watch screen, built from tiles:
//   Continue   — one press plays where you stopped;
//   Voice      — one tile per source + voice, with its best quality and episode count;
//   Season     — series only, seasons the chosen voice has;
//   Episodes   — series only, a grid with Lampa's progress on each tile.
// For a movie, Enter on a voice tile plays it. Lampa's Navigator moves focus
// across tiles by geometry, so it works with a TV remote as is.
var CSS =
  '<style>' +
  '.yopt{padding:0 1.5em 3em}' +
  '.yopt-row__title{font-size:1.05em;opacity:.55;margin:1.3em 0 .5em .1em}' +
  '.yopt-tiles{display:flex;flex-wrap:wrap;margin:0 -.4em}' +
  '.yopt-tile{position:relative;overflow:hidden;margin:.4em;padding:.8em 1.2em;border-radius:.7em;' +
  'background:rgba(255,255,255,.08);min-width:6em;box-sizing:border-box}' +
  '.yopt-tile.active{background:rgba(255,255,255,.24)}' +
  '.yopt-tile.focus{background:#fff;color:#000}' +
  '.yopt-tile__name{font-size:1.2em;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.yopt-tile__sub{font-size:.85em;opacity:.75;margin-top:.3em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.yopt-tile__meta{font-size:.8em;opacity:.6;margin-top:.35em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.yopt-voice{width:17em}' +
  '.yopt-ep{width:12.5em;min-height:6.2em}' +
  '.yopt-ep .yopt-tile__name{font-size:2em;font-weight:700}' +
  '.yopt-watched{opacity:.5}.yopt-watched.focus{opacity:1}' +
  '.yopt-last:after{content:"";position:absolute;top:.6em;right:.6em;width:.6em;height:.6em;border-radius:50%;background:#e33}' +
  '.yopt-bar{position:absolute;left:0;bottom:0;height:.28em;background:#e33}' +
  '.yopt-play{min-width:16em}' +
  '.yopt-play .yopt-tile__name{font-size:1.4em}' +
  '.yopt-msg{padding:1.5em .2em;opacity:.7;font-size:1.2em;white-space:normal;line-height:1.4;max-width:40em}' +
  '</style>';

var MAX_EPISODES = 400;

function Component(object) {
  var self = this;
  var movie = object.movie || {};
  var series = Util.isSeries(movie);
  var prefKey = Prefs.key(movie);
  var pref = Prefs.get(prefKey) || {};

  var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
  var body = $('<div class="yopt"></div>');

  var entries = [];
  var searching = true;
  var group = pref.group || '';
  var season = pref.season || 0;
  var focusKey = null;
  var started = false;
  var shown = false;
  var destroyed = false;
  var redraw = false;
  var report = '';
  var message = '';
  var token = 0;

  scroll.body().append(body);

  // ---------- state ----------

  function remember(patch) {
    Prefs.set(prefKey, patch);
    pref = Prefs.get(prefKey) || {};
  }

  // The chosen voice group, or the best one when it is gone.
  function current(groups) {
    for (var i = 0; i < groups.length; i++) if (groups[i].key === group) return groups[i];
    return groups[0] || null;
  }

  function currentSeason(g) {
    var list = Entries.seasons(entries, g.key);
    if (list.indexOf(season) >= 0) return season;
    if (pref.group === g.key && list.indexOf(pref.season) >= 0) return pref.season;
    return list[0] || 1;
  }

  function views(list) {
    return list.map(function (e) {
      return Lampa.Timeline.view(Util.hash(movie, e.season, e.episode));
    });
  }

  // The remembered episode or movie version, when the sources still have it.
  function continuation() {
    if (!pref.group) return null;
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.group !== pref.group) continue;
      if (!series || (e.season === pref.season && e.episode === pref.episode)) return e;
    }
    return null;
  }

  // ---------- play ----------

  function element(e, s) {
    var el = {
      title: series
        ? 'S' + Util.pad(e.season) + 'E' + Util.pad(e.episode) + ' · ' + (e.name || movie.title || movie.name || '')
        : movie.title || movie.name || '',
      url: s.url,
      timeline: Lampa.Timeline.view(Util.hash(movie, e.season || 0, e.episode || 0))
    };
    if (s.quality) el.quality = s.quality;
    if (s.subtitles && s.subtitles.length) el.subtitles = s.subtitles;
    if (s.headers) el.headers = s.headers;
    return el;
  }

  // Lampa calls a function url when the playlist reaches that item, so other
  // episodes are resolved on the device only when they are about to play.
  function lazy(e) {
    if (!e.resolve) return element(e, Entries.stream(e, {}, Settings.quality()));
    var item = element(e, { url: '' });
    item.url = function (call) {
      Providers.resolve(e, function (err, res) {
        if (err) {
          Lampa.Noty.show(Lang.t('yopt_error') + ': ' + err.message);
          return;
        }
        var s = Entries.stream(e, res, Settings.quality());
        var full = element(e, s);
        for (var k in full) if (full.hasOwnProperty(k)) item[k] = full[k];
        call();
      });
    };
    return item;
  }

  function play(e, list) {
    var my = ++token;
    if (Lampa.Loading) Lampa.Loading.start(function () {
      token++;
      Lampa.Loading.stop();
    });
    Providers.resolve(e, function (err, res) {
      if (Lampa.Loading) Lampa.Loading.stop();
      if (destroyed || my !== token) return;
      if (err) return Lampa.Noty.show(Lang.t('yopt_error') + ': ' + err.message);
      var s = Entries.stream(e, res, Settings.quality());
      if (!s.url) return Lampa.Noty.show(Lang.t('yopt_no_link'));
      var first = element(e, s);
      var playlist = (list || [e]).map(function (x) {
        return x === e ? first : lazy(x);
      });
      remember({ group: e.group, voice: e.voice, source: e.source, season: e.season, episode: e.episode });
      redraw = true;
      Lampa.Player.play(first);
      Lampa.Player.playlist(playlist);
    });
  }

  function playEpisode(e) {
    play(e, Entries.episodes(entries, e.group, e.season));
  }

  function playMovie(g) {
    var versions = Entries.versions(entries, g.key);
    var e = versions[0];
    // Several plain versions of one voice: one entry, all qualities.
    if (!e.resolve && versions.length > 1) {
      var merged = {};
      for (var k in e) if (e.hasOwnProperty(k)) merged[k] = e[k];
      merged.qualities = e.qualities.slice();
      versions.slice(1).forEach(function (v) {
        v.qualities.forEach(function (q) {
          var has = merged.qualities.some(function (m) {
            return m.label === q.label;
          });
          if (!has) merged.qualities.push(q);
        });
      });
      merged.qualities.sort(function (a, b) {
        return Entries.height(b.label) - Entries.height(a.label);
      });
      e = merged;
    }
    play(e, null);
  }

  // ---------- view ----------

  function tile(key, cls, name, sub, meta, onEnter) {
    var el = $(
      '<div class="yopt-tile selector ' + cls + '"><div class="yopt-tile__name"></div>' +
        '<div class="yopt-tile__sub"></div><div class="yopt-tile__meta"></div></div>'
    );
    el.attr('data-key', key);
    el.find('.yopt-tile__name').text(name);
    if (sub) el.find('.yopt-tile__sub').text(sub);
    else el.find('.yopt-tile__sub').remove();
    if (meta) el.find('.yopt-tile__meta').text(meta);
    else el.find('.yopt-tile__meta').remove();
    el.on('hover:focus', function () {
      focusKey = key;
      scroll.update(el, true);
    });
    el.on('hover:enter', onEnter);
    return el;
  }

  function row(titleText) {
    var r = $('<div class="yopt-row"><div class="yopt-row__title"></div><div class="yopt-tiles"></div></div>');
    r.find('.yopt-row__title').text(titleText);
    body.append(r);
    return r.find('.yopt-tiles');
  }

  function msg(text) {
    body.append($('<div class="yopt-msg"></div>').text(text));
  }

  function progress(el, view) {
    if (view && view.percent > 0) el.append($('<div class="yopt-bar"></div>').css('width', view.percent + '%'));
    if (view && view.percent >= 90) el.addClass('yopt-watched');
  }

  function draw() {
    if (destroyed) return;
    body.empty();

    var cont = continuation();
    if (cont) {
      var label = series ? 'S' + Util.pad(cont.season) + 'E' + Util.pad(cont.episode) : Lang.t('yopt_continue');
      row(Lang.t('yopt_continue')).append(
        tile('continue', 'yopt-play', '▶ ' + label, Component.voiceName(cont.voice), cont.sourceName, function () {
          if (series) playEpisode(cont);
          else playMovie(current(Entries.groups(entries)));
        })
      );
    }

    if (message) {
      msg(message);
      return refocus();
    }

    var groups = Entries.groups(entries);
    var g = current(groups);

    if (groups.length) {
      var vRow = row(Lang.t('yopt_voice') + ' · ' + groups.length);
      groups.forEach(function (x) {
        var meta = [x.sourceName, x.quality, series ? x.count + ' ' + Lang.t('yopt_eps') : ''].filter(Boolean).join(' · ');
        var cls = 'yopt-voice' + (series && x === g ? ' active' : '');
        if (!series && pref.group === x.key) cls += ' yopt-last';
        vRow.append(
          tile('g:' + x.key, cls, Component.voiceName(x.voice), '', meta, function () {
            if (!series) return playMovie(x);
            group = x.key;
            season = 0;
            focusKey = null;
            draw();
          })
        );
      });
    }

    if (series && g) {
      var s = currentSeason(g);
      var seasons = Entries.seasons(entries, g.key);
      if (seasons.length > 1) {
        var sRow = row(Lang.t('yopt_season'));
        seasons.forEach(function (n) {
          sRow.append(
            tile('s:' + n, n === s ? 'active' : '', String(n), '', '', function () {
              season = n;
              focusKey = null;
              draw();
            })
          );
        });
      }
      var eps = Entries.episodes(entries, g.key, s).slice(0, MAX_EPISODES);
      var vs = views(eps);
      var eRow = row(Lang.t('yopt_episodes') + ' · ' + eps.length);
      eps.forEach(function (e, i) {
        var cls = 'yopt-ep';
        if (pref.group === e.group && pref.season === e.season && pref.episode === e.episode) cls += ' yopt-last';
        var el = tile('ep:' + e.episode, cls, Util.pad(e.episode), e.name, e.quality, function () {
          playEpisode(e);
        });
        progress(el, vs[i]);
        eRow.append(el);
      });
      if (!focusKey) {
        var pick = Component.pickEpisode(eps, pref.group === g.key ? pref : {}, vs);
        if (pick >= 0 && !cont) focusKey = 'ep:' + eps[pick].episode;
      }
    }

    if (searching) msg(Lang.t('yopt_searching'));
    else if (!groups.length) {
      msg(Lang.t('yopt_nothing') + (report ? '. ' + report : ''));
      row('').append(
        tile('retry', '', Lang.t('yopt_retry'), '', '', function () {
          search();
        })
      );
    }
    refocus();
  }

  function target() {
    var el = focusKey ? body.find('[data-key="' + focusKey + '"]') : [];
    if (!el.length) el = body.find('[data-key="continue"]');
    if (!el.length) el = body.find('.yopt-voice.active, .yopt-voice.yopt-last');
    if (!el.length) el = body.find('.yopt-ep, .yopt-voice');
    if (!el.length) el = body.find('.selector');
    return el.length ? el[0] : false;
  }

  function refocus() {
    if (!started) return;
    var enabled = Lampa.Controller.enabled && Lampa.Controller.enabled();
    if (enabled && enabled.name && enabled.name !== 'content') return;
    Lampa.Controller.collectionSet(scroll.render());
    Lampa.Controller.collectionFocus(target(), scroll.render());
  }

  function show() {
    if (shown || destroyed) return;
    shown = true;
    self.activity.loader(false);
    self.activity.toggle();
  }

  function search() {
    searching = true;
    report = '';
    entries = [];
    message = '';
    Providers.abort();
    var list = Providers.searchAll(
      movie,
      function (p, found) {
        if (destroyed) return;
        entries = entries.concat(found);
        draw();
        if (entries.length) show();
      },
      function (results, providers) {
        if (destroyed) return;
        searching = false;
        report = Component.report(results, providers);
        draw();
        show();
      }
    );
    if (!list.length) {
      searching = false;
      message = Lang.t('yopt_no_sources');
    }
    draw();
    if (!list.length) show();
  }

  // ---------- Lampa component interface ----------

  this.create = function () {
    this.activity.loader(true);
    if (!$('style[data-yopt]').length) $('body').append($(CSS).attr('data-yopt', '1'));
    search();
    return this.render();
  };

  this.start = function () {
    started = true;
    Lampa.Controller.add('content', {
      toggle: function () {
        if (redraw) {
          redraw = false;
          pref = Prefs.get(prefKey) || {};
          group = pref.group || group;
          season = pref.season || season;
          focusKey = series && pref.episode ? 'ep:' + pref.episode : focusKey;
          started = false;
          draw();
          started = true;
        }
        Lampa.Controller.collectionSet(scroll.render());
        Lampa.Controller.collectionFocus(target(), scroll.render());
      },
      up: function () {
        if (Navigator.canmove('up')) Navigator.move('up');
        else Lampa.Controller.toggle('head');
      },
      down: function () {
        Navigator.move('down');
      },
      left: function () {
        if (Navigator.canmove('left')) Navigator.move('left');
        else Lampa.Controller.toggle('menu');
      },
      right: function () {
        Navigator.move('right');
      },
      back: this.back
    });
    Lampa.Controller.toggle('content');
  };

  this.render = function () {
    return scroll.render();
  };

  this.back = function () {
    Lampa.Activity.backward();
  };

  this.pause = function () {};
  this.stop = function () {};

  this.destroy = function () {
    destroyed = true;
    token++;
    Providers.abort();
    scroll.destroy();
    body.remove();
  };
}

Component.voiceName = function (voice) {
  return voice || Lang.t('yopt_original');
};

// "Searched: Jellyfin (12), Resolver: HTTP 0" — shown when nothing was found.
Component.report = function (results, providers) {
  var byIndex = {};
  results.forEach(function (r) {
    byIndex[r.index] = r;
  });
  var parts = providers.map(function (p, i) {
    var r = byIndex[i];
    if (!r) return p.name + ': timeout';
    if (r.error) return p.name + ': ' + (r.error.message || r.error);
    return p.name + ' (' + ((r.value && r.value.length) || 0) + ')';
  });
  return parts.length ? Lang.t('yopt_searched') + ': ' + parts.join(', ') : '';
};

// The episode to focus: the last one watched, or the next one if it was
// watched to the end; else the first not finished.
Component.pickEpisode = function (episodes, pref, views) {
  if (!episodes.length) return -1;
  for (var i = 0; i < episodes.length; i++) {
    var e = episodes[i];
    if (pref && pref.episode === e.episode && pref.season === e.season) {
      var done = views[i] && views[i].percent >= 90;
      return done && i + 1 < episodes.length ? i + 1 : i;
    }
  }
  for (var j = 0; j < episodes.length; j++) if (!(views[j] && views[j].percent >= 90)) return j;
  return 0;
};

// ---- main.js ----
var VERSION = '1.0.0';

var ICON =
  '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="24" height="24">' +
  '<rect x="2" y="4" width="20" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/>' +
  '<path d="M10 8.5v5l4.5-2.5z" fill="currentColor"/>' +
  '<path d="M8 21h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function addButton(e) {
  var movie = e.data && e.data.movie;
  if (!movie || !e.object || !e.object.activity) return;
  var render = e.object.activity.render();
  if (render.find('.yopt--button').length) return;

  var btn = $('<div class="full-start__button selector yopt--button">' + ICON + '<span></span></div>');
  btn.find('span').text(Lang.t('yopt_watch'));
  btn.on('hover:enter', function () {
    Lampa.Activity.push({
      url: '',
      title: Lang.t('yopt_title') + ' · ' + (movie.title || movie.name || ''),
      component: 'yopt',
      movie: movie,
      page: 1
    });
  });

  var anchor = render.find('.view--torrent, .view--online');
  if (anchor.length) anchor.first().before(btn);
  else render.find('.full-start-new__buttons, .full-start__buttons').first().prepend(btn);
}

function start() {
  if (window.yopt_started) return;
  window.yopt_started = true;

  Lang.init();
  Settings.init();
  Providers.register(Jellyfin);
  Providers.register(Resolver);
  Providers.drain();
  Providers.loadScripts();
  Lampa.Component.add('yopt', Component);
  Lampa.Manifest.plugins = {
    type: 'video',
    version: VERSION,
    name: 'YOPT',
    description: 'Voice, season and episode as tiles, from sources you plug in',
    component: 'yopt'
  };
  Lampa.Listener.follow('full', function (e) {
    if (e.type === 'complite') addButton(e);
  });
}

window.YOPT = {
  version: VERSION,
  start: start,
  // For source scripts: YOPT.register(provider). Contract: src/providers.js.
  register: function (p) {
    return Providers.register(p);
  },
  Providers: Providers,
  Entries: Entries,
  Util: Util,
  Prefs: Prefs,
  Component: Component
};

if (window.Lampa) {
  if (window.appready) start();
  else
    Lampa.Listener.follow('app', function (e) {
      if (e.type === 'ready') start();
    });
}

})();
