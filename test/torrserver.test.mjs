import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, call } from './harness.mjs';

const movie = { id: 1, title: 'Фильм', poster_path: '/p.jpg' };

test('base: Lampa settings, second address, own override', () => {
  assert.equal(load({ storage: { torrserver_url: '192.168.1.5:8090/' } }).Y.TS.base(), 'http://192.168.1.5:8090');
  assert.equal(
    load({ storage: { torrserver_url: 'a', torrserver_url_two: 'https://b', torrserver_use_link: 'two' } }).Y.TS.base(),
    'https://b'
  );
  assert.equal(load({ storage: { torrserver_url: 'a', yopt_ts_url: 'c:1' } }).Y.TS.base(), 'http://c:1');
});

test('add: posts magnet, returns lower-case hash, basic auth header', async () => {
  const { Y, calls } = load({
    storage: { torrserver_url: 'ts', torrserver_auth: true, torrserver_login: 'u', torrserver_password: 'p' },
    routes: () => ({ hash: 'ABC' })
  });
  const { value } = await call((cb) => Y.TS.add({ magnet: 'magnet:?x', title: 't' }, movie, cb));
  assert.equal(value, 'abc');
  const req = calls.requests[0];
  assert.equal(req.url, 'http://ts/torrents');
  assert.equal(req.body.action, 'add');
  assert.equal(req.body.link, 'magnet:?x');
  assert.equal(req.body.save_to_db, false);
  assert.equal(req.params.headers.Authorization, 'Basic ' + btoa('u:p'));
});

test('files: polls until metadata arrives', async () => {
  let n = 0;
  const { Y } = load({
    storage: { torrserver_url: 'ts' },
    routes: () => (++n < 2 ? { hash: 'h' } : { file_stats: [{ id: 1, path: 'a.mkv', length: 1 }] })
  });
  const { err, value } = await call((cb) => Y.TS.files('h', 10000, () => false, cb));
  assert.equal(err, null);
  assert.equal(value.length, 1);
  assert.equal(n, 2);
});

test('files: stops when cancelled', async () => {
  const { Y, calls } = load({ storage: { torrserver_url: 'ts' }, routes: () => ({}) });
  let fired = false;
  Y.TS.files('h', 10000, () => true, () => (fired = true));
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(fired, false);
  assert.equal(calls.requests.length, 0);
});

test('stream: file name encoded, credentials in URL when auth is on', () => {
  const plainTs = load({ storage: { torrserver_url: 'ts:8090' } }).Y.TS;
  assert.equal(plainTs.stream('h', { id: 3, name: 'A B.mkv' }), 'http://ts:8090/stream/A%20B.mkv?link=h&index=3&play');
  const authTs = load({
    storage: { torrserver_url: 'ts', torrserver_auth: 'true', torrserver_login: 'u@x', torrserver_password: 'p' }
  }).Y.TS;
  assert.equal(authTs.stream('h', { id: 1, name: 'a.mkv' }), 'http://u%40x:p@ts/stream/a.mkv?link=h&index=1&play');
});

test('enableRutor: sends every current setting back with RuTor search on; empty 200 is success', async () => {
  const sets = { CacheSize: 123, EnableDLNA: true, EnableRutorSearch: false, TorznabUrls: [{ Host: 'h' }] };
  const { Y, calls } = load({
    storage: { torrserver_url: 'ts' },
    routes: (url, params, body) => {
      if (url === 'http://ts/settings' && body.action === 'get') return sets;
      if (url === 'http://ts/settings' && body.action === 'set') return { status: 200 };
    }
  });
  const { err } = await call((cb) => Y.TS.enableRutor(cb));
  assert.equal(err, null);
  const set = calls.requests.find((r) => r.body && r.body.action === 'set');
  assert.deepEqual(set.body.sets, { ...sets, EnableRutorSearch: true });
});

test('enableRutor: old TorrServer without the setting is refused, nothing written', async () => {
  const { Y, calls } = load({ storage: { torrserver_url: 'ts' }, routes: () => ({ CacheSize: 1 }) });
  const { err } = await call((cb) => Y.TS.enableRutor(cb));
  assert.match(err.message, /no RuTor search/);
  assert.equal(calls.requests.filter((r) => r.body && r.body.action === 'set').length, 0);
});
