/* YOPT — Lampa plugin. Built file, edit src/ instead. */
(function () {
'use strict';

// ---- lang.js ----
// Interface strings. Lampa picks the language from its own settings.
var STRINGS = {
  yopt_watch: { ru: 'Торренты · YOPT', uk: 'Торренти · YOPT', en: 'Torrents · YOPT' },
  yopt_title: { ru: 'Торренты', uk: 'Торренти', en: 'Torrents' },
  yopt_continue: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' },
  yopt_voice: { ru: 'Озвучка', uk: 'Озвучення', en: 'Voice' },
  yopt_quality: { ru: 'Качество', uk: 'Якість', en: 'Quality' },
  yopt_season: { ru: 'Сезон', uk: 'Сезон', en: 'Season' },
  yopt_all: { ru: 'Все', uk: 'Усі', en: 'All' },
  yopt_releases: { ru: 'Раздачи', uk: 'Роздачі', en: 'Releases' },
  yopt_release: { ru: 'Раздача', uk: 'Роздача', en: 'Release' },
  yopt_back: { ru: '← к раздачам', uk: '← до роздач', en: '← back to releases' },
  yopt_episodes: { ru: 'Серии', uk: 'Серії', en: 'Episodes' },
  yopt_files: { ru: 'Файлы', uk: 'Файли', en: 'Files' },
  yopt_searching: { ru: 'Ищу раздачи…', uk: 'Шукаю роздачі…', en: 'Searching…' },
  yopt_connecting: {
    ru: 'Подключаюсь к раздаче…',
    uk: 'Підключаюся до роздачі…',
    en: 'Connecting to the torrent…'
  },
  yopt_nothing: { ru: 'Ничего не найдено', uk: 'Нічого не знайдено', en: 'Nothing found' },
  yopt_no_video: { ru: 'В раздаче нет видео', uk: 'У роздачі немає відео', en: 'No video in this torrent' },
  yopt_no_parsers: {
    ru: 'Нет источника раздач. Подключите TorrServer, включите парсер в настройках Lampa или укажите Jackett/Prowlarr в Настройки → YOPT',
    uk: 'Немає джерела роздач. Підключіть TorrServer, увімкніть парсер у налаштуваннях Lampa або вкажіть Jackett/Prowlarr у Налаштування → YOPT',
    en: 'No torrent source. Connect TorrServer, enable the parser in Lampa settings or set Jackett/Prowlarr in Settings → YOPT'
  },
  yopt_no_ts: {
    ru: 'Не указан TorrServer. Настройки Lampa → TorrServer',
    uk: 'Не вказано TorrServer. Налаштування Lampa → TorrServer',
    en: 'TorrServer is not set. Lampa settings → TorrServer'
  },
  yopt_external: {
    ru: 'Открываю в торрент-приложении…',
    uk: 'Відкриваю в торрент-застосунку…',
    en: 'Opening in the torrent app…'
  },
  yopt_no_engine: {
    ru: 'Чтобы смотреть, нужен торрент-движок: приложение TorrServe или Ace Stream на этом Android, либо TorrServer в Настройки Lampa → TorrServer',
    uk: 'Щоб дивитися, потрібен торрент-рушій: застосунок TorrServe або Ace Stream на цьому Android, або TorrServer у Налаштування Lampa → TorrServer',
    en: 'Playback needs a torrent engine: the TorrServe or Ace Stream app on this Android, or TorrServer in Lampa settings → TorrServer'
  },
  yopt_ts_search_off: {
    ru: 'в TorrServer выключен поиск RuTor',
    uk: 'у TorrServer вимкнено пошук RuTor',
    en: 'RuTor search is off in TorrServer'
  },
  yopt_rutor_offer: {
    ru: 'Можно искать прямо через TorrServer: включите в нём поиск RuTor кнопкой ниже. TorrServer скачает базу раздач, она займёт около 500 МБ оперативной памяти на устройстве, где он стоит. Если памяти жалко, укажите Jackett: Настройки Lampa → Парсер.',
    uk: 'Можна шукати просто через TorrServer: увімкніть у ньому пошук RuTor кнопкою нижче. TorrServer завантажить базу роздач, вона займе близько 500 МБ оперативної пам’яті на пристрої, де він стоїть. Якщо пам’яті шкода, вкажіть Jackett: Налаштування Lampa → Парсер.',
    en: 'You can search right through TorrServer: turn on its RuTor search with the button below. TorrServer then downloads the release base, which takes about 500 MB of RAM on the device it runs on. To save memory, set Jackett instead: Lampa settings → Parser.'
  },
  yopt_rutor_enable: { ru: 'Включить поиск RuTor', uk: 'Увімкнути пошук RuTor', en: 'Turn on RuTor search' },
  yopt_rutor_enabled: {
    ru: 'Поиск RuTor включён. TorrServer загружает базу, ищу снова через 30 секунд…',
    uk: 'Пошук RuTor увімкнено. TorrServer завантажує базу, шукаю знову через 30 секунд…',
    en: 'RuTor search is on. TorrServer is loading the base; searching again in 30 seconds…'
  },
  yopt_retry: { ru: 'Искать снова', uk: 'Шукати знову', en: 'Search again' },
  yopt_ts_search: {
    ru: 'Искать через TorrServer (RuTor)',
    uk: 'Шукати через TorrServer (RuTor)',
    en: 'Search through TorrServer (RuTor)'
  },
  yopt_searched: { ru: 'Искал', uk: 'Шукав', en: 'Searched' },
  yopt_error: { ru: 'Ошибка', uk: 'Помилка', en: 'Error' },
  yopt_timeout: { ru: 'Таймаут запросов', uk: 'Таймаут запитів', en: 'Request timeout' },
  yopt_lampa_parser: {
    ru: 'Искать парсером Lampa',
    uk: 'Шукати парсером Lampa',
    en: 'Search with the Lampa parser'
  },
  yopt_lampa_parser_descr: {
    ru: 'Тот, что настроен в Настройки → Парсер',
    uk: 'Той, що налаштований у Налаштування → Парсер',
    en: 'The one set in Settings → Parser'
  },
  yopt_server_url: { ru: 'YOPT-сервер: адрес', uk: 'YOPT-сервер: адреса', en: 'YOPT server: URL' },
  yopt_server_url_descr: {
    ru: 'Свой сервер поиска (папка server в репозитории). Держит базу RuTor вместо приставки и опрашивает ваш Jackett. Видео через него не идёт.',
    uk: 'Власний сервер пошуку (тека server у репозиторії). Тримає базу RuTor замість приставки й опитує ваш Jackett. Відео через нього не йде.',
    en: 'Your own search server (server folder in the repo). Holds the RuTor base instead of the TV box and asks your Jackett. Video does not pass through it.'
  },
  yopt_server_key: { ru: 'YOPT-сервер: ключ', uk: 'YOPT-сервер: ключ', en: 'YOPT server: key' },
  yopt_jackett_url: { ru: 'Jackett: адрес', uk: 'Jackett: адреса', en: 'Jackett: URL' },
  yopt_jackett_key: { ru: 'Jackett: API-ключ', uk: 'Jackett: API-ключ', en: 'Jackett: API key' },
  yopt_prowlarr_url: { ru: 'Prowlarr: адрес', uk: 'Prowlarr: адреса', en: 'Prowlarr: URL' },
  yopt_prowlarr_key: { ru: 'Prowlarr: API-ключ', uk: 'Prowlarr: API-ключ', en: 'Prowlarr: API key' },
  yopt_ts_url: { ru: 'TorrServer: свой адрес', uk: 'TorrServer: своя адреса', en: 'TorrServer: own URL' },
  yopt_ts_url_descr: {
    ru: 'Пусто — берётся из настроек Lampa',
    uk: 'Порожньо — береться з налаштувань Lampa',
    en: 'Empty: taken from Lampa settings'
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
var Settings = {
  timeout: function () {
    var v = parseInt(Lampa.Storage.get('yopt_timeout', '10000'), 10);
    return v > 0 ? v : 10000;
  },

  init: function () {
    if (!Lampa.SettingsApi) return;

    Lampa.SettingsApi.addComponent({ component: 'yopt', name: 'YOPT', icon: ICON });

    function input(name, placeholder, descr) {
      Lampa.SettingsApi.addParam({
        component: 'yopt',
        param: { name: name, type: 'input', values: '', placeholder: placeholder, default: '' },
        field: { name: Lang.t(name), description: descr ? Lang.t(descr) : '' }
      });
    }

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_lampa_parser', type: 'trigger', default: true },
      field: { name: Lang.t('yopt_lampa_parser'), description: Lang.t('yopt_lampa_parser_descr') }
    });
    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: { name: 'yopt_ts_search', type: 'trigger', default: true },
      field: { name: Lang.t('yopt_ts_search') }
    });
    input('yopt_server_url', 'http://192.168.1.10:9118', 'yopt_server_url_descr');
    input('yopt_server_key', '');
    input('yopt_jackett_url', 'http://192.168.1.10:9117');
    input('yopt_jackett_key', '');
    input('yopt_prowlarr_url', 'http://192.168.1.10:9696');
    input('yopt_prowlarr_key', '');
    input('yopt_ts_url', 'http://127.0.0.1:8090', 'yopt_ts_url_descr');

    Lampa.SettingsApi.addParam({
      component: 'yopt',
      param: {
        name: 'yopt_timeout',
        type: 'select',
        values: { 5000: '5 s', 10000: '10 s', 20000: '20 s' },
        default: '10000'
      },
      field: { name: Lang.t('yopt_timeout') }
    });
  }
};

// ---- release.js ----
// Reads a torrent release title: quality, source, voices, seasons, years.
// Release titles follow loose tracker conventions, e.g.
//   "Пацаны / The Boys [S01-04] (2019-2024) WEB-DL 1080p | LostFilm, HDRezka Studio"
//   "The Boys / Сезон: 1-4 / Серии: 1-8 из 8 [2019, WEB-DL 1080p] MVO (LostFilm) + Original + Sub"

// Studios and voice kinds found anywhere in a title. Each entry: [regex, label].
var VOICE_KNOWN = [
  [/lost\s*film/i, 'LostFilm'],
  [/new\s*studio/i, 'NewStudio'],
  [/кубик\s*в\s*кубе/i, 'Кубик в Кубе'],
  [/jaskier/i, 'Jaskier'],
  [/hd\s*rezka/i, 'HDRezka'],
  [/alex\s*film/i, 'AlexFilm'],
  [/baibako/i, 'BaibaKo'],
  [/amedia/i, 'Amedia'],
  [/sdi\s*media/i, 'SDI Media'],
  [/пифагор/i, 'Пифагор'],
  [/red\s*head\s*sound/i, 'Red Head Sound'],
  [/tvshows/i, 'TVShows'],
  [/кураж[\s-]*бамбей/i, 'Кураж-Бамбей'],
  [/ultradox/i, 'Ultradox'],
  [/cold\s*film/i, 'ColdFilm'],
  [/novamedia/i, 'NovaMedia'],
  [/gears\s*media/i, 'Gears Media'],
  [/ideafilm/i, 'IdeaFilm'],
  [/невафильм/i, 'Невафильм'],
  [/anilibria/i, 'AniLibria'],
  [/anidub/i, 'AniDub'],
  [/dream\s*records/i, 'Dream Records'],
  [/дубл(?:яж|ированный)|\bdub\b/i, 'Дубляж'],
  [/многоголос|\bmvo\b/i, 'Многоголосый'],
  [/двухголос|\bdvo\b/i, 'Двухголосый'],
  [/одноголос/i, 'Одноголосый'],
  [/авторск|\bavo\b/i, 'Авторский'],
  [/\boriginal\b|оригинал/i, 'Оригинал'],
  [/\bsubs?\b|субтитр/i, 'Субтитры']
];

// Rutracker short codes after "|": D, P, P1, P2, L, L1, L2, A.
var VOICE_CODES = {
  d: 'Дубляж',
  p: 'Многоголосый',
  p1: 'Одноголосый',
  p2: 'Двухголосый',
  l: 'Любительский',
  l1: 'Любительский',
  l2: 'Любительский',
  a: 'Авторский',
  sub: 'Субтитры',
  original: 'Оригинал'
};

var TECH = /\b(?:\d{3,4}p|4k|uhd|hdr|sdr|web[\s-]?dl|web[\s-]?rip|bd[\s-]?rip|remux|blu[\s-]?ray|hdtv|dvd|rip|x26[45]|h\.?26[45]|hevc|avc|aac|ac3|dts|mkv|mp4|avi)\b/i;

var Release = {
  quality: function (title) {
    var t = String(title || '');
    if (/2160p|\b4k\b|\buhd\b/i.test(t)) return '4K';
    if (/1080[pi]/i.test(t)) return '1080p';
    if (/720p/i.test(t)) return '720p';
    if (/480p|dvd\s*rip|sat\s*rip|tv\s*rip|\bdvd\b|camrip|\bts\b/i.test(t)) return 'SD';
    return '';
  },

  source: function (title) {
    var m = String(title || '').match(
      /\b(BDRemux|Remux|Blu-?Ray|BDRip|WEB-?DL|WEB-?DLRip|WEBRip|HDTVRip|HDTV|HDRip|DVDRip|CAMRip)\b/i
    );
    return m ? m[1] : '';
  },

  hdr: function (title) {
    return /\bhdr|dolby\s*vision|\bdv\b/i.test(String(title || ''));
  },

  voices: function (title) {
    var t = String(title || '');
    var out = [];
    var seen = {};

    function add(label) {
      var key = Util.norm(label);
      if (!key || seen[key]) return;
      seen[key] = true;
      out.push(label);
    }

    VOICE_KNOWN.forEach(function (v) {
      if (v[0].test(t)) add(v[1]);
    });

    var bar = t.indexOf('|');
    if (bar >= 0) {
      t.slice(bar + 1)
        .split(/[,|+]/)
        .forEach(function (raw) {
          var s = raw.replace(/^[\s\-–()[\]]+|[\s\-–()[\]]+$/g, '').replace(/^от\s+/i, '');
          if (!s || s.length > 30 || !/[a-zа-яё]/i.test(s)) return;
          var code = VOICE_CODES[s.toLowerCase()];
          if (code) return add(code);
          if (TECH.test(s)) return;
          // Skip tokens a known pattern already labelled ("MVO" -> Многоголосый).
          for (var i = 0; i < VOICE_KNOWN.length; i++) if (VOICE_KNOWN[i][0].test(s)) return;
          add(s);
        });
    }
    return out;
  },

  seasons: function (title) {
    var t = String(title || '');
    var set = {};
    var m;

    function range(a, b) {
      a = parseInt(a, 10);
      b = b ? parseInt(b, 10) : a;
      if (isNaN(a)) return;
      if (isNaN(b) || b < a || b - a > 40) b = a;
      for (var i = a; i <= b; i++) set[i] = true;
    }

    // S01, S01E05, S01E01-10, S01-08, S01-S03
    var sx = /(?:^|[^a-z0-9])s(\d{1,2})(?:(e\d{1,4}(?:\s*-\s*e?\d{1,4})?)|\s*-\s*s?(\d{1,2})(?!\d))?/gi;
    while ((m = sx.exec(t))) range(m[1], m[2] ? null : m[3]);

    // "Сезон: 1-4", "Сезоны 1-3", "Season 2"
    var word = /(?:сезоны?|сезона|seasons?)\s*:?\s*(\d{1,2})(?:\s*-\s*(\d{1,2}))?/gi;
    while ((m = word.exec(t))) range(m[1], m[2]);

    // "1-3 сезон", "2 сезон"
    var after = /(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s*(?:-?й\s*)?сезон/gi;
    while ((m = after.exec(t))) range(m[1], m[2]);

    return Object.keys(set)
      .map(Number)
      .sort(function (a, b) {
        return a - b;
      });
  },

  years: function (title) {
    var out = [];
    var re = /(?:^|[^\d])((?:19|20)\d{2})(?!\d)/g;
    var m;
    while ((m = re.exec(String(title || '')))) out.push(parseInt(m[1], 10));
    return out;
  },

  parse: function (title) {
    return {
      quality: Release.quality(title),
      source: Release.source(title),
      hdr: Release.hdr(title),
      voices: Release.voices(title),
      seasons: Release.seasons(title),
      years: Release.years(title)
    };
  }
};

// ---- files.js ----
// Reads the file list TorrServer reports for a torrent: keeps video files and
// finds season and episode numbers in their names and folders.
var VIDEO_EXT = /\.(mkv|mp4|m4v|avi|ts|m2ts|mts|mov|wmv|webm|mpg|mpeg|flv|vob|3gp)$/i;
var NOT_EPISODE = { 264: 1, 265: 1, 480: 1, 576: 1, 720: 1, 1080: 1, 2160: 1 };

var Files = {
  episode: function (name) {
    var base = String(name).replace(/\.[^.]+$/, '');
    var m;
    if ((m = base.match(/s(\d{1,2})[ ._-]?e(\d{1,4})/i))) return { season: +m[1], episode: +m[2] };
    if ((m = base.match(/\b(\d{1,2})x(\d{2,3})\b/i))) return { season: +m[1], episode: +m[2] };
    if ((m = base.match(/(?:^|[^a-zа-я])(?:e|ep|episode|серия|эпизод)[ ._-]*(\d{1,4})/i)))
      return { season: 0, episode: +m[1] };
    if ((m = base.match(/(\d{1,4})[ ._-]*(?:серия|series)/i))) return { season: 0, episode: +m[1] };
    if ((m = base.match(/^\[?(\d{1,3})(?!\d)/))) return { season: 0, episode: +m[1] };
    var nums = base.match(/(?:^|[^\da-z])(\d{1,3})(?![\da-z])/gi) || [];
    for (var i = 0; i < nums.length; i++) {
      var n = parseInt(nums[i].replace(/\D/g, ''), 10);
      if (!NOT_EPISODE[n]) return { season: 0, episode: n };
    }
    return { season: 0, episode: 0 };
  },

  seasonFromPath: function (path) {
    var dirs = String(path).split(/[\\/]/).slice(0, -1);
    for (var i = dirs.length - 1; i >= 0; i--) {
      var m =
        dirs[i].match(/(?:season|сезон)[ ._-]*(\d{1,2})/i) ||
        dirs[i].match(/(\d{1,2})[ ._-]*(?:season|сезон)/i) ||
        dirs[i].match(/(?:^|[^a-z0-9])s(\d{1,2})(?![\de])/i);
      if (m) return +m[1];
    }
    return 0;
  },

  natural: function (a, b) {
    var ax = String(a).toLowerCase().match(/\d+|\D+/g) || [];
    var bx = String(b).toLowerCase().match(/\d+|\D+/g) || [];
    for (var i = 0; i < Math.min(ax.length, bx.length); i++) {
      if (ax[i] === bx[i]) continue;
      var an = /^\d/.test(ax[i]);
      var bn = /^\d/.test(bx[i]);
      if (an && bn) return parseInt(ax[i], 10) - parseInt(bx[i], 10);
      return ax[i] < bx[i] ? -1 : 1;
    }
    return ax.length - bx.length;
  },

  // stats: TorrServer file_stats [{id, path, length}].
  // fallbackSeason: the release's only season, when its name has one.
  videos: function (stats, fallbackSeason) {
    var list = (stats || [])
      .filter(function (f) {
        return VIDEO_EXT.test(f.path || '') && !/(?:^|[\\/._ -])sample(?:[\\/._ -]|$)/i.test(f.path);
      })
      .map(function (f) {
        var name = String(f.path).split(/[\\/]/).pop();
        var ep = Files.episode(name);
        return {
          id: f.id,
          path: f.path,
          name: name,
          size: f.length || 0,
          season: ep.season || Files.seasonFromPath(f.path) || fallbackSeason || 1,
          episode: ep.episode
        };
      });

    list.sort(function (a, b) {
      return a.season - b.season || Files.natural(a.path, b.path);
    });

    // Number by order inside a season where names carry no usable number
    // or the numbers repeat.
    var bySeason = {};
    list.forEach(function (f) {
      (bySeason[f.season] = bySeason[f.season] || []).push(f);
    });
    Object.keys(bySeason).forEach(function (s) {
      var group = bySeason[s];
      var seen = {};
      var bad = group.some(function (f) {
        if (!f.episode || seen[f.episode]) return true;
        seen[f.episode] = true;
        return false;
      });
      if (bad) group.forEach(function (f, i) {
        f.episode = i + 1;
      });
      else group.sort(function (a, b) {
        return a.episode - b.episode;
      });
    });

    return Object.keys(bySeason)
      .map(Number)
      .sort(function (a, b) {
        return a - b;
      })
      .reduce(function (acc, s) {
        return acc.concat(bySeason[s]);
      }, []);
  },

  seasons: function (videos) {
    var set = {};
    videos.forEach(function (v) {
      set[v.season] = true;
    });
    return Object.keys(set)
      .map(Number)
      .sort(function (a, b) {
        return a - b;
      });
  },

  largest: function (videos) {
    var best = null;
    videos.forEach(function (v) {
      if (!best || v.size > best.size) best = v;
    });
    return best;
  }
};

// ---- torrents.js ----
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

// ---- sources.js ----
// Torrent parsers. Each runs in the client and asks its service directly.
//
// Parser contract:
//   id, name
//   enabled()           -> bool
//   search(movie, cb)   -> cb(err, [torrent])   torrent: Torrents.normalize(...)
//   abort()             optional
function bool(v) {
  return v === true || v === 'true';
}

function cleanUrl(u) {
  u = String(u || '').replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
  if (u && !/^https?:\/\//i.test(u)) u = 'http://' + u;
  return u;
}

function getJson(net, url, params, cb) {
  net.timeout(Settings.timeout());
  net.silent(
    url,
    function (json) {
      if (typeof json === 'string') {
        try {
          json = JSON.parse(json);
        } catch (e) {
          return cb(new Error('bad JSON'));
        }
      }
      cb(null, json);
    },
    function (xhr) {
      cb(new Error('HTTP ' + ((xhr && xhr.status) || 0)));
    },
    false,
    params || { dataType: 'json' }
  );
}

// Searches by every title (localized and original) and merges the answers.
function searchTitles(movie, one, cb) {
  var titles = Util.queries(movie);
  var year = Util.year(movie);
  Util.parallel(
    titles.map(function (t) {
      return function (done) {
        one(Util.isSeries(movie) || !year ? t : t + ' ' + year, done);
      };
    }),
    Settings.timeout(),
    null,
    function (results) {
      var list = [];
      var error = null;
      results.forEach(function (r) {
        if (r.error) error = r.error;
        else Torrents.merge(list, r.value || []);
      });
      if (!list.length && error) return cb(error);
      cb(null, list);
    }
  );
}

// The parser the user already set up in Lampa (Jackett, Prowlarr, ...).
function LampaParser() {
  this.id = 'lampa';
  this.name = 'Lampa';
  this.enabled = function () {
    return !!(Lampa.Parser && Lampa.Parser.get) &&
      bool(Lampa.Storage.get('parser_use', false)) &&
      bool(Lampa.Storage.get('yopt_lampa_parser', true));
  };
  // One Lampa parser call per title; the year is not added because Lampa
  // passes it to the parser separately.
  this.search = function (movie, cb) {
    var titles = Util.queries(movie);
    Util.parallel(
      titles.map(function (query) {
        return function (done) {
          var called = false;
          function once(err, list) {
            if (called) return;
            called = true;
            done(err, list);
          }
          try {
            Lampa.Parser.get(
              { search: query, search_one: titles[0], search_two: titles[1] || titles[0], movie: movie, page: 1 },
              function (data) {
                var raw = (data && (data.Results || data.results)) || [];
                once(
                  null,
                  raw.map(function (r) {
                    return Torrents.normalize(r, 'Lampa');
                  })
                );
              },
              function (e) {
                once(new Error('Lampa: ' + ((e && e.message) || e || 'error')));
              }
            );
          } catch (e) {
            once(e);
          }
        };
      }),
      Settings.timeout() * 2,
      null,
      function (results) {
        var list = [];
        var error = null;
        results.forEach(function (r) {
          if (r.error) error = r.error;
          else Torrents.merge(list, r.value || []);
        });
        cb(!list.length && error ? error : null, list);
      }
    );
  };
}

// Any server that answers Jackett's search API: Jackett itself and the YOPT
// search server (server/ in this repo).
function JackettApi(self, id, name, urlKey, keyKey) {
  var net = new Lampa.Reguest();
  self.id = id;
  self.name = name;
  function url() {
    return cleanUrl(Lampa.Storage.get(urlKey, ''));
  }
  self.enabled = function () {
    return !!url();
  };
  self.search = function (movie, cb) {
    var key = String(Lampa.Storage.get(keyKey, '') || '');
    searchTitles(
      movie,
      function (query, done) {
        getJson(
          net,
          url() + '/api/v2.0/indexers/all/results' + Util.qs({ apikey: key, Query: query }),
          null,
          function (err, json) {
            if (err) return done(new Error(name + ': ' + err.message));
            done(
              null,
              ((json && json.Results) || []).map(function (r) {
                return Torrents.normalize(r, name);
              })
            );
          }
        );
      },
      cb
    );
  };
  self.abort = function () {
    net.clear();
  };
}

function YoptServer() {
  JackettApi(this, 'yopt_server', 'YOPT', 'yopt_server_url', 'yopt_server_key');
}

function Jackett() {
  JackettApi(this, 'jackett', 'Jackett', 'yopt_jackett_url', 'yopt_jackett_key');
}

function Prowlarr() {
  var net = new Lampa.Reguest();
  this.id = 'prowlarr';
  this.name = 'Prowlarr';
  function url() {
    return cleanUrl(Lampa.Storage.get('yopt_prowlarr_url', ''));
  }
  this.enabled = function () {
    return !!(url() && Lampa.Storage.get('yopt_prowlarr_key', ''));
  };
  this.search = function (movie, cb) {
    var key = String(Lampa.Storage.get('yopt_prowlarr_key', '') || '');
    searchTitles(
      movie,
      function (query, done) {
        getJson(
          net,
          url() + '/api/v1/search' + Util.qs({ query: query, type: 'search', limit: 100, apikey: key }),
          null,
          function (err, json) {
            if (err) return done(new Error('Prowlarr: ' + err.message));
            done(
              null,
              (Object.prototype.toString.call(json) === '[object Array]' ? json : []).map(function (r) {
                return Torrents.normalize(r, 'Prowlarr');
              })
            );
          }
        );
      },
      cb
    );
  };
  this.abort = function () {
    net.clear();
  };
}

// TorrServer's own search: RuTor built in, plus Torznab indexers set up in
// TorrServer. Needs nothing but TorrServer itself.
function TorrServerSearch() {
  this.id = 'torrserver';
  this.name = 'TorrServer';
  this.enabled = function () {
    return !!TS.base() && bool(Lampa.Storage.get('yopt_ts_search', true));
  };
  this.search = function (movie, cb) {
    TS.settings(function (err, sets) {
      // Old TorrServer builds have no such fields: just try the search.
      var rutor = !sets || sets.EnableRutorSearch !== false;
      var torznab = !!(sets && sets.EnableTorznabSearch);
      if (!rutor && !torznab) {
        var off = new Error(Lang.t('yopt_ts_search_off'));
        off.code = 'ts_search_off';
        return cb(off);
      }
      var paths = [];
      if (rutor) paths.push('/search/');
      if (torznab) paths.push('/torznab/search/');
      searchTitles(
        movie,
        function (query, done) {
          Util.parallel(
            paths.map(function (path) {
              return function (d) {
                TS.get(path, { query: query }, d);
              };
            }),
            Settings.timeout(),
            null,
            function (results) {
              var list = [];
              var error = null;
              results.forEach(function (r) {
                if (r.error) return (error = r.error);
                var arr = Object.prototype.toString.call(r.value) === '[object Array]' ? r.value : [];
                Torrents.merge(
                  list,
                  arr.map(function (x) {
                    return Torrents.normalize(x, 'TorrServer');
                  })
                );
              });
              done(!list.length && error ? new Error('TorrServer: ' + error.message) : null, list);
            }
          );
        },
        cb
      );
    });
  };
}

var Sources = {
  list: [],

  register: function (parser) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === parser.id) return;
    this.list.push(parser);
  },

  active: function () {
    return this.list.filter(function (p) {
      return p.enabled();
    });
  },

  // onFound(parser, torrents) fires per parser as its answer arrives;
  // onDone(results, parsers) gets every result with its error, if any.
  searchAll: function (movie, onFound, onDone) {
    var act = this.active();
    Util.parallel(
      act.map(function (p) {
        return function (cb) {
          p.search(movie, cb);
        };
      }),
      Settings.timeout() * 2,
      function (r) {
        if (!r.error && r.value && r.value.length) onFound(act[r.index], r.value);
      },
      function (results) {
        onDone(results, act);
      }
    );
  },

  abort: function () {
    this.list.forEach(function (p) {
      if (p.abort) p.abort();
    });
  }
};

// ---- torrserver.js ----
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

// ---- component.js ----
// The torrent screen, built from tiles:
//   list stage:  Continue, Voice, Quality, Season filter rows, then a grid of releases;
//   files stage: the opened release, its seasons, then a grid of episodes (or files).
// Lampa's Navigator moves focus across tiles by geometry, so the grid works
// with a TV remote as is.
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
  '.yopt-tor{width:21em}' +
  '.yopt-tor .yopt-tile__name{font-size:1.1em}' +
  '.yopt-ep{width:12.5em;min-height:6.2em}' +
  '.yopt-ep .yopt-tile__name{font-size:2em;font-weight:700}' +
  '.yopt-file{width:21em}' +
  '.yopt-watched{opacity:.5}.yopt-watched.focus{opacity:1}' +
  '.yopt-last:after{content:"";position:absolute;top:.6em;right:.6em;width:.6em;height:.6em;border-radius:50%;background:#e33}' +
  '.yopt-bar{position:absolute;left:0;bottom:0;height:.28em;background:#e33}' +
  '.yopt-play{min-width:16em}' +
  '.yopt-play .yopt-tile__name{font-size:1.4em}' +
  '.yopt-msg{padding:1.5em .2em;opacity:.7;font-size:1.2em;white-space:normal;line-height:1.4;max-width:40em}' +
  '</style>';

var MAX_TILES = 80;
var MAX_VOICES = 14;

function Component(object) {
  var self = this;
  var movie = object.movie || {};
  var series = Util.isSeries(movie);
  var prefKey = Prefs.key(movie);
  var pref = Prefs.get(prefKey) || {};

  var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
  var body = $('<div class="yopt"></div>');

  var all = []; // relevant torrents, in arrival order (indexes are stable)
  var searching = true;
  var filter = { voice: pref.voice || '', quality: pref.quality || '', season: series ? pref.season || 0 : 0 };
  var stage = 'list';
  var opened = null; // {torrent, hash, videos, seasons, season}
  var message = '';
  var focusKey = null;
  var listFocus = null;
  var started = false;
  var shown = false;
  var destroyed = false;
  var redraw = false;
  var token = 0;
  var engineChecked = false;
  var report = ''; // which sources were asked and what went wrong
  var rutorOff = false; // TorrServer could search but its RuTor search is off
  var retryTimer = null;

  scroll.body().append(body);

  // ---------- helpers ----------

  function views(list) {
    return list.map(function (f) {
      return Lampa.Timeline.view(Util.hash(movie, f.season, f.episode));
    });
  }

  function seasonEpisodes() {
    return opened.videos.filter(function (v) {
      return v.season === opened.season;
    });
  }

  function remember(patch) {
    Prefs.set(prefKey, patch);
    pref = Prefs.get(prefKey) || {};
  }

  function fail(err) {
    message = Lang.t('yopt_error') + ': ' + ((err && err.message) || err);
    draw();
    show();
  }

  // Filter values the current results cannot satisfy count as "All".
  function effective(f) {
    var eff = { voice: filter.voice, quality: filter.quality, season: filter.season };
    if (searching) return eff;
    var hasVoice = f.voices.some(function (v) {
      return v.key === eff.voice;
    });
    if (!hasVoice) eff.voice = '';
    if (f.qualities.indexOf(eff.quality) < 0) eff.quality = '';
    if (f.seasons.indexOf(eff.season) < 0) eff.season = 0;
    return eff;
  }

  // ---------- open & play ----------

  function openTorrent(t, resume) {
    // No TorrServer: on Android hand the torrent to an installed torrent app.
    if (!TS.base()) {
      if (Component.external(t, movie)) {
        remember({ hash: t.hash || '', link: t.magnet || t.link, title: t.title });
        Lampa.Noty.show(Lang.t('yopt_external'));
        redraw = true;
      } else {
        Lampa.Noty.show(Lang.t('yopt_no_engine'));
      }
      return;
    }

    listFocus = focusKey;
    stage = 'files';
    opened = { torrent: t, hash: '', videos: null, seasons: [], season: 0 };
    message = Lang.t('yopt_connecting');
    focusKey = 'back';
    draw();
    show();

    var my = ++token;
    function stale() {
      return destroyed || my !== token;
    }

    TS.add(t, movie, function (err, hash) {
      if (stale()) return;
      if (err) return fail(err);
      opened.hash = hash;

      TS.files(hash, 60000, stale, function (err, stats) {
        if (stale()) return;
        if (err) return fail(err);

        var single = t.rel && t.rel.seasons.length === 1 ? t.rel.seasons[0] : 0;
        var vids = Files.videos(stats, single);
        if (!vids.length) {
          message = Lang.t('yopt_no_video');
          return draw();
        }
        opened.videos = vids;
        opened.seasons = Files.seasons(vids);
        message = '';
        var prev = pref.hash === hash ? pref : {};

        if (series) {
          var s = opened.seasons[0];
          if (prev.season && opened.seasons.indexOf(prev.season) >= 0) s = prev.season;
          else if (filter.season && opened.seasons.indexOf(filter.season) >= 0) s = filter.season;
          opened.season = s;
          var eps = seasonEpisodes();
          var i = Component.pickEpisode(eps, prev, views(eps));
          focusKey = 'ep:' + i;
          remember({ hash: hash, link: t.magnet || t.link, title: t.title, season: s });
          draw();
          if (resume) playEpisode(i);
        } else {
          var pick = Files.largest(vids);
          for (var k = 0; k < vids.length; k++) if (prev.file === vids[k].id) pick = vids[k];
          focusKey = 'file:' + vids.indexOf(pick);
          remember({ hash: hash, link: t.magnet || t.link, title: t.title });
          draw();
          if (resume || vids.length === 1) playFile(pick);
        }
      });
    });
  }

  function playEpisode(index) {
    var list = Component.playlist(movie, opened.hash, seasonEpisodes());
    if (!list[index]) return;
    var e = seasonEpisodes()[index];
    remember({ season: e.season, episode: e.episode });
    redraw = true;
    Lampa.Player.play(list[index]);
    Lampa.Player.playlist(list);
  }

  function playFile(f) {
    var element = {
      title: movie.title || movie.name || f.name,
      url: TS.stream(opened.hash, f),
      timeline: Lampa.Timeline.view(Util.hash(movie))
    };
    remember({ file: f.id });
    redraw = true;
    Lampa.Player.play(element);
    Lampa.Player.playlist([element]);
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

  function progress(el, view) {
    if (view && view.percent > 0) el.append($('<div class="yopt-bar"></div>').css('width', view.percent + '%'));
    if (view && view.percent >= 90) el.addClass('yopt-watched');
  }

  function setFilter(name, value) {
    filter[name] = value;
    // Voice and quality are remembered per title; the season filter is not,
    // since pref.season tracks the episode being watched.
    if (name !== 'season') {
      var patch = {};
      patch[name] = value;
      remember(patch);
    }
    focusKey = null;
    draw();
  }

  function drawList() {
    if (pref.link) {
      var label = series && pref.episode ? 'S' + Util.pad(pref.season || 1) + 'E' + Util.pad(pref.episode) : '';
      row(Lang.t('yopt_continue')).append(
        tile('continue', 'yopt-play', '▶ ' + (label || Lang.t('yopt_continue')), pref.title || '', '', function () {
          openTorrent(
            { title: pref.title || '', magnet: pref.link, link: pref.link, hash: pref.hash, rel: Release.parse(pref.title) },
            true
          );
        })
      );
    }

    if (message) {
      body.append($('<div class="yopt-msg"></div>').text(message));
      return;
    }

    if (engineChecked && !TS.base() && !Component.canExternal()) {
      body.append($('<div class="yopt-msg"></div>').text(Lang.t('yopt_no_engine')));
    }

    var f = Torrents.facets(all);
    var eff = effective(f);

    if (f.voices.length) {
      var vRow = row(Lang.t('yopt_voice'));
      vRow.append(tile('v:', eff.voice ? '' : 'active', Lang.t('yopt_all'), '', '', function () {
        setFilter('voice', '');
      }));
      f.voices.slice(0, MAX_VOICES).forEach(function (v) {
        vRow.append(tile('v:' + v.key, eff.voice === v.key ? 'active' : '', v.label, String(v.count), '', function () {
          setFilter('voice', v.key);
        }));
      });
    }

    if (f.qualities.length > 1) {
      var qRow = row(Lang.t('yopt_quality'));
      qRow.append(tile('q:', eff.quality ? '' : 'active', Lang.t('yopt_all'), '', '', function () {
        setFilter('quality', '');
      }));
      f.qualities.forEach(function (q) {
        qRow.append(tile('q:' + q, eff.quality === q ? 'active' : '', q, '', '', function () {
          setFilter('quality', q);
        }));
      });
    }

    if (series && f.seasons.length) {
      var sRow = row(Lang.t('yopt_season'));
      sRow.append(tile('s:0', eff.season ? '' : 'active', Lang.t('yopt_all'), '', '', function () {
        setFilter('season', 0);
      }));
      f.seasons.forEach(function (s) {
        sRow.append(tile('s:' + s, eff.season === s ? 'active' : '', String(s), '', '', function () {
          setFilter('season', s);
        }));
      });
    }

    var list = Torrents.filter(all, eff);
    if (list.length) {
      var tRow = row(Lang.t('yopt_releases') + ' · ' + list.length);
      list.slice(0, MAX_TILES).forEach(function (t) {
        var r = t.rel;
        var name = [r.quality, r.source, r.hdr ? 'HDR' : '', Torrents.seasonsLabel(r.seasons)]
          .filter(Boolean)
          .join(' · ');
        var sub = r.voices.slice(0, 3).join(', ') || t.title;
        var meta = [t.tracker, Torrents.size(t.size), '↑' + t.seeders].filter(Boolean).join(' · ');
        var el = tile('tor:' + all.indexOf(t), 'yopt-tor', name || t.title, sub, meta, function () {
          openTorrent(t, false);
        });
        el.attr('title', t.title);
        tRow.append(el);
      });
    }

    if (searching) {
      body.append($('<div class="yopt-msg"></div>').text(Lang.t('yopt_searching')));
      return;
    }
    if (list.length) return;

    body.append($('<div class="yopt-msg"></div>').text(Lang.t('yopt_nothing') + (report ? '. ' + report : '')));
    if (rutorOff) body.append($('<div class="yopt-msg"></div>').text(Lang.t('yopt_rutor_offer')));

    var actions = row('');
    if (rutorOff) {
      actions.append(
        tile('rutor', 'yopt-play', Lang.t('yopt_rutor_enable'), '≈ 500 MB RAM', '', function () {
          TS.enableRutor(function (err) {
            if (destroyed) return;
            if (err) return Lampa.Noty.show(Lang.t('yopt_error') + ': ' + err.message);
            rutorOff = false;
            searching = true;
            report = '';
            Lampa.Noty.show(Lang.t('yopt_rutor_enabled'));
            draw();
            retryTimer = setTimeout(search, 30000);
          });
        })
      );
    }
    actions.append(
      tile('retry', '', Lang.t('yopt_retry'), '', '', function () {
        searching = true;
        report = '';
        draw();
        search();
      })
    );
  }

  function drawFiles() {
    var t = opened.torrent;
    var meta = [t.tracker, Torrents.size(t.size)].filter(Boolean).join(' · ');
    row(Lang.t('yopt_release')).append(
      tile('back', 'yopt-tor active', t.title, Lang.t('yopt_back'), meta, function () {
        self.back();
      })
    );

    if (message) {
      body.append($('<div class="yopt-msg"></div>').text(message));
      return;
    }

    if (series) {
      if (opened.seasons.length > 1) {
        var sRow = row(Lang.t('yopt_season'));
        opened.seasons.forEach(function (s) {
          sRow.append(tile('fs:' + s, s === opened.season ? 'active' : '', String(s), '', '', function () {
            if (opened.season === s) return;
            opened.season = s;
            focusKey = 'ep:0';
            draw();
          }));
        });
      }
      var eps = seasonEpisodes();
      var vs = views(eps);
      var eRow = row(Lang.t('yopt_episodes') + ' · ' + eps.length);
      eps.forEach(function (e, i) {
        var cls = 'yopt-ep';
        if (pref.hash === opened.hash && pref.season === e.season && pref.episode === e.episode) cls += ' yopt-last';
        var el = tile('ep:' + i, cls, Util.pad(e.episode), e.name, Torrents.size(e.size), function () {
          playEpisode(i);
        });
        progress(el, vs[i]);
        eRow.append(el);
      });
    } else {
      var fRow = row(Lang.t('yopt_files'));
      var view = Lampa.Timeline.view(Util.hash(movie));
      opened.videos.forEach(function (v, i) {
        var el = tile('file:' + i, 'yopt-file', v.name, Torrents.size(v.size), '', function () {
          playFile(v);
        });
        if (pref.hash === opened.hash && pref.file === v.id) progress(el.addClass('yopt-last'), view);
        fRow.append(el);
      });
    }
  }

  function draw() {
    if (destroyed) return;
    body.empty();
    if (stage === 'files') drawFiles();
    else drawList();
    refocus();
  }

  function target() {
    var el = focusKey ? body.find('[data-key="' + focusKey + '"]') : [];
    if (!el.length) el = body.find('[data-key="continue"]');
    if (!el.length) el = body.find('.yopt-tor, .yopt-ep, .yopt-file');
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
    if (!$('style[data-yopt]').length) $('body').append($(CSS).attr('data-yopt', '1'));

    if (pref.link) setTimeout(show, 0);

    // Find TorrServer first: it is also a search source.
    TS.detect(function () {
      engineChecked = true;
      if (destroyed) return;
      if (!Sources.active().length) {
        message = Lang.t('yopt_no_parsers');
        searching = false;
        draw();
        return show();
      }
      search();
    });
    draw();
    return this.render();
  };

  function search() {
    Sources.searchAll(
      movie,
      function (parser, list) {
        if (destroyed) return;
        Torrents.merge(
          all,
          list.filter(function (t) {
            return Torrents.relevant(movie, t);
          })
        );
        if (stage === 'list') draw();
        if (all.length) show();
      },
      function (results, parsers) {
        if (destroyed) return;
        searching = false;
        report = Component.report(results, parsers);
        rutorOff = results.some(function (r) {
          return r.error && r.error.code === 'ts_search_off';
        });
        if (stage === 'list') draw();
        show();
      }
    );
  }

  this.start = function () {
    started = true;
    Lampa.Controller.add('content', {
      toggle: function () {
        if (redraw) {
          redraw = false;
          pref = Prefs.get(prefKey) || {};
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
    if (stage === 'files') {
      token++;
      stage = 'list';
      opened = null;
      message = '';
      focusKey = listFocus;
      draw();
    } else {
      Lampa.Activity.backward();
    }
  };

  this.pause = function () {};
  this.stop = function () {};

  this.destroy = function () {
    destroyed = true;
    token++;
    if (retryTimer) clearTimeout(retryTimer);
    Sources.abort();
    TS.abort();
    scroll.destroy();
    body.remove();
  };
}

// "Searched: TorrServer (5), Lampa: HTTP 0" — shown when nothing was found.
Component.report = function (results, parsers) {
  var byIndex = {};
  results.forEach(function (r) {
    byIndex[r.index] = r;
  });
  var parts = parsers.map(function (p, i) {
    var r = byIndex[i];
    if (!r) return p.name + ': timeout';
    if (r.error) return (r.error.message || String(r.error)).indexOf(p.name) === 0 ? r.error.message : p.name + ': ' + (r.error.message || r.error);
    return p.name + ' (' + ((r.value && r.value.length) || 0) + ')';
  });
  return parts.length ? Lang.t('yopt_searched') + ': ' + parts.join(', ') : '';
};

// ---------- engines ----------

Component.canExternal = function () {
  return !!(Lampa.Platform && Lampa.Platform.is && Lampa.Platform.is('android') && Lampa.Android && Lampa.Android.openTorrent);
};

// Lampa's own Android hand-off: the torrent app (TorrServe, Ace Stream...) gets
// the magnet and plays it; the user picks the file there.
Component.external = function (t, movie) {
  if (!Component.canExternal()) return false;
  Lampa.Android.openTorrent({
    object: {
      MagnetUri: t.magnet,
      Link: t.link,
      Title: t.title,
      poster: movie.poster_path ? 'https://image.tmdb.org/t/p/w300' + movie.poster_path : ''
    },
    movie: movie
  });
  return true;
};

// ---------- pure choices, unit-tested ----------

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

// One season as a player playlist; the next episode starts by itself.
Component.playlist = function (movie, hash, episodes) {
  return episodes.map(function (e) {
    return {
      title: 'S' + Util.pad(e.season) + 'E' + Util.pad(e.episode) + ' · ' + (movie.title || movie.name || ''),
      url: TS.stream(hash, e),
      timeline: Lampa.Timeline.view(Util.hash(movie, e.season, e.episode))
    };
  });
};

// ---- main.js ----
var VERSION = '0.5.0';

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
  Sources.register(new YoptServer());
  Sources.register(new TorrServerSearch());
  Sources.register(new LampaParser());
  Sources.register(new Jackett());
  Sources.register(new Prowlarr());
  Lampa.Component.add('yopt', Component);
  Lampa.Manifest.plugins = {
    type: 'video',
    version: VERSION,
    name: 'YOPT',
    description: 'Torrents as tiles: voice, quality, season, episode. Plays through TorrServer',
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
  Release: Release,
  Files: Files,
  Torrents: Torrents,
  TS: TS,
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
