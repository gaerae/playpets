// A gift's moving part (catalog.json "part", poke.js giftLayers) is cut from its painting by a
// polygon: what lies inside turns, what lies outside stays. A cut through the painting leaves a
// piece behind as the rest sways or spins, like a wreath whose top and leaves stay put. So each cut
// may cross its painting at one place only, where the part joins what holds it (a cord, a hook, a
// stick), and a sway turns there. This reads the reviewed PNG each drawing is cut from.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodePng } from '../scripts/png-lossless-lib.mjs';

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const catalog = json('../src/content/catalog.json');
const collection = json('../src/art/collection.json');
// A painted pixel: as the album's crops measure a silhouette (assets/sources/*/accepted-art.json).
const PAINTED = 24;
// Besides the join, a cut may only touch the painting where two of its pieces meet, for this many
// pixels of the sheet in a row.
const TOUCH = 3;
// A sway's join is this close to its pivot, as a share of the drawing's longer side.
const NEAR_PIVOT = 0.12;

const sheets = new Map();
function sheet(atlas) {
  if (!sheets.has(atlas))
    sheets.set(
      atlas,
      decodePng(readFileSync(new URL(`../assets/art/${atlas.replace(/\.webp$/, '.png')}`, import.meta.url))),
    );
  return sheets.get(atlas);
}

/** The runs of painted pixels along the cut `points` (shares of the crop), each its length in
 * sheet pixels and where it starts; the crop's own border is not painting. */
function crossings({ atlas, crop: [cx, cy, cw, ch] }, points) {
  const png = sheet(atlas),
    painted = (x, y) => png.pixels[(Math.round(y) * png.width + Math.round(x)) * png.channels + 3] > PAINTED;
  const runs = [];
  let run = null;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length],
      length = Math.hypot((b[0] - a[0]) * cw, (b[1] - a[1]) * ch);
    for (let s = 0; s <= length; s++) {
      const u = a[0] + ((b[0] - a[0]) * s) / length,
        v = a[1] + ((b[1] - a[1]) * s) / length,
        border = Math.min(u, v, 1 - u, 1 - v) < 0.001;
      if (!border && painted(cx + u * cw, cy + v * ch)) {
        if (!run) runs.push((run = { at: [u, v], length: 0 }));
        run.length++;
      } else run = null;
    }
  });
  return runs.sort((p, q) => q.length - p.length);
}

const parts = catalog.gifts.filter(g => g.part);

test('every moving part is cut from a reviewed drawing', () => {
  assert.ok(parts.length >= 5);
  for (const g of parts)
    assert.ok(
      collection.some(r => r.id === g.id),
      `${g.id}: no reviewed drawing to check`,
    );
});

for (const g of parts) {
  test(`${g.id}'s moving part is cut round its painting, joined at one place`, () => {
    const record = collection.find(r => r.id === g.id),
      [join, ...rest] = crossings(record, g.part.points),
      [, , cw, ch] = record.crop;
    for (const touch of rest)
      assert.ok(
        touch.length <= TOUCH,
        `${g.id}: the cut crosses the painting for ${touch.length} px at ${touch.at.map(v => v.toFixed(2))}`,
      );
    if (g.part.motion === 'sway' && join) {
      const [px, py] = g.part.pivot,
        apart = Math.hypot((join.at[0] - px) * cw, (join.at[1] - py) * ch) / Math.max(cw, ch);
      assert.ok(apart <= NEAR_PIVOT, `${g.id}: it hangs from ${join.at.map(v => v.toFixed(2))}, far from its pivot`);
    }
  });
}
