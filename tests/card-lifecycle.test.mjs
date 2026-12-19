import assert from 'node:assert/strict';
import test from 'node:test';
import { setData } from '../src/core/state.js';
import { setupCard, showCard } from '../src/yard/card.js';
import { setupSound, soundSeen } from '../src/yard/sound.js';
import { element, installDom } from './support/dom.mjs';

// Record scheduled oscillator voices without playing sound or accessing system audio.
let voices = 0;
function audioNode() {
  const node = { connect: target => target, start() {}, stop() {} };
  for (const key of ['gain', 'frequency', 'Q', 'pan', 'threshold', 'knee', 'ratio', 'attack', 'release'])
    node[key] = { value: 0, setValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {} };
  return node;
}
class SilentAudio {
  currentTime = 0;
  sampleRate = 10;
  destination = audioNode();
  resume = async () => {};
  suspend = async () => {};
  createGain = audioNode;
  createDynamicsCompressor = audioNode;
  createConvolver = audioNode;
  createBiquadFilter = audioNode;
  createStereoPanner = audioNode;
  createBufferSource = audioNode;
  createOscillator() {
    voices++;
    return audioNode();
  }
  createBuffer(_channels, length) {
    return { duration: length / this.sampleRate, getChannelData: () => new Float32Array(length) };
  }
}
function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(Math, 'random', () => 0.9);
  const { document, nodes } = installDom(t, { ids: ['catch-card'], anyId: true });
  const card = Object.assign(nodes.get('catch-card'), { hidden: true, querySelector: () => element() });
  globalThis.AudioContext = SilentAudio;
  setData({ sound: { on: true, volume: 40 } });
  setupSound();
  document.dispatch('pointerdown');
  setupCard();
  t.after(() => soundSeen(false));
  return { card, dismiss: () => card.dispatch('click') };
}

test('discovery sounds belong only to the current visible card', async t => {
  const { card, dismiss } = setup(t);
  await t.test('dismissal cancels the pending sound', () => {
    const before = voices;
    showCard('', 'Fish', 'New fish', true);
    dismiss();
    t.mock.timers.tick(500);
    assert.equal(card.hidden, true);
    assert.equal(voices, before, 'a dismissed card should not play its delayed sound');
  });
  await t.test('a second card waits its turn instead of wiping the first', () => {
    const before = voices;
    showCard('', 'Fish', 'New fish', true);
    showCard('', 'Closer', 'A new level', true);
    t.mock.timers.tick(500);
    const cue = voices - before;
    assert.ok(cue > 0, 'the card on show plays its cue');
    t.mock.timers.tick(500);
    assert.equal(voices - before, cue, 'the waiting card stays quiet');
    assert.equal(card.hidden, false);
    dismiss();
    assert.equal(card.hidden, false, 'the waiting card follows at once');
    t.mock.timers.tick(500);
    assert.equal(voices - before, cue * 2, 'and plays its own cue when it is shown');
    dismiss();
    assert.equal(card.hidden, true);
  });
  await t.test('the current discovery still plays', () => {
    const before = voices;
    showCard('', 'Bug', 'New bug', true);
    t.mock.timers.tick(450);
    assert.ok(voices > before);
  });
});

test('a discovery waits while it is being read and offers a named keyboard close action', async t => {
  const { card } = setup(t);
  card.querySelector = () => element();
  let reading = true;
  card.matches = () => reading;
  showCard('', 'Fish', 'A discovery', false);
  // The card's Close is the shared one (dom.js closeButton): a button that says Close.
  const close = card.children.find(child => child.classList.contains('catch-dismiss'));
  assert.equal(close?.type, 'button');
  assert.ok(close.getAttribute('aria-label'));
  assert.equal(close.title, close.getAttribute('aria-label'));
  // Close has no handler of its own: its click (or Enter) reaches the card's, so one press closes one card.
  assert.equal(close.onclick ?? null, null);
  t.mock.timers.tick(6000);
  assert.equal(card.hidden, false, 'hover or keyboard focus keeps the card readable');
  reading = false;
  await card.dispatch('click', { target: close });
  assert.equal(card.hidden, true);
});
