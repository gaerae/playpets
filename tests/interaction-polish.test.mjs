import assert from 'node:assert/strict';
import test from 'node:test';
import { setupInteractions } from '../src/core/interactions.js';
import { element, installDom } from './support/dom.mjs';

test('pointer focus stays quiet and keyboard navigation restores a visible location', t => {
  installDom(t);
  document.documentElement = element();
  setupInteractions();
  document.dispatch('pointerdown', {});
  assert.equal(document.documentElement.classList.contains('pointer-input'), true);
  document.dispatch('keydown', { key: 'Tab', metaKey: false, ctrlKey: false, altKey: false });
  assert.equal(document.documentElement.classList.contains('pointer-input'), false);
});

test('native page context menu is suppressed without blocking editable text menus', t => {
  installDom(t);
  document.documentElement = element();
  setupInteractions();
  for (const editable of [false, true]) {
    let prevented = false;
    document.dispatch('contextmenu', {
      target: { closest: () => editable },
      preventDefault: () => {
        prevented = true;
      },
    });
    assert.equal(prevented, !editable);
  }
});

// A click hides the ring until the keyboard is used; Enter, Escape or a shortcut is the keyboard
// too, so the place focus lands on next (a sheet's title, the button a dialog came from) shows its
// ring. Typing a letter into a field is not moving about, and changes nothing.
test('any key that acts or moves brings the focus ring back after a click', t => {
  installDom(t);
  document.documentElement = element();
  setupInteractions();
  for (const key of ['Enter', 'Escape', ' ', 'Home', 'F6']) {
    document.dispatch('pointerdown', {});
    document.dispatch('keydown', { key });
    assert.equal(document.documentElement.classList.contains('pointer-input'), false, key);
  }
  for (const key of ['a', 'Shift', 'Meta', 'Control', 'Alt']) {
    document.dispatch('pointerdown', {});
    document.dispatch('keydown', { key });
    assert.equal(document.documentElement.classList.contains('pointer-input'), true, key);
  }
});
