import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { nearTop } from '../src/window.js';

test('the yard has no native or custom title bar on any platform after resizing', async () => {
  const [rust, html, wiring] = await Promise.all(
    ['src-tauri/src/window.rs', 'src/index.html', 'src/window.js'].map(p => readFile(p, 'utf8')),
  );
  assert.match(rust, /\.decorations\(false\)/);
  assert.doesNotMatch(rust, /TitleBarStyle|traffic_light_position|standardWindowButton|setHidden/);
  assert.doesNotMatch(html, /class="topbar"|win-controls|id="win-(?:min|max|close)"/);
  assert.match(html, /id="window-drag"/);
  assert.match(html, /id="hide-window"/);
  assert.doesNotMatch(html, /id="(?:mini|unmini)"/);
  assert.doesNotMatch(wiring, /windowMini\b|setMini|isMini/);
  assert.equal([...html.matchAll(/data-resize="/g)].length, 8);
  assert.doesNotMatch(wiring, /win-min|win-max|win-close/);
});

test('the window buttons come with the pointer at the top and with the keyboard', async () => {
  const [html, wiring, shell] = await Promise.all(
    ['src/index.html', 'src/window.js', 'src/styles/shell.css'].map(p => readFile(p, 'utf8')),
  );
  for (const id of ['window-fit', 'window-minimize', 'window-close'])
    assert.match(html, new RegExp(`<div id="window-buttons"[^]*id="${id}"`));
  assert.match(wiring, /call\('windowFit'\)/);
  assert.match(wiring, /call\('windowMinimize'\)/);
  assert.match(wiring, /call\('windowHide'\)/);
  assert.match(shell, /\.window-buttons:has\(:focus-visible\)/);
  assert.match(shell, /body\.window-top \.window-buttons/);
  assert.match(shell, /\.fullscreen \.window-buttons/);
});

// The window's own buttons are a small bar, not the size of the yard's controls: quiet-size buttons
// with 14px line icons in a thin frame, so a small window keeps its yard. A touch screen still gets 44px (base.css).
test('the window buttons are small', async () => {
  const shell = (await readFile('src/styles/shell.css', 'utf8')).replace(/\s+/g, ' ');
  assert.match(
    shell,
    /\.window-buttons \.icon-button \{ width: var\(--icon-button-quiet\); height: var\(--icon-button-quiet\);/,
  );
  assert.match(shell, /\.window-buttons svg \{ width: 14px; height: 14px; \}/);
  // Its frame is the thin wood every message on the yard wears (base.css --garden-message-border).
  assert.match(shell, /\.window-buttons,[^{]*\{ border: var\(--garden-message-border\);/);
});

test('the top of the yard counts as near only while the pointer is there', () => {
  assert.equal(nearTop(0), true);
  assert.equal(nearTop(55), true);
  assert.equal(nearTop(56), false);
});

// In a small window an open panel starts 8px from the top, so pointing at its Close brought the
// window's own Close, Minimize and Fit over the panel's head: two Close buttons, one over the title.
test('the window buttons stay away while the pointer is on an open panel at the top', () => {
  const on = selector => ({ closest: s => (s.split(',').some(part => part.trim() === selector) ? {} : null) });
  for (const surface of ['.side-panel', '.dock-panel', '.empty-yard'])
    assert.equal(nearTop(20, on(surface)), false, surface);
  assert.equal(nearTop(4, { closest: () => null }), true, 'the strip above the panel still brings them');
});

test('the right-click menu and the shortcut reach the same fitting as the buttons', async () => {
  const [html, controls, wiring, tray, menu] = await Promise.all(
    ['src/index.html', 'src/core/controls.js', 'src/window.js', 'src-tauri/src/tray.rs', 'src-tauri/src/menu.rs'].map(
      p => readFile(p, 'utf8'),
    ),
  );
  assert.match(html, /data-context-action="fit"/);
  assert.match(controls, /action === 'fit'\) \$\('window-fit'\)\.click\(\)/);
  assert.match(wiring, /onShortcut\('fitWindow'/);
  assert.match(tray, /Item\("fit", None\)/);
  assert.match(menu, /"fit" =>/);
  assert.match(menu, /item\("fit", "tray\.fit", Some\("CmdOrCtrl\+0"\)\)/);
});
