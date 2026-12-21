import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const plain = (v) => JSON.parse(JSON.stringify(v));

test('start registers component, manifest, settings and card hook', () => {
  const { calls } = load({ appready: true });
  assert.ok(calls.components.yopt);
  assert.equal(calls.manifests.length, 1);
  assert.equal(calls.manifests[0].component, 'yopt');
  assert.ok(calls.follows.full);
  assert.ok(calls.settings.length >= 3);
});

test('waits for app ready when Lampa is not ready yet', () => {
  const { calls } = load({ appready: false });
  assert.equal(calls.manifests.length, 0);
  calls.follows.app({ type: 'ready' });
  assert.equal(calls.manifests.length, 1);
});

test('isSeries and year', () => {
  const { Y } = load();
  assert.equal(Y.Util.isSeries({ title: 'A', release_date: '2010-01-01' }), false);
  assert.equal(Y.Util.isSeries({ name: 'A', original_name: 'A', first_air_date: '2011-01-01' }), true);
  assert.equal(Y.Util.year({ first_air_date: '2011-05-01' }), 2011);
  assert.equal(Y.Util.year({}), 0);
});

test('titles: original first, duplicates dropped', () => {
  const { Y } = load();
  assert.deepEqual(plain(Y.Util.titles({ title: 'Ёлки', original_title: 'Елки' })), ['Елки']);
  assert.deepEqual(plain(Y.Util.titles({ title: 'Матрица', original_title: 'The Matrix' })), [
    'The Matrix',
    'Матрица'
  ]);
});

test('hash matches the key Lampa uses for its own timelines', () => {
  const { Y } = load();
  const m = { original_name: 'Dark', name: 'Тьма' };
  assert.equal(Y.Util.hash(m), 'h(Dark)');
  assert.equal(Y.Util.hash(m, 2, 5), 'h(25Dark)');
  assert.equal(Y.Util.hash(m, 12, 5), 'h(12:5Dark)');
});

test('qs skips empty values and encodes', () => {
  const { Y } = load();
  assert.equal(Y.Util.qs({ a: 'x y', b: '', c: null, d: 0 }), '?a=x%20y&d=0');
  assert.equal(Y.Util.qs({}), '');
});

test('parallel: results in arrival order, thrown task becomes an error', async () => {
  const { Y } = load();
  const seen = [];
  const results = await new Promise((done) =>
    Y.Util.parallel(
      [
        (cb) => setTimeout(() => cb(null, 'slow'), 20),
        (cb) => cb(null, 'fast'),
        () => {
          throw new Error('boom');
        }
      ],
      1000,
      (r) => seen.push(r.value || r.error.message),
      done
    )
  );
  assert.deepEqual(seen, ['fast', 'boom', 'slow']);
  assert.equal(results.length, 3);
});

test('parallel: timeout cuts slow tasks and fires done once', async () => {
  const { Y } = load();
  let doneCount = 0;
  const results = await new Promise((done) =>
    Y.Util.parallel(
      [(cb) => cb(null, 1), () => {}],
      30,
      null,
      (r) => {
        doneCount++;
        done(r);
      }
    )
  );
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(results.length, 1);
  assert.equal(doneCount, 1);
});

test('parallel: empty task list finishes at once', () => {
  const { Y } = load();
  let called = false;
  Y.Util.parallel([], 1000, null, () => (called = true));
  assert.equal(called, true);
});

test('prefs: separate keys for movie and tv, merge, survive string storage', () => {
  const { Y, store } = load({ storage: { yopt_choice: '{"mv_1":{"source":"x","t":1}}' } });
  assert.equal(Y.Prefs.key({ id: 1, title: 'A' }), 'mv_1');
  assert.equal(Y.Prefs.key({ id: 1, name: 'A', first_air_date: '2000' }), 'tv_1');
  assert.equal(Y.Prefs.get('mv_1').source, 'x');
  Y.Prefs.set('mv_1', { season: 2 });
  assert.equal(store.yopt_choice.mv_1.source, 'x');
  assert.equal(store.yopt_choice.mv_1.season, 2);
});

test('prefs: oldest entries pruned past the limit', () => {
  const { Y, store } = load();
  Y.Prefs.LIMIT = 3;
  for (let i = 0; i < 5; i++) {
    Y.Prefs.set('k' + i, { n: i });
    store.yopt_choice['k' + i].t = i; // deterministic age
  }
  Y.Prefs.set('k5', {});
  assert.deepEqual(Object.keys(store.yopt_choice).sort(), ['k3', 'k4', 'k5']);
});
