/* examples/sources/balancers.js

   Как это работает
   ----------------
   search() спрашивает API балансера по id Кинопоиска / IMDb / TMDB (или по
   названию) и отдаёт YOPT плоский список озвучек, сезонов и серий. Прямых
   ссылок балансеры почти не дают — они отдают страницу плеера, поэтому
   каждая серия идёт через resolve(): страница открывается на устройстве и
   из неё вытаскивается .m3u8 / .mp4. Запрос идёт с устройства, так что
   подписанные на IP ссылки не протухают.

   Установка
   ---------
   Settings → YOPT → Source scripts:
     https://cdn.jsdelivr.net/gh/insigmo/yopt/examples/sources/balancers.js
   Затем Settings → YOPT: включить нужные источники и вписать токены.
   Адрес API у каждого балансера редактируется — домены они меняют часто.

   Ограничения
   -----------
   В браузере, на Tizen и webOS API балансеров не отдают CORS-заголовки:
   там нужен резолвер (server/) или прокси. В приложении Lampa для Android
   запросы идут с устройства и работают как есть. */

(function () {
  'use strict';

  if (window.YOPT_BALANCERS_JS) return;
  window.YOPT_BALANCERS_JS = true;

  // ---------------- помощники ----------------

  function num(v) {
    var n = parseInt(v, 10);
    return isNaN(n) ? 0 : n;
  }

  function str(v) {
    return v === undefined || v === null ? '' : String(v);
  }

  function clean(v) {
    return str(v).replace(/\s+/g, ' ').trim();
  }

  function link(v) {
    v = str(v).trim();
    if (v.indexOf('//') === 0) v = 'https:' + v;
    if (!/^https?:\/\//i.test(v)) return '';
    if (/\.(?:jpe?g|png|webp|svg|gif)(?:\?|$)/i.test(v)) return '';
    return v;
  }

  function qs(o) {
    var p = [];
    for (var k in o) {
      if (!o.hasOwnProperty(k) || !o[k]) continue;
      p.push(encodeURIComponent(k) + '=' + encodeURIComponent(o[k]));
    }
    return p.length ? '?' + p.join('&') : '';
  }

  function titleOf(ctx) {
    return ctx.queries[0] || ctx.title || '';
  }

  var LINK_KEYS = ['link', 'iframe', 'url', 'file', 'player', 'src', 'stream', 'embed', 'hls'];
  var VOICE_KEYS = ['translation', 'translate', 'voice', 'dubbing', 'studio', 'team', 'audio'];

  function playable(o) {
    for (var i = 0; i < LINK_KEYS.length; i++) {
      var u = link(o[LINK_KEYS[i]]);
      if (u) return u;
    }
    return '';
  }

  function voiceOf(o) {
    for (var i = 0; i < VOICE_KEYS.length; i++) {
      var v = o[VOICE_KEYS[i]];
      if (v && typeof v === 'object') v = v.name || v.title || v.translation;
      v = clean(v);
      if (v && v.length < 60) return v;
    }
    return '';
  }

  function labelOf(u) {
    if (/2160|4k|uhd/i.test(u)) return '4K';
    var m = String(u).match(/[\/._-](\d{3,4})(?:p|\.mp4|\.m3u8|[\/._-])/i);
    return m ? m[1] + 'p' : 'auto';
  }

  function subsOf(o) {
    var out = [];
    var list = o.subtitles || o.subs;
    if (!list || !list.length) return out;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var u = link(s && (s.url || s.file || s.src));
      if (u) out.push({ label: clean(s.label || s.name || s.lang) || 'Субтитры', url: u });
    }
    return out;
  }

  // Обход JSON: балансеры кладут ссылки на разной глубине, поэтому ищем
  // любой объект, у которого есть ссылка, а озвучку/сезон/серию берём из
  // полей или из числовых ключей пути ({seasons:{1:{1:{link}}}}).
  function walk(node, out, seen, ctx) {
    if (!node || typeof node !== 'object') return out;
    if (Object.prototype.toString.call(node) === '[object Array]') {
      for (var i = 0; i < node.length; i++) walk(node[i], out, seen, ctx);
      return out;
    }
    var u = playable(node);
    if (u && seen.indexOf(u) < 0) {
      seen.push(u);
      out.push({
        link: u,
        voice: voiceOf(node) || ctx.voice || '',
        season: num(node.season || node.season_number || (ctx && ctx.season)),
        episode: num(node.episode || node.episode_number || node.serie || (ctx && ctx.episode)),
        quality: clean(node.quality || node.quality_name || node.resolution),
        subtitles: subsOf(node)
      });
    }
    // Озвучка родителя достаётся детям: {translation:'X', seasons:{1:{1:{link}}}}.
    var voice = voiceOf(node) || ctx.voice || '';
    for (var k in node) {
      if (!node.hasOwnProperty(k)) continue;
      var next = { season: ctx.season, episode: ctx.episode, voice: voice };
      if (/^\d+$/.test(k)) {
        if (!next.season && !next.episode) next.season = num(k);
        else next.episode = num(k);
      }
      walk(node[k], out, seen, next);
    }
    return out;
  }

  // Страница плеера -> карта качеств.
  function extract(html) {
    var text = str(html).replace(/\\\//g, '/');
    var re = /(?:https?:)?\/\/[^"'\s<>\\]+?\.(?:m3u8|mp4)(?::hls:manifest\.m3u8)?(?:\?[^"'\s<>\\]*)?/gi;
    var out = {};
    var m;
    while ((m = re.exec(text))) {
      var u = m[0];
      if (u.indexOf('//') === 0) u = 'https:' + u;
      var l = labelOf(u);
      if (!out[l]) out[l] = u;
    }
    return out;
  }

  function page(ctx, url, done) {
    var headers = { Referer: url };
    ctx.get(url, { text: true, headers: headers }, function (err, html) {
      if (err) return done(err);
      var q = extract(html);
      var any = false;
      for (var k in q) if (q.hasOwnProperty(k)) any = true;
      if (!any) return done(new Error('источник не отдал ссылку'));
      done(null, { qualities: q, headers: headers });
    });
  }

  function entry(ctx, it) {
    var e = { voice: it.voice, quality: it.quality };
    if (ctx.series) {
      e.season = it.season || 1;
      e.episode = it.episode || 1;
    }
    if (it.subtitles && it.subtitles.length) e.subtitles = it.subtitles;
    if (/\.(?:m3u8|mp4)(?:\?|$)/i.test(it.link)) {
      e.url = it.link;
      return e;
    }
    e.resolve = function (done) {
      page(ctx, it.link, done);
    };
    return e;
  }

  // Адрес API — шаблон: {kp} {imdb} {tmdb} {title} {original} {year}
  // {type} {token}. Если шаблону нужен id, которого у карточки нет,
  // источник молчит: запрос без id вернул бы чужой фильм. Без подстановок
  // к адресу дописываются kinopoisk_id, imdb_id, tmdb_id, title и token.
  function fill(tpl, ctx) {
    var vals = {
      kp: ctx.ids.kp,
      imdb: ctx.ids.imdb,
      tmdb: ctx.ids.tmdb,
      title: titleOf(ctx),
      original: ctx.original,
      year: ctx.year,
      type: ctx.type,
      token: ctx.cfg.token
    };
    var tokens = tpl.match(/\{[a-z]+\}/g);
    if (!tokens) {
      return tpl + (tpl.indexOf('?') < 0 ? '?' : '&') +
        qs({
          kinopoisk_id: vals.kp,
          imdb_id: vals.imdb,
          tmdb_id: vals.tmdb,
          title: vals.title,
          token: ctx.cfg.header ? '' : vals.token
        }).slice(1);
    }
    for (var i = 0; i < tokens.length; i++) {
      var key = tokens[i].slice(1, -1);
      if (vals.hasOwnProperty(key) && key !== 'token' && !str(vals[key])) return '';
    }
    return tpl.replace(/\{([a-z]+)\}/g, function (m, key) {
      return vals.hasOwnProperty(key) ? encodeURIComponent(str(vals[key])) : m;
    });
  }

  // Заголовок с токеном: 'Authorization: Bearer {token}' или просто имя
  // ('X-Api-Key') — тогда значением станет сам токен. Уходит только в API,
  // страница плеера его не видит.
  function headersOf(cfg, ctx) {
    var out = {};
    for (var k in cfg.headers) if (cfg.headers.hasOwnProperty(k)) out[k] = cfg.headers[k];
    var line = clean(ctx.cfg.header);
    if (line && ctx.cfg.token) {
      var at = line.indexOf(':');
      var name = at < 0 ? line : line.slice(0, at).trim();
      var value = at < 0 ? '{token}' : line.slice(at + 1).trim();
      if (name) out[name] = value.split('{token}').join(ctx.cfg.token);
    }
    return out;
  }

  // ---------------- id Кинопоиска и IMDb ----------------
  // В карточке TMDB нет id Кинопоиска, а часто и IMDb. Берём их в Wikidata
  // по TMDB id: P4947 — фильм, P4983 — сериал, P2603 — Кинопоиск, P345 — IMDb.

  var found = {};

  function needs(cfg, ctx) {
    var tpl = cfg.request ? '' : ctx.cfg.api;
    var any = !/\{[a-z]+\}/.test(tpl);
    return (!ctx.ids.kp && (any || tpl.indexOf('{kp}') >= 0)) ||
      (!ctx.ids.imdb && (any || tpl.indexOf('{imdb}') >= 0));
  }

  // Единственное значение поля; если записи расходятся — пусто.
  function only(rows, key) {
    var v = '';
    for (var i = 0; i < rows.length; i++) {
      var x = rows[i][key] ? str(rows[i][key].value) : '';
      if (!x) continue;
      if (v && v !== x) return '';
      v = x;
    }
    return v;
  }

  function identify(cfg, ctx, done) {
    var source = ctx.movie && ctx.movie.source;
    var foreign = source && source !== 'tmdb' && source !== 'cub'; // id не из TMDB
    if (!needs(cfg, ctx) || foreign || !/^\d+$/.test(ctx.ids.tmdb)) return done();
    var key = ctx.type + ctx.ids.tmdb;
    function use(ids) {
      ctx.ids.kp = ctx.ids.kp || ids.kp;
      ctx.ids.imdb = ctx.ids.imdb || ids.imdb;
      done();
    }
    if (found[key]) return use(found[key]);
    var query = 'SELECT ?kp ?imdb WHERE { ?f wdt:' + (ctx.series ? 'P4983' : 'P4947') + ' "' + ctx.ids.tmdb +
      '" . OPTIONAL { ?f wdt:P2603 ?kp } OPTIONAL { ?f wdt:P345 ?imdb } } LIMIT 10';
    var url = 'https://query.wikidata.org/sparql' + qs({ format: 'json', query: query });
    ctx.get(url, { timeout: Math.min(ctx.timeout || 5000, 5000) }, function (err, data) {
      var rows = !err && data && data.results && data.results.bindings;
      if (!rows) return done(); // Wikidata молчит — ищем с тем, что есть
      found[key] = { kp: only(rows, 'kp'), imdb: only(rows, 'imdb') };
      use(found[key]);
    });
  }

  // ---------------- каркас источника ----------------

  function make(cfg) {
    var api = { key: 'api', name: 'Адрес API', 'default': cfg.api || '', placeholder: cfg.placeholder, descr: cfg.descr };
    var p = {
      id: cfg.id,
      name: cfg.name,
      description: cfg.description,
      settings: cfg.open
        ? [api]
        : [
            api,
            { key: 'token', name: 'Токен' },
            {
              key: 'header',
              name: 'Заголовок с токеном',
              'default': cfg.header || '',
              placeholder: 'Authorization: Bearer {token}',
              descr: 'Если API ждёт токен в заголовке, а не в адресе'
            }
          ],
      enabled: function (c) {
        return !!(c.api && (cfg.open || c.token));
      },
      search: function (ctx, cb) {
        identify(cfg, ctx, function () {
          var url = cfg.request ? cfg.request(ctx) : fill(ctx.cfg.api, ctx);
          if (!url) return cb(null, []);
          ctx.get(url, { headers: headersOf(cfg, ctx), timeout: ctx.timeout }, function (err, data) {
            if (err) return cb(err);
            var items = cfg.parse ? cfg.parse(ctx, data) : walk(data, [], [], {});
            var out = [];
            for (var i = 0; i < items.length; i++) out.push(entry(ctx, items[i]));
            cb(null, out);
          });
        });
      }
    };
    return p;
  }

  // ---------------- список балансеров ----------------
  // Адреса API редактируются в настройках: балансеры меняют домены.
  // Токен выдаётся в личном кабинете балансера после заявки на сайт.

  // Поля записи: id, name, description, api (адрес по умолчанию, может
  // быть пустым), open (true — токен не нужен), placeholder, descr,
  // headers, header ('Authorization: Bearer {token}'), request(ctx) -> url и parse(ctx, data) -> [{link, voice,
  // season, episode, quality, subtitles}] — когда ответ не разбирается
  // общим обходом. Каждая запись — отдельный источник в настройках.
  var DESCR = 'Шаблон адреса: {kp} {imdb} {tmdb} {title} {year} {type} {token}';
  var BALANCERS = [
    {
      id: 'balancer_1',
      name: 'Балансер 1',
      description: 'API балансера с токеном, отвечает JSON со ссылками на плеер',
      placeholder: 'https://api.example/list?kinopoisk_id={kp}&token={token}',
      descr: DESCR
    },
    {
      id: 'balancer_2',
      name: 'Балансер 2',
      description: 'API балансера без токена',
      open: true,
      placeholder: 'https://api.example/{type}/{imdb}',
      descr: DESCR
    }
  ];

  // ---------------- регистрация ----------------

  function register(p) {
    if (window.YOPT) window.YOPT.register(p);
    else (window.YOPT_PROVIDERS = window.YOPT_PROVIDERS || []).push(p);
  }

  for (var i = 0; i < BALANCERS.length; i++) register(make(BALANCERS[i]));
})();