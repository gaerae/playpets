// Nine trees added on 2026-12-07 grow from their own reviewed discovery sheets
// (assets/discovery/ART-SOURCES.json); their seasons and names are checked with every tree in
// discovery-art.test.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { catalog } from './support/content.mjs';

const sources = JSON.parse(readFileSync('assets/discovery/ART-SOURCES.json', 'utf8'));
const NEW = ['apple', 'zelkova', 'rowan', 'dogwood', 'smoke_tree', 'poplar', 'olive', 'cedar', 'windmill_palm'];

test("each new tree's drawings come from its own reviewed sheet, with no snow and fruit that hangs", () => {
  for (const id of NEW) {
    const source = sources.sources.find(item => item.id === id);
    assert.ok(source, `${id} has a source record`);
    assert.equal(source.atlas, `trees/${id}.png`);
    assert.match(source.prompt, /NO snow/, `${id}'s prompt keeps snow off the drawing`);
    // The first sheets drew fruit on top of the leaves like stickers; every prompt now says not to.
    assert.match(source.prompt, /never sitting on top of leaves/, id);
    const tree = catalog.trees.find(item => item.id === id);
    for (const art of [...tree.stages.map(stage => stage.art), ...Object.values(tree.seasonArt)]) {
      const asset = sources.assets.find(item => item.art === art);
      assert.equal(asset?.source, id, art);
    }
  }
});
