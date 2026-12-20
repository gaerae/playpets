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
// page's own error also goes into the problem report, as guard() does. The copies skipped the report,
// including one that set the backend's sentence inside its own (Invite's "could not link").
test('a failure is shown through showError', async () => {
  const state = await readFile('src/core/state.js', 'utf8');
  assert.match(state, /export function showError\(e, fallback = 'error\.generic', say = ''\)/);
  const copies = (await sources())
    .filter(([file]) => file !== path.join('src', 'core', 'state.js'))
    .flatMap(([file, code]) => [...code.matchAll(/toast\([^;]*\bspoken\([^;]*\{ error: true \}\)/g)].map(() => file));
  assert.deepEqual(copies, []);
});

// Every Close says Close, aloud and under the pointer, and is a plain button; a message's says
// Dismiss. Two panels said "Close panel" and most closes had no tooltip.
test('every Close is labelled and titled alike', async () => {
  const html = await readFile('src/index.html', 'utf8');
  const closes = [...html.matchAll(/<button [^>]*class="close-button[^"]*"[^>]*>/g)].map(([tag]) => tag);
  assert.ok(closes.length >= 12);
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
  assert.match(views, /talkMark\.append\(icon\('chat'\)\)/);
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

// A dialog that asks for something opens with the focus on what it asks, as the friend and import
// dialogs do; left to the browser, the focus lands on the first button, the Close, which then wears
// its focus ring as the dialog opens.
test('a form dialog opens with the focus on its first field, not on Close', async () => {
  for (const [file, id] of [
    ['src/panel/friend-settings.js', 'pet-dialog'],
    ['src/panel/invite.js', 'import-dialog'],
    ['src/panel/connection.js', 'connection-dialog'],
  ]) {
    const code = await readFile(file, 'utf8');
    const at = code.indexOf(`$('${id}').showModal();`);
    assert.ok(at > 0, file);
    assert.match(code.slice(at, at + 400), /\.focus/, `${file} focuses a field after opening`);
  }
});

// A fold opens with the app's own chevron after its words; the browser's solid triangle before
// them is a second look for the same thing.
test('every fold in the page wears the app chevron', async () => {
  const html = await readFile('src/index.html', 'utf8');
  for (const [fold] of html.matchAll(/<details[^>]*>\s*<summary[^>]*>.*?<\/summary>/gs))
    assert.ok(/class="[^"]*\bfold\b/.test(fold) || /data-icon="chevron"/.test(fold), fold.slice(0, 60));
  const base = (await readFile('src/styles/base.css', 'utf8')).replace(/\s+/g, ' ');
  assert.match(base, /\.fold > summary \{[^}]*list-style: none/);
  assert.match(base, /\.fold > summary::after \{[^}]*rotate\(45deg\)/);
  assert.match(base, /\.fold\[open\] > summary::after \{[^}]*rotate\(225deg\)/);
});

// A dialog's title says what it is for; a small line over it saying the same again only pushes the
// fields down (AI connection said "Connect an AI" under "AI connection").
test('a dialog does not repeat its title in a line above it', async () => {
  const html = await readFile('src/index.html', 'utf8');
  assert.doesNotMatch(html, /connection\.eyebrow/);
  for (const lang of ['ko', 'en', 'ja', 'zh-hans'])
    assert.doesNotMatch(await readFile(`src/core/strings/${lang}.js`, 'utf8'), /'connection\.eyebrow'/);
});

// Every group label inside a sheet wears the sprig the dock's sections do, so Settings and Invite
// read as the same paper as Play and Place & atmosphere. The sprig is drawn by one rule.
test("Settings' group labels wear the dock's sprig", async () => {
  const all = [];
  for (const file of await readdir('src/styles'))
    all.push([file, (await readFile(`src/styles/${file}`, 'utf8')).replace(/\s+/g, ' ')]);
  const rules = all.flatMap(([file, css]) =>
    [...css.matchAll(/([^{}]+)\{[^}]*sprig\.webp[^}]*\}/g)].map(m => [file, m[1].trim()]),
  );
  assert.equal(rules.length, 1, JSON.stringify(rules));
  const [[, selectors]] = rules;
  for (const label of [
    '.dock-panel .dock-section-label::before',
    '.settings-group::before',
    '.shelf-group-head h4::before',
  ])
    assert.ok(selectors.includes(label), label);
  const invite = all.find(([file]) => file === 'invite.css')[1];
  assert.doesNotMatch(
    invite.match(/\.shelf-group-head h4 \{([^}]*)\}/)?.[1] || '',
    /font-weight: 700/,
    'a group label is 600, as the others',
  );
});

// A press away closes a card, a tray or a menu on its way down (capture), because a friend, a gift
// or a plant keeps its own press from going on up; the wish card listened on the way up and stayed
// open when a friend was pressed. Only core/menu.js listens for a press away.
test('a press away is heard on its way down, in one place', async () => {
  const files = await sources();
  // interactions.js only notes that a pointer is in use, and sound.js waits for the first press.
  const own = [];
  for (const [file, code] of files)
    if (
      file !== path.join('src', 'core', 'menu.js') &&
      /document\??\.addEventListener\(\s*'pointerdown',(?!\s*(?:\(\) => document\.documentElement|first\b))/.test(code)
    )
      own.push(file);
  assert.deepEqual(own, []);
  const { onPressOutside } = await import('../src/core/menu.js');
  const calls = [];
  const saved = globalThis.document;
  globalThis.document = {
    addEventListener: (...a) => calls.push(['add', ...a]),
    removeEventListener: (...a) => calls.push(['remove', ...a]),
  };
  try {
    let closed = 0;
    const stop = onPressOutside(
      target => target === 'inside',
      () => closed++,
    );
    const [[, type, run, capture]] = calls;
    assert.equal(type, 'pointerdown');
    assert.equal(capture, true);
    run({ target: 'inside' });
    run({ target: 'elsewhere' });
    assert.equal(closed, 1);
    stop();
    assert.equal(calls[1][0], 'remove');
  } finally {
    globalThis.document = saved;
  }
});

// The menu key and Shift+F10 open an item's menu everywhere; the check lives in core/keys.js as
// Escape does, and every caller keeps the browser from opening a second one.
test('the menu key is read in one place', async () => {
  const { isMenuKey } = await import('../src/core/keys.js');
  assert.equal(isMenuKey({ key: 'ContextMenu' }), true);
  assert.equal(isMenuKey({ key: 'F10', shiftKey: true }), true);
  assert.equal(isMenuKey({ key: 'F10', shiftKey: false }), false);
  const copies = [];
  for (const [file, code] of await sources())
    if (file !== path.join('src', 'core', 'keys.js') && /'ContextMenu'|'F10'/.test(code)) copies.push(file);
  assert.deepEqual(copies, []);
  const overlay = await readFile('src/overlay/overlay.js', 'utf8');
  for (const [, body] of overlay.matchAll(/if \(isMenuKey\(e\)\) \{([^}]*)\}/g)) assert.match(body, /preventDefault/);
  assert.ok(/isMenuKey\(e\)/.test(overlay));
});

// A sentence around the failure ("The link did not bring a pet in: …") still goes through
// showError, so a page's own error still reaches the problem report.
test('showError can set the failure inside a sentence', async t => {
  const { installDom } = await import('./support/dom.mjs');
  const { window } = installDom(t, { anyId: true });
  // The notice hides itself later; that later never comes in a test.
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sent = [];
  window.playPets = { noteProblem: text => sent.push(text) };
  t.after(() => delete window.playPets);
  const { showError } = await import('../src/core/state.js');
  showError(new Error('page broke'), 'error.generic', 'invite.link_failed');
  assert.equal(sent.length, 1);
  const shown = document.getElementById('toast').textContent;
  assert.ok(shown.includes('invite.link_failed') || /link/i.test(shown), shown);
});

// A form's error line says the failure as a notice does: the sentence for the person, the page's
// own error to the problem report, and a backend sentence (reported already) as it is.
test('a form error says the sentence and reports the page error behind it', async t => {
  const { installDom } = await import('./support/dom.mjs');
  const { window } = installDom(t, { anyId: true });
  const sent = [];
  window.playPets = { noteProblem: text => sent.push(text) };
  t.after(() => delete window.playPets);
  const { failure } = await import('../src/core/state.js');
  const { t: say } = await import('../src/core/i18n.js');
  assert.equal(failure(new TypeError('entry is undefined')), say('error.generic'));
  assert.equal(sent.length, 1);
  assert.match(sent[0], /entry is undefined/);
  const backend = Object.assign(new Error('That address is not a pet page.'), { spoken: true });
  assert.equal(failure(backend), 'That address is not a pet page.');
  assert.equal(sent.length, 1, 'the backend reported its own');
});

// A button made in code is made by dom.js newButton, which always says its type, as every button in
// index.html does: six had none (in a form one would submit), and the type was written 28 times over.
test('a button made in code says its type', async t => {
  const makers = (await sources()).filter(
    ([file, code]) => file !== path.join('src', 'core', 'dom.js') && code.includes("createElement('button')"),
  );
  assert.deepEqual(
    makers.map(([file]) => file),
    [],
  );
  const { installDom } = await import('./support/dom.mjs');
  installDom(t);
  const { newButton } = await import('../src/core/dom.js');
  const plain = newButton('chip');
  assert.equal(plain.type, 'button');
  assert.equal(plain.className, 'chip');
  assert.equal(newButton('', 'submit').type, 'submit');
});

// An icon made in code is icons.js icon(name), drawn as it is made: it was a data-icon string in
// innerHTML, or a span drawn by a later icons() pass over its whole container, in ten places.
test('an icon made in code is drawn as it is made', async t => {
  const own = [];
  for (const [file, code] of await sources()) {
    if (file === path.join('src', 'core', 'icons.js')) continue;
    if (/innerHTML = [^;]*data-icon|\.dataset\.icon = /.test(code)) own.push(file);
    if (/\bicons\(/.test(code) && !['src/app.js', 'src/overlay/overlay.js'].includes(file.split(path.sep).join('/')))
      own.push(`${file} (an icons() pass)`);
  }
  assert.deepEqual(own, []);
  const { installDom } = await import('./support/dom.mjs');
  installDom(t);
  const { icon, setIcon } = await import('../src/core/icons.js');
  const mark = icon('chat');
  assert.equal(mark.dataset.icon, 'chat');
  assert.match(mark.innerHTML, /^<svg [^>]*aria-hidden="true">.+<\/svg>$/);
  setIcon(mark, 'plug');
  assert.equal(mark.dataset.icon, 'plug');
  assert.match(mark.innerHTML, /<svg /);
});

// A group's pressed buttons are set through dom.js pressOnly, which writes only what changed (putAttribute):
// six groups looped over their buttons by hand and wrote every attribute on every sync.
test('a group shows its pressed one through pressOnly', async t => {
  const loops = [];
  for (const [file, code] of await sources())
    for (const m of code.matchAll(/for \(const [^)]*\)[^;{]*\{?\s*[^;]*setAttribute\('aria-pressed'/g))
      loops.push(`${file}: ${m[0].slice(0, 60)}`);
  assert.deepEqual(loops, []);
  const { installDom } = await import('./support/dom.mjs');
  const { element } = installDom(t);
  const { pressOnly } = await import('../src/core/dom.js');
  const [a, b] = [element('button'), element('button')];
  a.dataset.kind = 'cat';
  b.dataset.kind = 'dog';
  pressOnly([a, b], button => button.dataset.kind === 'dog');
  assert.equal(a.getAttribute('aria-pressed'), 'false');
  assert.equal(b.getAttribute('aria-pressed'), 'true');
});
