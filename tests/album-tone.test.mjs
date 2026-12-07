import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pngFor, wrapperCrop } from '../scripts/art-webp-lib.mjs';
import { decodePng } from '../scripts/png-lossless-lib.mjs';
import { albumArt } from '../src/yard/catalog.js';
import { catalog } from './support/content.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url));
// The album's pictures were lifted to stand beside the friends (assets/art/COLLECTION.md, "Album
// tone"): a sheet's lighter pixels reach the friends' highlights, which sit at CIE Lab L 93 to 96.
const BRIGHT = 88;
const TONE = JSON.parse(read('assets/sources/album-tone-2026-12-08/tone.json'));

// sRGB to CIE Lab L (D65): L depends on the luminance alone.
const LINEAR = Array.from({ length: 256 }, (_, c) =>
  c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4,
);
const lightness = (r, g, b) => {
  const y = 0.2126729 * LINEAR[r] + 0.7151522 * LINEAR[g] + 0.072175 * LINEAR[b];
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
};

/** Every sheet an album picture or a collection specimen is cut from, with what is cut from it. */
function albumSheets() {
  const sheets = new Map();
  const add = (sheet, crop) => {
    const cuts = sheets.get(sheet) ?? new Map();
    sheets.set(sheet, cuts.set(crop.join(), crop));
  };
  for (const { atlas, crop } of JSON.parse(read('src/art/collection.json'))) add(pngFor(atlas), crop);
  for (const art of new Set(albumArt(catalog))) {
    const cut = wrapperCrop(read(`src/art/${art}`).toString());
    if (cut) add(pngFor(cut.sheet), cut.crop);
  }
  // `pnpm run art:pack` copies the discovery sheets (the yard's trees, a few keepsakes) afresh
  // from their accepted sources, so they keep their own tone.
  for (const { atlas } of JSON.parse(read('assets/discovery/ART-SOURCES.json')).sources)
    sheets.delete(`assets/art/${atlas}`);
  return new Map([...sheets].map(([sheet, cuts]) => [sheet, [...cuts.values()]]));
}

/** The 95th percentile of L over the opaque pixels of `crops`, from every other pixel and row. */
function brightest({ width, height, pixels }, crops) {
  const bins = new Uint32Array(1001);
  let total = 0;
  for (const [x0, y0, w, h] of crops)
    for (let y = Math.max(0, y0); y < Math.min(height, y0 + h); y += 2)
      for (let x = Math.max(0, x0); x < Math.min(width, x0 + w); x += 2) {
        const i = (y * width + x) * 4;
        if (pixels[i + 3] < 245) continue;
        bins[Math.round(lightness(pixels[i], pixels[i + 1], pixels[i + 2]) * 10)]++;
        total++;
      }
  let run = 0;
  for (let bin = 0; bin < bins.length; bin++) if ((run += bins[bin]) >= total * 0.95) return bin / 10;
  return 100;
}

test('every album picture is as bright as the friends beside it, unless its subject is dark', () => {
  const dull = [];
  for (const [png, crops] of albumSheets()) {
    const p95 = brightest(decodePng(read(png)), crops),
      record = TONE.sheets[png.replace(/^assets\/art\//, '')];
    // A dark subject (a black hat, a brown cricket) is lifted only as far as the curve's cap, so it
    // keeps its colour; it must not fall below what that lift gave it.
    const floor = record?.capped ? record.after.p95 - 1 : BRIGHT;
    if (p95 < floor) dull.push(`${png}: L ${p95} < ${floor}`);
  }
  assert.deepEqual(dull, []);
});

test('the tone record names only sheets the album draws, each with its curve', () => {
  const sheets = new Set([...albumSheets().keys()].map(png => png.replace(/^assets\/art\//, '')));
  for (const [name, record] of Object.entries(TONE.sheets)) {
    assert.ok(sheets.has(name), `${name} is an album sheet`);
    assert.ok(record.lift >= 0 && record.lift <= TONE.cap, name);
    if (record.lift)
      assert.ok(
        record.anchors.every(([x, y]) => x <= y),
        `${name} only lightens`,
      );
    assert.equal(record.capped, record.lift === TONE.cap, name);
  }
});

// The owner asked for the ring box and the satin shoes to be as light as the lace cake they are
// set out beside: each is lifted on its own, after its sheet, to the cake's mean L.
test('the ring box and the shoes are as light as the wedding cake', () => {
  const collection = JSON.parse(read('src/art/collection.json'));
  const mean = id => {
    const { atlas, crop } = collection.find(record => record.id === id),
      { width, pixels } = decodePng(read(pngFor(atlas))),
      [x0, y0, w, h] = crop;
    let sum = 0,
      n = 0;
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) {
        const i = (y * width + x) * 4;
        if (pixels[i + 3] < 245) continue;
        sum += lightness(pixels[i], pixels[i + 1], pixels[i + 2]);
        n++;
      }
    return sum / n;
  };
  const cake = mean('wedding_cake');
  for (const id of ['ring_box', 'satin_heels'])
    assert.ok(Math.abs(mean(id) - cake) <= 2, `${id} L ${mean(id).toFixed(1)} beside the cake's ${cake.toFixed(1)}`);
});
