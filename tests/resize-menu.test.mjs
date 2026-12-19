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

// A new size is not a jump cut: the thing starts at the size it was and settles to the new one,
// about its feet, in the frame the new size is drawn.
test('a resized thing grows from the size it was, about its feet, once it is drawn at the new one', async () => {
  const { growFrom } = await import('../src/core/grow.js');
  const heights = [80, 80, 120],
    frames = [],
    played = [];
  const button = {
    style: {},
    getBoundingClientRect: () => ({ width: 100, height: heights.shift() ?? 120 }),
    animate: (keys, options) => played.push({ keys, options }),
  };
  const keep = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ scale: '0.9' });
  try {
    growFrom(button, { width: 100, height: 80 }, { frame: f => frames.push(f), still: false });
    while (frames.length) frames.shift()();
  } finally {
    globalThis.getComputedStyle = keep;
  }
  assert.equal(played.length, 1, 'once, when the new size shows');
  const [from, to] = played[0].keys;
  assert.equal(Number(from.scale).toFixed(2), '0.60', 'its own depth (0.9) times 80 / 120');
  assert.equal(to.scale, '0.9');
  assert.equal(from.transformOrigin, '50% 100%');
  assert.ok(played[0].options.duration > 0 && played[0].options.duration <= 300);
});

// A gift, a flower or a tree is placed by its transform (props.js setDown): the size goes inside it,
// after the move, or the move itself would be scaled and the thing would leave its spot.
test('a thing placed by its transform grows inside that transform and keeps its spot', async () => {
  const { growFrom } = await import('../src/core/grow.js');
  const frames = [],
    played = [];
  const button = {
    style: { transform: 'translate(200px,300px)' },
    getBoundingClientRect: () => ({ width: 150, height: 120 }),
    animate: keys => played.push(keys),
  };
  growFrom(button, { width: 100, height: 80 }, { frame: f => frames.push(f), still: false });
  while (frames.length) frames.shift()();
  const [from, to] = played[0];
  assert.match(from.transform, /^translate\(200px,300px\) scale\(0\.66/);
  assert.equal(to.transform, 'translate(200px,300px)');
  assert.equal(from.scale, undefined, 'its own scale is not touched');
});

test('with reduced motion, or a size that never changes, nothing plays', async () => {
  const { growFrom } = await import('../src/core/grow.js');
  const frames = [],
    played = [];
  const button = { getBoundingClientRect: () => ({ width: 100, height: 80 }), animate: () => played.push(1) };
  growFrom(button, { width: 100, height: 60 }, { frame: f => frames.push(f), still: true });
  growFrom(button, { width: 100, height: 80 }, { frame: f => frames.push(f), still: false });
  for (let i = 0; frames.length && i < 100; i++) frames.shift()();
  assert.equal(played.length, 0);
  assert.equal(frames.length, 0, 'it stops looking after a few frames');
});

test('a size saved from the menu grows the thing’s own button', async () => {
  const code = await readFile('src/yard/resize.js', 'utf8');
  assert.match(code, /const button = thingButton\(forWhat, id\),\s*before = button\?\.getBoundingClientRect\(\);/);
  assert.match(code, /growFrom\(button, before\);/);
});

// On the desktop too a new size settles in: a gift, a flower or a tree by its box (a flower's next
// stage included), a friend by its drawing, as its box glides while it walks (overlay.js).
test('the desktop grows a thing or a friend from the size it was', async () => {
  const code = await readFile('src/overlay/overlay.js', 'utf8');
  assert.match(code, /import \{ growFrom \} from '\.\.\/core\/grow\.js';/);
  assert.match(
    code,
    /if \(v\.height && v\.height !== position\.height\) growFrom\(v\.wrap, \{ height: v\.height \}\);/,
  );
  assert.match(code, /if \(v\.height && v\.height !== height\) growFrom\(v\.sprite, \{ height: v\.height \}\);/);
});
