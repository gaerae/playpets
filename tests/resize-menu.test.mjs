// The Size row of a thing's menu (docs/design/2026-12-19-resize-things.md): − and + step through the
// friends' five words, a gift, a flower or a tree saves its step, and a friend its own size.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const calls = [];
let answer = { ok: true, data: null };
globalThis.playPets = new Proxy(
  {},
  {
    get:
      (_, method) =>
      async (...args) => {
        calls.push([method, ...args]);
        return answer;
      },
  },
);
const { data } = await import('../src/core/state.js');
const { SIZE_WORDS, sizeIndex, resizeThing } = await import('../src/yard/resize.js');

data.pets = [{ id: 'miso', size: 96 }];
data.garden = {
  decor: [
    { id: 'gift', kind: 'pinwheel', scale: 1.5 },
    { id: 'plain', kind: 'pinwheel' },
  ],
  plants: [{ id: 'tulip', kind: 'tulip', scale: 0.5 }],
  trees: [{ id: 'oak', kind: 'oak' }],
};

test('the row names a size with the friends’ five words', () => {
  assert.deepEqual(SIZE_WORDS, ['size.xs', 'size.s', 'size.m', 'size.l', 'size.xl']);
  assert.equal(sizeIndex('decor', 'gift'), 4);
  assert.equal(sizeIndex('decor', 'plain'), 2, 'none saved is Medium');
  assert.equal(sizeIndex('plant', 'tulip'), 0);
  assert.equal(sizeIndex('tree', 'oak'), 2);
  assert.equal(sizeIndex('friend', 'miso'), 1, 'a friend at 96 is Small');
  assert.equal(sizeIndex('decor', 'gone'), null);
});

test('a step saves the thing’s scale, or a friend’s size', async () => {
  calls.length = 0;
  assert.equal(await resizeThing('decor', 'plain', 3), true);
  assert.equal(await resizeThing('tree', 'oak', 0), true);
  assert.equal(await resizeThing('friend', 'miso', 4), true);
  assert.deepEqual(calls, [
    ['setScale', 'decor', 'plain', 1.25],
    ['setScale', 'tree', 'oak', 0.5],
    ['updatePet', 'miso', { size: 192 }],
  ]);
  assert.equal(await resizeThing('decor', 'plain', 5), false, 'past Huge is no step');
  answer = { ok: false, error: 'no' };
  assert.equal(await resizeThing('decor', 'plain', 1), false, 'a refused save says so');
  answer = { ok: true, data: null };
});

test('the menu has one Size row for every kind of thing, that keeps the menu open', async () => {
  const html = await readFile('src/index.html', 'utf8');
  const row = html.match(/<div[^>]*data-context-action="size"[^>]*>[\s\S]*?<\/div>/)?.[0] || '';
  assert.match(row, /data-context-for="friend decor plant tree"/);
  assert.match(row, /role="group"/);
  for (const [step, key, picture] of [
    ['-1', 'size.smaller', 'minus'],
    ['1', 'size.larger', 'plus'],
  ])
    assert.match(
      row,
      new RegExp(
        `<button[^>]*role="menuitem"[^>]*data-size-step="${step}"[^>]*data-i18n-aria-label="${key}"[^>]*><span data-icon="${picture}"`,
      ),
    );
  assert.match(row, /class="context-size-word"/);
  const controls = await readFile('src/core/controls.js', 'utf8');
  // The step is taken before the menu would close, as one bloom or the patch is.
  assert.ok(controls.indexOf("action === 'size'") < controls.indexOf('closeControls();\n      if (action === '));
});

test('a row inside a hidden group is not walked to by the arrows', async () => {
  const menu = await readFile('src/core/menu.js', 'utf8');
  assert.match(menu, /item => !item\.disabled && !item\.hidden && !item\.closest\('\[hidden\]'\)/);
});

test('the Size words are in every language', async () => {
  for (const lang of ['ko', 'en', 'ja', 'zh-hans']) {
    const table = await readFile(`src/core/strings/${lang}.js`, 'utf8');
    for (const key of ['size.title', 'size.smaller', 'size.larger'])
      assert.match(table, new RegExp(`'${key}':`), `${lang} ${key}`);
  }
});

// Pressed by key up to Huge or down to Tiny, the button pressed turns off; the focus goes to the
// other one instead of leaving the menu, so the arrows and Escape still work.
test('a step that reaches the end hands the focus to the other step', async () => {
  const controls = await readFile('src/core/controls.js', 'utf8');
  const at = controls.indexOf("if (action === 'size')");
  const body = controls.slice(at, controls.indexOf('requestAnimationFrame(place)', at));
  assert.match(body, /if \(step\.disabled\)[\s\S]*?\[data-size-step\]:not\(:disabled\)[\s\S]*?\.focus\(\)/);
});

// On a thing's bar the Size row is a line of its own under the choices, so the bar is no wider
// than its choices (a friend's five were 560 px; with Size beside them, 700).
test('on a thing’s bar the Size row takes its own line under the choices', async () => {
  const css = (await readFile('src/styles/shell.css', 'utf8')).replace(/\s+/g, ' ');
  assert.match(css, /\.yard-context-menu\.thing-bar \{[^}]*flex-wrap: wrap;/);
  // No width of its own, so the bar is measured by its choices; then as wide as the bar.
  assert.match(css, /\.thing-bar > \.context-size \{[^}]*width: 0;[^}]*min-width: 100%;[^}]*justify-content: center;/);
});
