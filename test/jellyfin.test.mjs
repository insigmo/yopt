import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const plain = (v) => JSON.parse(JSON.stringify(v));
const BASE = 'https://jf.test';
const storage = { yopt_jf_url: BASE + '/', yopt_jf_token: 'tok en' };
const movie = { id: 603, title: 'Матрица', original_title: 'The Matrix', release_date: '1999-03-30' };
const show = { id: 1399, name: 'Игра престолов', original_name: 'Game of Thrones', first_air_date: '2011-04-17' };

const call = (fn) => new Promise((res) => fn((err, value) => res({ err, value })));

test('disabled until url and token are set', () => {
  const { Y } = load();
  assert.equal(new Y.Jellyfin().enabled(), false);
  const { Y: Y2 } = load({ storage });
  assert.equal(new Y2.Jellyfin().enabled(), true);
});

test('search: exact TMDB match, token sent as header', async () => {
  const { Y, calls } = load({
    storage,
    routes: (url) => {
      if (url.startsWith(BASE + '/Users/Me')) return { Id: 'u1' };
      if (url.includes('AnyProviderIdEquals=Tmdb.603'))
        return {
          Items: [
            { Id: 'a', Name: 'Other', ProviderIds: { Tmdb: '1' } },
            { Id: 'm', Name: 'The Matrix', ProductionYear: 1999, Type: 'Movie', ProviderIds: { Tmdb: '603' } }
          ]
        };
    }
  });
  const { err, value } = await call((cb) => new Y.Jellyfin().search(movie, cb));
  assert.equal(err, null);
  assert.deepEqual(plain(value), [{ id: 'm', title: 'The Matrix', year: 1999, series: false }]);
  assert.equal(calls.requests[0].params.headers['X-Emby-Token'], 'tok en');
  assert.ok(calls.requests.every((r) => !r.url.includes('//Users')), 'trailing slash trimmed');
});

test('search: falls back to title + year when provider filter is ignored', async () => {
  const { Y } = load({
    storage,
    routes: (url) => {
      if (url.includes('/Users/Me')) return { Id: 'u1' };
      if (url.includes('AnyProviderIdEquals')) return { Items: [{ Id: 'x', Name: 'Random', ProviderIds: {} }] };
      if (url.includes('searchTerm=The%20Matrix'))
        return {
          Items: [
            { Id: 'm1', Name: 'The Matrix', ProductionYear: 1999, Type: 'Movie' },
            { Id: 'm2', Name: 'The Matrix', ProductionYear: 2021, Type: 'Movie' }
          ]
        };
    }
  });
  const { value } = await call((cb) => new Y.Jellyfin().search(movie, cb));
  assert.deepEqual(
    plain(value).map((i) => i.id),
    ['m1']
  );
});

test('search: tries the localized title after the original', async () => {
  const { Y } = load({
    storage,
    routes: (url) => {
      if (url.includes('/Users/Me')) return { Id: 'u1' };
      if (url.includes('AnyProviderIdEquals')) return { Items: [] };
      if (url.includes('searchTerm=' + encodeURIComponent('Матрица')))
        return { Items: [{ Id: 'ru', Name: 'Матрица', ProductionYear: 1999, Type: 'Movie' }] };
      return { Items: [] };
    }
  });
  const { value } = await call((cb) => new Y.Jellyfin().search(movie, cb));
  assert.equal(value[0].id, 'ru');
});

test('search: HTTP error is reported, not swallowed', async () => {
  const { Y } = load({ storage, routes: () => ({ status: 401 }) });
  const { err } = await call((cb) => new Y.Jellyfin().search(movie, cb));
  assert.match(err.message, /401/);
});

test('series: seasons sorted, episodes carry media for instant links', async () => {
  const { Y } = load({
    storage,
    routes: (url) => {
      if (url.includes('/Users/Me')) return { Id: 'u1' };
      if (url.includes('/Seasons'))
        return {
          Items: [
            { Id: 's2', IndexNumber: 2, Name: 'Season 2' },
            { Id: 's0', IndexNumber: 0, Name: 'Specials' },
            { Id: 's1', IndexNumber: 1, Name: 'Season 1' }
          ]
        };
      if (url.includes('/Episodes') && url.includes('seasonId=s1'))
        return {
          Items: [{ Id: 'e1', Name: 'Winter Is Coming', IndexNumber: 1, ParentIndexNumber: 1, MediaSources: [{ Id: 'ms1' }] }]
        };
    }
  });
  const jf = new Y.Jellyfin();
  const item = { id: 'got', series: true };
  const info = await call((cb) => jf.info(item, cb));
  assert.deepEqual(plain(info.value.seasons).map((s) => s.number), [0, 1, 2]);

  const eps = await call((cb) => jf.episodes(item, info.value.seasons[1], null, cb));
  assert.equal(eps.value[0].episode, 1);

  const s = await call((cb) => jf.stream(item, eps.value[0], null, cb));
  assert.match(s.value.url, /\/Videos\/e1\/stream\?static=true&mediaSourceId=ms1&api_key=tok%20en&ApiKey=tok%20en$/);
});

test('movie stream: fetched by id when no media cached', async () => {
  const { Y, calls } = load({
    storage,
    routes: (url) => {
      if (url.includes('/Users/Me')) return { Id: 'u1' };
      if (url.includes('ids=m')) return { Items: [{ Id: 'm', MediaSources: [{ Id: 'ms', Container: 'mkv' }] }] };
    }
  });
  const s = await call((cb) => new Y.Jellyfin().stream({ id: 'm' }, null, null, cb));
  assert.match(s.value.url, /^https:\/\/jf\.test\/Videos\/m\/stream\.mkv\?static=true&mediaSourceId=ms&/);
  assert.ok(calls.requests.some((r) => r.url.includes('Fields=MediaSources')));
});

test('streamInfo: quality per version, external text subs only', () => {
  const { Y } = load();
  const info = Y.Jellyfin.streamInfo(BASE, 't', 'i', [
    { Id: 'sd', Container: 'mp4', MediaStreams: [{ Type: 'Video', Height: 480 }] },
    {
      Id: 'hd',
      Container: 'mkv,webm',
      MediaStreams: [
        { Type: 'Video', Height: 1080 },
        { Type: 'Subtitle', Index: 3, IsExternal: true, IsTextSubtitleStream: true, DisplayTitle: 'Rus' },
        { Type: 'Subtitle', Index: 4, IsExternal: false, IsTextSubtitleStream: true },
        { Type: 'Subtitle', Index: 5, IsExternal: true, IsTextSubtitleStream: false }
      ]
    }
  ]);
  assert.match(info.url, /stream\.mkv\?static=true&mediaSourceId=hd/);
  assert.deepEqual(Object.keys(info.quality), ['1080p', '480p']);
  assert.equal(info.subtitles.length, 1);
  assert.equal(info.subtitles[0].label, 'Rus');
  assert.match(info.subtitles[0].url, /\/Videos\/i\/hd\/Subtitles\/3\/0\/Stream\.vtt\?api_key=t/);
});

test('streamInfo: single version gives no quality menu; no sources still plays', () => {
  const { Y } = load();
  const one = Y.Jellyfin.streamInfo(BASE, 't', 'i', [{ Id: 'a', MediaStreams: [{ Type: 'Video', Height: 720 }] }]);
  assert.deepEqual(plain(one.quality), {});
  const none = Y.Jellyfin.streamInfo(BASE, 't', 'i', []);
  assert.equal(none.url, BASE + '/Videos/i/stream?static=true&api_key=t&ApiKey=t');
});

test('pick: strict mode keeps only TMDB matches', () => {
  const { Y } = load();
  const items = [{ Id: 'a', Name: 'The Matrix', ProductionYear: 1999 }];
  assert.equal(Y.Jellyfin.pick(items, movie, true).length, 0);
  assert.equal(Y.Jellyfin.pick(items, movie, false).length, 1);
  assert.equal(Y.Jellyfin.pick([{ Id: 'b', Name: 'Game of Thrones', ProductionYear: 2011 }], show, false).length, 1);
});
