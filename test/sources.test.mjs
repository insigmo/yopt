// Registry, the built-in Jellyfin and Resolver sources, and source scripts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from './harness.mjs';

const show = { id: 7, name: 'Постучись в мою дверь', original_name: 'Sen Çal Kapımı', first_air_date: '2020-07-08' };
const film = { id: 9, title: 'Фильм', original_title: 'Film', release_date: '2021-01-01', imdb_id: 'tt9' };

function search(env, movie) {
  return new Promise((res) => {
    const got = [];
    env.Y.Providers.searchAll(
      movie,
      (p, list) => got.push(...list),
      (results, providers) => res({ got, results, providers })
    );
  });
}

const JF = 'http://jf:8096';
function jellyfin(extra = {}) {
  const tv = {
    Items: [
      { Id: 'other', Name: 'Sen Cal Kapimi', ProductionYear: 1999, ProviderIds: {} },
      { Id: 'S1', Name: 'Sen Çal Kapımı', ProductionYear: 2020, ProviderIds: { Tmdb: '7' } }
    ]
  };
  const audio = (i, title, lang) => ({ Type: 'Audio', Index: i, Title: title, Language: lang });
  const source = (id, height) => ({
    Id: id,
    DefaultAudioStreamIndex: 1,
    MediaStreams: [
      { Type: 'Video', Index: 0, Height: height },
      audio(1, 'Дубляж', 'rus'),
      audio(2, '', 'tur'),
      { Type: 'Subtitle', Index: 3, IsTextSubtitleStream: true, Title: 'Русские' }
    ]
  });
  const eps = {
    Items: [
      { Id: 'E2', IndexNumber: 2, ParentIndexNumber: 1, Name: 'Два', MediaSources: [source('m2', 1080)] },
      { Id: 'E1', IndexNumber: 1, ParentIndexNumber: 1, Name: 'Один', MediaSources: [source('m1', 1080)] },
      { Id: 'V', IndexNumber: 3, ParentIndexNumber: 1, LocationType: 'Virtual' }
    ]
  };
  return load({
    appready: true,
    storage: { yopt_jellyfin_url: 'jf:8096', yopt_jellyfin_key: 'K', ...extra },
    routes: (url) => {
      if (url.startsWith(JF + '/Items?') && /IncludeItemTypes=Series/.test(url)) return tv;
      if (url.startsWith(JF + '/Items?')) return { Items: [{ Id: 'M', Name: 'Film', ProductionYear: 2021, ProviderIds: { Imdb: 'tt9' } }] };
      if (url.startsWith(JF + '/Shows/S1/Episodes')) return eps;
      if (url.startsWith(JF + '/Items/M/PlaybackInfo')) return { MediaSources: [source('a', 1080), source('b', 2160)] };
      return { status: 404 };
    }
  });
}

test('registry: built-ins register, only configured ones are active', () => {
  const env = load({ appready: true });
  assert.deepEqual(plain(env.Y.Providers.list.map((p) => p.id)), ['jellyfin', 'resolver']);
  assert.equal(env.Y.Providers.active().length, 0);
  const titles = env.calls.settings.filter((s) => s.param && s.param.type === 'title').map((s) => s.field.name);
  assert.deepEqual(plain(titles), ['Jellyfin / Emby', 'Resolver']);
});

test('jellyfin series: finds by TMDB id, audio tracks become voices, episodes sorted', async () => {
  const env = jellyfin();
  const { got } = await search(env, show);
  const groups = plain(env.Y.Entries.groups(got));
  assert.deepEqual(groups.map((g) => g.voice), ['Дубляж', 'Türkçe']);
  assert.equal(groups[0].count, 2);
  const eps = env.Y.Entries.episodes(got, 'jellyfin|дубляж', 1);
  assert.deepEqual(eps.map((e) => e.name), ['Один', 'Два']);
  assert.match(eps[0].qualities[0].url, /\/Videos\/E1\/stream\?static=true&MediaSourceId=m1&api_key=K$/);
  const tur = env.Y.Entries.episodes(got, 'jellyfin|turkce', 1)[0];
  assert.match(tur.qualities[0].url, /\/Videos\/E1\/master\.m3u8\?MediaSourceId=m1&AudioStreamIndex=2&/);
  assert.equal(eps[0].subtitles[0].label, 'Русские');
});

test('jellyfin movie: two versions become one voice with two qualities', async () => {
  const env = jellyfin();
  const { got } = await search(env, film);
  const dub = got.find((e) => e.voice === 'Дубляж');
  assert.deepEqual(plain(dub.qualities).map((q) => q.label), ['4K', '1080p']);
  assert.equal(dub.quality, '4K');
});

test('resolver: query string, template, resolve URL fetched on the device', async () => {
  const seen = [];
  const env = load({
    appready: true,
    storage: { yopt_resolver_url: 'http://r/resolve\nhttp://t/{type}/{tmdb}.json', yopt_resolver_key: 'k' },
    routes: (url) => {
      seen.push(url);
      if (url.startsWith('http://r/resolve?')) return { entries: [{ voice: 'A', episode: 1, resolve: 'http://r/play/1' }] };
      if (url.startsWith('http://t/tv/7.json')) return [{ voice: 'B', season: 2, episode: 4, url: 'http://cdn/b.m3u8' }];
      if (url === 'http://r/play/1') return { qualities: { '720p': 'http://cdn/a720', '1080p': 'http://cdn/a1080' } };
      return { status: 404 };
    }
  });
  const { got } = await search(env, show);
  assert.equal(got.length, 2);
  assert.ok(seen.some((u) => u.startsWith('http://r/resolve?tmdb=7&type=tv&title=') && /&key=k$/.test(u)));
  assert.ok(seen.includes('http://t/tv/7.json?key=k'));
  const a = got.find((e) => e.voice === 'A');
  const res = await new Promise((r) => env.Y.Providers.resolve(a, (err, v) => r(v)));
  assert.equal(env.Y.Entries.stream(a, res, '1080').url, 'http://cdn/a1080');
});

test('a failing source is reported, others still answer', async () => {
  const env = load({
    appready: true,
    storage: { yopt_resolver_url: 'http://down', yopt_jellyfin_url: 'jf:8096', yopt_jellyfin_key: 'K' },
    routes: (url) => (url.startsWith(JF) ? { Items: [] } : { status: 0 })
  });
  const { results, providers } = await search(env, film);
  assert.equal(
    env.Y.Component.report(results, providers),
    'yopt_searched: Jellyfin / Emby (0), Resolver: no answer (network or CORS)'
  );
});

test('source scripts: queued before YOPT and registered after it', () => {
  const custom = { id: 'My Src', name: 'Mine', settings: [{ key: 'url', name: 'Address' }], search: (ctx, cb) => cb(null, []) };
  const env = load({ appready: true, globals: {}, before: (window) => (window.YOPT_PROVIDERS = [custom]) });
  assert.ok(env.Y.Providers.list.some((p) => p.id === 'my_src'));
  env.window.YOPT_PROVIDERS.push({ id: 'late', search: (ctx, cb) => cb(null, [{ url: 'u' }]) });
  assert.ok(env.Y.Providers.list.some((p) => p.id === 'late'));
  assert.ok(env.calls.settings.some((s) => s.param && s.param.name === 'yopt_my_src_url'));
  assert.equal(env.Y.Providers.active().map((p) => p.id).join(), 'my_src,late', 'no enabled(): on by default');
});

test('the source template in examples/ registers and answers', async () => {
  const { readFileSync } = await import('node:fs');
  const code = readFileSync(new URL('../examples/source-template.js', import.meta.url), 'utf8');
  const env = load({
    appready: true,
    storage: { yopt_my_source_url: 'https://api.local/' },
    routes: (url) => {
      if (url === 'https://api.local/title/7?type=tv') return { voices: [{ name: 'Дубляж', episodes: [{ s: 1, e: 1, file: '/a' }] }] };
      if (url === 'https://api.local/play/a') return { qualities: { '720p': 'http://cdn/a' } };
      return { status: 404 };
    }
  });
  new Function('window', code)(env.window);
  const { got } = await search(env, show);
  assert.equal(got.length, 1);
  const res = await new Promise((r) => env.Y.Providers.resolve(got[0], (err, v) => r(v)));
  assert.equal(env.Y.Entries.stream(got[0], res, '1080').url, 'http://cdn/a');
});
