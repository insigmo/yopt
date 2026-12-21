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
