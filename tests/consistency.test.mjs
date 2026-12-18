// One way to do each common thing on the page: Escape, a failure, a Close, a button's type, the
// small window's check. Each had grown copies that behaved a little differently (a review of the
// page code, 2026-12-19).
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

async function sources(dir = 'src') {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['strings', 'content', 'art'].includes(entry.name)) out.push(...(await sources(file)));
    } else if (file.endsWith('.js')) out.push([file, await readFile(file, 'utf8')]);
  }
  return out;
}

// Escape goes through keys.js onEscape, which leaves a key alone while an input method is composing
// (Korean, Japanese and Chinese typing use Escape to cancel a syllable) and once another handler
// has taken it. Hand-written copies skipped one or both: Escape on the wish card also left
// fullscreen, and Escape while composing in the AI form folded the form.
test('every Escape goes through onEscape', async () => {
  const copies = (await sources())
    .filter(([file]) => file !== path.join('src', 'core', 'keys.js'))
    .filter(([, code]) => /['"]Escape['"]/.test(code))
    .map(([file]) => file);
  assert.deepEqual(copies, []);
});

// A failure is said one way (state.js showError): the backend's sentence or the general one, and a
// page's own error also goes into the problem report, as guard() does. The copies skipped the report.
test('a failure is shown through showError', async () => {
  const state = await readFile('src/core/state.js', 'utf8');
  assert.match(state, /export function showError\(e, fallback = 'error\.generic'\)/);
  const copies = (await sources())
    .filter(([file]) => file !== path.join('src', 'core', 'state.js'))
    .flatMap(([file, code]) => [...code.matchAll(/toast\(spoken\([^)]*\), \{ error: true \}\)/g)].map(() => file));
  assert.deepEqual(copies, []);
});

// Every Close says Close, aloud and under the pointer, and is a plain button; a message's says
// Dismiss. Two panels said "Close panel" and most closes had no tooltip.
test('every Close is labelled and titled alike', async () => {
  const html = await readFile('src/index.html', 'utf8');
  const closes = [...html.matchAll(/<button [^>]*class="close-button[^"]*"[^>]*>/g)].map(([tag]) => tag);
  assert.ok(closes.length >= 13);
  for (const tag of closes) {
    assert.match(tag, /type="button"/, tag);
    const label = tag.match(/data-i18n-aria-label="([^"]+)"/)?.[1];
    assert.ok(label === 'common.close' || label === 'notices.dismiss', tag);
    assert.match(tag, new RegExp(`data-i18n-title="${label.replace('.', '\\.')}"`), tag);
  }
  const state = await readFile('src/core/state.js', 'utf8');
  const card = await readFile('src/yard/card.js', 'utf8');
  assert.match(state, /closeButton\(\{ quiet: true, className: 'toast-close' \}\)/);
  assert.match(card, /closeButton\(\{ quiet: true, className: 'catch-dismiss' \}\)/);
  const dom = await readFile('src/core/dom.js', 'utf8');
  assert.match(
    dom,
    /export function closeButton\(\{ quiet = false, className = '', label = 'common\.close' \} = \{\}\)/,
  );
});

// A button outside a form submits nothing, but one inside a form would; every button says its type,
// as most already did.
test('every button in the page says its type', async () => {
  const html = await readFile('src/index.html', 'utf8');
  const untyped = [...html.matchAll(/<button\b[^>]*>/g)].map(([tag]) => tag).filter(tag => !/\btype="/.test(tag));
  assert.deepEqual(untyped, []);
});

// The small window is asked one way (dom.js isCompact), not by reading body's class in seventeen
// places.
test('the small window is asked through isCompact', async () => {
  const copies = (await sources())
    .filter(([file]) => file !== path.join('src', 'core', 'dom.js'))
    .filter(([, code]) => /classList\.contains\('compact'\)/.test(code))
    .map(([file]) => file);
  assert.deepEqual(copies, []);
});

// The tag's talk mark is a speech bubble, as the comment beside it, the desktop's Talk and the menu's
// Talk say; it was a sparkle.
test("a friend's tag shows a speech mark", async () => {
  const views = await readFile('src/yard/views.js', 'utf8');
  assert.match(views, /talkMark\.innerHTML = '<span data-icon="chat"><\/span>'/);
});

// A notice line stays while it is read: with the keyboard on it (Undo) as long as that lasts, as the
// catch card does, and under the pointer a few times over.
test('a notice line stays while the pointer or the keyboard is on it', async () => {
  const state = await readFile('src/core/state.js', 'utf8');
  assert.match(state, /if \(line\.matches\?\.\(':focus-within'\)\) return keepLine\(line, 1500, holds\);/);
  assert.match(state, /if \(holds && line\.matches\?\.\(':hover'\)\) return keepLine\(line, 1500, holds - 1\);/);
});

// A button marked unavailable (aria-disabled, so it can still say why) does not give under a press.
test('an unavailable button does not give', async () => {
  const base = (await readFile('src/styles/base.css', 'utf8')).replace(/\s+/g, ' ');
  assert.match(base, /\):active:not\(:disabled, \[aria-disabled="true"\]\) \{ scale: 0\.96;/);
});
