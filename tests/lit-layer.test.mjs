// A lit gift's light is wider than the gift: its halo and pool reach past the button (worn.css). WebKit
// may paint a gift that overlaps a friend into the friend's own layer, which moves with every step
// (friends.css will-change), and that layer cut the light off at the friend's box: a pale square round
// the friend at evening and at night. So every lit gift is its own layer from evening on, and a gift
// added to the catalogue with a light is one by the same rule.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { EFFECT_NAMES, effectLayers } from '../src/yard/effects.js';

const compact = css =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*([{};:,>()])\s*/g, '$1')
    .replace(/\s+/g, ' ');

const catalog = JSON.parse(await readFile('src/content/catalog.json', 'utf8'));
const lit = [];
(function walk(node) {
  if (Array.isArray(node)) return node.forEach(walk);
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node.effects) && node.id) lit.push(node);
  Object.values(node).forEach(walk);
})(catalog);

test('every effect that lights a gift draws its light as the halo the layer rule looks for', () => {
  const lights = EFFECT_NAMES.filter(name => effectLayers([name]).includes('fx-'));
  assert.deepEqual(lights.sort(), ['glow', 'halo']);
  for (const name of lights) assert.match(effectLayers([name]), /class="fx-glow"/, name);
  // The firefly out of the album is lit by `halo` (find-out.js findOutEffects); the rest name theirs.
  const named = lit.filter(item => item.effects.some(e => lights.includes(e)));
  assert.ok(named.length >= 20, `only ${named.length} lit gifts in the catalogue`);
  for (const item of named)
    assert.match(effectLayers(item.effects, item.light), /^<span class="fx-glow"/, `${item.id} has no halo first`);
});

test('a lit gift is its own layer from evening on, in the yard and on the desktop', async () => {
  const worn = compact(await readFile('src/styles/worn.css', 'utf8'));
  const rule = worn.match(/([^{}]*)\{will-change:transform;?\}/g)?.find(r => r.includes('.fx-glow'));
  assert.ok(rule, 'worn.css gives no lit gift a layer of its own');
  for (const period of ['evening', 'night'])
    assert.ok(rule.includes(`.period-${period} .decor:has(>.fx-glow)`), `not at ${period}: ${rule}`);
});
