import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from './harness.mjs';

const { Y } = load();
const R = Y.Release;

test('rutor style: seasons range, quality, voices after the bar', () => {
  const r = plain(R.parse('Пацаны / The Boys [S01-04] (2019-2024) WEB-DL 1080p от селезень | LostFilm, HDRezka Studio'));
  assert.deepEqual(r.seasons, [1, 2, 3, 4]);
  assert.equal(r.quality, '1080p');
  assert.equal(r.source, 'WEB-DL');
  assert.deepEqual(r.voices, ['LostFilm', 'HDRezka']);
  assert.deepEqual(r.years, [2019, 2024]);
});

test('rutracker style: "Сезон: 1-4", voice kinds in the title', () => {
  const r = plain(
    R.parse('The Boys / Пацаны / Сезон: 1-4 / Серии: 1-8 из 8 [2019, США, WEB-DL 2160p, HDR] MVO (LostFilm) + Original + Sub')
  );
  assert.deepEqual(r.seasons, [1, 2, 3, 4]);
  assert.equal(r.quality, '4K');
  assert.equal(r.hdr, true);
  assert.deepEqual(r.voices.sort(), ['LostFilm', 'Многоголосый', 'Оригинал', 'Субтитры'].sort());
});

test('rutracker codes after the bar', () => {
  assert.deepEqual(plain(R.voices('Movie (2020) BDRip 720p | D, P, A, Sub')), [
    'Субтитры',
    'Дубляж',
    'Многоголосый',
    'Авторский'
  ]);
});

test('episode ranges are not season ranges', () => {
  assert.deepEqual(plain(R.seasons('Show S02E01-10 1080p')), [2]);
  assert.deepEqual(plain(R.seasons('Show S01-S03')), [1, 2, 3]);
  assert.deepEqual(plain(R.seasons('Тьма 2 сезон')), [2]);
  assert.deepEqual(plain(R.seasons('Dark Season 3')), [3]);
  assert.deepEqual(plain(R.seasons('The Matrix 1999 1080p x265')), []);
});

test('tech tokens after the bar are not voices', () => {
  assert.deepEqual(plain(R.voices('Film (2021) | 1080p, HEVC, Кубик в Кубе')), ['Кубик в Кубе']);
});

test('quality fallbacks', () => {
  assert.equal(R.quality('Film DVDRip'), 'SD');
  assert.equal(R.quality('Film 720p'), '720p');
  assert.equal(R.quality('Film'), '');
});
