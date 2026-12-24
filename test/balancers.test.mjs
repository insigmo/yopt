// examples/sources/balancers.js: address templates, the JSON walk, player pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load, plain } from './harness.mjs';

// The shipped list is the user's to edit, so the tests bring their own.
const LIST = "var BALANCERS = [{ id: 'balancer_1', name: 'One' }, { id: 'balancer_2', name: 'Two', open: true }];";
const source = readFileSync(new URL('../examples/sources/balancers.js', import.meta.url), 'utf8');
const code = source.replace(/var BALANCERS = \[[\s\S]*?\];/, LIST);
assert.ok(code.includes(LIST), 'the BALANCERS list was not found');
const WD = 'https://query.wikidata.org/sparql?';
const wd = (...rows) => ({
  results: { bindings: rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, value]) => [k, { value }]))) }
});
const show = { id: 7, name: 'Сериал', original_name: 'Show', first_air_date: '2020-07-08' };
const film = { id: 9, title: 'Фильм', original_title: 'Film', release_date: '2021-01-01', imdb_id: 'tt9' };

function env(storage, routes) {
  const e = load({ appready: true, storage, routes });
  new Function('window', code)(e.window);
  return e;
}

function search(e, movie) {
  return new Promise((res) => {
    const got = [];
    e.Y.Providers.searchAll(movie, (p, list) => got.push(...list), () => res(got));
  });
}

test('balancers register, stay off until an address (and a token) is set', () => {
  const e = env({ yopt_balancer_2_api: 'http://b2/{tmdb}' });
  const ids = e.Y.Providers.list.map((p) => p.id);
  assert.ok(ids.includes('balancer_1') && ids.includes('balancer_2'));
  assert.deepEqual(plain(e.Y.Providers.active().map((p) => p.id)), ['balancer_2']);
});

test('series: template filled, voice inherited, episodes resolved from the player page', async () => {
  const seen = [];
  const e = env({ yopt_balancer_2_api: 'http://b2/{type}/{tmdb}' }, (url) => {
    seen.push(url);
    if (url === 'http://b2/tv/7')
      return { translation: 'Дубляж', seasons: { 1: { 1: { iframe: '//player/e1' }, 2: { iframe: '//player/e2' } } } };
    if (url === 'https://player/e1') return '<script>file:"https:\\/\\/cdn\\/v\\/720.mp4",hd:"https://cdn/v/1080.m3u8"</script>';
    return { status: 404 };
  });
  const got = await search(e, show);
  assert.equal(got.length, 2);
  assert.deepEqual(plain(e.Y.Entries.groups(got).map((g) => g.voice)), ['Дубляж']);
  const eps = e.Y.Entries.episodes(got, 'balancer_2|дубляж', 1);
  assert.deepEqual(eps.map((x) => x.episode), [1, 2]);
  const res = await new Promise((r) => e.Y.Providers.resolve(eps[0], (err, v) => r(v)));
  assert.equal(e.Y.Entries.stream(eps[0], res, '1080').url, 'https://cdn/v/1080.m3u8');
  assert.equal(e.Y.Entries.stream(eps[0], res, '720').url, 'https://cdn/v/720.mp4');
});

test('movie: plain address gets ids and token appended, direct links skip resolve', async () => {
  const seen = [];
  const e = env({ yopt_balancer_1_api: 'http://b1/list', yopt_balancer_1_token: 'T' }, (url) => {
    seen.push(url);
    if (url.startsWith('http://b1/list?')) return [{ file: 'http://cdn/f.m3u8', quality: '1080p', translation: 'Многоголосый' }];
    return { status: 404 };
  });
  const got = await search(e, film);
  assert.equal(seen.find((u) => !u.startsWith(WD)), 'http://b1/list?imdb_id=tt9&tmdb_id=9&title=%D0%A4%D0%B8%D0%BB%D1%8C%D0%BC&token=T');
  assert.equal(got.length, 1);
  assert.equal(got[0].voice, 'Многоголосый');
  assert.ok(!got[0].resolve);
  assert.equal(got[0].url, 'http://cdn/f.m3u8');
});

test('a template needing an id nobody knows sends no request to the balancer', async () => {
  const seen = [];
  const e = env({ yopt_balancer_1_api: 'http://b1/?kp={kp}&t={token}', yopt_balancer_1_token: 'T' }, (url) => {
    seen.push(url);
    return { status: 404 };
  });
  const got = await search(e, film);
  assert.equal(got.length, 0);
  assert.equal(seen.length, 1);
  assert.ok(seen[0].startsWith(WD));
});

test('missing ids come from Wikidata by TMDB id, once per title', async () => {
  const seen = [];
  const e = env({ yopt_balancer_2_api: 'http://b2/{kp}/{imdb}' }, (url) => {
    seen.push(url);
    if (url.startsWith(WD)) return wd({ kp: '404900', imdb: 'tt77' });
    return [{ file: 'http://cdn/f.m3u8', season: 1, episode: 1 }];
  });
  assert.equal((await search(e, show)).length, 1);
  assert.match(decodeURIComponent(seen[0]), /wdt:P4983 "7"/);
  assert.equal(seen[1], 'http://b2/404900/tt77');
  await search(e, show);
  assert.equal(seen.filter((u) => u.startsWith(WD)).length, 1);
});

test('no lookup when the ids are not needed or the card is not from TMDB; conflicting ids are dropped', async () => {
  const run = async (api, movie) => {
    const seen = [];
    const e = env({ yopt_balancer_2_api: api }, (url) => {
      seen.push(url);
      return url.startsWith(WD) ? wd({ kp: '1' }, { kp: '2' }) : [];
    });
    await search(e, movie);
    return seen.map((u) => (u.startsWith(WD) ? 'wd' : u));
  };
  assert.deepEqual(await run('http://b2/{imdb}', film), ['http://b2/tt9']);
  assert.deepEqual(await run('http://b2/{kp}', { ...film, source: 'other' }), []);
  assert.deepEqual(await run('http://b2/{kp}', film), ['wd']);
});

test('token in a header: sent to the API only, kept out of the address', async () => {
  const run = async (header) => {
    const e = env(
      { yopt_balancer_1_api: 'http://b1/list', yopt_balancer_1_token: 'T', yopt_balancer_1_header: header },
      (url) => {
        if (url.startsWith('http://b1/')) return [{ iframe: 'http://player/x' }];
        return url === 'http://player/x' ? 'file:"http://cdn/720.mp4"' : { status: 404 };
      }
    );
    const [item] = await search(e, film);
    await new Promise((r) => e.Y.Providers.resolve(item, r));
    const call = (p) => e.calls.requests.find((r) => r.url.startsWith(p));
    assert.doesNotMatch(call('http://b1/').url, /token/);
    assert.deepEqual(plain(call('http://player/').params.headers), { Referer: 'http://player/x' });
    assert.ok(!call(WD).params.headers);
    return plain(call('http://b1/').params.headers);
  };
  assert.deepEqual(await run('Authorization: Bearer {token}'), { Authorization: 'Bearer T' });
  assert.deepEqual(await run('X-Api-Key'), { 'X-Api-Key': 'T' });
});
