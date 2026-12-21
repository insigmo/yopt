// Loads dist/yopt.js in a sandbox with a fake Lampa, so tests exercise the
// exact file users install.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const bundle = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'yopt.js'), 'utf8');

// routes: (url, params, body) => {status, body} | body
export function load({ storage = {}, routes = () => ({ status: 404 }), appready = false, parser = null, lampa = {}, globals = {}, before = null } = {}) {
  const calls = { requests: [], components: {}, manifests: [], follows: {}, settings: [] };
  const store = { ...storage };

  class Reguest {
    timeout(ms) {
      this.ms = ms;
    }
    silent(url, ok, err, post, params) {
      const body = post ? JSON.parse(post) : null;
      calls.requests.push({ url, params, body });
      const r = routes(url, params, body);
      const res = r && typeof r === 'object' && 'status' in r ? r : { status: 200, body: r };
      // A 200 without a body fails JSON parsing in jQuery and reaches the error callback.
      const empty = res.status === 200 && res.body === undefined && r && typeof r === 'object' && 'status' in r;
      queueMicrotask(() => (res.status === 200 && !empty ? ok(res.body) : err({ status: res.status })));
    }
    clear() {}
  }

  const Lampa = {
    Reguest,
    Storage: {
      get: (k, d) => (k in store ? store[k] : d),
      set: (k, v) => {
        store[k] = v;
      }
    },
    Utils: { hash: (s) => 'h(' + s + ')' },
    Lang: { add: () => {}, translate: (k) => k },
    Timeline: { view: (hash) => ({ hash, percent: 0 }) },
    Component: { add: (name, c) => (calls.components[name] = c) },
    Listener: { follow: (name, fn) => (calls.follows[name] = fn) },
    SettingsApi: {
      addComponent: (c) => calls.settings.push(c),
      addParam: (p) => calls.settings.push(p)
    }
  };
  if (parser) Lampa.Parser = { get: parser };
  Object.assign(Lampa, lampa);
  Object.defineProperty((Lampa.Manifest = {}), 'plugins', {
    set: (m) => calls.manifests.push(m)
  });

  const window = { Lampa, appready };
  if (before) before(window);
  const ctx = vm.createContext({ window, Lampa, setTimeout, clearTimeout, btoa, JSON, Date, Math, ...globals });
  vm.runInContext(bundle, ctx);
  return { Y: window.YOPT, Lampa, window, calls, store };
}

export const plain = (v) => JSON.parse(JSON.stringify(v));
export const call = (fn) => new Promise((res) => fn((err, value) => res({ err, value })));
