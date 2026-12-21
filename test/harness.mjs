// Loads dist/yopt.js in a sandbox with a fake Lampa, so tests exercise the
// exact file users install.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const bundle = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'yopt.js'), 'utf8');

// routes: (url, params) => {status, body} | body
export function load({ storage = {}, routes = () => ({ status: 404 }), appready = false } = {}) {
  const calls = { requests: [], components: {}, manifests: [], follows: {}, settings: [] };
  const store = { ...storage };

  class Reguest {
    constructor() {
      this.pending = new Set();
    }
    timeout(ms) {
      this.ms = ms;
    }
    silent(url, ok, err, post, params) {
      calls.requests.push({ url, params });
      const r = routes(url, params);
      const res = r && typeof r === 'object' && 'status' in r ? r : { status: 200, body: r };
      queueMicrotask(() => (res.status === 200 ? ok(res.body) : err({ status: res.status })));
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
  Object.defineProperty((Lampa.Manifest = {}), 'plugins', {
    set: (m) => calls.manifests.push(m)
  });

  const window = { Lampa, appready };
  const ctx = vm.createContext({ window, Lampa, setTimeout, clearTimeout, JSON, Date, Math });
  vm.runInContext(bundle, ctx);
  return { Y: window.YOPT, Lampa, window, calls, store };
}
