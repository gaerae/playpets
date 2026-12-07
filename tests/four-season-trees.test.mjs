// Nine more trees that change through all four seasons: each is drawn in its own season when grown
// and has its own look in the other three, is named in every language, and grows from the
// reviewed discovery sheet (assets/discovery/ART-SOURCES.json).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { catalog } from './support/content.mjs';

globalThis.playPets = {};
const { STRINGS, loadStrings } = await import('../src/core/strings.js');
const LANGS = ['ko', 'en', 'ja', 'zh-hans'];
await Promise.all(LANGS.map(loadStrings));
const sources = JSON.parse(readFileSync('assets/discovery/ART-SOURCES.json', 'utf8'));

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
// Each tree and the season its grown drawing shows.
const NEW = [
  ['apple', 'autumn'],
  ['zelkova', 'summer'],
  ['rowan', 'autumn'],
  ['dogwood', 'spring'],
  ['smoke_tree', 'summer'],
  ['poplar', 'autumn'],
  // Evergreens keep their leaves; their seasons show in flowers, fruit, cones and new growth.
  ['olive', 'autumn'],
  ['cedar', 'winter'],
  ['windmill_palm', 'summer'],
];

test('nine new trees have a look for every season, the grown one their own', () => {
  for (const [id, own] of NEW) {
    const tree = catalog.trees.find(item => item.id === id);
    assert.ok(tree, id);
    assert.deepEqual(
      tree.stages.map(stage => stage.name),
      ['seedling', 'young', 'mature'],
      id,
    );
    assert.deepEqual(Object.keys(tree.seasonArt).sort(), SEASONS.filter(s => s !== own).sort(), id);
    assert.equal(new Set([tree.stages[2].art, ...Object.values(tree.seasonArt)]).size, 4, id);
    assert.deepEqual(tree.affinity.seasons, [own], `${id} is found most in its own season`);
  }
});

test('each new tree is named in every language', () => {
  for (const [id] of NEW) for (const lang of LANGS) assert.ok(STRINGS[lang][`tree.${id}`], `${lang}: ${id}`);
});

test("each new tree's drawings come from its own reviewed sheet", () => {
  for (const [id] of NEW) {
    const source = sources.sources.find(item => item.id === id);
    assert.ok(source, `${id} has a source record`);
    assert.equal(source.atlas, `trees/${id}.png`);
    assert.match(source.prompt, /NO snow/, `${id}'s prompt keeps snow off the drawing`);
    const tree = catalog.trees.find(item => item.id === id);
    for (const art of [...tree.stages.map(stage => stage.art), ...Object.values(tree.seasonArt)]) {
      const asset = sources.assets.find(item => item.art === art);
      assert.equal(asset?.source, id, art);
    }
  }
});
