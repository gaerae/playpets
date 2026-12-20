import assert from 'node:assert/strict';
import test from 'node:test';
import { setupToast, toast } from '../src/core/state.js';
import { element, installDom, keepGlobals } from './support/dom.mjs';

test('a notice stays readable inside the topmost dialog and returns to the yard on close', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document, nodes } = installDom(t, { ids: ['toast'] });
  const home = element(),
    first = element('dialog'),
    second = element('dialog');
  const notice = nodes.get('toast');
  home.append(notice);
  first.open = second.open = true;
  document.querySelectorAll = () => [first, second].filter(node => node.open);
  setupToast();
  toast('<not markup>');
  assert.equal(notice.parentNode, second);
  assert.equal(notice.children[0].textContent, '<not markup>');
  assert.equal(notice.dataset.inDialog, 'true');
  second.open = false;
  await document.dispatch('close', { target: second });
  assert.equal(notice.parentNode, first);
  first.open = false;
  await document.dispatch('close', { target: first });
  assert.equal(notice.parentNode, home);
  assert.equal(notice.dataset.inDialog, undefined);
  t.mock.timers.tick(8000);
  assert.equal(notice.hidden, true);
});

test('a modal notice reserves space before the actions instead of covering them', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document, nodes } = installDom(t, { ids: ['toast'] });
  const home = element(),
    dialog = element('dialog'),
    form = element('form'),
    actions = element();
  actions.className = 'dialog-actions';
  home.append(nodes.get('toast'));
  form.append(actions);
  dialog.append(form);
  document.querySelectorAll = () => [dialog];
  toast('Readable message');
  assert.equal(nodes.get('toast').parentNode, form);
  assert.deepEqual(form.children, [nodes.get('toast'), actions]);
});

test('a message already visible follows a newly opened modal', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document, nodes } = installDom(t, { ids: ['toast'] });
  const home = element(),
    dialog = element('dialog');
  home.append(nodes.get('toast'));
  let changed;
  keepGlobals(t, 'MutationObserver');
  globalThis.MutationObserver = class {
    constructor(callback) {
      changed = callback;
    }
    observe(node, options) {
      assert.equal(node, dialog);
      assert.deepEqual(options.attributeFilter, ['open']);
    }
  };
  document.querySelectorAll = selector => (selector === 'dialog' || dialog.open ? [dialog] : []);
  setupToast();
  toast('Still readable');
  assert.equal(nodes.get('toast').parentNode, home);
  dialog.open = true;
  changed();
  assert.equal(nodes.get('toast').parentNode, dialog);
});

test('warnings, game instructions, discoveries and notices share one lane, in that order, outside the field', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile('src/index.html', 'utf8');
  const stack = html.indexOf('class="yard-feedback"');
  assert.ok(
    stack > html.indexOf('id="weather-layer"'),
    'feedback follows the field instead of participating in game clicks',
  );
  const order = ['warnings', 'game-banner', 'catch-card', 'toast'].map(id => html.indexOf(`id="${id}"`, stack));
  assert.ok(order.every(at => at > stack));
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    order,
    'the newest kind of message nearest the ground',
  );
});

test('an error already shown inline in the open dialog is not repeated as a notice', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document, nodes } = installDom(t, { ids: ['toast'] });
  const dialog = element('dialog'),
    inline = element('p', { className: 'form-error' });
  dialog.open = true;
  inline.textContent = 'That address did not answer.';
  dialog.append(inline);
  dialog.querySelectorAll = selector => (selector === '.form-error' ? [inline] : []);
  document.querySelectorAll = () => [dialog];
  const notice = nodes.get('toast');
  notice.hidden = true;
  toast('That address did not answer.');
  assert.equal(notice.hidden, true, 'the form already says it, beside the field');
  toast('Saved.');
  assert.equal(notice.hidden, false, 'other news still shows');
});

test('notices stack at most two lines, say a repeated line once, and mark errors apart', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document, nodes } = installDom(t, { ids: ['toast'] });
  document.querySelectorAll = () => [];
  const notice = nodes.get('toast');
  notice.hidden = true;
  const lines = () => notice.children.map(line => line.textContent);
  toast('Saved.');
  toast('Every friend is busy right now');
  toast('Saved.');
  assert.deepEqual(lines(), ['Saved.', 'Every friend is busy right now'], 'a repeat refreshes, not repeats');
  toast('The address did not answer.', { error: true });
  assert.deepEqual(lines(), ['Every friend is busy right now', 'The address did not answer.'], 'the oldest gives way');
  assert.equal(notice.children[1].classList.contains('error'), true);
  assert.equal(notice.children[0].classList.contains('error'), false);
  document.body.classList.add('compact');
  toast('Saved.');
  assert.deepEqual(lines(), ['Saved.'], 'a small window keeps one line, so the friends stay in view');
  t.mock.timers.tick(8000);
  assert.equal(notice.children.length, 0);
  assert.equal(notice.hidden, true);
});

test('one reading time for notices, cards and bubbles: 2.5 s and 50 ms a character, 3 to 8 s', async () => {
  const { readingTime } = await import('../src/core/state.js');
  assert.equal(readingTime('Hi'), 3000);
  assert.equal(readingTime('x'.repeat(40)), 4500);
  assert.equal(readingTime('x'.repeat(400)), 8000);
});

test('a notice can carry one action, such as Undo, that runs once and closes the line', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document, nodes } = installDom(t, { ids: ['toast'] });
  document.querySelectorAll = () => [];
  const notice = nodes.get('toast');
  notice.hidden = true;
  let undone = 0;
  toast('Daisy pulled up', { action: { label: 'Undo', run: () => undone++ }, ms: 6000 });
  const line = notice.children[0];
  const button = line.children.find(child => child.localName === 'button');
  assert.equal(button.textContent, 'Undo');
  await button.onclick();
  assert.equal(undone, 1);
  assert.equal(notice.children.length, 0, 'the line goes once its action is taken');
  assert.equal(notice.hidden, true);
});

// A how-to notice can be shown rather than written: its gestures as pictures, each with one word,
// while a screen reader and a pointer that rests on it still get the whole sentence.
test('a notice of pictures keeps its sentence for a screen reader', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { nodes } = installDom(t, { ids: ['toast'] });
  element().append(nodes.get('toast'));
  const line = toast('Click the name to chat. Drag to move it.', {
    pictures: [
      { icon: 'tap-name', text: 'Chat' },
      { icon: 'drag', text: 'Move' },
    ],
  });
  const [shown, said] = line.children;
  assert.equal(shown.className, 'toast-clues');
  assert.equal(shown.getAttribute('aria-hidden'), 'true');
  assert.deepEqual(
    shown.children.map(c => [c.children[0].dataset.clue, c.children[1].textContent]),
    [
      ['tap-name', 'Chat'],
      ['drag', 'Move'],
    ],
  );
  assert.equal(said.className, 'sr-only');
  assert.equal(said.textContent, 'Click the name to chat. Drag to move it.');
  assert.equal(line.title, 'Click the name to chat. Drag to move it.');
  assert.equal(line.children.at(-1).className, 'close-button quiet toast-close');
});

// An open panel stands at the yard's right, over the foot of the lane: the friend's sheet and Play
// as wide as a sheet, Places and Controls as a dock panel (panel.css, play.css, caption.css,
// shell.css). Notices center in the yard beside it instead of running under its words. A small
// window's panel takes the yard, so its lane stays as it is (compact.css).
test('notices center in the yard beside an open panel, not over it', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = (await readFile('src/styles/shell.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)].map(([, selectors, body]) => ({ selectors, body }));
  const clearing = id =>
    rules.find(
      rule =>
        rule.selectors.includes('.yard-feedback') &&
        rule.selectors.includes(id) &&
        /body:not\(\.compact\)/.test(rule.selectors) &&
        /\bright:/.test(rule.body),
    );
  for (const [id, width] of [
    ['#side-panel', '--sheet-width'],
    ['#play-panel', '--sheet-width'],
    ['#scene-menu', '--dock-panel-width'],
    ['#yard-controls-panel', '--dock-panel-width'],
  ]) {
    const rule = clearing(id);
    assert.ok(rule, `the lane steps aside for ${id}`);
    assert.match(rule.body, new RegExp(`right:\\s*calc\\(min\\(var\\(${width}\\)`), `${id} is as wide as ${width}`);
  }
  // A sheet is wider than a dock panel, so with both open the sheet's rule comes last and wins.
  const at = id => rules.indexOf(clearing(id));
  assert.ok(at('#side-panel') > at('#scene-menu'));
});

// A small window's Places and Controls stand at its right from the top or bottom edge (caption.css,
// compact.css), over the foot of its lane. From 480px wide, where they stop spanning the window,
// notices center in the yard beside them; a friend's sheet and Play leave the foot clear there.
test('in a small window notices step aside from Places and Controls once there is room beside them', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = (await readFile('src/styles/shell.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const media = css.match(/@media \(min-width: 480px\)\s*\{([\s\S]*?\})\s*\}/g) ?? [];
  const rule = media.map(block => block.match(/(body\.compact[^{]*\.yard-feedback)\s*\{([^}]*)\}/)).find(Boolean);
  assert.ok(rule, 'a small window wide enough has its own rule');
  for (const id of ['#scene-menu', '#yard-controls-panel']) assert.ok(rule[1].includes(id), `it steps aside for ${id}`);
  assert.match(rule[2], /right:\s*calc\(min\(var\(--dock-panel-width\), 100% - 16px\) \+ 16px\)/);
});
