// The button standard (docs/standards/buttons.md): every button is one of a few kinds, at one of a
// few sizes, with one set of states. A button with a class of its own, a height of its own or a
// hover of its own is a second design of something that already has one.

import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const compact = css =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*([{};:,>()])\s*/g, '$1')
    .replace(/\s+/g, ' ');
const styles = async () =>
  compact(
    (await Promise.all((await readdir('src/styles')).sort().map(f => readFile(`src/styles/${f}`, 'utf8')))).join('\n'),
  );
async function sources(dir = 'src') {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...(await sources(path)));
    else if (entry.name.endsWith('.js')) out.push([path, await readFile(path, 'utf8')]);
  }
  return out;
}
const rule = (css, selector) => css.match(new RegExp(`(?:^|\\})${selector}\\{([^}]*)\\}`))?.[1];

test('every class on a button belongs to a kind the standard lists', async () => {
  const [doc, html] = await Promise.all([
    readFile('docs/standards/buttons.md', 'utf8'),
    readFile('src/index.html', 'utf8'),
  ]);
  const listed = new Set([...doc.matchAll(/`[^`]*`/g)].flatMap(m => [...m[0].matchAll(/\.([\w-]+)/g)].map(c => c[1])));
  const used = new Map();
  for (const [, classes] of html.matchAll(/<button[^>]*class="([^"]*)"/g))
    for (const c of classes.split(/\s+/)) used.set(c, 'index.html');
  for (const [file, code] of await sources())
    for (const [, classes] of code.matchAll(/newButton\('([^']*)'/g))
      for (const c of classes.split(/\s+/)) used.set(c, file);
  used.delete('button');
  used.delete('');
  const strays = [...used].filter(([c]) => !listed.has(c)).map(([c, file]) => `${c} (${file})`);
  assert.deepEqual(strays, []);
});

test('buttons take their heights from five size tokens', async () => {
  const css = await styles();
  for (const [token, px] of [
    ['button-md', 36],
    ['button-sm', 32],
    ['button-xs', 28],
    ['icon-button', 32],
    ['icon-button-quiet', 24],
  ])
    assert.match(css, new RegExp(`--${token}:${px}px`), token);
  assert.match(rule(css, '\\.button'), /min-height:var\(--button-md\)/);
  assert.match(rule(css, '\\.button\\.small'), /min-height:var\(--button-sm\)/);
  assert.match(rule(css, '\\.button\\.chip'), /min-height:var\(--button-xs\)/);
  // One icon button: Close is one, Send is one, the ⋯ beside a Close is the same size as it.
  assert.match(
    css,
    /(?:^|\})\.icon-button,\.close-button\{[^}]*width:var\(--icon-button\);height:var\(--icon-button\)/,
  );
  assert.match(
    css,
    /(?:^|\})\.icon-button\.quiet,\.close-button\.quiet\{[^}]*width:var\(--icon-button-quiet\);height:var\(--icon-button-quiet\)/,
  );
  assert.match(rule(css, '\\.send-button,\\.cancel-button'), /width:var\(--icon-button\);height:var\(--icon-button\)/);
  // No surface sizes an icon button or a chip on its own.
  for (const own of [
    /\.panel-head \.icon-button\{[^}]*width/,
    /\.menu-anchor>\.icon-button,[^{]*\{[^}]*width/,
    /\.window-buttons \.icon-button\{[^}]*width:26px/,
    /\.chat-starters \.button\.chip\{[^}]*min-height/,
    /\.button\.remove\{[^}]*min-height:30px/,
  ])
    assert.doesNotMatch(css, own);
});

test('an icon button and a Close tint the same way under the pointer', async () => {
  const css = await styles();
  assert.match(
    css,
    /(?:^|\})\.icon-button:hover,\.close-button:hover\{background:color-mix\(in srgb,currentColor 12%,transparent\);?\}/,
  );
  assert.doesNotMatch(css, /(?:^|\})\.icon-button:hover\{/);
});

test('rows and the dock speak at one size', async () => {
  const css = await styles();
  assert.match(rule(css, '\\.view-button'), /font-size:var\(--font-md\);font-weight:600/);
  assert.doesNotMatch(rule(css, '\\.view-toggle,\\.view-wander') || '', /font-size|font-weight/);
  for (const dock of ['\\.scene-button', '\\.yard-controls-toggle']) {
    assert.match(rule(css, dock), /font-size:var\(--font-md\)/, dock);
    assert.match(rule(css, dock), /font-weight:650/, dock);
  }
});

test('Undo sits and looks where a Close does: a quiet icon button in the line', async () => {
  const state = await readFile('src/core/state.js', 'utf8');
  assert.match(state, /newButton\(action\.icon \? 'icon-button quiet toast-action' : 'toast-action'\)/);
  const css = await styles();
  assert.doesNotMatch(css, /\.toast-action\.icon\{/, 'no look of its own');
});

// A small button with a picture is as tall as one without: Add an AI with its + was 38px, not 32px.
test('a small button keeps its height with a picture in it', async () => {
  const css = await styles();
  assert.match(rule(css, '\\.button\\.small'), /padding-block:6px/);
  assert.match(css, /(?:^|\})\.button\.small svg\{width:16px;height:16px;?\}/);
});
