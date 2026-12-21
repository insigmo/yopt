/* YOPT — Lampa plugin. Built file, edit src/ instead. */
(function () {
'use strict';

// ---- lang.js ----
// Interface strings. Lampa picks the language from its own settings.
var STRINGS = {
  yopt_watch: { ru: 'Смотреть', uk: 'Дивитися', en: 'Watch' },
  yopt_title: { ru: 'Онлайн', uk: 'Онлайн', en: 'Online' },
  yopt_source: { ru: 'Источник', uk: 'Джерело', en: 'Source' },
  yopt_voice: { ru: 'Озвучка', uk: 'Озвучення', en: 'Voice' },
  yopt_season: { ru: 'Сезон', uk: 'Сезон', en: 'Season' },
  yopt_episodes: { ru: 'Серии', uk: 'Серії', en: 'Episodes' },
  yopt_episode: { ru: 'Серия', uk: 'Серія', en: 'Episode' },
  yopt_play: { ru: 'Смотреть', uk: 'Дивитися', en: 'Play' },
  yopt_continue: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' },
  yopt_searching: { ru: 'Ищу в источниках…', uk: 'Шукаю в джерелах…', en: 'Searching sources…' },
  yopt_nothing: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', en: 'Nothing found' },
  yopt_no_sources: {
    ru: 'Нет включённых источников. Настройки → YOPT',
    uk: 'Немає увімкнених джерел. Налаштування → YOPT',
    en: 'No sources enabled. Settings → YOPT'
  },
  yopt_error: { ru: 'Ошибка источника', uk: 'Помилка джерела', en: 'Source error' },
  yopt_loading: { ru: 'Загрузка…', uk: 'Завантаження…', en: 'Loading…' },
  yopt_timeout: { ru: 'Таймаут запросов', uk: 'Таймаут запитів', en: 'Request timeout' },
  yopt_jf_url: { ru: 'Jellyfin: адрес сервера', uk: 'Jellyfin: адреса сервера', en: 'Jellyfin: server URL' },
  yopt_jf_url_descr: {
    ru: 'Например https://jf.example.com. Нужен открытый CORS для браузера, Tizen и webOS',
    uk: 'Наприклад https://jf.example.com. Потрібен відкритий CORS для браузера, Tizen і webOS',
    en: 'E.g. https://jf.example.com. Browser, Tizen and webOS need CORS enabled'
  },
  yopt_jf_token: { ru: 'Jellyfin: токен', uk: 'Jellyfin: токен', en: 'Jellyfin: token' },
  yopt_jf_token_descr: {
    ru: 'Токен отдельного пользователя без прав администратора',
    uk: 'Токен окремого користувача без прав адміністратора',
    en: 'Token of a dedicated non-admin user'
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

  norm: function (s) {
    return String(s || '')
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
var Settings = {
  timeout: function () {
    var v = parseInt(Lampa.Storage.get('yopt_timeout', '8000'), 10);
    return v > 0 ? v : 8000;
  },

  init: function () {
    if (!Lampa.SettingsApi) return;

    Lampa.SettingsApi.addComponent({ component: 'yopt', name: 'YOPT', icon: ICON });

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_jf_url', type: 'input', values: '', placeholder: 'https://', default: '' },
      field: { name: Lang.t('yopt_jf_url'), description: Lang.t('yopt_jf_url_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_jf_token', type: 'input', values: '', placeholder: '', default: '' },
      field: { name: Lang.t('yopt_jf_token'), description: Lang.t('yopt_jf_token_descr') }
    });

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: {
        name: 'yopt_timeout',
        type: 'select',
        values: { 4000: '4 s', 8000: '8 s', 15000: '15 s' },
        default: '8000'
      },
      field: { name: Lang.t('yopt_timeout') }
    });
  }
};

// ---- sources.js ----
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

// ---- jellyfin.js ----
// Jellyfin adapter. Plays files as they are (static stream), so the Jellyfin
// server never transcodes and the video goes straight to the player.
// All dubs live inside the file as audio tracks: the player switches them,
// so this adapter reports no separate voices.
function Jellyfin() {
  var net = new Lampa.Reguest();
  var users = {};

  this.id = 'jellyfin';
  this.name = 'Jellyfin';

  function base() {
    return String(Lampa.Storage.get('yopt_jf_url', '') || '')
      .replace(/^\s+|\s+$/g, '')
      .replace(/\/+$/, '');
  }

  function token() {
    return String(Lampa.Storage.get('yopt_jf_token', '') || '').replace(/^\s+|\s+$/g, '');
  }

  function get(path, query, cb) {
    net.timeout(Settings.timeout());
    net.silent(
      base() + path + Util.qs(query),
      function (json) {
        if (typeof json === 'string') {
          try {
            json = JSON.parse(json);
          } catch (e) {
            return cb(new Error('Jellyfin: bad JSON'));
          }
        }
        cb(null, json || {});
      },
      function (xhr) {
        cb(new Error('Jellyfin: HTTP ' + ((xhr && xhr.status) || 0)));
      },
      false,
      { dataType: 'json', headers: { 'X-Emby-Token': token() } }
    );
  }

  function user(cb) {
    var t = token();
    if (users[t]) return cb(null, users[t]);
    get('/Users/Me', {}, function (err, json) {
      if (err) return cb(err);
      if (!json.Id) return cb(new Error('Jellyfin: token has no user'));
      users[t] = json.Id;
      cb(null, json.Id);
    });
  }

  function toItem(it) {
    return { id: it.Id, title: it.Name, year: it.ProductionYear || 0, series: it.Type === 'Series' };
  }

  this.enabled = function () {
    return !!(base() && token());
  };

  this.search = function (movie, cb) {
    var series = Util.isSeries(movie);
    var titles = Util.titles(movie);
    var type = series ? 'Series' : 'Movie';

    user(function (err, uid) {
      if (err) return cb(err);

      // Exact match by TMDB id first; servers that ignore the filter just
      // return unrelated items, which Jellyfin.pick throws away.
      get(
        '/Items',
        {
          userId: uid,
          Recursive: true,
          IncludeItemTypes: type,
          AnyProviderIdEquals: 'Tmdb.' + movie.id,
          Fields: 'ProviderIds',
          Limit: 10
        },
        function (err, json) {
          var exact = err ? [] : Jellyfin.pick((json && json.Items) || [], movie, true);
          if (exact.length) return cb(null, exact.map(toItem));
          byTitle(0);
        }
      );

      function byTitle(i) {
        if (i >= titles.length) return cb(null, []);
        get(
          '/Items',
          {
            userId: uid,
            Recursive: true,
            IncludeItemTypes: type,
            searchTerm: titles[i],
            Fields: 'ProviderIds',
            Limit: 20
          },
          function (err, json) {
            if (err) return cb(err);
            var found = Jellyfin.pick(json.Items || [], movie, false);
            if (found.length) cb(null, found.map(toItem));
            else byTitle(i + 1);
          }
        );
      }
    });
  };

  this.info = function (item, cb) {
    if (!item.series) return cb(null, { voices: [], seasons: [] });
    user(function (err, uid) {
      if (err) return cb(err);
      get('/Shows/' + item.id + '/Seasons', { userId: uid }, function (err, json) {
        if (err) return cb(err);
        var seasons = (json.Items || [])
          .map(function (s) {
            return { id: s.Id, number: s.IndexNumber || 0, title: s.Name };
          })
          .sort(function (a, b) {
            return a.number - b.number;
          });
        cb(null, { voices: [], seasons: seasons });
      });
    });
  };

  this.episodes = function (item, season, voice, cb) {
    user(function (err, uid) {
      if (err) return cb(err);
      get(
        '/Shows/' + item.id + '/Episodes',
        { userId: uid, seasonId: season.id, Fields: 'MediaSources' },
        function (err, json) {
          if (err) return cb(err);
          cb(
            null,
            (json.Items || []).map(function (e) {
              return {
                id: e.Id,
                season: e.ParentIndexNumber || season.number,
                episode: e.IndexNumber || 0,
                title: e.Name,
                media: e.MediaSources || null
              };
            })
          );
        }
      );
    });
  };

  this.stream = function (item, ref, voice, cb) {
    var id = ref ? ref.id : item.id;
    if (ref && ref.media) return cb(null, Jellyfin.streamInfo(base(), token(), id, ref.media));
    user(function (err, uid) {
      if (err) return cb(err);
      get('/Items', { userId: uid, ids: id, Fields: 'MediaSources' }, function (err, json) {
        if (err) return cb(err);
        var it = (json.Items || [])[0] || {};
        cb(null, Jellyfin.streamInfo(base(), token(), id, it.MediaSources || []));
      });
    });
  };

  this.abort = function () {
    net.clear();
  };
}

// Keeps library items that are this title. strict: TMDB id only.
Jellyfin.pick = function (items, movie, strict) {
  var tmdb = String(movie.id);
  var byId = items.filter(function (it) {
    var p = it.ProviderIds || {};
    return String(p.Tmdb || p.tmdb || '') === tmdb;
  });
  if (byId.length || strict) return byId;

  var names = {};
  Util.titles(movie).forEach(function (t) {
    names[Util.norm(t)] = true;
  });
  var year = Util.year(movie);
  return items.filter(function (it) {
    if (!names[Util.norm(it.Name)] && !names[Util.norm(it.OriginalTitle)]) return false;
    if (!year || !it.ProductionYear) return true;
    return Math.abs(it.ProductionYear - year) <= 1;
  });
};

// Direct-play links. The token goes in the query because the player cannot
// send headers; both spellings are sent since Jellyfin renamed the parameter.
Jellyfin.streamInfo = function (base, token, itemId, mediaSources) {
  var auth = 'api_key=' + encodeURIComponent(token) + '&ApiKey=' + encodeURIComponent(token);

  function link(ms) {
    var ext = ms && ms.Container ? '.' + String(ms.Container).split(',')[0] : '';
    var q = 'static=true' + (ms && ms.Id ? '&mediaSourceId=' + encodeURIComponent(ms.Id) : '');
    return base + '/Videos/' + itemId + '/stream' + ext + '?' + q + '&' + auth;
  }

  function height(ms) {
    var streams = ms.MediaStreams || [];
    for (var i = 0; i < streams.length; i++) {
      if (streams[i].Type === 'Video') return streams[i].Height || 0;
    }
    return 0;
  }

  if (!mediaSources || !mediaSources.length) {
    return { url: link(null), quality: {}, subtitles: [] };
  }

  var sorted = mediaSources.slice().sort(function (a, b) {
    return height(b) - height(a);
  });
  var quality = {};
  sorted.forEach(function (ms) {
    var label = Util.quality(height(ms));
    if (!quality[label]) quality[label] = link(ms);
  });

  // External text subtitles only: embedded tracks are read by the player
  // itself, and extracting them would make the server run ffmpeg.
  var first = sorted[0];
  var subtitles = (first.MediaStreams || [])
    .filter(function (s) {
      return s.Type === 'Subtitle' && s.IsExternal && s.IsTextSubtitleStream;
    })
    .map(function (s) {
      return {
        label: s.DisplayTitle || s.Title || s.Language || 'Sub ' + s.Index,
        url:
          base + '/Videos/' + itemId + '/' + encodeURIComponent(first.Id) +
          '/Subtitles/' + s.Index + '/0/Stream.vtt?' + auth
      };
    });

  return { url: link(first), quality: Object.keys(quality).length > 1 ? quality : {}, subtitles: subtitles };
};

// ---- component.js ----
// The "Online" screen: tiles, not lists. Rows of source, voice and season
// tiles, then a grid of episode tiles (or one Play tile for a movie).
// Lampa's Navigator moves focus across tiles by geometry, so the grid works
// with a TV remote out of the box.
var CSS =
  '<style>' +
  '.yopt{padding:0 1.5em 3em}' +
  '.yopt-row__title{font-size:1.05em;opacity:.55;margin:1.3em 0 .5em .1em}' +
  '.yopt-tiles{display:flex;flex-wrap:wrap;margin:0 -.4em}' +
  '.yopt-tile{position:relative;overflow:hidden;margin:.4em;padding:.8em 1.2em;border-radius:.7em;' +
  'background:rgba(255,255,255,.08);min-width:7em;box-sizing:border-box}' +
  '.yopt-tile.active{background:rgba(255,255,255,.24)}' +
  '.yopt-tile.focus{background:#fff;color:#000}' +
  '.yopt-tile__name{font-size:1.2em;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.yopt-tile__sub{font-size:.85em;opacity:.7;margin-top:.3em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.yopt-ep{width:12.5em;min-height:6.5em}' +
  '.yopt-ep .yopt-tile__name{font-size:2em;font-weight:700}' +
  '.yopt-ep.watched{opacity:.5}.yopt-ep.watched.focus{opacity:1}' +
  '.yopt-ep.last:after{content:"";position:absolute;top:.6em;right:.6em;width:.6em;height:.6em;border-radius:50%;background:#e33}' +
  '.yopt-bar{position:absolute;left:0;bottom:0;height:.28em;background:#e33}' +
  '.yopt-play{min-width:16em;text-align:center}' +
  '.yopt-play .yopt-tile__name{font-size:1.5em}' +
  '.yopt-msg{padding:2em .2em;opacity:.7;font-size:1.2em}' +
  '</style>';

function Component(object) {
  var self = this;
  var movie = object.movie || {};
  var series = Util.isSeries(movie);
  var prefKey = Prefs.key(movie);
  var pref = Prefs.get(prefKey) || {};

  var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
  var body = $('<div class="yopt"></div>');

  var matches = []; // [{adapter, item}]
  var state = { match: -1, voice: null, season: -1 };
  var info = null; // {voices, seasons} of the selected match
  var episodes = null;
  var message = Lang.t('yopt_searching');
  var focusKey = null;
  var started = false;
  var shown = false;
  var destroyed = false;
  var redraw = false;
  var token = 0; // bumps on every selection, drops stale answers

  scroll.body().append(body);

  // ---------- data ----------

  function selectMatch(index) {
    state.match = index;
    state.voice = null;
    state.season = -1;
    info = null;
    episodes = null;
    message = Lang.t('yopt_loading');
    draw();
    var m = matches[index];
    var my = ++token;
    m.adapter.info(m.item, function (err, data) {
      if (destroyed || my !== token) return;
      if (err) return fail(err);
      info = data || { voices: [], seasons: [] };
      var voices = info.voices || [];
      state.voice = Component.pickVoice(voices, pref.voice);
      if (series) {
        state.season = Component.pickSeason(info.seasons || [], pref.season);
        if (state.season < 0) {
          message = Lang.t('yopt_nothing');
          return draw();
        }
        loadEpisodes();
      } else {
        message = '';
        focusKey = focusKey || 'play';
        draw();
        show();
      }
    });
  }

  function loadEpisodes() {
    var m = matches[state.match];
    var season = info.seasons[state.season];
    episodes = null;
    message = Lang.t('yopt_loading');
    draw();
    var my = ++token;
    m.adapter.episodes(m.item, season, state.voice, function (err, list) {
      if (destroyed || my !== token) return;
      if (err) return fail(err);
      episodes = list || [];
      message = episodes.length ? '' : Lang.t('yopt_nothing');
      if (!focusKey || focusKey.indexOf('ep:') !== 0) {
        var views = episodes.map(function (e) {
          return Lampa.Timeline.view(Util.hash(movie, e.season, e.episode));
        });
        var i = Component.pickEpisode(episodes, pref, views);
        if (i >= 0) focusKey = 'ep:' + i;
      }
      draw();
      show();
    });
  }

  function fail(err) {
    message = Lang.t('yopt_error') + ': ' + ((err && err.message) || err);
    draw();
    show();
  }

  function remember(extra) {
    var m = matches[state.match];
    var patch = {
      source: m.adapter.id,
      item: m.item.id,
      voice: state.voice,
      season: info && info.seasons[state.season] ? info.seasons[state.season].number : null
    };
    for (var k in extra) if (extra.hasOwnProperty(k)) patch[k] = extra[k];
    Prefs.set(prefKey, patch);
    pref = Prefs.get(prefKey) || {};
  }

  // ---------- play ----------

  function title() {
    return movie.title || movie.name || '';
  }

  function playMovie() {
    var m = matches[state.match];
    self.activity.loader(true);
    m.adapter.stream(m.item, null, state.voice, function (err, s) {
      self.activity.loader(false);
      if (destroyed) return;
      if (err || !s || !s.url) return Lampa.Noty.show(Lang.t('yopt_error'));
      var element = {
        title: title(),
        url: s.url,
        quality: s.quality,
        subtitles: s.subtitles,
        timeline: Lampa.Timeline.view(Util.hash(movie))
      };
      remember({});
      redraw = true;
      Lampa.Player.play(element);
      Lampa.Player.playlist([element]);
    });
  }

  function playEpisode(index) {
    var m = matches[state.match];
    var list = episodes.slice();
    self.activity.loader(true);
    Util.parallel(
      list.map(function (e) {
        return function (cb) {
          m.adapter.stream(m.item, e, state.voice, cb);
        };
      }),
      Settings.timeout(),
      null,
      function (results) {
        self.activity.loader(false);
        if (destroyed) return;
        var playlist = Component.playlist(movie, list, results);
        var first = null;
        for (var i = 0; i < playlist.length; i++) if (playlist[i].index === index) first = playlist[i];
        if (!first) return Lampa.Noty.show(Lang.t('yopt_error'));
        remember({ episode: list[index].episode });
        redraw = true;
        Lampa.Player.play(first);
        Lampa.Player.playlist(playlist);
      }
    );
  }

  // ---------- view ----------

  function tile(key, cls, name, sub, onEnter) {
    var el = $(
      '<div class="yopt-tile selector ' + cls + '"><div class="yopt-tile__name"></div><div class="yopt-tile__sub"></div></div>'
    );
    el.attr('data-key', key);
    el.find('.yopt-tile__name').text(name);
    if (sub) el.find('.yopt-tile__sub').text(sub);
    else el.find('.yopt-tile__sub').remove();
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

  function draw() {
    if (destroyed) return;
    body.empty();

    if (matches.length) {
      var srcRow = row(Lang.t('yopt_source'));
      matches.forEach(function (m, i) {
        var sub = m.item.title + (m.item.year ? ' (' + m.item.year + ')' : '');
        srcRow.append(
          tile('src:' + i, i === state.match ? 'active' : '', m.adapter.name, sub, function () {
            if (state.match !== i) selectMatch(i);
          })
        );
      });
    }

    var voices = (info && info.voices) || [];
    if (voices.length > 1) {
      var vRow = row(Lang.t('yopt_voice'));
      voices.forEach(function (v) {
        vRow.append(
          tile('voice:' + v.id, v.id === state.voice ? 'active' : '', v.title, '', function () {
            if (state.voice === v.id) return;
            state.voice = v.id;
            remember({});
            if (series) loadEpisodes();
            else draw();
          })
        );
      });
    }

    var seasons = (info && info.seasons) || [];
    if (series && seasons.length) {
      var sRow = row(Lang.t('yopt_season'));
      seasons.forEach(function (s, i) {
        sRow.append(
          tile('season:' + i, i === state.season ? 'active' : '', String(s.number), s.title, function () {
            if (state.season === i) return;
            state.season = i;
            focusKey = null;
            remember({});
            loadEpisodes();
          })
        );
      });
    }

    if (message) {
      body.append($('<div class="yopt-msg"></div>').text(message));
    } else if (series && episodes) {
      var eRow = row(Lang.t('yopt_episodes'));
      episodes.forEach(function (e, i) {
        var view = Lampa.Timeline.view(Util.hash(movie, e.season, e.episode));
        var cls = 'yopt-ep';
        if (view && view.percent >= 90) cls += ' watched';
        if (pref.episode === e.episode && pref.season === e.season) cls += ' last';
        var el = tile('ep:' + i, cls, Util.pad(e.episode), e.title || Lang.t('yopt_episode'), function () {
          playEpisode(i);
        });
        if (view && view.percent > 0) el.append($('<div class="yopt-bar"></div>').css('width', view.percent + '%'));
        eRow.append(el);
      });
    } else if (!series && state.match >= 0) {
      var mview = Lampa.Timeline.view(Util.hash(movie));
      var label = mview && mview.percent > 0 && mview.percent < 90 ? Lang.t('yopt_continue') : Lang.t('yopt_play');
      var pRow = row(title());
      var play = tile('play', 'yopt-play', '▶ ' + label, matches[state.match].adapter.name, playMovie);
      if (mview && mview.percent > 0) play.append($('<div class="yopt-bar"></div>').css('width', mview.percent + '%'));
      pRow.append(play);
    }

    refocus();
  }

  function target() {
    var el = focusKey ? body.find('[data-key="' + focusKey + '"]') : [];
    if (!el.length) el = body.find('.yopt-tile.active');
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

  // ---------- Lampa component interface ----------

  this.create = function () {
    this.activity.loader(true);
    $('body').find('style[data-yopt]').length || $('body').append($(CSS).attr('data-yopt', '1'));

    if (!Sources.active().length) {
      message = Lang.t('yopt_no_sources');
      draw();
      setTimeout(show, 0);
      return this.render();
    }

    Sources.searchAll(
      movie,
      function (adapter, items) {
        if (destroyed) return;
        items.forEach(function (it) {
          matches.push({ adapter: adapter, item: it });
        });
        if (state.match < 0) {
          var i = Component.pickMatch(matches, pref);
          // Wait for the remembered source if it has not answered yet.
          if (i >= 0) selectMatch(i);
          else draw();
        } else {
          draw();
        }
      },
      function () {
        if (destroyed) return;
        if (!matches.length) {
          message = Lang.t('yopt_nothing');
          draw();
          show();
        } else if (state.match < 0) {
          selectMatch(0);
        }
      }
    );
    return this.render();
  };

  this.start = function () {
    started = true;
    Lampa.Controller.add('content', {
      toggle: function () {
        if (redraw) {
          redraw = false;
          pref = Prefs.get(prefKey) || {};
          var keep = started;
          started = false;
          draw();
          started = keep;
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
    Sources.abort();
    scroll.destroy();
    body.remove();
  };
}

// ---------- pure choices, unit-tested ----------

// Remembered source and item first, then the first one found.
// Returns -1 while the remembered source may still answer.
Component.pickMatch = function (matches, pref) {
  if (!matches.length) return -1;
  if (!pref || !pref.source) return 0;
  for (var i = 0; i < matches.length; i++) {
    if (matches[i].adapter.id === pref.source && matches[i].item.id === pref.item) return i;
  }
  return -1;
};

Component.pickVoice = function (voices, remembered) {
  if (!voices || !voices.length) return null;
  for (var i = 0; i < voices.length; i++) if (voices[i].id === remembered) return remembered;
  return voices[0].id;
};

Component.pickSeason = function (seasons, remembered) {
  if (!seasons.length) return -1;
  for (var i = 0; i < seasons.length; i++) if (seasons[i].number === remembered) return i;
  // Skip "Specials" (season 0) when there is a real season.
  for (var j = 0; j < seasons.length; j++) if (seasons[j].number > 0) return j;
  return 0;
};

// The episode to put focus on: the last one watched, or the next one if it
// was watched to the end; else the first not finished.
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

// Builds the player playlist; episodes whose link failed are left out.
Component.playlist = function (movie, episodes, results) {
  var byIndex = {};
  results.forEach(function (r) {
    if (!r.error && r.value && r.value.url) byIndex[r.index] = r.value;
  });
  var list = [];
  episodes.forEach(function (e, i) {
    var s = byIndex[i];
    if (!s) return;
    list.push({
      index: i,
      title: 'S' + Util.pad(e.season) + 'E' + Util.pad(e.episode) + (e.title ? ' · ' + e.title : ''),
      url: s.url,
      quality: s.quality,
      subtitles: s.subtitles,
      timeline: Lampa.Timeline.view(Util.hash(movie, e.season, e.episode))
    });
  });
  return list;
};

// ---- main.js ----
var VERSION = '0.1.0';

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

  var anchor = render.find('.view--torrent');
  if (anchor.length) anchor.first().before(btn);
  else render.find('.full-start-new__buttons, .full-start__buttons').first().prepend(btn);
}

function start() {
  if (window.yopt_started) return;
  window.yopt_started = true;

  Lang.init();
  Settings.init();
  Sources.register(new Jellyfin());
  Lampa.Component.add('yopt', Component);
  Lampa.Manifest.plugins = {
    type: 'video',
    version: VERSION,
    name: 'YOPT',
    description: 'Online playback straight from the sources, no proxy',
    component: 'yopt'
  };
  Lampa.Listener.follow('full', function (e) {
    if (e.type === 'complite') addButton(e);
  });
}

window.YOPT = {
  version: VERSION,
  start: start,
  Sources: Sources,
  Util: Util,
  Prefs: Prefs,
  Jellyfin: Jellyfin,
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
