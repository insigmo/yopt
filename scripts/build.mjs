// Concatenates src/ into one IIFE (dist/yopt.js) and refuses ES2015+ syntax:
// Lampa runs on old TV browsers that only speak ES5.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const order = ['lang', 'util', 'prefs', 'settings', 'release', 'files', 'torrents', 'sources', 'torrserver', 'component', 'main'];

// Strips strings, regex-free comments and template-free code well enough to
// catch ES2015+ tokens without false hits inside text.
function code(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/'(?:[^'\\\n]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""')
    .replace(/\/\/.*$/gm, '');
}

const banned = [
  [/=>/, 'arrow function'],
  [/\blet\s/, 'let'],
  [/\bconst\s/, 'const'],
  [/`/, 'template literal'],
  [/\bclass\s+\w/, 'class'],
  [/\.\.\.\w/, 'spread/rest'],
  [/\basync\s/, 'async'],
  [/\bawait\s/, 'await'],
  [/\bfor\s*\([^)]*\bof\b/, 'for...of']
];

const errors = [];
const parts = order.map((name) => {
  const file = join(root, 'src', name + '.js');
  const src = readFileSync(file, 'utf8');
  code(src)
    .split('\n')
    .forEach((line, i) => {
      for (const [re, what] of banned) if (re.test(line)) errors.push(`src/${name}.js:${i + 1}: ${what} is not ES5`);
    });
  return `// ---- ${name}.js ----\n${src}`;
});

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const out = `/* YOPT — Lampa plugin. Built file, edit src/ instead. */\n(function () {\n'use strict';\n\n${parts.join('\n')}\n})();\n`;
new vm.Script(out, { filename: 'yopt.js' }); // syntax check

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'yopt.js'), out);
console.log(`dist/yopt.js ${(out.length / 1024).toFixed(1)} KB`);
