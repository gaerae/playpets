import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { webpName } from '../scripts/art-webp-lib.mjs';
import { decodePng } from '../scripts/png-lossless-lib.mjs';
import { STRINGS } from '../src/core/strings.js';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url));
const catalog = JSON.parse(read('src/content/catalog.json'));
const sources = JSON.parse(read('assets/discovery/ART-SOURCES.json'));

test('every tree is its own species that grows in three stages, with its seasons drawn', () => {
  const ids = catalog.trees.map(tree => tree.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const tree of catalog.trees)
    assert.deepEqual(
      tree.stages.map(stage => stage.name),
      ['seedling', 'young', 'mature'],
      tree.id,
    );
  for (const id of ['oak', 'birch', 'willow', 'ginkgo', 'persimmon', 'magnolia', 'crape_myrtle', 'metasequoia']) {
    const tree = catalog.trees.find(item => item.id === id);
    assert.deepEqual(
      tree.stages.map(stage => stage.name),
      ['seedling', 'young', 'mature'],
    );
    for (const season of ['spring', 'autumn', 'winter']) assert.ok(tree.seasonArt[season], `${id} ${season}`);
    assert.equal(new Set([tree.stages[2].art, ...Object.values(tree.seasonArt)]).size, 4);
  }
  // A deciduous tree's mature drawing is one season's look; the other three seasons each have their own
  for (const [id, own] of [
    ['wisteria', 'spring'],
    ['fringe_tree', 'spring'],
    ['fig', 'summer'],
    ['golden_rain_tree', 'summer'],
    ['chestnut', 'autumn'],
    ['red_plum', 'winter'],
    ['lilac', 'spring'],
    ['silk_tree', 'summer'],
    ['osmanthus', 'autumn'],
    ['holly', 'winter'],
    ['apple', 'autumn'],
    ['zelkova', 'summer'],
    ['rowan', 'autumn'],
    ['dogwood', 'spring'],
    ['smoke_tree', 'summer'],
    ['poplar', 'autumn'],
    // Evergreens keep their leaves; their seasons show in flowers, fruit, catkins and new growth.
    ['olive', 'autumn'],
    ['cedar', 'winter'],
    ['windmill_palm', 'summer'],
  ]) {
    const tree = catalog.trees.find(item => item.id === id);
    assert.deepEqual(
      Object.keys(tree.seasonArt).sort(),
      ['spring', 'summer', 'autumn', 'winter'].filter(season => season !== own).sort(),
      id,
    );
    assert.equal(new Set([tree.stages[2].art, ...Object.values(tree.seasonArt)]).size, 4, id);
  }
  // Evergreens keep their leaves: the yuzu only blossoms and ripens, the juniper never changes
  assert.deepEqual(Object.keys(catalog.trees.find(item => item.id === 'yuzu').seasonArt).sort(), [
    'autumn',
    'spring',
    'summer',
  ]);
  assert.deepEqual(catalog.trees.find(item => item.id === 'juniper').seasonArt ?? {}, {});
});

test('whimsical keepsakes have translated names and year-round weighted discovery records', () => {
  for (const [id, rarity] of [
    ['bottle_cap', 'common'],
    ['toy_robot', 'common'],
    ['tiny_crown', 'uncommon'],
    ['star_fragment', 'uncommon'],
    ...['glass_marble', 'wooden_whale', 'felt_mushroom', 'acorn_teacup', 'sleeping_fox'].map(id => [id, 'common']),
    ...['old_coin', 'blue_feather', 'pinecone', 'old_key', 'paper_boat', 'spinning_top'].map(id => [id, 'common']),
    ['freshwater_pearl', 'uncommon'],
    ['four_leaf_clover', 'uncommon'],
    ...['heart_locket', 'pearl_hair_clip', 'shell_mirror'].map(id => [id, 'common']),
    ['perfume_bottle', 'uncommon'],
    ['wedding_rings', 'uncommon'],
    // One tuxedo beside four dresses comes seldom.
    ['wedding_tuxedo', 'uncommon'],
    ...['ring_box', 'pearl_necklace', 'wedding_dress'].map(id => [id, 'common']),
    ...['pearl_lace_gown', 'off_shoulder_gown', 'cape_veil_gown'].map(id => [id, 'common']),
    ...['bridal_bouquet', 'wedding_cake', 'stacking_rings'].map(id => [id, 'common']),
    ...['pearl_earrings', 'pearl_hairpin', 'satin_heels'].map(id => [id, 'common']),
  ]) {
    const treasure = catalog.treasures.find(item => item.id === id);
    assert.equal(treasure?.rarity, rarity, id);
    assert.equal(treasure.weight, 1);
    assert.deepEqual(treasure.seasons, ['spring', 'summer', 'autumn', 'winter']);
    for (const strings of Object.values(STRINGS)) assert.ok(strings[`treasure.${id}`]);
  }
  for (const id of [
    'oak',
    'birch',
    'willow',
    'ginkgo',
    'persimmon',
    'bamboo',
    'magnolia',
    'crape_myrtle',
    'metasequoia',
    'wisteria',
    'fringe_tree',
    'fig',
    'golden_rain_tree',
    'chestnut',
    'red_plum',
    'yuzu',
    'juniper',
    'lilac',
    'silk_tree',
    'osmanthus',
    'holly',
    'apple',
    'zelkova',
    'rowan',
    'dogwood',
    'smoke_tree',
    'poplar',
    'olive',
    'cedar',
    'windmill_palm',
  ])
    for (const strings of Object.values(STRINGS)) assert.ok(strings[`tree.${id}`]);
});

test('every discovery catalog asset resolves to a reviewed atlas viewport', () => {
  const paths = [
    ...catalog.trees.flatMap(tree => [...tree.stages.map(stage => stage.art), ...Object.values(tree.seasonArt || {})]),
    ...catalog.treasures.map(item => item.art),
  ];
  for (const art of paths) {
    const extension = JSON.parse(read('src/art/collection.json')).find(item => item.art === art);
    if (extension) {
      const svg = read(`src/art/${art}`).toString();
      assert.ok(svg.includes(`href="art/${extension.atlas}"`), art);
      assert.ok(svg.includes('clip-path='), art);
      continue;
    }
    const asset = sources.assets.find(item => item.art === art);
    assert.ok(asset, art);
    const source = sources.sources.find(item => item.id === asset.source);
    assert.ok(source, art);
    const svg = read(`src/art/${art}`).toString();
    assert.ok(svg.includes(`href="art/${webpName(source.atlas)}"`), art);
    assert.ok(svg.includes('clip-path='), art);
    assert.equal(read(`assets/art/${source.atlas}`).readUInt32BE(16), source.size[0]);
    assert.equal(read(`assets/art/${source.atlas}`)[25], 6, `${art}: RGBA source`);
  }
});

// Seven keepsakes were redrawn on 2026-11-20 to sit with the newer ones: same kinds, prettier
// drawings. Each comes from the sheet its provenance records, whole inside its crop; the spinning top
// and the striped pebble keep their first drawings.
test('the redrawn keepsakes come from their reviewed sheet, each whole inside its crop', () => {
  const redrawn = ['clay_shard', 'bottle_cap', 'toy_robot', 'tiny_crown', 'old_coin', 'old_key', 'old_button'];
  const records = JSON.parse(read('src/art/collection.json'));
  const accepted = JSON.parse(read('assets/sources/keepsake-redraw-2026-11-20/accepted-art.json')).sources[0];
  assert.deepEqual([...accepted.acceptedIds].sort(), [...redrawn].sort());
  const atlas = accepted.runtimeAtlas.replace(/\.png$/, '.webp');
  const sheet = decodePng(read(`assets/art/${accepted.runtimeAtlas}`));
  const opaque = (x, y) =>
    x >= 0 && y >= 0 && x < sheet.width && y < sheet.height && sheet.pixels[(y * sheet.width + x) * 4 + 3] > 0;
  for (const id of redrawn) {
    const record = records.find(item => item.id === id);
    assert.equal(record?.atlas, atlas, id);
    assert.deepEqual(record.crop, accepted.boxes[id], id);
    assert.equal(catalog.treasures.find(item => item.id === id).art, record.art, id);
    assert.ok(!sources.assets.some(item => item.id === id), `${id}: the old drawing is no longer packed`);
    const [x, y, w, h] = record.crop;
    for (let i = 0; i < Math.max(w, h); i++)
      assert.ok(
        !(i < h && (opaque(x - 1, y + i) || opaque(x + w, y + i))) &&
          !(i < w && (opaque(x + i, y - 1) || opaque(x + i, y + h))),
        `${id}: drawn past its crop`,
      );
  }
  for (const id of ['spinning_top', 'striped_pebble'])
    assert.ok(!records.some(item => item.id === id && item.atlas === atlas), `${id} keeps its drawing`);
  // No accepted source is left with nothing cut from it.
  for (const source of sources.sources)
    assert.ok(
      sources.assets.some(item => item.source === source.id),
      `${source.id}: no viewport uses it`,
    );
});

// The wedding keepsakes (2026-12-07) are cut from reviewed sheets: each sheet's records name the
// finds taken from it and keep the raw pictures, each crop holds its drawing's box with room around
// it, nothing is drawn past a crop, and the first sheet's geese are not used. The cake was redrawn
// on its own sheet (option B, 2026-12-08); the four front-view dresses, the groom's tuxedo and the
// new ring box share one sheet, and the back-view dress is gone.
const WEDDING = {
  'collection-extension/keepsakes-wedding.png': ['bridal_bouquet'],
  'collection-extension/keepsakes-wedding-2.png': ['stacking_rings', 'pearl_earrings', 'pearl_hairpin', 'satin_heels'],
  'collection-extension/keepsakes-wedding-3.png': ['wedding_rings', 'pearl_necklace'],
  'collection-extension/keepsakes-wedding-5.png': ['wedding_cake'],
  'collection-extension/keepsakes-wedding-6.png': [
    'wedding_dress',
    'pearl_lace_gown',
    'off_shoulder_gown',
    'cape_veil_gown',
    'ring_box',
    'wedding_tuxedo',
  ],
};
test('the wedding keepsakes come from their reviewed sheets, each whole inside its crop', () => {
  const records = JSON.parse(read('src/art/collection.json'));
  const accepted = JSON.parse(read('assets/sources/wedding-2026-12-07/accepted-art.json')).sources;
  const bySheet = {};
  for (const source of accepted) (bySheet[source.runtimeAtlas] ??= []).push(...source.acceptedIds);
  assert.deepEqual(bySheet, WEDDING);
  for (const source of accepted) {
    const atlas = source.runtimeAtlas.replace(/\.png$/, '.webp');
    const sheet = decodePng(read(`assets/art/${source.runtimeAtlas}`));
    const opaque = (x, y) =>
      x >= 0 && y >= 0 && x < sheet.width && y < sheet.height && sheet.pixels[(y * sheet.width + x) * 4 + 3] > 0;
    assert.ok(read(`assets/sources/wedding-2026-12-07/${source.file}`).length, `${source.file} is kept`);
    for (const id of source.acceptedIds) {
      const record = records.find(item => item.id === id);
      assert.equal(record?.kind, 'treasure', id);
      assert.equal(record.atlas, atlas, id);
      assert.deepEqual(record.atlasSize, [sheet.width, sheet.height], id);
      assert.equal(catalog.treasures.find(item => item.id === id)?.art, record.art, id);
      const [x, y, w, h] = record.crop,
        [bx, by, bw, bh] = source.boxes[id];
      assert.ok(bx >= x && by >= y && bx + bw <= x + w && by + bh <= y + h, `${id}: its box is inside its crop`);
      for (let i = 0; i < Math.max(w, h); i++)
        assert.ok(
          !(i < h && (opaque(x - 1, y + i) || opaque(x + w, y + i))) &&
            !(i < w && (opaque(x + i, y - 1) || opaque(x + i, y + h))),
          `${id}: drawn past its crop`,
        );
    }
  }
  assert.ok(!catalog.treasures.some(item => item.id === 'wedding_geese'), 'the geese are not used');
  assert.ok(
    !records.some(item => item.atlas === 'collection-extension/keepsakes-wedding-4.webp'),
    'the back-view dress is gone',
  );
});

// A keepsake stands on the ground: its drawing sits on the bottom of its box, so a wide one (the
// crown, the bottle cap, the whale) does not hover above the spot it was set down on.
test('every keepsake drawing stands on the bottom of its box', () => {
  for (const { id, art } of catalog.treasures) {
    const svg = read(`src/art/${art}`).toString();
    assert.match(svg, /<svg width="\d+" height="\d+" viewBox="[^"]+" preserveAspectRatio="xMidYMax meet"/, id);
  }
});

// A sheet a keepsake is cut from ships only what some drawing cuts from it: cells nobody draws
// (a redrawn keepsake's old cell, an unused one) are cleared, so they cost nothing in the app.
test('a keepsake sheet ships only the parts its drawings cut', () => {
  const records = JSON.parse(read('src/art/collection.json'));
  const sheets = new Map();
  for (const { art } of catalog.treasures) {
    const record = records.find(item => item.art === art);
    if (record) {
      const png = `assets/art/${record.atlas.replace(/\.webp$/, '.png')}`;
      sheets.set(
        png,
        records.filter(item => item.atlas === record.atlas).map(item => item.crop),
      );
      continue;
    }
    const source = sources.sources.find(item => item.id === sources.assets.find(a => a.art === art).source);
    sheets.set(
      `assets/art/${source.atlas}`,
      sources.assets.filter(a => a.source === source.id).map(a => a.crop),
    );
  }
  for (const [file, crops] of sheets) {
    const { width, height, channels, pixels } = decodePng(read(file));
    let outside = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        if (crops.some(([cx, cy, cw, ch]) => x >= cx && y >= cy && x < cx + cw && y < cy + ch)) continue;
        const at = (y * width + x) * channels;
        for (let c = 0; c < channels; c++) if (pixels[at + c]) outside++;
      }
    assert.equal(outside, 0, `${file}: samples left outside every cut`);
  }
});
