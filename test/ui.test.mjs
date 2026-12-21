// Drives the tile screen end to end with real jQuery on jsdom:
// search -> filter -> open release -> episodes -> play -> continue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';
import { load } from './harness.mjs';

const require = createRequire(import.meta.url);
const tick = (ms = 15) => new Promise((r) => setTimeout(r, ms));

const show = { id: 7, name: 'Пацаны', original_name: 'The Boys', first_air_date: '2019-07-25' };
const RELEASES = [
  { Title: 'Пацаны / The Boys [S01] (2019) WEB-DL 1080p | LostFilm', Tracker: 'rutor', Size: 9e9, Seeders: 50, MagnetUri: 'magnet:?xt=urn:btih:' + 'a'.repeat(40) },
  { Title: 'The Boys [S01-02] (2019-2020) WEB-DL 720p | NewStudio', Tracker: 'rutor', Size: 5e9, Seeders: 80, MagnetUri: 'magnet:?xt=urn:btih:' + 'b'.repeat(40) },
  { Title: 'Some other show (2019) 1080p | LostFilm', Tracker: 'x', Size: 1, Seeders: 1, MagnetUri: 'magnet:?xt=urn:btih:' + 'c'.repeat(40) }
];
const FILES = [3, 1, 2].map((n) => ({ id: n, path: 'The Boys S01/The.Boys.S01E0' + n + '.mkv', length: 1e9 }));

function setup(storage = {}, extra = {}) {
  const dom = new JSDOM('<!doctype html><body></body>');
  const $ = require('jquery/factory').jQueryFactory(dom.window);
  const ctrl = {};
  const ui = { played: [], playlists: [], focused: null, back: 0, noty: [], external: [] };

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
    storage: { torrserver_url: '127.0.0.1:8090', yopt_jackett_url: 'http://j', yopt_ts_search: false, ...storage },
    routes: (url, params, body) => {
      if (url.startsWith('http://j/')) return { Results: RELEASES };
      if (url === 'http://127.0.0.1:8090/torrents' && body.action === 'add') return { hash: 'HASH1' };
      if (url === 'http://127.0.0.1:8090/torrents' && body.action === 'get') return { file_stats: FILES };
      if (url === 'http://127.0.0.1:8090/echo') return extra.localTs ? 'MatriX.135' : { status: 0 };
      return { status: 404 };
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
      Noty: { show: (m) => ui.noty.push(m) },
      ...extra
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

test('series: search, filter by voice, open release, play an episode, continue later', async () => {
  const t = setup();
  const comp = t.open(show);
  await tick();

  // Irrelevant release filtered out; sorted by seeders.
  assert.equal(t.tiles('.yopt-tor').length, 2);
  assert.match(t.tiles('.yopt-tor').first().text(), /NewStudio/);
  assert.equal(t.focusKey(), 'tor:1', 'focus lands on the first release tile');
  assert.ok(t.key('v:lostfilm').length && t.key('q:1080p').length && t.key('s:2').length);

  // Voice filter tile.
  t.key('v:lostfilm').trigger('hover:enter');
  assert.equal(t.tiles('.yopt-tor').length, 1);
  assert.ok(t.key('v:lostfilm').hasClass('active'));
  assert.equal(t.env.store.yopt_choice.tv_7.voice, 'lostfilm');

  // Open the release: TorrServer add + file list -> episode tiles.
  t.tiles('.yopt-tor').first().trigger('hover:enter');
  await tick(40);
  assert.equal(t.tiles('.yopt-ep').length, 3);
  assert.deepEqual(
    t.tiles('.yopt-ep').map((i, el) => t.$(el).find('.yopt-tile__name').text()).get(),
    ['01', '02', '03']
  );
  assert.equal(t.focusKey(), 'ep:0');

  // Play episode 2: the whole season goes to the player as a playlist.
  t.key('ep:1').trigger('hover:enter');
  assert.equal(t.ui.played.length, 1);
  assert.equal(t.ui.played[0].url, 'http://127.0.0.1:8090/stream/The.Boys.S01E02.mkv?link=hash1&index=2&play');
  assert.equal(t.ui.playlists[0].length, 3);
  const pref = t.env.store.yopt_choice.tv_7;
  assert.equal(pref.hash, 'hash1');
  assert.equal(pref.season, 1);
  assert.equal(pref.episode, 2);

  // Back goes to the releases, then out of the screen.
  comp.back();
  assert.equal(t.tiles('.yopt-ep').length, 0);
  assert.ok(t.key('continue').length);
  assert.match(t.key('continue').text(), /S01E02/);
  comp.back();
  assert.equal(t.ui.back, 1);
  comp.destroy();

  // Next visit: one press on Continue plays the remembered episode.
  const t2 = setup({ yopt_choice: t.env.store.yopt_choice });
  t2.open(show);
  await tick();
  assert.equal(t2.focusKey(), 'continue');
  t2.key('continue').trigger('hover:enter');
  await tick(40);
  assert.equal(t2.ui.played.length, 1);
  assert.match(t2.ui.played[0].url, /S01E02\.mkv\?link=hash1&index=2/);
});

test('movie: several video files show as file tiles, Enter plays one', async () => {
  const t = setup();
  t.env.window.YOPT.Sources.list.find((p) => p.id === 'jackett').search = (m, cb) =>
    cb(null, [
      t.env.window.YOPT.Torrents.normalize(
        { Title: 'The Matrix (1999) BDRip 1080p | D', MagnetUri: 'magnet:?xt=urn:btih:' + 'd'.repeat(40), Seeders: 9 },
        'J'
      )
    ]);
  t.open({ id: 603, title: 'Матрица', original_title: 'The Matrix', release_date: '1999-03-30' });
  await tick();
  assert.equal(t.tiles('.yopt-tor').length, 1);
  assert.ok(t.key('v:дубляж').length);
  t.tiles('.yopt-tor').first().trigger('hover:enter');
  await tick(40);
  // A single-file release would play at once; this one has three files.
  assert.equal(t.tiles('.yopt-file').length, 3);
  assert.equal(t.ui.played.length, 0);
  t.key('file:0').trigger('hover:enter');
  assert.equal(t.ui.played.length, 1);
  assert.equal(t.ui.played[0].timeline.hash, 'h(The Matrix)');
});

test('no TorrServer anywhere, not Android: releases still listed, hint shown, Enter explains', async () => {
  const t = setup({ torrserver_url: '' });
  t.open(show);
  await tick(40);
  assert.equal(t.tiles('.yopt-tor').length, 2, 'search works without an engine');
  assert.match(t.$('.yopt-msg').text(), /yopt_no_engine/);
  t.tiles('.yopt-tor').first().trigger('hover:enter');
  assert.deepEqual(t.ui.noty, ['yopt_no_engine']);
  assert.equal(t.tiles('.yopt-ep').length, 0);
});

test('TorrServe app on the device is found at 127.0.0.1:8090 without any setting', async () => {
  const t = setup({ torrserver_url: '' }, { localTs: true });
  t.open(show);
  await tick(40);
  assert.equal(t.$('.yopt-msg').length, 0);
  t.tiles('.yopt-tor').first().trigger('hover:enter');
  await tick(40);
  assert.equal(t.tiles('.yopt-ep').length, 3);
});

test('Android without TorrServer: the release goes to the torrent app', async () => {
  const opened = [];
  const t = setup(
    { torrserver_url: '' },
    { Platform: { is: (p) => p === 'android' }, Android: { openTorrent: (o) => opened.push(o) } }
  );
  t.open({ ...show, poster_path: '/p.jpg' });
  await tick(40);
  assert.equal(t.$('.yopt-msg').length, 0, 'no hint: Android can hand off');
  t.tiles('.yopt-tor').first().trigger('hover:enter');
  assert.equal(opened.length, 1);
  assert.equal(opened[0].object.MagnetUri, 'magnet:?xt=urn:btih:' + 'b'.repeat(40));
  assert.equal(opened[0].object.poster, 'https://image.tmdb.org/t/p/w300/p.jpg');
  assert.equal(opened[0].movie.id, 7);
  assert.deepEqual(t.ui.noty, ['yopt_external']);
  assert.equal(t.env.store.yopt_choice.tv_7.link, 'magnet:?xt=urn:btih:' + 'b'.repeat(40));
});

test('TorrServer with RuTor search off: offer, button turns it on, no other source needed', async () => {
  const t = setup({ yopt_jackett_url: '', yopt_ts_search: true });
  const sets = { CacheSize: 1, EnableRutorSearch: false };
  const writes = [];
  t.env.window.YOPT.TS.request = (path, body, cb) => {
    if (body.action === 'get') return cb(null, { ...sets });
    writes.push(body);
    cb(null, {});
  };
  t.open(show);
  await tick(40);
  assert.match(t.$('.yopt-msg').text(), /yopt_nothing\. yopt_searched: TorrServer: yopt_ts_search_off/);
  assert.match(t.$('.yopt-msg').text(), /yopt_rutor_offer/);
  assert.ok(t.key('retry').length);
  t.key('rutor').trigger('hover:enter');
  await tick();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].sets.EnableRutorSearch, true);
  assert.deepEqual(t.ui.noty, ['yopt_rutor_enabled']);
  assert.match(t.$('.yopt-msg').text(), /yopt_searching/);
  assert.equal(t.key('rutor').length, 0);
});
