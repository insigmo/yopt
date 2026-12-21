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
