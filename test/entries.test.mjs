import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from './harness.mjs';

const { Y } = load();
const E = Y.Entries;
const src = { id: 'x', name: 'X' };

test('height and label read the usual quality names', () => {
  assert.equal(E.height('4K'), 2160);
  assert.equal(E.height('2160p'), 2160);
  assert.equal(E.height('FHD'), 1080);
  assert.equal(E.height('720'), 720);
  assert.equal(E.height('HD'), 720);
  assert.equal(E.height('?'), 0);
  assert.equal(E.label('2160'), '4K');
  assert.equal(E.label('1080'), '1080p');
});

test('qualities: map or list, best first; pick respects the preferred height', () => {
  const qs = E.qualities({ '720p': 'a', '1080p': 'b', '4K': 'c' });
  assert.deepEqual(plain(qs).map((q) => q.label), ['4K', '1080p', '720p']);
  assert.equal(E.pick(qs, '1080').url, 'b');
  assert.equal(E.pick(qs, '').url, 'c');
  assert.equal(E.pick(qs, '360').url, 'c', 'nothing low enough: the best one');
  assert.deepEqual(plain(E.qualities([{ label: '480', url: 'd' }])), [{ label: '480p', url: 'd' }]);
});

test('normalize: needs a link, series need an episode, voice is the group', () => {
  assert.equal(E.normalize(src, { voice: 'A' }, false), null);
  assert.equal(E.normalize(src, { voice: 'A', url: 'u' }, true), null);
  const e = E.normalize(src, { voice: '  Lost  Film ', url: 'u', episode: '3' }, true);
  assert.equal(e.voice, 'Lost Film');
  assert.equal(e.season, 1);
  assert.equal(e.episode, 3);
  assert.equal(e.group, 'x|lostfilm');
  assert.equal(E.normalize(src, { url: 'u' }, false).group, 'x|original');
  assert.ok(E.normalize(src, { resolve: () => {} }, false));
});

test('groups: most episodes first, then quality; seasons and counts', () => {
  const list = [
    { voice: 'B', episode: 1, url: 'u', quality: '720p' },
    { voice: 'A', episode: 1, url: 'u', quality: '1080p' },
    { voice: 'A', episode: 2, url: 'u' },
    { voice: 'A', season: 2, episode: 1, url: 'u' },
    { voice: 'A', episode: 2, url: 'dup' },
    { voice: 'C', episode: 1, url: 'u', quality: '4K' }
  ].map((r) => E.normalize(src, r, true));
  const g = plain(E.groups(list));
  assert.deepEqual(g.map((x) => x.voice), ['A', 'C', 'B']);
  assert.equal(g[0].count, 3);
  assert.deepEqual(g[0].seasons, [1, 2]);
  assert.equal(g[0].quality, '1080p');
  assert.deepEqual(plain(E.episodes(list, 'x|a', 1)).map((e) => e.url), ['u', 'u']);
  assert.deepEqual(plain(E.seasons(list, 'x|a')), [1, 2]);
});

test('stream: resolved links win, quality map only with several', () => {
  const e = E.normalize(src, { url: 'plain', subtitles: [{ label: 'ru', url: 's' }] }, false);
  assert.deepEqual(plain(E.stream(e, {}, '1080')), {
    url: 'plain',
    quality: null,
    subtitles: [{ label: 'ru', url: 's' }],
    headers: null
  });
  const s = plain(E.stream(e, { qualities: { '1080p': 'b', '4K': 'c' } }, '1080'));
  assert.equal(s.url, 'b');
  assert.deepEqual(s.quality, { '4K': 'c', '1080p': 'b' });
  assert.equal(plain(E.stream(e, { url: 'r' }, '1080')).url, 'r');
});
