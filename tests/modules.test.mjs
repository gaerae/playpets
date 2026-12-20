// The page is plain ES modules with no build step, so nothing else would notice a script that
// does not parse, an import that points nowhere, or a name that is not exported.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

async function scripts(dir = 'src') {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await scripts(file)));
    else if (file.endsWith('.js')) found.push(file);
  }
  return found;
}

// Every other module is parsed when the import test below loads it (the string tables through
// core/strings.js), so only the two entry points, which act on import, are checked on their own.
test('every script parses', () => {
  for (const file of ['src/app.js', 'src/overlay/overlay.js']) {
    const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(check.status, 0, `${file} does not parse:\n${check.stderr}`);
  }
});

const exportsName = (source, name) =>
  new RegExp(`export\\s+(?:async\\s+)?(?:function|const|let)\\s+${RegExp.escape(name)}\\s*[=(;]`).test(source);

test('export lookup treats names as literal text, including regex syntax', () => {
  const source = 'export const count = 1;\nexport function count$() {}';
  assert.ok(exportsName(source, 'count'));
  assert.ok(exportsName(source, 'count$'));
  for (const name of [String.raw`count\b`, 'count.*', 'count|missing', '[']) {
    assert.equal(exportsName(source, name), false, `${name} is not a literal exported name`);
  }
});

test('every import names a file that exists and something it exports', async () => {
  const sources = new Map();
  for (const file of await scripts()) sources.set(path.resolve(file), await readFile(file, 'utf8'));
  for (const [file, source] of sources) {
    for (const [, names, target] of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)) {
      const resolved = path.resolve(path.dirname(file), target),
        other = sources.get(resolved);
      assert.ok(other !== undefined, `${path.relative('.', file)} imports ${target}, which does not exist`);
      // `{ chatter as letThemChat }` imports `chatter`.
      for (const name of names
        .split(',')
        .map(n => n.trim().split(/\s+as\s+/)[0])
        .filter(Boolean)) {
        // Every export declares one name (`export const a = …;`, never `export const a = …, b = …;`).
        const exported = exportsName(other, name);
        assert.ok(exported, `${path.relative('.', file)} imports {${name}} from ${target}, which does not export it`);
      }
    }
  }
});

test('the page loads the entry script and every stylesheet it names exists', async () => {
  const html = await readFile('src/index.html', 'utf8');
  assert.match(html, /<script type="module" src="app\.js">/);
  for (const [, href] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
    const sheet = await readFile(path.join('src', href), 'utf8');
    // and every stylesheet it imports (styles/layers.css brings in each area's file).
    for (const [, imported] of sheet.matchAll(/@import\s+url\(["']?([^"')]+)["']?\)/g))
      await readFile(path.join('src', path.dirname(href), imported), 'utf8');
  }
});

const imports = source => [...source.matchAll(/^import\s[^;]*?from\s*'([^']+)'/gm)].map(m => m[1]);

test('no module imports itself back, however indirectly', async () => {
  const graph = new Map();
  for (const file of await scripts()) {
    const source = await readFile(file, 'utf8');
    graph.set(
      path.resolve(file),
      imports(source).map(target => path.resolve(path.dirname(file), target)),
    );
  }
  const done = new Set();
  const visit = (file, trail) => {
    const loop = trail.indexOf(file);
    assert.equal(
      loop,
      -1,
      `import cycle: ${[...trail.slice(loop), file].map(f => path.relative('src', f)).join(' → ')}`,
    );
    if (done.has(file)) return;
    for (const next of graph.get(file) || []) visit(next, [...trail, file]);
    done.add(file);
  };
  for (const file of graph.keys()) visit(file, []);
});

// With nothing run at import time, the order of imports is only a matter of style, and the
// order things start in is written down in one place (app.js).
test('only the entry scripts do anything when imported; every other module only declares', async () => {
  const entries = ['src/app.js', 'src/overlay/overlay.js'].map(f => path.resolve(f));
  const declaration = /^(import|export|function|async function|const|let|class)\b/;
  for (const file of await scripts()) {
    if (entries.includes(path.resolve(file))) continue;
    const heads = (await readFile(file, 'utf8')).split('\n').filter(line => /^[^\s/}\])]/.test(line));
    const acts = heads.filter(line => !declaration.test(line));
    assert.deepEqual(acts, [], `${file} runs code when imported; move it into its setup function`);
  }
});

// Importing a module runs nothing that needs a page (no window, document or matchMedia at the top
// level), so every module but the two entry points loads here and its logic can be tested.
test('every module but the entry points imports without a page', async () => {
  const entries = new Set(['src/app.js', 'src/overlay/overlay.js'].map(file => path.resolve(file)));
  for (const file of await scripts()) {
    if (entries.has(path.resolve(file)) || file.startsWith(`src${path.sep}core${path.sep}strings${path.sep}`)) continue;
    await assert.doesNotReject(import(pathToFileURL(path.resolve(file)).href), `${file} needs a page to import`);
  }
});

// Sorting imports carries a comment along with the import under it, so a file's header comment
// written above its first import can end up among them, where it reads as a note on one import.
test("a module's header comment stays above its imports", async () => {
  const strays = [];
  for (const file of await scripts()) {
    const lines = (await readFile(file, 'utf8')).split('\n');
    const last = lines.findLastIndex(line => line.startsWith('import '));
    const first = lines.findIndex(line => line.startsWith('import '));
    if (first < 0) continue;
    if (lines.slice(first, last).some(line => line.startsWith('//'))) strays.push(file);
  }
  assert.deepEqual(strays, []);
});
