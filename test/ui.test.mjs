// Drives the tile screen end to end with real jQuery on jsdom:
// search -> voices -> season -> episode -> play -> continue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';
import { load } from './harness.mjs';

const require = createRequire(import.meta.url);
const tick = (ms = 15) => new Promise((r) => setTimeout(r, ms));

const show = { id: 7, name: 'Постучись в мою дверь', original_name: 'Sen Çal Kapımı', first_air_date: '2020-07-08' };
const film = { id: 9, title: 'Фильм', original_title: 'Film', release_date: '2021-01-01' };

// A source script as a user would write it.
function source(log) {
  return {
    id: 'demo',
    name: 'Demo',
    search: (ctx, cb) => {
      log.push(ctx);
      if (!ctx.series) {
        return cb(null, [
          { voice: 'Дубляж', qualities: { '720p': 'http://cdn/m720', '1080p': 'http://cdn/m1080' } },
          { voice: '', url: 'http://cdn/orig.mp4', quality: '4K' }
        ]);
      }
      const out = [];
      for (const s of [1, 2])
        for (const e of [3, 1, 2]) {
          out.push({ voice: 'TVShows', season: s, episode: e, name: 'Ep ' + e, resolve: (done) => done(null, { url: `http://cdn/tv/${s}/${e}.m3u8` }) });
          if (s === 1) out.push({ voice: 'Оригинал TR', season: s, episode: e, url: `http://cdn/tr/${e}.mp4` });
        }
      cb(null, out);
    }
  };
}

function setup(storage = {}, src = source) {
  const dom = new JSDOM('<!doctype html><body></body>');
  const $ = require('jquery/factory').jQueryFactory(dom.window);
  const ctrl = {};
  const ui = { played: [], playlists: [], focused: null, back: 0, noty: [], ctx: [] };

  class Scroll {
    constructor() {
      this.root = $('<div class="scroll"><div class="scroll__body"></div></div>');
    }
    body() {
      return this.root.find('.scroll__body');
    }
    render() {
      return this.root;
    }
    update() {}
    destroy() {
      this.root.remove();
    }
  }

  const env = load({
    appready: true,
    storage,
    before: (window) => {
      if (src) window.YOPT_PROVIDERS = [src(ui.ctx)];
    },
    lampa: {
      Scroll,
      Controller: {
        add: (name, o) => (ctrl[name] = o),
        toggle: (name) => ctrl[name] && ctrl[name].toggle(),
        collectionSet: () => {},
        collectionFocus: (el) => (ui.focused = el),
        enabled: () => ({ name: 'content' })
      },
      Activity: { backward: () => ui.back++, push: () => {} },
      Player: { play: (e) => ui.played.push(e), playlist: (l) => ui.playlists.push(l) },
      Noty: { show: (m) => ui.noty.push(m) }
    },
    globals: { $, Navigator: { canmove: () => true, move: () => {} } }
  });

  function open(movie) {
    const comp = new env.calls.components.yopt({ movie });
    comp.activity = { loader: () => {}, toggle: () => comp.start() };
    $('body').append(comp.create());
    return comp;
  }

  const tiles = (sel) => $('.yopt-tile' + (sel || ''));
  const key = (k) => $('[data-key="' + k + '"]');
  const focusKey = () => (ui.focused ? ui.focused.getAttribute('data-key') : null);
  return { env, $, ui, open, tiles, key, focusKey };
}

test('series: voices, seasons, episodes; play resolves on the device; continue later', async () => {
  const t = setup();
  const comp = t.open(show);
  await tick();

  const ctx = t.ui.ctx[0];
  assert.equal(ctx.series, true);
  assert.equal(ctx.ids.tmdb, '7');
  assert.deepEqual([...ctx.queries], ['Постучись в мою дверь', 'Sen Cal Kapimi'], 'Turkish letters folded for search');

  // Voice with most episodes first and chosen.
  assert.deepEqual(t.tiles('.yopt-voice').map((i, el) => t.$(el).find('.yopt-tile__name').text()).get(), ['TVShows', 'Оригинал TR']);
  assert.ok(t.key('g:demo|tvshows').hasClass('active'));
  assert.ok(t.key('s:2').length);
  assert.deepEqual(t.tiles('.yopt-ep').map((i, el) => t.$(el).find('.yopt-tile__name').text()).get(), ['01', '02', '03']);
  assert.equal(t.focusKey(), 'ep:1');

  // Season 2, episode 2: resolved, whole season as playlist, others lazy.
  t.key('s:2').trigger('hover:enter');
  t.key('ep:2').trigger('hover:enter');
  await tick();
  assert.equal(t.ui.played.length, 1);
  assert.equal(t.ui.played[0].url, 'http://cdn/tv/2/2.m3u8');
  assert.match(t.ui.played[0].title, /^S02E02 · Ep 2/);
  assert.equal(t.ui.played[0].timeline.hash, 'h(22Sen Çal Kapımı)');
  const list = t.ui.playlists[0];
  assert.equal(list.length, 3);
  assert.equal(typeof list[2].url, 'function');
  await new Promise((r) => list[2].url(r));
  assert.equal(list[2].url, 'http://cdn/tv/2/3.m3u8');
  const pref = t.env.store.yopt_choice.tv_7;
  assert.deepEqual([pref.group, pref.season, pref.episode], ['demo|tvshows', 2, 2]);

  // Another voice keeps to its own seasons.
  t.key('g:demo|оригиналtr').trigger('hover:enter');
  assert.equal(t.key('s:2').length, 0);
  assert.equal(t.tiles('.yopt-ep').length, 3);
  comp.back();
  assert.equal(t.ui.back, 1);
  comp.destroy();

  // Next visit: Continue plays the remembered episode at once.
  const t2 = setup({ yopt_choice: t.env.store.yopt_choice });
  t2.open(show);
  await tick();
  assert.equal(t2.focusKey(), 'continue');
  assert.match(t2.key('continue').text(), /S02E02/);
  t2.key('continue').trigger('hover:enter');
  await tick();
  assert.equal(t2.ui.played[0].url, 'http://cdn/tv/2/2.m3u8');
});

test('movie: a voice tile plays; several qualities go to the player menu', async () => {
  const t = setup();
  t.open(film);
  await tick();
  assert.equal(t.tiles('.yopt-ep').length, 0);
  const names = t.tiles('.yopt-voice').map((i, el) => t.$(el).find('.yopt-tile__name').text()).get();
  assert.deepEqual(names, ['yopt_original', 'Дубляж'], 'same count: better quality first');
  t.key('g:demo|дубляж').trigger('hover:enter');
  await tick();
  assert.equal(t.ui.played[0].url, 'http://cdn/m1080');
  assert.deepEqual({ ...t.ui.played[0].quality }, { '1080p': 'http://cdn/m1080', '720p': 'http://cdn/m720' });
  assert.equal(t.ui.played[0].timeline.hash, 'h(Film)');
  assert.equal(t.env.store.yopt_choice.mv_9.group, 'demo|дубляж');
});

test('no source on: the screen says where to set one', async () => {
  const t = setup({}, null);
  t.open(film);
  await tick();
  assert.match(t.$('.yopt-msg').text(), /yopt_no_sources/);
});

test('nothing found: report per source and a retry tile', async () => {
  const t = setup({}, () => ({ id: 'empty', name: 'Empty', search: (ctx, cb) => cb(null, []) }));
  t.open(film);
  await tick();
  assert.match(t.$('.yopt-msg').text(), /yopt_nothing\. yopt_searched: Empty \(0\)/);
  assert.ok(t.key('retry').length);
});

test('a resolve error is shown, nothing plays', async () => {
  const t = setup({}, () => ({ id: 'bad', search: (ctx, cb) => cb(null, [{ voice: 'A', resolve: (done) => done(new Error('gone')) }]) }));
  t.open(film);
  await tick();
  t.key('g:bad|a').trigger('hover:enter');
  await tick();
  assert.equal(t.ui.played.length, 0);
  assert.deepEqual(t.ui.noty, ['yopt_error: gone']);
});
