// Friends as they stand in the yard: where they are, how big, what they say and show.

import { agentsOf } from '../core/agents.js';
import { lookAt, renewsClock } from '../core/animation.js';
import { loadCompanionActionsFor } from '../core/companion-actions.js';
import { OVER_YARD, onPanelToggle } from '../core/controls.js';
import { newButton, put, putAttribute } from '../core/dom.js';
import { joinList, language, list, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { isMenuKey } from '../core/keys.js';
import { clamp, percent, pick } from '../core/math.js';
import { fallMs } from '../core/physics.js';
import { canvas, reduced } from '../core/sprites.js';
import {
  $,
  aiming,
  asset,
  call,
  data,
  game,
  guard,
  labels,
  name,
  readingTime,
  recall,
  remember,
  selected,
  views,
} from '../core/state.js';
import { agentStateOf } from '../core/status.js';
import { phrases, plain } from '../core/text.js';
import { halt, moveTo } from '../core/ticker.js';
import {
  depthAt,
  depthScaleAt,
  dockBox,
  dockSeen,
  field,
  footOf,
  footTarget,
  geometry,
  measureYard,
  petHeight,
  sizeOf,
  tagOver,
  underDock,
  yardHeight,
} from './field.js';
import { hint } from './hint.js';
import { beginDrag, dragPoint, endDrag } from './props.js';
import { release, rest, stay } from './trips.js';
import { friendAt, friendGone } from './veil.js';

// The yard's dot is about agent work; see core/status.js.
const agentState = p => agentStateOf(data, p.id);

// What a press on a friend means is decided above the yard (by a game, or the panel);
// setupViews hands it in, so the yard needs nothing from those modules.
let on = { gameTap() {}, select() {}, openChat() {}, friendMenu: null, patted() {}, resized() {} };
// A little burst above the friend: hearts for a pat, sparkles for a treat, one mark for a game (a
// notice, or a question for a wrong guess). Each is a picture (friends.css .particle), never a
// character, which each system's font would draw its own way. Each piece drifts its own way
// (--dx, --rot) and starts a beat after the last.
const BURST = { heart: 3, spark: 3 };
/** Shows the mark `kind` (heart, spark, notice or question) above `view`. */
export function effect(view, kind) {
  if (reduced.matches) return;
  const count = BURST[kind] || 1;
  for (let i = 0; i < count; i++) {
    const node = document.createElement('span');
    node.className = 'particle';
    node.dataset.kind = kind;
    node.setAttribute('aria-hidden', 'true');
    const origin = kind === 'notice' ? sizeOf(view.pet) + 10 : sizeOf(view.pet) / 2;
    node.style.left = `${view.px + origin + (i - (count - 1) / 2) * 14}px`;
    node.style.top = `${Math.max(4, view.py - 12)}px`;
    node.style.setProperty('--dx', `${(Math.random() - 0.5) * 36}px`);
    node.style.setProperty('--rot', `${(Math.random() - 0.5) * 40}deg`);
    node.style.animationDelay = `${i * 90}ms`;
    node.style.fontSize = `${i === 0 ? 23 : 15 + Math.random() * 6}px`;
    $('yard').append(node);
    setTimeout(() => node.remove(), 1400 + i * 90);
  }
}
// The body settles as a friend stops or lands: a short squash on the compositor, by scale alone, so
// what the canvas's transform shows (a press, a tilt, a spin) goes on through it.
const SETTLE = [{ scale: '1.05 0.95' }, { scale: '1' }];
/** Squashes the friend's body as it comes to a stop (motion.js) or lands, after `delay` ms. */
export function settle(v, delay = 0) {
  if (!reduced.matches) v.canvas?.animate?.(SETTLE, { duration: 260, delay, easing: 'ease-out' });
}
// A carried friend is lifted this share of its height off its feet (friends.css .held); let go,
// it falls that far under gravity (core/physics.js), faster as it goes, and lands.
const LIFT = 0.1;
function fall(v) {
  v.button.classList.remove('held');
  if (reduced.matches || !v.canvas?.animate) return;
  const ms = fallMs((LIFT * petHeight(v.pet)) / sizeOf(v.pet));
  // Gravity: the height falls with the square of the time, which this curve follows closely.
  v.canvas.animate([{ translate: `0 ${-LIFT * 100}%` }, { translate: '0 0' }], {
    duration: ms,
    easing: 'cubic-bezier(0.33, 0, 0.67, 0.33)',
  });
  settle(v, ms);
}
// Renewing the pose a friend is already in (every step of a walk) must not restart its animation.
export function pose(view, state, duration = 1200) {
  const now = performance.now();
  if (renewsClock(view.pose, state, view.until, now)) view.since = now;
  view.pose = state;
  view.until = now + duration;
}
/** A friend looks toward `look` (pixels from its middle, as a pointer's lookAt) for `ms`: drawn while
 * it stands idle, on a sheet with look rows. A look set meanwhile (the pointer's) is left alone. */
export function gaze(v, look, ms) {
  v.look = look;
  setTimeout(() => {
    if (v.look === look) v.look = null;
  }, ms);
}
// Bubbles show plain words: an answer's Markdown marks are taken out.
// Space kept between a bubble and a panel it moves out of the way of.
const BUBBLE_GAP = 4;
// Space kept between two bubbles when one rises above the other: the upper one's tail (7px,
// friends.css) hangs into it and must not touch the lower one.
const STACK_GAP = 10;
// A bubble that would cover a friend's bubble already showing rises just above it (--bubble-lift,
// friends.css), so two friends talking at once both stay readable. Where there is no room above (a
// small window, friends near its top) the newer line takes the place of the ones it would cover,
// and no bubble starts above the window, where nobody could read it. A line takes the place of one
// only once that one has been up half its reading time, and never of one that can be pressed (a
// letter): until then it waits (the time to wait is returned, and nothing is changed). `among` are
// the bubbles it is stacked on; `settled`, the ones already shown being stacked again, which put
// nothing away and wait for nothing.
function clearOthers(v, among = views.values(), settled = false) {
  if (!v.bubble.getBoundingClientRect) return 0;
  const mine = v.bubble.getBoundingClientRect();
  const top = ((globalThis.document && $('yard'))?.getBoundingClientRect?.().top || 0) + BUBBLE_EDGE;
  const covered = [];
  let lift = 0;
  for (const other of among) {
    if (other === v || other.bubble?.hidden !== false || !other.bubble.getBoundingClientRect) continue;
    const theirs = other.bubble.getBoundingClientRect();
    if (theirs.right <= mine.left || theirs.left >= mine.right) continue;
    if (mine.bottom - lift <= theirs.top || mine.top - lift >= theirs.bottom) continue;
    covered.push(other);
    lift = mine.bottom - theirs.top + STACK_GAP;
  }
  if (!settled && covered.length && mine.top - lift < top) {
    const wait = Math.max(...covered.map(heldFor));
    if (wait > 0) return wait;
    for (const other of covered) hush(other);
    lift = 0;
  }
  // A panel open over it: out to the panel's left, beside its friend's head, or above the panel
  // where the yard's side leaves no room for that. With room for neither (a small window's sheet over
  // the whole yard) it stays under the panel: raised, it would only show as a strip at the top. A
  // notice at the yard's foot spans the lane, so only above it does the bubble stay by its friend.
  const under = panelOver(mine.left, mine.right, mine.top - lift, mine.bottom - lift);
  if (under) {
    const slide = under.left - BUBBLE_GAP - mine.right,
      side = (globalThis.document && $('yard'))?.getBoundingClientRect?.().left || 0,
      above = mine.bottom - under.top + BUBBLE_GAP;
    if (under.lane) {
      if (mine.top - above >= top) lift = Math.max(lift, above);
    } else if (mine.left + slide >= side + BUBBLE_EDGE)
      v.bubble.style?.setProperty('--bubble-shift', `${Math.round((v.bubbleShift || 0) + slide)}px`);
    else if (mine.top - above >= top) lift = Math.max(lift, above);
  }
  if (mine.top - lift < top) lift = mine.top - top;
  if (lift) v.bubble.style?.setProperty('--bubble-lift', `${Math.round(lift)}px`);
  return 0;
}
/** The yard has a new size and its friends stand where they do now (the ResizeObserver below):
 * the bubbles showing are stacked again, oldest first, each over the ones before it, as when they
 * were shown. A line already showing is never put away for it. */
export function restackBubbles() {
  const showing = [...views.values()]
    .filter(v => v.bubble?.hidden === false)
    .sort((a, b) => (a.bubbleShown ?? 0) - (b.bubbleShown ?? 0));
  const stacked = [];
  for (const v of showing) {
    v.bubble.style?.removeProperty('--bubble-lift');
    // Back to its place inside the yard's sides, so a panel that closed no longer pushes it aside.
    v.bubble.style?.setProperty('--bubble-shift', `${Math.round(v.bubbleShift || 0)}px`);
    clearOthers(v, stacked, true);
    stacked.push(v);
  }
}
// What can open over the yard and cover a bubble: the dock's panels, the Friends sheet, the startup
// notices, and the notices along the yard's foot (index.html .yard-feedback).
const LANE = ['game-banner', 'catch-card', 'toast'];
const BUBBLE_COVERS = [...OVER_YARD, 'warnings', ...LANE];
function panelOver(left, right, top, bottom) {
  if (!globalThis.document) return null;
  for (const id of BUBBLE_COVERS) {
    const panel = $(id);
    if (!panel || panel.hidden) continue;
    const r = panel.getBoundingClientRect?.();
    if (r?.width && r.left < right && r.right > left && r.top < bottom && r.bottom > top)
      return { left: r.left, top: r.top, lane: LANE.includes(id) };
  }
  return null;
}
// How much longer a showing bubble keeps its place: a pressable one all its time, any other half
// its reading time.
function heldFor(v) {
  const time = v.bubbleFor ?? 0;
  const left = (v.bubbleShown ?? 0) + (v.bubble.classList?.contains('acts') ? time : time / 2) - Date.now();
  return Math.max(0, Math.ceil(left));
}
function hush(v) {
  clearTimeout(v.bubbleTimer);
  v.bubble.hidden = true;
  stackLabel(v);
  v.bubble.style?.removeProperty('--bubble-lift');
  v.bubble.style?.removeProperty('--bubble-shift');
  v.bubbleShift = 0;
}
// Room kept between a bubble and either side of the yard.
const BUBBLE_EDGE = 6;
/** How far a bubble `width` pixels wide, centred over a friend at `center`, moves sideways to stay
 * inside a yard `yardWidth` wide, `edge` clear of each side: by the least it can, or onto the yard's
 * middle when it is wider than the room. 0 for a bubble or a yard not laid out yet. */
export function bubbleShift(center, width, yardWidth, edge = BUBBLE_EDGE) {
  if (!(width > 0) || !(yardWidth > 0)) return 0;
  if (width >= yardWidth - edge * 2) return Math.round(yardWidth / 2 - center);
  const left = center - width / 2,
    right = center + width / 2;
  if (left < edge) return Math.round(edge - left);
  if (right > yardWidth - edge) return Math.round(yardWidth - edge - right);
  return 0;
}
// Keeps a bubble that shows inside the yard (--bubble-shift, friends.css). Measured when it is shown
// and when the yard's size changes, not as the friend walks: a line lasts a few seconds.
function keepInside(v) {
  // Hidden, or not laid out (no yard to measure it in): nothing to keep inside. A hidden bubble is
  // ruled out before its width is read, so a resize does not lay out every friend's empty bubble.
  if (v.bubble.hidden || !v.pet) return;
  const width = v.bubble.offsetWidth;
  if (!(width > 0)) return;
  const shift = bubbleShift(v.px + sizeOf(v.pet) / 2, width, field().width);
  v.bubbleShift = shift;
  if (shift) v.bubble.style?.setProperty('--bubble-shift', `${shift}px`);
  else v.bubble.style?.removeProperty('--bubble-shift');
}
// Lines waiting for a bubble they would cover (clearOthers), in the order they were said; a line
// said while any waits joins them, so the talk keeps its order.
const waiting = [];
let waitTimer = null;
function waitFor(ms) {
  clearTimeout(waitTimer);
  waitTimer = setTimeout(() => {
    while (waiting.length) {
      const wait = show(...waiting[0]);
      if (wait) return waitFor(wait);
      waiting.shift();
    }
  }, ms);
}
/** A friend says something above its head for its reading time (or `duration`, if longer); the
 * line is also read aloud, with the friend's name, from one quiet region. With `onPress` the bubble
 * can be pressed (the letter it brought); every other bubble cannot, so none is by accident.
 * `named`, for an answer in a chat, brings the friend's name tag with it. */
export function bubble(v, message, duration = 0, onPress = null, named = false) {
  if (!message) return;
  if (waiting.length) {
    waiting.push([v, message, duration, onPress, named]);
    return;
  }
  const wait = show(v, message, duration, onPress, named);
  if (!wait) return;
  waiting.push([v, message, duration, onPress, named]);
  waitFor(wait);
}
// Shows a line, or leaves it unshown and says how long it has to wait (clearOthers).
function show(v, message, duration, onPress, named) {
  const words = plain(message);
  // Japanese breaks only between phrases (text.js phrases, friends.css .phrased).
  const pieces = phrases(words, language());
  if (pieces.length > 1)
    v.bubble.replaceChildren(...pieces.flatMap((piece, i) => (i ? [document.createElement('wbr'), piece] : [piece])));
  else v.bubble.textContent = words;
  v.bubble.classList?.toggle('phrased', pieces.length > 1);
  // Its own press: the lake or a creature under it is not caught as well.
  v.bubble.onclick = onPress
    ? event => {
        event.stopPropagation();
        onPress();
      }
    : null;
  v.bubble.classList?.toggle('acts', !!onPress);
  // An answer in a chat shows whose it is: its name tag comes with it (friends.css).
  v.bubble.classList?.toggle('named', !!named);
  v.bubble.hidden = false;
  v.bubble.style?.removeProperty('--bubble-lift');
  keepInside(v);
  const wait = clearOthers(v);
  if (wait) {
    hush(v);
    return wait;
  }
  const said = globalThis.document && $('friend-speech');
  if (said && v.pet) said.textContent = `${name(v.pet)}: ${words}`;
  clearTimeout(v.bubbleTimer);
  v.bubbleShown = Date.now();
  v.bubbleFor = Math.max(duration, readingTime(words));
  v.bubbleTimer = setTimeout(() => hush(v), v.bubbleFor);
  stackLabel(v);
  return 0;
}
/** A friend's reaction to something it did: a pose, a mark above it (effect: spark, heart or none)
 * and one of the lines under `lines` in the string tables. */
export function cheer(v, lines, { as = 'jump', ms = 1100, mark = 'spark', say = 3000 } = {}) {
  pose(v, as, ms);
  if (mark) effect(v, mark);
  bubble(v, pick(list(lines)), say);
}
/** Sets a friend's hit area to `box` (core/sprites.js bodyOf: shares of its cell), the whole cell while
 * it is not known. Written only when the box changed, a few times a minute. */
export function fitHit(v, box) {
  if (box === v.hitBox || !v.hit) return;
  v.hitBox = box;
  const [left, top, right, bottom] = box ?? [0, 0, 1, 1];
  Object.assign(v.hit.style, {
    left: percent(left),
    top: percent(top),
    width: percent(right - left),
    height: percent(bottom - top),
  });
}
// Sizes a friend's body, canvas and label for its size, and stands it where it is. The sizes are
// written only when the size changed or the yard was resized (`resized`): a push that leaves them
// as they were writes nothing, and keeps the depth place() last wrote. `box` is the dock (dockBox),
// measured once for every friend.
function fit(v, box, resized = false) {
  const size = sizeOf(v.pet),
    height = petHeight(v.pet);
  const sized = resized || v.fitted !== `${size}|${height}`;
  if (sized) {
    v.fitted = `${size}|${height}`;
    v.button.style.width = `${size}px`;
    v.canvas.style.width = `${size}px`;
    v.canvas.style.height = `${height}px`;
    v.label.style.width = `${size}px`;
    // The body's room in the label follows the friend's depth (place).
    v.depth = null;
  }
  place(v);
  clearOfDock(v, box);
  if (sized) keepInside(v);
}
/** How far a friend reaches each side of its feet, for the dock: its own half width (a name tag
 * that would hang behind the dock goes over its head, tagPlace). */
export const reachOf = v => sizeOf(v.pet) / 2;
/** Lifts a friend standing behind the dock to stand at its top edge, in view (its name tag goes
 * over its head there): one saved low, one dropped there, or one the dock grew over. `box` is the
 * dock (dockBox), when the caller has measured it for many friends. */
export function clearOfDock(v, box = dockBox(), glide = false) {
  if (!box) return;
  const foot = footOf(v);
  if (!underDock(foot.x, foot.y, reachOf(v), box)) return;
  v.y = footTarget(v, foot.x, box.top, 0).y;
  place(v, { glide });
}
/** Friends step up out from behind the strip of a tool in hand (dockBox), which stands taller than
 * the dock it replaces; one being carried stays in the person's hand. Each friend's tag finds its
 * place again by the new strip or dock (tagPlace), standing still or not. */
export function clearAllOfDock() {
  const box = dockBox();
  for (const v of views.values()) {
    if (!v.drag) clearOfDock(v, box, true);
    if (v.label) tagPlace(v, footOf(v));
  }
}
/** Sets the friend's body and label where it stands (v.x, v.y). With `glide`, the frame loop's own
 * step of a walk or a parade, it glides there (GLIDE_MS); anything else puts it there at once. */
export function place(v, { glide = false } = {}) {
  const { w, h, top, left } = geometry(v.pet, v.x);
  v.px = left + v.x * w;
  v.py = top + v.y * h;
  // The body goes by translate, so its depth (scale, below) shrinks it about its feet and not its
  // place; the canvas inside keeps transform for a press, a tilt or a step. A held friend follows
  // the pointer, and with reduced motion nothing glides.
  const ms = glide && !v.drag && !reduced.matches ? GLIDE_MS : 0;
  moveTo(v.button, 'translate', [v.px, v.py], ms);
  // Nearer the bottom is nearer the viewer: drawn on top, in front of what stands behind it. By
  // its feet, as the garden's plants and gifts in the same layer are (depthAt). Written only when
  // it changes: this runs every frame a friend moves.
  const height = petHeight(v.pet),
    z = depthAt(v.py + height);
  if (v.z !== z) {
    v.z = z;
    v.button.style.zIndex = String(z);
  }
  // Farther back is smaller, about the feet, and so is where it is pressed. The tag stays its size
  // under the feet: the label starts where the shrunk body does, its body room shrinks with it, and
  // what sits on the head (the line, a petal) goes by the head shrunk the same
  // way (--depth, friends.css). Rounded, so a step does not write it again.
  const foot = footOf(v),
    depth = Math.round(depthScaleAt(foot.x, foot.y) * 100) / 100;
  if (v.depth !== depth) {
    v.depth = depth;
    v.button.style.scale = String(depth);
    v.label.style.setProperty('--depth', String(depth));
    if (v.body) v.body.style.height = `${height * depth}px`;
  }
  moveTo(v.label, 'transform', [v.px, v.py + height * (1 - depth)], ms);
  tagPlace(v, foot);
  stackLabel(v);
  // A tree or a gift drawn in front that covers most of it fades (veil.js), from the boxes kept.
  friendAt(v);
}
// A tag is at most this wide (friends.css .pet-tag max-width): half of it each side of the feet is
// where it could hang behind the dock.
const TAG_HALF = 75;
// The name tag goes over the head where there is no room under the feet (field.js tagOver), by the
// dock as last measured: this runs every frame a friend moves, and reads no layout. Written only
// when it changes.
function tagPlace(v, foot) {
  const dock = dockSeen(),
    overDock = dock && foot.x + TAG_HALF > dock.left && foot.x - TAG_HALF < dock.left + dock.width,
    over = tagOver(foot.y, yardHeight(), overDock ? dock.top : null, v.label.dataset.tag === 'over');
  if (over === (v.label.dataset.tag === 'over')) return;
  if (over) v.label.dataset.tag = 'over';
  else delete v.label.dataset.tag;
}
// A friend the frame loop moves (a walk, a parade) glides from one step to the next (core/ticker.js
// moveTo), over a little longer than the loop's 50 ms step, and longer after a step that came late
// (glideFor), so a late step never shows a stop. Each step asks for it (place's `glide`): a choice left on the friend would carry over to a
// place from anything between two steps, which would then slide instead of jump.
export const GLIDE_MS = 64;
/** Turns a friend toward the pointer that last moved over it (`v.pointer`), called by the frame
 * loop before it draws the friend. Its box is read here, once a frame at most: a pointer moves far
 * more often than the yard draws, and each read lays the page out. */
export function followPointer(v) {
  if (!v.pointer) return;
  v.look = lookAt(v.button.getBoundingClientRect(), v.pointer.x, v.pointer.y);
  v.pointer = null;
}
/** Stops a friend's glide at once where it was going, as a press takes it. */
function unglide(v) {
  halt(v.button);
  halt(v.label);
}
// Labels are a layer above everything on the field, in the same order, the selected friend's first
// and a friend speaking before both: a name tag never covers another friend's words.
function stackLabel(v) {
  if (v.z === undefined || !v.label) return;
  const lz = v.z + (v.button.classList.contains('selected') ? 200 : 0) + (v.bubble?.hidden === false ? 400 : 0);
  if (v.lz !== lz) {
    v.lz = lz;
    v.label.style.zIndex = String(lz);
  }
}
// The name on the tag, which says so when the friend is the tagger in a game.
const tagName = (v, p) => (v.button.classList.contains('tagger') ? t('game.tagger_name', { name: name(p) }) : name(p));
/** Rewords the tag after the tagger changed; the rest of the tag (agents) stays. */
export function labelTag(v) {
  put(v.tagName, 'textContent', tagName(v, v.pet));
}
// The tag is also the way to talk: under the pointer it shows a speech mark, and a click on it
// (not a drag) opens the conversation, as the name button does on the desktop.
const onTag = e => !!e.target.closest?.('.pet-tag');
// A friend is two elements moved together: its body (a button among the garden's things, so what
// stands in front of it covers it) and its label (bubble, tag and the agent's dot, in the layer
// above, so nothing covers them). The label wears the body's state classes, mirrored as they
// change; `pointing` and `focused` stand for the body's :hover and :focus-visible.
function mirror(v) {
  const marks = v.button.className.replace('yard-pet', '').trim();
  v.label.className = `pet-label${marks ? ` ${marks}` : ''}`;
  // A friend picked from the Friend tab's list stands still: its label comes first here, not in place().
  stackLabel(v);
}
// The friend whose letter or note waits to be read (messages.js syncMessages): its tag shows, with an
// envelope, until its conversation opens.
let lettered = null;
/** Marks `id`'s tag with the envelope, and no other; null marks none. */
export function setLettered(id) {
  lettered = id;
  for (const [friend, v] of views) {
    if (!v.button || v.button.classList.contains('lettered') === (friend === id)) continue;
    v.button.classList.toggle('lettered', friend === id);
    // At once, not at the observer's turn: the letter's lines are drawn in the same task.
    mirror(v);
  }
}
function createView(p) {
  const button = newButton('yard-pet');
  button.dataset.id = p.id;
  const c = canvas(),
    tag = document.createElement('span'),
    dot = document.createElement('span'),
    bubble = document.createElement('span'),
    thinking = document.createElement('span');
  tag.className = 'pet-tag';
  const talkMark = document.createElement('span'),
    letterMark = document.createElement('span'),
    tagName = document.createElement('span'),
    agents = document.createElement('small');
  talkMark.className = 'tag-talk';
  talkMark.append(icon('chat'));
  // The painted envelope the mailbox wears (friends.css), shown while a letter waits.
  letterMark.className = 'tag-letter';
  tagName.className = 'tag-name';
  // A friend's coding agents are a small plug after its name, not a tool's name on a pet's tag.
  agents.append(icon('plug'));
  agents.hidden = true;
  tag.append(talkMark, letterMark, tagName, dot, agents);
  dot.className = 'pet-state-dot';
  bubble.className = 'yard-bubble';
  bubble.hidden = true;
  thinking.className = 'yard-thinking';
  thinking.setAttribute('aria-hidden', 'true');
  thinking.append(...[0, 1, 2].map(() => document.createElement('i')));
  const label = document.createElement('div'),
    body = document.createElement('i');
  label.dataset.id = p.id;
  // The body button already says the name and state; the label is what the eye reads.
  label.setAttribute('aria-hidden', 'true');
  body.className = 'label-body';
  label.append(bubble, thinking, body, tag);
  // The button lets presses through to what is beside the drawing; its hit area takes the ones on it.
  const hit = document.createElement('span');
  hit.className = 'yard-hit';
  button.append(c, hit);
  $('pet-layer').append(button);
  $('label-layer').append(label);
  const v = {
    button,
    label,
    body,
    canvas: c,
    hit,
    hitBox: undefined,
    tag,
    tagName,
    agents,
    dot,
    bubble,
    bubbleTimer: null,
    pet: p,
    x: p.x,
    y: p.y,
    px: 0,
    py: 0,
    pose: 'idle',
    since: performance.now(),
    until: 0,
    target: null,
    trip: null,
    doing: null,
    drag: null,
    look: null,
    nextWander: 0,
    // Set by the features that use them: a game (away, speed, frozen, frozenUntil; play.js), flower
    // viewing (away too, seat, the place it walks to, and viewing, { side, look } while it stands
    // there; viewing.js), a petal on its head (petal, the node, and petalTimer, its notice; petals.js,
    // taken off by trips.js brushPetal).
    away: false,
    speed: 0,
    frozen: false,
    frozenUntil: 0,
    seat: null,
    viewing: null,
    petal: null,
    petalTimer: null,
  };
  rest(v);
  v.mirror = new MutationObserver(() => mirror(v));
  v.mirror.observe(button, { attributes: true, attributeFilter: ['class'] });
  mirror(v);
  button.addEventListener('pointerenter', () => button.classList.add('pointing'));
  button.addEventListener('pointerleave', () => button.classList.remove('pointing'));
  button.addEventListener('focus', () => button.classList.toggle('focused', button.matches(':focus-visible')));
  button.addEventListener('blur', () => button.classList.remove('focused'));
  // The body gives a little under a press and springs back (the canvas, not the tag or bubble).
  // A press, drag or click on the tag is one on the friend, as when the tag hung under the body.
  const unpress = () => button.classList.remove('pressed');
  const both = (type, handler) => {
    button.addEventListener(type, handler);
    tag.addEventListener(type, handler);
  };
  both('pointerup', unpress);
  both('pointercancel', unpress);
  both('pointerdown', e => {
    if (e.button !== 0 || aiming) return;
    button.classList.add('pressed');
    if (game) {
      e.stopPropagation();
      on.gameTap(v);
      return;
    }
    on.select(p.id);
    const going = !!v.target;
    release(v);
    rest(v);
    unglide(v);
    // Stopped on its way, it keeps that spot as its place: the backend still has where it set out
    // from, and the next state pushed (the pat's, say) would put it back there.
    if (going && !v.spot) stay(v);
    v.drag = beginDrag(e.currentTarget, e, v, {
      talk: onTag(e),
      foot: footOf(v),
      toField: (px, py) => footTarget(v, px, py, 0),
    });
    e.stopPropagation();
  });
  both('pointermove', e => {
    if (v.drag) {
      const { w, h } = geometry(v.pet),
        at = dragPoint(v.drag, e, w, h);
      if (at) {
        v.x = at.x;
        v.y = at.y;
        pose(v, e.clientX >= v.drag.startX ? 'right' : 'left', 200);
        place(v);
        button.classList.add('held');
      }
    } else v.pointer = { x: e.clientX, y: e.clientY };
  });
  both('pointerleave', () => {
    v.pointer = null;
    v.look = null;
  });
  // A pat, by pointer or keyboard. Once someone has patted a friend, the line above the yard stops
  // saying how.
  const pat = async () => {
    if (!recall('patted')) {
      remember('patted', '1');
      hint();
    }
    on.patted(p.id);
    await call('play', 'pet', p.id);
  };
  const end = guard(async e => {
    if (!v.drag) return;
    const { moved, talk, x, y } = endDrag(v, e.currentTarget, e);
    // A cancelled drag goes back where it started: set down, not dropped from the lift.
    if (e.type === 'pointercancel') {
      button.classList.remove('held');
      v.x = x;
      v.y = y;
      place(v);
      return;
    }
    if (moved) {
      fall(v);
      clearOfDock(v);
      await call('updatePet', p.id, { x: v.x, y: v.y });
    } else if (talk && e.type === 'pointerup') {
      // The tag says "Talk to …", so it opens the conversation; play is the friend's right-click.
      on.openChat(p.id);
    } else await pat();
  });
  both('pointerup', end);
  both('pointercancel', end);
  // A double-click is two pats: the yard is for being together, and talking is a choice made on
  // the friend's menu or its tag, not something a quick second click opens.
  // A friend's right-click offers what can be done with it: talk, or play.
  both('contextmenu', e => {
    e.preventDefault();
    on.select(p.id);
    // Its bar sits over the friend and its tag, which it must not cover, nor the line it is saying (controls.js).
    (on.friendMenu || ((id, _point) => on.openChat(id)))(p.id, {
      x: e.clientX,
      y: e.clientY,
      from: [button, tag],
      clear: [v.bubble],
    });
  });
  button.addEventListener(
    'keydown',
    guard(async e => {
      // A held key repeats; a pat, a game tap or the menu is one press.
      if (e.repeat && !e.key.startsWith('Arrow')) return;
      if (game) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          on.gameTap(v);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        on.select(p.id);
        await pat();
      }
      // A Mac keyboard has no menu key; Shift+F10 is every platform's other way to the same menu (the
      // menu key itself arrives as the contextmenu event above).
      if (isMenuKey(e, { menuKey: false }) && on.friendMenu) {
        e.preventDefault();
        on.select(p.id);
        const { left, bottom } = button.getBoundingClientRect();
        on.friendMenu(p.id, { x: left, y: bottom, from: [button, tag], clear: [v.bubble] });
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        // Moved by hand, it stops where it was headed (a trip would put it back where it was going).
        release(v);
        v.x = clamp(v.x + (e.key === 'ArrowRight' ? 0.04 : e.key === 'ArrowLeft' ? -0.04 : 0));
        v.y = clamp(v.y + (e.key === 'ArrowDown' ? 0.04 : e.key === 'ArrowUp' ? -0.04 : 0));
        // As after a drag: the yard draws it there now, and the backend only hears where (no state
        // comes back for a move).
        place(v);
        await call('updatePet', p.id, { x: v.x, y: v.y });
      }
    }),
  );
  return v;
}
// What a friend's body and label say: its name, its agents, its agent's state, whether it is the one
// talked with or answering. Written only where it differs.
function labelView(v, p) {
  // The plug says agents report to it; which ones is its tooltip, in the Friend tab's words.
  const agents = agentsOf(data, p.id);
  labelTag(v);
  put(v.agents, 'hidden', !agents.length);
  put(v.agents, 'title', t('friend.agent_chip', { agents: joinList(agents) }));
  put(v.tag, 'title', t('friend.talk', { name: name(p) }));
  const state = agentState(p);
  // The dot's colour is said in words too, for anyone who cannot see it.
  putAttribute(
    v.button,
    'aria-label',
    state === 'idle'
      ? t('yard.pat_name', { name: name(p) })
      : t('yard.pat_name_state', { name: name(p), state: labels[state] }),
  );
  v.button.classList.toggle('selected', p.id === selected);
  v.button.classList.toggle('thinking', data.busy.includes(p.id));
  // An agent waiting for the person or stopped by an error shows the friend's tag, dot and all,
  // which the yard otherwise keeps hidden until it is wanted (friends.css).
  v.button.classList.toggle('calling', state === 'waiting' || state === 'error');
  v.button.classList.toggle('lettered', p.id === lettered);
  if (state === 'done' && v.dot.dataset.state && v.dot.dataset.state !== 'done') effect(v, 'spark');
  put(v.dot, 'hidden', state === 'idle');
  put(v.dot.dataset, 'state', state);
  put(v.dot, 'title', state === 'idle' ? '' : labels[state] || '');
}
// Brings the yard in line with the backend: friends that left go, new ones appear, the rest update.
// It runs on every push, mostly with nothing changed: what is written is written only when it differs.
export function syncViews() {
  // The dock, measured once for every friend and before anything here is written: a read after a
  // write lays the page out again.
  const box = dockBox();
  for (const [id, v] of views)
    if (!data.pets.some(p => p.id === id)) {
      release(v);
      v.mirror.disconnect();
      v.button.remove();
      v.label.remove();
      views.delete(id);
      friendGone(id);
    }
  for (const p of data.pets) {
    let v = views.get(p.id);
    if (!v) {
      v = createView(p);
      views.set(p.id, v);
    }
    v.pet = p;
    v.asset = asset(p);
    // A friend's own game poses are asked for as it comes into the yard, so they are there before
    // its first game; once they are, this is one check.
    loadCompanionActionsFor([v.asset]);
    // A friend at a spot for its agent (the front, a desk) stands away from its own place (duty.js).
    if (!v.drag && !v.target && !v.away && !v.spot) {
      v.x = p.x;
      v.y = p.y;
    }
    labelView(v, p);
    fit(v, box);
  }
}
/** Draws one friend's label again, as its agent's status changed: a hook sends one on every tool the
 * agent uses, and the rest of the yard is as it was. */
export function syncView(id) {
  const v = views.get(id),
    p = data.pets.find(q => q.id === id);
  if (v && p) labelView(v, p);
}
// `handlers`: gameTap(view), select(id), openChat(id), patted(id) after a pat, and resized() once
// the yard changes size.
// Called once, by app.js.
export function setupViews(handlers) {
  on = handlers;
  new ResizeObserver(refitYard).observe($('yard'));
  // A panel opened after a bubble showed moves it out from under it too.
  onPanelToggle(BUBBLE_COVERS, restackBubbles);
}
/** Measures the yard and stands every friend again, for a new size or a new small layout, whose
 * room under the field changes their depth (field.js footRoom): WebKitGTK may observe the size
 * before the window's resize event sets the layout, so window.js calls this again then. */
export function refitYard() {
  measureYard();
  // The friends first, so what follows them (a wish card beside a tag) reads them where they stand.
  const box = dockBox();
  for (const v of views.values()) fit(v, box, true);
  restackBubbles();
  on?.resized?.();
}
