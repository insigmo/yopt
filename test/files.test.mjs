import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from './harness.mjs';

const { Y } = load();
const F = Y.Files;

test('episode numbers from common name styles', () => {
  assert.deepEqual(plain(F.episode('The.Boys.S02E05.1080p.mkv')), { season: 2, episode: 5 });
  assert.deepEqual(plain(F.episode('Show 1x07 Title.avi')), { season: 1, episode: 7 });
  assert.deepEqual(plain(F.episode('Серия 3.mp4')), { season: 0, episode: 3 });
  assert.deepEqual(plain(F.episode('04. Name.mkv')), { season: 0, episode: 4 });
  assert.deepEqual(plain(F.episode('Name [1080p] 06.mkv')), { season: 0, episode: 6 });
  assert.equal(F.episode('Film.1920x1080.mkv').season, 0);
});

test('videos: non-video and samples dropped, seasons from folders, sorted', () => {
  const v = plain(
    F.videos([
      { id: 1, path: 'Show/Season 2/Show.02.mkv', length: 10 },
      { id: 2, path: 'Show/Season 1/Show.01.mkv', length: 10 },
      { id: 3, path: 'Show/Season 1/Show.02.mkv', length: 10 },
      { id: 4, path: 'Show/Season 1/Show.02.srt', length: 1 },
      { id: 5, path: 'Show/Sample/sample.mkv', length: 1 }
    ])
  );
  assert.deepEqual(
    v.map((f) => [f.id, f.season, f.episode]),
    [
      [2, 1, 1],
      [3, 1, 2],
      [1, 2, 2]
    ]
  );
});

test('videos: release season used when names carry none; order numbering for repeats', () => {
  const v = plain(
    F.videos(
      [
        { id: 1, path: 'a/Pilot.mkv', length: 5 },
        { id: 2, path: 'a/Bonus.mkv', length: 5 }
      ],
      3
    )
  );
  assert.deepEqual(
    v.map((f) => [f.season, f.episode, f.name]),
    [
      [3, 1, 'Bonus.mkv'],
      [3, 2, 'Pilot.mkv']
    ]
  );
});

test('natural sort and largest', () => {
  const names = ['ep10.mkv', 'ep2.mkv', 'ep1.mkv'].sort(F.natural);
  assert.deepEqual(names, ['ep1.mkv', 'ep2.mkv', 'ep10.mkv']);
  assert.equal(F.largest([{ size: 1 }, { size: 9, id: 'b' }, { size: 3 }]).id, 'b');
});
