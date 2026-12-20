import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { element, installDom, installStorage } from './support/dom.mjs';

const requests = [];
globalThis.playPets = {
  catch: () => new Promise(resolve => requests.push(resolve)),
  befriend: async () => ({ ok: true, data: {} }),
};
const fishing = await import('../src/yard/catch.js');
const { setData, setSelected, views } = await import('../src/core/state.js');
const { measureYard } = await import('../src/yard/field.js');
const { place } = await import('../src/yard/views.js');
const { scene } = await import('../src/yard/world.js');
const { t: say } = await import('../src/core/i18n.js');
const settled = async () => {
  for (let turn = 0; turn < 10; turn++) await Promise.resolve();
};

// Four friends in a yard by the lake, a wide one unless `rect` says; the fishing tool sends them
// one at a time.
function yard(t, rect = { width: 1180, height: 760 }) {
  t.after(() => {
    fishing.endFishing();
    views.clear();
    setSelected(null);
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  installStorage(t);
  const { nodes } = installDom(t, {
    anyId: true,
    ids: ['yard', 'catch-card', 'fish-tool', 'garden-layer', 'world', 'yard-hint', 'agent-summary', 'toast'],
    props: { rect },
  });
  nodes.get('yard').dataset.environment = 'illustrated';
  nodes.get('catch-card').querySelector = () => element();
  measureYard();
  scene.world = 'woodland';
  const friends = ['a', 'b', 'c', 'd'].map((id, i) => ({
    pet: { id, size: 112 },
    asset: { id: `asset-${id}`, place: 'folder' },
    px: ((150 + i * 250) * rect.width) / 1180,
    py: 520,
    z: 40,
    pose: 'idle',
    bubble: element(),
    button: element(),
    label: element(),
  }));
  views.clear();
  for (const v of friends) views.set(v.pet.id, v);
  setSelected(null);
  setData({ pets: friends.map(v => v.pet), assets: [], statuses: {}, garden: { plants: [], decor: [], trees: [] } });
  requests.length = 0;
  fishing.setupCatch();
  const tool = nodes.get('fish-tool');
  // Sends one more friend with the tool and lets it reach the shore.
  const send = () => {
    const before = friends.filter(v => v.trip?.arrive);
    tool.dispatch('click');
    const sent = friends.find(v => v.trip?.arrive && !before.includes(v));
    if (!sent) return null;
    // It walks there: it stands where it was sent.
    const trip = sent.trip;
    Object.assign(sent, { x: sent.target.x, y: sent.target.y });
    place(sent);
    sent.trip = null;
    sent.target = null;
    trip.arrive(sent);
    return sent;
  };
  const floats = () => nodes.get('garden-layer').children.filter(n => n.classList.contains('bobber') && !n.removed);
  return { friends, send, floats, tool, toast: () => nodes.get('toast').textContent };
}

test('up to three friends fish at once, each with its own float, spread along the shore', t => {
  const { friends, send, floats, toast } = yard(t);
  const sent = [send(), send(), send()];
  assert.ok(sent.every(Boolean), 'three friends go to the lake');
  assert.equal(new Set(sent).size, 3);
  assert.equal(floats().length, 3, 'one float each');
  const lefts = floats()
    .map(f => parseFloat(f.style.left))
    .sort((a, b) => a - b);
  for (let i = 1; i < lefts.length; i++) assert.ok(lefts[i] - lefts[i - 1] >= 112 * 0.9, `floats apart: ${lefts}`);
  assert.equal(send(), null, 'a fourth friend stays: three is the most');
  assert.equal(toast(), say('catch.full'), 'the lake is full, though a friend is free');
  assert.equal(friends.filter(v => v.doing).length, 3);
  assert.equal(fishing.fishingNow(), true);
});

test('a small window’s lake still holds three friends, spaced by their bodies', t => {
  // 720 by 540, the window's size where the lake is 300 px wide and friends are drawn near 123 px.
  const { friends, send, toast } = yard(t, { width: 720, height: 540 });
  for (const v of friends) v.pet.size = 128;
  const sent = [send(), send(), send()];
  assert.ok(sent.every(Boolean), `three friends go to the lake (said "${toast()}")`);
  assert.equal(new Set(sent).size, 3);
});

test('with no friend free, the fishing tool says every friend is busy', t => {
  const { friends, send, toast } = yard(t);
  for (const v of friends) v.doing = { end() {} };
  assert.equal(send(), null);
  assert.equal(toast(), say('catch.busy'));
  assert.notEqual(say('catch.full'), say('catch.busy'));
});

test('reeling one float lands only its own fish, and the others keep fishing', async t => {
  t.mock.method(Math, 'random', () => 0);
  const { friends, send, floats } = yard(t);
  const [first, second] = [send(), send()];
  t.mock.timers.tick(3200);
  const [a, b] = floats();
  assert.ok(a.classList.contains('bite') && b.classList.contains('bite'), 'each float dips on its own');
  await a.dispatch('click');
  assert.equal(requests.length, 1, 'only the float pressed is reeled in');
  requests[0]({ ok: true, data: { first: false } });
  await settled();
  assert.equal(a.removed, true);
  assert.notEqual(b.removed, true, 'the other float stays on the water');
  const angler = [first, second].find(v => v.doing);
  assert.ok(angler, 'the other friend is still fishing');
  await b.dispatch('click');
  assert.equal(requests.length, 2);
  requests[1]({ ok: true, data: { first: false } });
  await settled();
  assert.equal(b.removed, true);
  assert.equal(fishing.fishingNow(), false, 'both fish landed, no one is left at the lake');
  assert.equal(friends.filter(v => v.doing).length, 0);
});

test('two floats pressed together both reel in before either catch is answered', async t => {
  t.mock.method(Math, 'random', () => 0);
  const { send, floats } = yard(t);
  send();
  send();
  t.mock.timers.tick(3200);
  const [a, b] = floats();
  await a.dispatch('click');
  await b.dispatch('click');
  assert.equal(requests.length, 2, 'the second reel does not wait for the first');
  for (const answer of requests) answer({ ok: true, data: { first: false } });
  await settled();
  assert.equal(floats().length, 0);
  assert.equal(fishing.fishingNow(), false);
});

test('a bite that gets away ends only that friend’s fishing', t => {
  t.mock.method(Math, 'random', () => 0);
  const { send, floats } = yard(t);
  const [first, second] = [send(), send()];
  t.mock.timers.tick(3200);
  t.mock.timers.tick(1800);
  assert.equal(floats().length, 0, 'both bites, unanswered, get away');
  assert.equal(first.doing, null);
  assert.equal(second.doing, null);
  assert.equal(fishing.fishingNow(), false);
});

test('ending the fishing takes every friend from the lake', t => {
  const { friends, send, floats } = yard(t);
  send();
  send();
  fishing.endFishing();
  assert.equal(floats().length, 0);
  assert.equal(
    friends.some(v => v.doing),
    false,
  );
  assert.equal(fishing.fishingNow(), false);
});
