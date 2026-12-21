import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const { Y } = load();
const C = Y.Component;
const m = (id, item) => ({ adapter: { id }, item: { id: item } });

test('pickMatch: remembered source wins, waits for it, else first', () => {
  assert.equal(C.pickMatch([], {}), -1);
  assert.equal(C.pickMatch([m('a', 1), m('b', 2)], {}), 0);
  assert.equal(C.pickMatch([m('a', 1), m('b', 2)], { source: 'b', item: 2 }), 1);
  assert.equal(C.pickMatch([m('a', 1)], { source: 'b', item: 2 }), -1);
});

test('pickVoice: remembered, else first, none when no voices', () => {
  const v = [{ id: 'x' }, { id: 'y' }];
  assert.equal(C.pickVoice(v, 'y'), 'y');
  assert.equal(C.pickVoice(v, 'z'), 'x');
  assert.equal(C.pickVoice([], 'y'), null);
});

test('pickSeason: remembered, else first real season, specials last resort', () => {
  const s = [{ number: 0 }, { number: 1 }, { number: 2 }];
  assert.equal(C.pickSeason(s, 2), 2);
  assert.equal(C.pickSeason(s, undefined), 1);
  assert.equal(C.pickSeason([{ number: 0 }], 3), 0);
  assert.equal(C.pickSeason([], 1), -1);
});

test('pickEpisode: continue last, jump past a finished one, else first unwatched', () => {
  const eps = [1, 2, 3].map((n) => ({ season: 1, episode: n }));
  const none = [{ percent: 0 }, { percent: 0 }, { percent: 0 }];
  assert.equal(C.pickEpisode(eps, { season: 1, episode: 2 }, none), 1);
  assert.equal(C.pickEpisode(eps, { season: 1, episode: 2 }, [{}, { percent: 95 }, {}]), 2);
  assert.equal(C.pickEpisode(eps, { season: 1, episode: 3 }, [{}, {}, { percent: 95 }]), 2);
  assert.equal(C.pickEpisode(eps, {}, [{ percent: 100 }, { percent: 10 }, {}]), 1);
  assert.equal(C.pickEpisode([], {}, []), -1);
});

test('playlist: failed links dropped, titles and timelines per episode', () => {
  const eps = [
    { season: 1, episode: 1, title: 'Pilot' },
    { season: 1, episode: 2 }
  ];
  const list = C.playlist({ original_name: 'X' }, eps, [
    { index: 1, error: null, value: { url: 'u2', quality: {}, subtitles: [] } },
    { index: 0, error: new Error('x') }
  ]);
  assert.equal(list.length, 1);
  assert.equal(list[0].index, 1);
  assert.equal(list[0].title, 'S01E02');
  assert.equal(list[0].timeline.hash, 'h(12X)');
});
