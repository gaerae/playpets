import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// What a person must see to use a control is measured (tests/contrast.test.mjs measures words on
// their surfaces), not judged by eye (WCAG 2.2 1.4.3, 1.4.11):
// the edge of a field against its fill and the paper around it, and small coloured words.
const css = await readFile(new URL('../src/styles/base.css', import.meta.url), 'utf8');
const dark = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'));
const light = css.slice(0, css.indexOf('@media (prefers-color-scheme: dark)'));
const token = (block, name) => block.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})\\b`, 'i'))?.[1];
const lum = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

for (const [mode, block] of [
  ['light', light],
  ['dark', dark],
])
  test(`a field's edge stands out from its fill and the paper (${mode})`, () => {
    const edge = token(block, 'garden-field-line');
    assert.ok(edge, '--garden-field-line is set');
    for (const ground of ['garden-field', 'garden-paper'])
      assert.ok(
        ratio(edge, token(block, ground)) >= 3,
        `${edge} on --${ground}: ${ratio(edge, token(block, ground)).toFixed(2)}`,
      );
    const plain = token(block, 'field-line');
    assert.ok(ratio(plain, token(block, 'field-surface')) >= 3, `--field-line on --field-surface`);
  });

test('fields, choice cards and the chat box draw their edge with the field line', async () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(flat, /input, select, textarea \{ border: 1px solid var\(--field-line\)/);
  assert.match(flat, /\.choice-card \{[^}]*border: 1px solid var\(--field-line\)/);
  assert.match(flat, /--field-line: var\(--garden-field-line\)/, 'a sheet or dialog takes the wooden edge');
  const chat = (await readFile(new URL('../src/styles/chat.css', import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  assert.match(chat, /\.composer \{[^}]*border: 1px solid var\(--field-line\)/);
});

// The browser's own grey placeholder is 2.3:1 on the cream field; the muted ink is the app's.
test('a placeholder is in the muted ink in light mode too', () => {
  // Unindented: at the top level, not inside the dark-mode block.
  assert.match(css, /\ninput::placeholder,\ntextarea::placeholder \{\n {2}color: var\(--muted\);/);
});

// Small words in the accent colour (the update pill, New on a catch card, the album's stamp) take
// a deeper ink where the accent itself is under 4.5:1 on cream.
test('small accent words are in the accent ink, readable on the cream', async () => {
  const ink = token(light, 'accent-ink');
  assert.ok(ratio(ink, token(light, 'garden-paper')) >= 4.5);
  assert.ok(ratio(ink, '#f4e3d2') >= 4.5, 'on the pill tint');
  assert.ok(ratio(token(dark, 'accent-ink'), token(dark, 'garden-paper')) >= 4.5);
  const read = async f =>
    (await readFile(new URL(`../src/styles/${f}.css`, import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  assert.match(await read('shell'), /\.yard-dock > \.update-pill \{[^}]*color: var\(--accent-ink\)/);
  assert.match(await read('play'), /\.catch-card \.catch-new \{[^}]*color: var\(--accent-ink\)/);
  assert.match(await read('dialog'), /\.album-stamp \{[^}]*color: var\(--accent-ink\)/);
});

// A menu row with the keyboard on it is outlined, not only tinted: the tint is 1.2:1 on the paper
// and next to the checked row's fill it cannot be told apart.
test('a menu row under the keyboard shows a ring', async () => {
  const read = async f =>
    (await readFile(new URL(`../src/styles/${f}.css`, import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  assert.match(
    await read('friend'),
    /\.pop-menu \[role="menuitem"\]:focus-visible \{[^}]*outline: var\(--focus-ring\)/,
  );
  assert.match(
    await read('garden'),
    /\.tree-menu \[role="menuitemradio"\]:focus-visible \{[^}]*outline: var\(--focus-ring\)/,
  );
});

const flat = async f =>
  (await readFile(new URL(`../src/styles/${f}.css`, import.meta.url), 'utf8')).replace(/\s+/g, ' ');

// A dialog's notes say where a key is kept and where a conversation goes; at 11px they read as
// footnotes. They are the size of Settings' notes.
test("a dialog's notes and the size label are at least the small step", async () => {
  const dialog = await flat('dialog');
  assert.match(dialog, /dialog small \{[^}]*font-size: var\(--font-sm\)/);
  assert.match(dialog, /\.size-row output \{[^}]*font-size: var\(--font-sm\)/);
});

// On a touch screen the quiet Close (a notice's, the dig strip's) is the touch size too; the more
// specific quiet rule kept it at 24px.
test('a quiet Close is the touch size on a touch screen', () => {
  assert.match(
    css.replace(/\s+/g, ' '),
    /@media \(pointer: coarse\) \{ \.close-button \{[^}]*\} \.close-button\.quiet \{[^}]*width: 44px; height: 44px/,
  );
});

// Send away keeps its word where the footer has room for it: a red door alone reads as "leave
// this screen" beside Close and Cancel. Only the narrowest windows keep the icon alone.
test('Send away keeps its word down to the narrowest windows', async () => {
  const dialog = await readFile(new URL('../src/styles/dialog.css', import.meta.url), 'utf8');
  const hide = /\.dialog-form > \.dialog-actions \.push-left > span:not\(\[data-icon\]\) \{\s*display: none;/;
  const at = dialog.search(hide);
  assert.ok(at > 0);
  const media = dialog.slice(0, at).match(/@media[^{]*\{(?![\s\S]*@media)/)?.[0] || '';
  assert.match(media, /@media \(max-width: 400px\)/);
});
