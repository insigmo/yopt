import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const { Y } = load();
const C = Y.Component;

test('pickEpisode: continue last, jump past a finished one, else first unwatched', () => {
  const eps = [1, 2, 3].map((n) => ({ season: 1, episode: n }));
  const none = [{ percent: 0 }, { percent: 0 }, { percent: 0 }];
  assert.equal(C.pickEpisode(eps, { season: 1, episode: 2 }, none), 1);
  assert.equal(C.pickEpisode(eps, { season: 1, episode: 2 }, [{}, { percent: 95 }, {}]), 2);
  assert.equal(C.pickEpisode(eps, { season: 1, episode: 3 }, [{}, {}, { percent: 95 }]), 2);
  assert.equal(C.pickEpisode(eps, {}, [{ percent: 100 }, { percent: 10 }, {}]), 1);
  assert.equal(C.pickEpisode([], {}, []), -1);
});

test('report: counts per source, errors, timeouts', () => {
  const providers = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];
  const text = C.report(
    [
      { index: 0, value: [1, 2] },
      { index: 1, error: { message: 'HTTP 0' } }
    ],
    providers
  );
  assert.equal(text, 'yopt_searched: A (2), B: HTTP 0, C: timeout');
});
