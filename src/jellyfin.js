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
