// Closeness as the page shows it (src/yard/bond.js): the level, the share of the way to the next,
// what is left, and the lines a friend says in the voice of who it is to the person (voice.js).

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { installDom } from './support/dom.mjs';

globalThis.playPets = {};
const { LIMITS } = await import('../src/core/limits.js');
const { setData, views } = await import('../src/core/state.js');
const { t } = await import('../src/core/i18n.js');
const { bondProgress, placeCloser, showCloser } = await import('../src/yard/bond.js');
const { lineFor } = await import('../src/yard/voice.js');

const steps = LIMITS.bondLevels;

test('a level begins at its points, the bar fills towards the next, and the last is full', () => {
  assert.deepEqual(bondProgress(0, steps), { level: 1, share: 0, left: 60 });
  assert.deepEqual(bondProgress(30, steps), { level: 1, share: 0.5, left: 30 });
  assert.deepEqual(bondProgress(60, steps), { level: 2, share: 0, left: 140 });
  assert.equal(bondProgress(999, steps).level, 4);
  assert.deepEqual(bondProgress(1000, steps), { level: 5, share: 1, left: 0 });
  assert.deepEqual(bondProgress(5000, steps), { level: 5, share: 1, left: 0 });
});

test('a friend with a relationship speaks in its own voice; a friend in the plain one', () => {
  const plain = lineFor({ relation: '' }, 'bond.welcome'),
    partner = lineFor({ relation: 'partner' }, 'bond.welcome');
  assert.ok(typeof plain === 'string' && plain.length > 0);
  assert.ok(typeof partner === 'string' && partner.length > 0);
  assert.ok(
    lineFor({ relation: 'nobody-knows' }, 'bond.dear').length > 0,
    'an unknown one falls back to the plain lines',
  );
});

// A wish come true brought a friend closer, but unless a level was reached nothing showed it: the
// bar sits in the Friend panel. For a moment a heart and the bar show over the friend, filling.
test('growing closer without a new level shows the bar filling over the friend for a moment', t2 => {
  t2.mock.timers.enable({ apis: ['setTimeout'] });
  const { nodes } = installDom(t2, { anyId: true, ids: ['yard'] });
  const pet = { id: 'pip', name: 'Pip', size: 96 };
  views.clear();
  views.set('pip', { pet, px: 200, py: 300 });
  setData({ pets: [pet], bonds: { pip: { points: 34 } } });
  t2.after(() => views.clear());
  showCloser('pip', 30, 34);
  const pop = nodes.get('yard').children.at(-1);
  assert.ok(pop.classList.contains('bond-pop'));
  assert.equal(pop.style['--closer-from'], '50%');
  assert.equal(pop.style['--closer-to'], `${((34 / 60) * 100).toFixed(1)}%`);
  assert.equal(pop.getAttribute('aria-label'), t('bond.closer', { name: 'Pip' }));
  t2.mock.timers.tick(2400);
  assert.equal(pop.removed, true);
  // A new level has its own card (celebrate): no bar then.
  const before = nodes.get('yard').children.length;
  showCloser('pip', 58, 62);
  assert.equal(nodes.get('yard').children.length, before);
});

// The bar is read for 2.4 s: a window resized meanwhile moved the friend and left the bar behind.
test('the closeness bar follows its friend to a new frame, and goes with it', t2 => {
  t2.mock.timers.enable({ apis: ['setTimeout'] });
  const { nodes } = installDom(t2, { anyId: true, ids: ['yard'] });
  const pet = { id: 'pip', name: 'Pip', size: 96 };
  views.clear();
  views.set('pip', { pet, px: 200, py: 300 });
  setData({ pets: [pet], bonds: { pip: { points: 34 } } });
  t2.after(() => views.clear());
  showCloser('pip', 30, 34);
  const pop = nodes.get('yard').children.at(-1);
  assert.equal(pop.style.left, '248px');
  Object.assign(views.get('pip'), { px: 500, py: 20 });
  placeCloser();
  assert.equal(pop.style.left, '548px');
  assert.equal(pop.style.top, '4px', 'kept inside the top of the yard');
  views.delete('pip');
  placeCloser();
  assert.equal(pop.removed, true, 'a friend gone from the yard takes its bar');
  t2.mock.timers.tick(2400);
  placeCloser();
});

test('a wish come true shows its friend growing closer, unless a level card does', async () => {
  const wish = await readFile('src/yard/wish.js', 'utf8'),
    thank = wish.slice(wish.indexOf('function thank('), wish.indexOf('\n}\n', wish.indexOf('function thank(')));
  assert.match(thank, /if \(!answer\.up\) showCloser\(answer\.friend, before, answer\.points\)/);
});
