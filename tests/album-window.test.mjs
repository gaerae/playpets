// The album opens only in a window big enough for its pages (src/core/window-size.js): a small one
// (window.js `compact`) asks for a bigger window, and a window made small closes it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { installDom } from './support/dom.mjs';

const fits = [];
globalThis.playPets = {
  windowFit: async () => {
    fits.push(true);
    return { ok: true, data: null };
  },
};
const { t: say } = await import('../src/core/i18n.js');
const { setupAlbum } = await import('../src/panel/album.js');

function album(t) {
  const { document, window, nodes } = installDom(t, { anyId: true });
  // The tabs are the only nodes the album looks up by selector here (as in album-tabs.test.mjs).
  const tabs = () => nodes.get('album-tabs').children;
  document.querySelectorAll = selector => (selector.includes('dialog') ? [] : tabs());
  document.querySelector = selector => {
    const id = selector.match(/data-count="(.*?)"/)?.[1];
    return id ? tabs().find(tab => tab.dataset.book === id).children[1] : null;
  };
  setupAlbum();
  fits.length = 0;
  return { document, window, $: id => nodes.get(id) };
}
const lines = $ => $('toast').children.filter(line => typeof line === 'object');

test('in a small window the album asks for a bigger one and opens once it is', async t => {
  const { document, window, $ } = album(t);
  document.body.classList.add('compact');
  $('album-button').onclick();
  assert.ok(!$('album-dialog').open, 'not opened in a small window');
  const line = lines($).find(l => l.dataset.words === say('album.bigger'));
  assert.ok(line, 'says why');
  const fit = line.children.find(c => c.className === 'toast-action');
  assert.equal(fit.textContent, say('win.fit'));
  await fit.onclick({ stopPropagation() {} });
  assert.equal(fits.length, 1, 'the button sizes the window');
  // A resize on the way that leaves the window small still waits.
  window.dispatchEvent({ type: 'resize' });
  assert.ok(!$('album-dialog').open);
  document.body.classList.remove('compact');
  window.dispatchEvent({ type: 'resize' });
  assert.equal($('album-dialog').open, true, 'opened in the bigger window');
  $('album-dialog').close();
  window.dispatchEvent({ type: 'resize' });
  assert.equal($('album-dialog').open, false, 'once only');
});

test('a window made small closes the album', t => {
  const { document, window, $ } = album(t);
  $('album-button').onclick();
  assert.equal($('album-dialog').open, true);
  document.body.classList.add('compact');
  window.dispatchEvent({ type: 'resize' });
  assert.ok(!$('album-dialog').open);
});
