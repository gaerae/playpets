// Markup written as a string (innerHTML, outerHTML, insertAdjacentHTML) carries only the app's own
// art and fixed tags; words, a friend's above all, go in afterwards as text (SECURITY.md: replies are
// drawn as plain text). Each module that writes markup is listed here with how many times, so a new
// write is read by a person before it lands.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');
const WRITES = /\.(?:innerHTML|outerHTML)\s*=(?!=)|insertAdjacentHTML\(/g;
// What markup may not take in: a looked-up sentence, a name or someone's words. A name used as a key
// into the app's own table (`paths[name]`, an icon's drawing) is a lookup, not words.
const WORDS = /\bt\(|(?<!\[)\bname\b(?!\])|\btext\b|\breply\b|\bmessage\b|\bwords\b/;

/** Where a module writes markup as a string: each write and the statement it starts. */
function markupWrites(source) {
  return [...source.matchAll(WRITES)].map(m => {
    const end = source.indexOf(';', m.index);
    return source.slice(m.index, end < 0 ? undefined : end);
  });
}

// Every module that writes markup, with what it writes.
const ALLOWED = {
  'src/core/controls.js': 1, // a flower's one-bloom or patch picture
  'src/core/dom.js': 1, // a picture clue's drawing
  'src/core/icons.js': 1, // an icon's outline
  'src/overlay/decor-view.js': 1, // a gift's layers on the desktop
  'src/overlay/ground.js': 1, // the desktop's strip of grass
  'src/overlay/growing.js': 1, // a flower or tree on the desktop
  'src/overlay/wear.js': 1, // what a snowman wears on the desktop
  'src/panel/album.js': 1, // an album page's drawing
  'src/yard/card.js': 1, // the catch card's frame; its words are set as text after
  'src/yard/catch.js': 4, // the rod, the line, the net and its grip
  'src/yard/christmas-night.js': 1, // the sleigh
  'src/yard/decor.js': 2, // a gift's layers, what a snowman wears
  'src/yard/decorating.js': 3, // the tree being decorated and its looks
  'src/yard/discovery.js': 2, // a find's picture, a sapling
  'src/yard/find-out.js': 1, // the find a stand holds
  'src/yard/garden.js': 1, // a flower's picture
  'src/yard/grand-tree.js': 1, // the grand tree at night
  'src/yard/ornaments.js': 1, // an ornament
  'src/yard/planted-trees.js': 1, // a planted tree
  'src/yard/snowman-dress.js': 1, // a part to dress the snowman in
  'src/yard/snowman.js': 2, // the snowball, the snowman
  'src/yard/trails.js': 2, // a trail's end, a puff
  'src/yard/wish.js': 2, // a wish's picture, on the yard and on its card
  'src/yard/work.js': 1, // the soil and shovel of a dig
};

async function pageModules(dir = path.join(root, 'src')) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await pageModules(full)));
    else if (entry.name.endsWith('.js')) found.push(full);
  }
  return found;
}

test('only the listed modules write markup as a string, as often as listed', async () => {
  const counted = {};
  for (const file of await pageModules()) {
    const writes = markupWrites(await readFile(file, 'utf8'));
    if (writes.length) counted[path.relative(root, file).split(path.sep).join('/')] = writes.length;
  }
  assert.deepEqual(
    counted,
    ALLOWED,
    'A new innerHTML, outerHTML or insertAdjacentHTML: write only the app’s art and fixed tags, set words with textContent, then list it here',
  );
});

test('markup written as a string takes in no sentence, name or anyone’s words', async () => {
  for (const file of Object.keys(ALLOWED)) {
    for (const write of markupWrites(await readFile(path.join(root, file), 'utf8')))
      assert.doesNotMatch(write, WORDS, `${file}: ${write.slice(0, 120)}`);
  }
});

test('the check finds every way of writing markup, and words put into it', () => {
  const source = [
    'el.innerHTML = artSvg(art);',
    `el.outerHTML = \`<b>\${pet.name}</b>\`;`,
    "el.insertAdjacentHTML('beforeend', t('chat.hello'));",
    "if (el.innerHTML === '') el.textContent = reply;",
    `el.innerHTML = \`<svg>\${paths[name]}</svg>\`;`,
  ].join('\n');
  const writes = markupWrites(source);
  assert.equal(writes.length, 4, 'a comparison is not a write');
  assert.deepEqual(
    writes.map(w => WORDS.test(w)),
    [false, true, true, false],
  );
});
