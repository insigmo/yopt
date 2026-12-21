import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain, call } from './harness.mjs';

const movie = { id: 603, title: 'Матрица', original_title: 'The Matrix', release_date: '1999-03-30' };
const show = { id: 1, name: 'Пацаны', original_name: 'The Boys', first_air_date: '2019-07-25' };
const turkish = { id: 274556, name: 'Далекий город', original_name: 'Uzak Şehir', first_air_date: '2024-11-11' };
const MAGNET = 'magnet:?xt=urn:btih:ABCDEF0123456789ABCDEF0123456789ABCDEF01&dn=x';

test('normalize: Jackett and Prowlarr shapes, hash from magnet', () => {
  const { Y } = load();
  const j = Y.Torrents.normalize({ Title: 'The Matrix 1999 1080p', Tracker: 'rutor', Size: 100, Seeders: 5, MagnetUri: MAGNET }, 'J');
  assert.equal(j.hash, 'abcdef0123456789abcdef0123456789abcdef01');
  assert.equal(j.rel.quality, '1080p');
  const p = Y.Torrents.normalize({ title: 'X', indexer: 'idx', size: 5, seeders: 2, leechers: 1, downloadUrl: 'http://d', infoHash: 'FF' }, 'P');
  assert.equal(p.tracker, 'idx');
  assert.equal(p.peers, 1);
  assert.equal(p.hash, 'ff');
});

test('Lampa title hash is not taken for an infohash', () => {
  const { Y } = load();
  assert.equal(Y.Torrents.normalize({ Title: 'A', hash: 123456, Link: 'http://x' }, 'Lampa').hash, '');
});

test('merge: duplicates by hash and torrents without links dropped', () => {
  const { Y } = load();
  const a = Y.Torrents.normalize({ Title: 'A', MagnetUri: MAGNET }, 'x');
  const b = Y.Torrents.normalize({ Title: 'A copy', MagnetUri: MAGNET }, 'y');
  const c = Y.Torrents.normalize({ Title: 'no link' }, 'y');
  assert.equal(Y.Torrents.merge([a], [b, c]).length, 1);
});

test('relevant: title and year checks; series accept later years', () => {
  const { Y } = load();
  const n = (title) => Y.Torrents.normalize({ Title: title, MagnetUri: MAGNET }, 'x');
  assert.equal(Y.Torrents.relevant(movie, n('Матрица / The Matrix (1999) BDRip')), true);
  assert.equal(Y.Torrents.relevant(movie, n('The Matrix Resurrections (2021)')), false);
  assert.equal(Y.Torrents.relevant(movie, n('Другое кино (1999)')), false);
  assert.equal(Y.Torrents.relevant(show, n('Пацаны / The Boys [S04] (2024)')), true);
  assert.equal(Y.Torrents.relevant(show, n('The Boys (1998)')), false);
});

test('facets and filter: counts, quality order, missing season passes', () => {
  const { Y } = load();
  const list = [
    'Show [S01] 1080p | LostFilm',
    'Show [S02] 720p | LostFilm, NewStudio',
    'Show complete 2160p | NewStudio'
  ].map((t, i) => Object.assign(Y.Torrents.normalize({ Title: t, MagnetUri: MAGNET + i, Seeders: i }, 'x'), {}));
  const f = plain(Y.Torrents.facets(list));
  assert.deepEqual(f.voices.map((v) => [v.label, v.count]), [
    ['LostFilm', 2],
    ['NewStudio', 2]
  ]);
  assert.deepEqual(f.qualities, ['4K', '1080p', '720p']);
  assert.deepEqual(f.seasons, [1, 2]);

  const bySeason = Y.Torrents.filter(list, { voice: '', quality: '', season: 2 });
  assert.deepEqual(bySeason.map((t) => t.title), ['Show complete 2160p | NewStudio', 'Show [S02] 720p | LostFilm, NewStudio']);
  const byVoice = Y.Torrents.filter(list, { voice: 'lostfilm', quality: '1080p', season: 0 });
  assert.equal(byVoice.length, 1);
});

test('size and seasons labels', () => {
  const { Y } = load();
  assert.equal(Y.Torrents.size(1536 * 1024 * 1024), '1.5 GB');
  assert.equal(Y.Torrents.size(0), '');
  assert.equal(Y.Torrents.seasonsLabel([1, 2, 3]), 'S1–3');
  assert.equal(Y.Torrents.seasonsLabel([1, 3]), 'S1,3');
});

test('Jackett: searches localized then original title, merges, year added for movies', async () => {
  const { Y, calls } = load({
    appready: true,
    storage: { yopt_jackett_url: '10.0.0.2:9117/', yopt_jackett_key: 'k' },
    routes: (url) => ({
      Results: [{ Title: url.includes('Matrix') ? 'The Matrix 1999' : 'Матрица 1999', MagnetUri: MAGNET }]
    })
  });
  const jk = Y.Sources.list.find((p) => p.id === 'jackett');
  assert.ok(jk, 'registered');
  const { err, value } = await call((cb) => jk.search(movie, cb));
  assert.equal(err, null);
  assert.equal(value.length, 1, 'same magnet merged');
  assert.deepEqual(
    calls.requests.map((r) => r.url),
    [
      'http://10.0.0.2:9117/api/v2.0/indexers/all/results?apikey=k&Query=%D0%9C%D0%B0%D1%82%D1%80%D0%B8%D1%86%D0%B0%201999',
      'http://10.0.0.2:9117/api/v2.0/indexers/all/results?apikey=k&Query=The%20Matrix%201999'
    ]
  );
});

test('Jackett: error is reported when every query fails', async () => {
  const { Y } = load({ appready: true, storage: { yopt_jackett_url: 'http://j' }, routes: () => ({ status: 500 }) });
  const { err } = await call((cb) => Y.Sources.list.find((p) => p.id === 'jackett').search(movie, cb));
  assert.match(err.message, /Jackett: HTTP 500/);
});

test('Prowlarr: array answer normalized', async () => {
  const { Y } = load({
    appready: true,
    storage: { yopt_prowlarr_url: 'http://p', yopt_prowlarr_key: 'k' },
    routes: () => [{ title: 'The Matrix 1999 2160p', indexer: 'i', magnetUrl: MAGNET, seeders: 3 }]
  });
  const { value } = await call((cb) => Y.Sources.list.find((p) => p.id === 'prowlarr').search(show, cb));
  assert.equal(value[0].rel.quality, '4K');
});

test('Lampa parser: used only when enabled in Lampa', async () => {
  const parser = (params, ok) => ok({ Results: [{ Title: params.search + ' 1999', MagnetUri: MAGNET }] });
  const off = load({ parser, appready: true });
  assert.equal(off.Y.Sources.active().length, 0);
  const on = load({ parser, appready: true, storage: { parser_use: true } });
  const lp = on.Y.Sources.active()[0];
  assert.equal(lp.id, 'lampa');
  const { value } = await call((cb) => lp.search(movie, cb));
  assert.equal(value.length, 1, 'same magnet from both queries merged');
  assert.equal(value[0].title, 'Матрица 1999');
});

test('Lampa parser: asked once per title, both titles', async () => {
  const asked = [];
  const parser = (params, ok) => {
    asked.push(params.search);
    ok({ Results: [] });
  };
  const { Y } = load({ parser, appready: true, storage: { parser_use: true } });
  await call((cb) => Y.Sources.active()[0].search(turkish, cb));
  assert.deepEqual(asked, ['Далекий город', 'Uzak Sehir']);
});

test('TorrServer search: RuTor by both titles, its fields normalized', async () => {
  const { Y, calls } = load({
    appready: true,
    storage: { torrserver_url: 'ts:8090' },
    routes: (url) => {
      if (url === 'http://ts:8090/settings') return { EnableRutorSearch: true };
      if (url.startsWith('http://ts:8090/search/'))
        return [
          {
            Title: 'Далекий город / Uzak Sehir [S01] (2024) WEB-DLRip 1080p | Turok1990',
            Size: '1.46 GiB',
            Seed: 12,
            Peer: 3,
            Magnet: MAGNET,
            Tracker: 'rutor'
          }
        ];
    }
  });
  const ts = Y.Sources.active().find((p) => p.id === 'torrserver');
  assert.ok(ts, 'enabled by TorrServer alone');
  const { err, value } = await call((cb) => ts.search(turkish, cb));
  assert.equal(err, null);
  assert.equal(value.length, 1);
  assert.equal(value[0].seeders, 12);
  assert.equal(value[0].size, Math.round(1.46 * 1024 ** 3));
  assert.equal(value[0].hash, 'abcdef0123456789abcdef0123456789abcdef01');
  assert.ok(Y.Torrents.relevant(turkish, value[0]));
  const searched = calls.requests.filter((r) => r.url.includes('/search/')).map((r) => r.url);
  assert.deepEqual(searched, [
    'http://ts:8090/search/?query=' + encodeURIComponent('Далекий город'),
    'http://ts:8090/search/?query=Uzak%20Sehir'
  ]);
});

test('TorrServer search off in its settings: clear error', async () => {
  const { Y } = load({
    appready: true,
    storage: { torrserver_url: 'ts' },
    routes: (url) => (url.endsWith('/settings') ? { EnableRutorSearch: false } : [])
  });
  const { err } = await call((cb) => Y.Sources.active().find((p) => p.id === 'torrserver').search(turkish, cb));
  assert.equal(err.message, 'yopt_ts_search_off');
});

test('relevance ignores diacritics: Şehir matches Sehir', () => {
  const { Y } = load();
  const t = Y.Torrents.normalize({ Title: 'Uzak Sehir [S01] (2024)', MagnetUri: MAGNET }, 'x');
  assert.equal(Y.Torrents.relevant({ id: 1, original_name: 'Uzak Şehir', first_air_date: '2024-11-11' }, t), true);
  assert.deepEqual(plain(Y.Util.queries(turkish)), ['Далекий город', 'Uzak Sehir']);
});

test('size strings to bytes', () => {
  const { Y } = load();
  assert.equal(Y.Torrents.bytes('700 MB'), 700 * 1024 ** 2);
  assert.equal(Y.Torrents.bytes('2,5 ГБ'), 2.5 * 1024 ** 3);
  assert.equal(Y.Torrents.bytes(42), 42);
  assert.equal(Y.Torrents.bytes(''), 0);
});

test('YOPT server: Jackett protocol at its own address and key, listed first', async () => {
  const { Y, calls } = load({
    appready: true,
    storage: { yopt_server_url: '192.168.1.10:9118', yopt_server_key: 'k', yopt_ts_search: false },
    routes: (url) =>
      url.startsWith('http://192.168.1.10:9118/')
        ? { Results: [{ Title: 'Зимородок / Yali Capkini [S01] (2022)', MagnetUri: MAGNET, Seeders: 4, Tracker: 'RuTor' }] }
        : undefined
  });
  const src = Y.Sources.active();
  assert.equal(src[0].id, 'yopt_server');
  const { err, value } = await call((cb) => src[0].search({ id: 2, name: 'Зимородок', original_name: 'Yalı Çapkını', first_air_date: '2022-09-16' }, cb));
  assert.equal(err, null);
  assert.equal(value.length, 1);
  assert.equal(value[0].seeders, 4);
  const urls = calls.requests.map((r) => r.url);
  assert.ok(urls[0].startsWith('http://192.168.1.10:9118/api/v2.0/indexers/all/results?apikey=k&Query='), urls[0]);
});
