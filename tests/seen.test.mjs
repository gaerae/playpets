// Whether someone can see the yard (src/core/seen.js): news waits for it, and news told in turn (a
// wish's thanks, its gift, a new level) goes on one step at a time, each waiting while nobody sees
// the yard, so a step due behind a minimized window is not spent on an empty screen.
import assert from 'node:assert/strict';
import test from 'node:test';
import { inTurn, seenNow } from '../src/core/seen.js';
import { keepGlobals } from './support/dom.mjs';

function page(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  keepGlobals(t, 'document');
  const unseen = new Set();
  globalThis.document = {
    hidden: false,
    documentElement: {
      hasAttribute: name => unseen.has(name),
      toggleAttribute: (name, on) => (on ? unseen.add(name) : unseen.delete(name)),
    },
  };
  return { hide: on => document.documentElement.toggleAttribute('data-unseen', on) };
}

test('steps told in turn come each after the one before', t => {
  page(t);
  const told = [];
  inTurn([
    [100, () => told.push('thanks')],
    [200, () => told.push('gift')],
    [300, () => told.push('level')],
  ]);
  t.mock.timers.tick(100);
  assert.deepEqual(told, ['thanks']);
  t.mock.timers.tick(200);
  assert.deepEqual(told, ['thanks', 'gift']);
  t.mock.timers.tick(299);
  assert.deepEqual(told, ['thanks', 'gift'], 'counted from the step before');
  t.mock.timers.tick(1);
  assert.deepEqual(told, ['thanks', 'gift', 'level']);
});

test('a step due while nobody sees the yard waits, and the rest wait behind it', t => {
  const { hide } = page(t);
  const told = [];
  inTurn([
    [100, () => told.push('thanks')],
    [200, () => told.push('gift')],
    [300, () => told.push('level')],
  ]);
  t.mock.timers.tick(100);
  hide(true);
  t.mock.timers.tick(5000);
  assert.deepEqual(told, ['thanks'], 'nothing more to an empty screen');
  hide(false);
  seenNow();
  assert.deepEqual(told, ['thanks', 'gift'], 'the waiting step comes when the yard is seen');
  t.mock.timers.tick(300);
  assert.deepEqual(told, ['thanks', 'gift', 'level']);
});

test('a step that says false ends the turn there', t => {
  page(t);
  const told = [];
  inTurn([
    [100, () => false],
    [100, () => told.push('gift')],
  ]);
  t.mock.timers.tick(500);
  assert.deepEqual(told, [], 'its friend left: nothing follows');
});
