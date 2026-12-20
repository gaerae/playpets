import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { element, installDom } from './support/dom.mjs';

const { setData, views } = await import('../src/core/state.js');
const { bubble, restackBubbles } = await import('../src/yard/views.js');
const { measureYard } = await import('../src/yard/field.js');

function friend(name, rect) {
  const b = element('div', { className: 'yard-bubble' });
  b.hidden = true;
  b.getBoundingClientRect = () => rect;
  return { pet: { id: name.toLowerCase(), name }, bubble: b };
}

test('a bubble that would cover another rises above it, stays its reading time and is read aloud', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  installDom(t, { anyId: true });
  const daisy = friend('Daisy', { left: 100, right: 220, top: 400, bottom: 440 });
  const pip = friend('Pip', { left: 160, right: 280, top: 410, bottom: 450 });
  views.clear();
  views.set('daisy', daisy);
  views.set('pip', pip);
  setData({ pets: [daisy.pet, pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(daisy, 'Look, a ladybug!');
  bubble(pip, 'Where?');
  assert.equal(pip.bubble.style['--bubble-lift'], '60px', 'Pip rises clear of Daisy, its tail clear of her too');
  assert.equal(daisy.bubble.style['--bubble-lift'], undefined, 'the first one stays');
  assert.equal(document.getElementById('friend-speech').textContent, 'Pip: Where?');
  t.mock.timers.tick(2999);
  assert.equal(pip.bubble.hidden, false, 'a short line still stays three seconds');
  t.mock.timers.tick(1);
  assert.equal(pip.bubble.hidden, true);
});

// A bubble's rise was measured once, when it was shown: after the window changed size two friends
// apart had a bubble hanging high over nothing, and two brought together talked over each other.
// The yard's new size stacks the showing bubbles again, the oldest staying where it is.
test('a new size stacks the showing bubbles again, the newer over the older', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  installDom(t, { anyId: true });
  const daisy = friend('Daisy', { left: 100, right: 220, top: 400, bottom: 440 });
  const pip = friend('Pip', { left: 160, right: 280, top: 410, bottom: 450 });
  views.clear();
  views.set('pip', pip);
  views.set('daisy', daisy);
  setData({ pets: [daisy.pet, pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(daisy, 'Look, a ladybug!');
  t.mock.timers.tick(100);
  bubble(pip, 'Where?');
  assert.equal(pip.bubble.style['--bubble-lift'], '60px');
  // Apart at the new size: nothing to rise over.
  pip.bubble.getBoundingClientRect = () => ({ left: 300, right: 420, top: 410, bottom: 450 });
  restackBubbles();
  assert.equal(pip.bubble.style['--bubble-lift'], undefined);
  assert.equal(daisy.bubble.style['--bubble-lift'], undefined);
  // Together again: Pip, who spoke second, rises; Daisy stays, though Pip comes first in the yard.
  pip.bubble.getBoundingClientRect = () => ({ left: 160, right: 280, top: 410, bottom: 450 });
  restackBubbles();
  assert.equal(pip.bubble.style['--bubble-lift'], '60px');
  assert.equal(daisy.bubble.style['--bubble-lift'], undefined);
  assert.equal(pip.bubble.hidden, false, 'a new size puts no line away');
});

test('a bubble near a side of the yard moves over to stay inside it, by the least it can', async () => {
  const { bubbleShift } = await import('../src/yard/views.js');
  // A 460-pixel yard, six pixels kept at each side.
  assert.equal(bubbleShift(230, 180, 460), 0, 'in the middle it stays centred over the friend');
  assert.equal(bubbleShift(420, 180, 460), -56, 'at the right it moves left: its right edge at 454');
  assert.equal(bubbleShift(30, 180, 460), 66, 'at the left it moves right: its left edge at 6');
  assert.equal(bubbleShift(400, 460, 460), -170, 'wider than the room: centred on the yard');
  assert.equal(bubbleShift(400, 0, 460), 0, 'not laid out: left as it is');
  assert.equal(bubbleShift(400, 180, 0), 0, 'a yard not measured: left as it is');
});

test('a bubble shown at the right edge of a small window is moved inside it', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { nodes } = installDom(t, { ids: ['yard'], anyId: true });
  nodes.get('yard').getBoundingClientRect = () => ({ left: 0, top: 0, width: 460, height: 320 });
  measureYard();
  const pip = friend('Pip', { left: 380, right: 560, top: 100, bottom: 140 });
  pip.bubble.offsetWidth = 180;
  Object.assign(pip, { px: 380, pet: { ...pip.pet, size: 80 } });
  views.clear();
  views.set('pip', pip);
  setData({ pets: [pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(pip, 'Shall we have a picnic under the blossoms?');
  // Centred over the friend at 380 + 40 (its size at a 460 px window's zoom), it would end past 460.
  assert.ok(Number.parseFloat(pip.bubble.style['--bubble-shift']) < 0, 'moved left');
  t.mock.timers.tick(10_000);
  assert.equal(pip.bubble.style['--bubble-shift'], undefined, 'hidden: nothing kept for the next line');
});

// In a 300 by 210 window three friends talking at once stacked their bubbles up past the window's
// top (at -40, -123 and -204), where nobody could read them.
// Two friends near the top of a small window, Pip's bubble over Daisy's with no room above it.
function crowded(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  installDom(t, { anyId: true });
  const daisy = friend('Daisy', { left: 100, right: 220, top: 20, bottom: 60 });
  const pip = friend('Pip', { left: 160, right: 280, top: 30, bottom: 70 });
  const kit = friend('Kit', { left: 150, right: 270, top: 25, bottom: 65 });
  views.clear();
  for (const v of [daisy, pip, kit]) views.set(v.pet.id, v);
  setData({ pets: [daisy.pet, pip.pet, kit.pet], assets: [] });
  t.after(() => views.clear());
  return { daisy, pip, kit };
}

test('a bubble with no room above the one it would cover takes its place instead of leaving the window', t => {
  const { daisy, pip } = crowded(t);
  bubble(daisy, 'Look, a ladybug!');
  // Daisy's line reads in 3.3 seconds; half of it is up.
  t.mock.timers.tick(1650);
  bubble(pip, 'Where?');
  assert.equal(pip.bubble.hidden, false);
  assert.equal(pip.bubble.style['--bubble-lift'], undefined, 'rising above Daisy would leave the window');
  assert.equal(daisy.bubble.hidden, true, "the newer line takes the place of Daisy's");
  t.mock.timers.tick(10_000);
  assert.equal(pip.bubble.hidden, true);
});

// In a group chat the lines come 1.2 seconds apart (app.js), and an 80-character line takes 6.5
// seconds to read: each was put away by the next before anyone could read it.
test('a line just shown is read before a newer one takes its place, and the lines keep their order', t => {
  const { daisy, pip, kit } = crowded(t);
  const long = 'We could plant the tulips by the pond, then rest under the maple until evening!';
  bubble(daisy, long);
  t.mock.timers.tick(1200);
  bubble(pip, 'Yes, the tulips!');
  assert.equal(daisy.bubble.hidden, false, "Daisy's line stays while it is still being read");
  assert.equal(pip.bubble.hidden, true, "Pip's waits");
  assert.equal(document.getElementById('friend-speech').textContent, `Daisy: ${long}`, 'and is not read aloud yet');
  t.mock.timers.tick(1200);
  bubble(kit, 'Me too.');
  assert.equal(kit.bubble.hidden, true, "Kit's waits behind Pip's, though it is in no one's way yet");
  // Half of Daisy's 6.45 seconds after it showed, Pip's line takes its place.
  t.mock.timers.tick(3225 - 2400 - 1);
  assert.equal(pip.bubble.hidden, true);
  t.mock.timers.tick(1);
  assert.equal(pip.bubble.hidden, false);
  assert.equal(daisy.bubble.hidden, true);
  assert.equal(kit.bubble.hidden, true, "Kit's still waits for Pip's to be read");
  t.mock.timers.tick(1650);
  assert.equal(kit.bubble.hidden, false);
  assert.equal(pip.bubble.hidden, true);
  assert.equal(document.getElementById('friend-speech').textContent, 'Kit: Me too.');
  t.mock.timers.tick(10_000);
});

test('a bubble that can be pressed is never put away by another line', t => {
  const { daisy, pip } = crowded(t);
  let opened = 0;
  bubble(daisy, 'A letter came for you!', 9000, () => opened++);
  t.mock.timers.tick(5000);
  bubble(pip, 'Where?');
  assert.equal(daisy.bubble.hidden, false, 'the letter stays to be pressed');
  assert.equal(pip.bubble.hidden, true);
  daisy.bubble.onclick({ stopPropagation() {} });
  assert.equal(opened, 1);
  t.mock.timers.tick(4000);
  assert.equal(daisy.bubble.hidden, true, 'gone at its own time');
  assert.equal(pip.bubble.hidden, false, 'and the waiting line shows');
  t.mock.timers.tick(10_000);
});

test('a lone bubble that would start above the window comes down inside it', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  installDom(t, { anyId: true });
  const pip = friend('Pip', { left: 160, right: 280, top: -40, bottom: 0 });
  views.clear();
  views.set('pip', pip);
  setData({ pets: [pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(pip, 'Up here!');
  assert.equal(pip.bubble.style['--bubble-lift'], '-46px', 'its top six pixels inside the window');
  t.mock.timers.tick(10_000);
});

// A dock panel open over a friend cut its bubble (2026-11-24 review, G5): the bubble slides out to
// the panel's left, beside its friend's head, or rises above the panel when there is no room there.
test('a bubble a dock panel would cover moves out beside the panel', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document } = installDom(t, { anyId: true });
  for (const id of ['scene-menu', 'yard-controls-panel']) document.getElementById(id).hidden = true;
  const play = document.getElementById('play-panel');
  play.hidden = false;
  play.getBoundingClientRect = () => ({ left: 800, right: 1170, top: 440, bottom: 790, width: 370, height: 350 });
  const pip = friend('Pip', { left: 760, right: 880, top: 560, bottom: 600 });
  views.clear();
  views.set('pip', pip);
  setData({ pets: [pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(pip, 'Over here!');
  assert.equal(pip.bubble.style['--bubble-shift'], '-84px', 'its right edge 4px left of the panel');
  assert.equal(pip.bubble.style['--bubble-lift'], undefined);
  t.mock.timers.tick(10_000);
  // Too near the yard's left side to slide over: it rises above the panel instead.
  play.getBoundingClientRect = () => ({ left: 40, right: 400, top: 440, bottom: 790, width: 360, height: 350 });
  const kit = friend('Kit', { left: 60, right: 180, top: 560, bottom: 600 });
  views.set('kit', kit);
  bubble(kit, 'Hello!');
  assert.equal(kit.bubble.style['--bubble-shift'], undefined);
  assert.equal(kit.bubble.style['--bubble-lift'], '164px', 'its bottom 4px above the panel');
  // A panel that is closed covers nothing.
  t.mock.timers.tick(10_000);
  play.hidden = true;
  bubble(kit, 'Hello again!');
  assert.equal(kit.bubble.style['--bubble-lift'], undefined);
});

// The Friends sheet and the startup notices cover the yard as a dock panel does; a bubble went half
// under them. One opened after the bubble showed moves it too (setupViews restacks on their toggle).
test('a bubble the Friends sheet or the notices would cover moves out beside them, opened before or after', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document } = installDom(t, { anyId: true });
  for (const id of ['scene-menu', 'yard-controls-panel', 'play-panel', 'warnings'])
    document.getElementById(id).hidden = true;
  const sheet = document.getElementById('side-panel');
  sheet.hidden = true;
  sheet.getBoundingClientRect = () => ({ left: 700, right: 1170, top: 10, bottom: 840, width: 470, height: 830 });
  const pip = friend('Pip', { left: 640, right: 760, top: 560, bottom: 600 });
  views.clear();
  views.set('pip', pip);
  setData({ pets: [pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(pip, 'Over here!');
  assert.equal(pip.bubble.style['--bubble-shift'], undefined, 'nothing over it yet');
  sheet.hidden = false;
  restackBubbles();
  assert.equal(pip.bubble.style['--bubble-shift'], '-64px', 'its right edge 4px left of the sheet');
  sheet.hidden = true;
  restackBubbles();
  assert.equal(pip.bubble.style['--bubble-shift'], '0px', 'back over its friend once the sheet closes');
  const notices = document.getElementById('warnings');
  notices.hidden = false;
  notices.getBoundingClientRect = () => ({ left: 720, right: 1000, top: 500, bottom: 700, width: 280, height: 200 });
  t.mock.timers.tick(10_000);
  bubble(pip, 'Hello!');
  assert.equal(pip.bubble.style['--bubble-shift'], '-44px', 'beside the notices too');
  const source = await readFile(new URL('../src/yard/views.js', import.meta.url), 'utf8');
  assert.match(source, /onPanelToggle\(BUBBLE_COVERS, restackBubbles\)/);
});

// The notices at the yard's foot (a season's card, a toast, a game's banner) went over a friend's
// bubble near them: with a toast under it, a card rose into the words. A bubble rises above them,
// shown before or after; slid along the lane it would leave its friend behind.
test("a bubble the yard's notices would cover rises above them, shown before or after", async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document } = installDom(t, { anyId: true });
  for (const id of [
    'scene-menu',
    'yard-controls-panel',
    'play-panel',
    'side-panel',
    'warnings',
    'game-banner',
    'toast',
  ])
    document.getElementById(id).hidden = true;
  const card = document.getElementById('catch-card');
  card.hidden = false;
  card.getBoundingClientRect = () => ({ left: 300, right: 620, top: 520, bottom: 600, width: 320, height: 80 });
  const pip = friend('Pip', { left: 520, right: 680, top: 540, bottom: 580 });
  views.clear();
  views.set('pip', pip);
  setData({ pets: [pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(pip, 'Warm cocoa would be perfect.');
  assert.equal(pip.bubble.style['--bubble-shift'], undefined, 'kept over its friend');
  assert.equal(pip.bubble.style['--bubble-lift'], '64px', 'its bottom 4px above the card');
  card.hidden = true;
  restackBubbles();
  assert.equal(pip.bubble.style['--bubble-lift'], undefined, 'down again once the card goes');
  // A toast shown after the bubble lifts it too.
  const toast = document.getElementById('toast');
  toast.getBoundingClientRect = () => ({ left: 400, right: 700, top: 560, bottom: 600, width: 300, height: 40 });
  toast.hidden = false;
  restackBubbles();
  assert.equal(pip.bubble.style['--bubble-lift'], '24px');
  const source = await readFile(new URL('../src/yard/views.js', import.meta.url), 'utf8');
  // Each of them restacks on its toggle, as a panel does.
  assert.match(source, /const LANE = \['game-banner', 'catch-card', 'toast'\]/);
  assert.match(source, /BUBBLE_COVERS = \[[^\]]*\.\.\.LANE\]/);
});

// A small window's Friends sheet covers nearly the whole yard: with no room beside it or above it, a
// bubble rose to the window's top and showed there as a strip cut by the sheet. It stays put instead,
// under the sheet, as when it was covered before.
test('a bubble with no room beside or above a panel stays where it is', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document } = installDom(t, { anyId: true });
  for (const id of ['scene-menu', 'yard-controls-panel', 'play-panel', 'warnings'])
    document.getElementById(id).hidden = true;
  const sheet = document.getElementById('side-panel');
  sheet.hidden = false;
  sheet.getBoundingClientRect = () => ({ left: 40, right: 450, top: 20, bottom: 310, width: 410, height: 290 });
  const pip = friend('Pip', { left: 60, right: 180, top: 150, bottom: 190 });
  views.clear();
  views.set('pip', pip);
  setData({ pets: [pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(pip, 'Over here!');
  assert.equal(pip.bubble.style['--bubble-lift'], undefined, 'not raised to the window top');
});

// An answer in a chat brings its friend's name tag with it (friends.css `.named`), so the person sees
// whom to answer; an everyday line leaves the tag hidden, the bubble being over the friend already.
test('a chat answer is a named bubble, an everyday line is not', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  installDom(t, { anyId: true });
  const daisy = friend('Daisy', { left: 100, right: 220, top: 400, bottom: 440 });
  views.clear();
  views.set('daisy', daisy);
  setData({ pets: [daisy.pet], assets: [] });
  t.after(() => views.clear());
  bubble(daisy, 'Hello!', 0, null, true);
  assert.equal(daisy.bubble.classList.contains('named'), true);
  t.mock.timers.tick(5000);
  bubble(daisy, 'Nice weather.');
  assert.equal(daisy.bubble.classList.contains('named'), false);
});

// A narrow bubble should not leave its last word, or a lone 「な。」, on a line of its own.
test('a speech bubble does not leave a short last line on its own', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = (await readFile('src/styles/friends.css', 'utf8')).replace(/\s+/g, ' ');
  assert.match(css, /\.yard-bubble \{[^}]*text-wrap: pretty;/);
});

// A Japanese line breaks between its phrases only, so a word stays whole across lines.
test('a Japanese bubble breaks only between phrases', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  installDom(t, { anyId: true });
  const { setLanguageForTests } = await import('../src/core/i18n.js');
  setLanguageForTests('ja');
  t.after(() => setLanguageForTests('en'));
  const pip = friend('Pip', { left: 300, right: 420, top: 410, bottom: 450 });
  views.clear();
  views.set('pip', pip);
  setData({ pets: [pip.pet], assets: [] });
  t.after(() => views.clear());
  bubble(pip, 'あったかいココアが飲みたいな。');
  assert.equal(pip.bubble.classList.contains('phrased'), true);
  assert.deepEqual(
    pip.bubble.children.map(n => (typeof n === 'string' ? n : n.localName)),
    ['あったかい', 'wbr', 'ココアが', 'wbr', '飲みたいな。'],
  );
  const css = (await readFile(new URL('../src/styles/friends.css', import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  assert.match(css, /\.yard-bubble\.phrased \{ word-break: keep-all; \}/);
});

// The selected friend's label came first in the label layer, so after a drag its name tag sat over
// another friend's line. Words come first: a friend who is speaking is drawn over every friend who
// is not, the selected one included, and goes back to its own depth once quiet.
test('a friend who is speaking is drawn over the selected friend, so a name tag never covers its words', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  installDom(t, { anyId: true });
  const daisy = friend('Daisy', { left: 100, right: 220, top: 400, bottom: 440 });
  const miso = friend('Miso', { left: 300, right: 420, top: 400, bottom: 440 });
  const button = selected => {
    const b = element('button');
    b.classList.add('yard-pet');
    if (selected) b.classList.add('selected');
    return b;
  };
  Object.assign(daisy, { z: 40, label: element('div'), button: button(true) });
  Object.assign(miso, { z: 30, label: element('div'), button: button(false) });
  views.clear();
  views.set('daisy', daisy);
  views.set('miso', miso);
  setData({ pets: [daisy.pet, miso.pet], assets: [] });
  t.after(() => views.clear());
  bubble(miso, 'Christmas is coming!');
  assert.ok(
    Number(miso.label.style.zIndex) > 40 + 200,
    `speaking Miso (${miso.label.style.zIndex}) is over selected Daisy`,
  );
  t.mock.timers.tick(5000);
  assert.equal(miso.bubble.hidden, true);
  assert.equal(miso.label.style.zIndex, '30', 'quiet again, Miso goes back to its depth');
});
