import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const { Y } = load({ storage: { torrserver_url: '127.0.0.1:8090' } });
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
  const parsers = [{ name: 'TorrServer' }, { name: 'Lampa' }, { name: 'Jackett' }];
  const text = C.report(
    [
      { index: 0, value: [] },
      { index: 1, error: { message: 'Lampa: HTTP 0' } }
    ],
    parsers
  );
  assert.equal(text, 'yopt_searched: TorrServer (0), Lampa: HTTP 0, Jackett: timeout');
});

test('playlist: TorrServer stream per episode, Lampa timeline keys', () => {
  const list = C.playlist({ original_name: 'X', name: 'Икс' }, 'abc', [
    { id: 1, name: 'X.S01E01.mkv', season: 1, episode: 1 },
    { id: 2, name: 'X.S01E02.mkv', season: 1, episode: 2 }
  ]);
  assert.equal(list.length, 2);
  assert.equal(list[1].title, 'S01E02 · Икс');
  assert.equal(list[1].url, 'http://127.0.0.1:8090/stream/X.S01E02.mkv?link=abc&index=2&play');
  assert.equal(list[1].timeline.hash, 'h(12X)');
});
