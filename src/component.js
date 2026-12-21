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
