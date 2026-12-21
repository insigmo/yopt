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
