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
