// The desktop overlay page, one per monitor: it draws the friends, gifts, flowers and planted trees
// the backend places on this monitor and reports presses and drags. Positions, drags and strolls are worked out in
// overlay.rs; a right click asks the backend for its menu (menu.rs desktop_choices).

import { calmRhythm, liven, lookAt, poseClock } from '../core/animation.js';
import { styledAsset } from '../core/appearance.js';
import { newButton, span } from '../core/dom.js';
import { growFrom } from '../core/grow.js';
import { follow, language, list, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { setupInteractions } from '../core/interactions.js';
import { isMenuKey } from '../core/keys.js';
import { pick } from '../core/math.js';
import { displayName } from '../core/names.js';
import { setupProblemReports } from '../core/problems.js';
import { setupSeason, systemSouth } from '../core/season.js';
import {
  bodyOf,
  canvas,
  cellHeight,
  crown,
  drawSprite,
  reduced,
  setSpriteSeason,
  sheetReady,
} from '../core/sprites.js';
import { sceneValue } from '../core/state.js';
import { applyStatus, fadedBetween, stateOf } from '../core/status.js';
import { plain } from '../core/text.js';
import { every, everyMinute, halt, moveTo } from '../core/ticker.js';
import { useCatalog } from '../yard/catalog.js';
import { dayLook, yardDay } from '../yard/days.js';
import { eventOn, useEvents } from '../yard/events.js';
import { findOutKind, visitLines } from '../yard/find-out.js';
import { localDay, packetLine } from '../yard/growth.js';
import { poke, showLamp } from '../yard/poke.js';
import { answer, remarker } from '../yard/press-answer.js';
import { periodFor } from '../yard/scene.js';
import { lineFor } from '../yard/voice.js';
import { wishLine } from '../yard/wish-rules.js';
import { arriveOnceDrawn, arrivalOf, drawnNow, dropIn, dust, popUp } from './arrive.js';
import { ring } from './chime.js';
import { dressDecor, drawDecor, pressLook } from './decor-view.js';
import { glideMs } from './glide.js';
import { setupGround } from './ground.js';
import { visitKey } from './growing.js';
import { legsKey, legsOf, legsWalk, stepDesktop } from './legs.js';
import { CALM_SHARE, LIVELY_MS, nextDraw } from './pace.js';

setupProblemReports();
setupInteractions();
document.documentElement.lang = language();
const api = window.playPets,
  displayId = window.__DISPLAY,
  views = new Map(),
  // Gifts, flowers and planted trees out on the desktop: nothing on them moves; a flower or a tree
  // is drawn again when it grows, and what a gift wears changes with the garden.
  decorations = new Map();
// The grass along the floor, on the screen friends first come out on.
// A breeze over the desktop's flowers and trees as a flurry falls on a day with wind in the yard
// (yard/days.js): a few sways of fixed keyframes (overlay.css gust-*), then still again. How long
// each wind's sways last there.
const GUST_MS = { light: 4800, breezy: 5400 };
let gustTimer = 0;
function gust(wind) {
  const box = document.getElementById('friends');
  if (!box || !GUST_MS[wind]) return;
  clearTimeout(gustTimer);
  box.dataset.gust = wind;
  gustTimer = setTimeout(() => delete box.dataset.gust, GUST_MS[wind]);
}
const lawn = setupGround({ api, displayId, reduced, wind: () => dayLook(yardDay(Date.now())).wind, gust });
// The catalogue the yard draws gifts, flowers and trees by, and what gifts wear.
const catalogue = fetch('content/catalog.json')
  .then(r => r.json())
  .then(useCatalog)
  .catch(() => {});
// The calendar's events, for the leaf piles the falling leaves lay on the grass (piles.js).
fetch('content/events.json')
  .then(r => r.json())
  .then(json => {
    useEvents(json);
    layPiles();
  })
  .catch(() => {});
// A look lasts this long after the last pointer move: the window gets no pointerleave once
// the cursor is off the friend and the window is click-through again.
const LOOK_MS = 400;
// The name button stays a moment after the pointer leaves, so it can be reached from the friend.
const NAME_LINGER_MS = 600;
// Under the sprite, room for the name button (FOOT in overlay.rs, plus the sprite's own 4px).
const FOOT = 28;
let data = { pets: [], assets: [], statuses: {} },
  layout = [],
  // The sound setting a wind chime rings by (chime.js).
  sound = null;
// What came pushed while the first state was on its way: newer than that answer, which the backend
// read before it (a friend sent out while this window was still opening), so the answer leaves it.
const pushed = { state: false, layout: false };
// Runs the next frame now (core/ticker.js every): the loop waits for the cell a friend shows to end
// (pace.js), so whatever changes a drawing in between (a friend come out, a pose, a status, the
// season) draws it at once.
let drawNow = () => {};
// What a friend's drawing shows, apart from where: when it changes, the friend is drawn now.
const drawing = v => {
  const now = performance.now();
  return `${v.asset?.id}|${v.asset?.spriteUrl}|${v.status}|${now < v.until ? v.pose : ''}|${legsKey(v, now)}`;
};
const nameOf = v => displayName(v.pet, v.asset, t('friend.default'));
const south = systemSouth();
// The season the yard shows, which a grown tree and the grass wear here too.
let season = null;
const seasonChanged = setupSeason({
  // As the yard reads it (yard/sky.js): a season the app could not save is still in the webview.
  read: () => sceneValue('season', data),
  apply: next => {
    const turned = next !== season;
    season = next;
    lawn.season(next);
    if (setSpriteSeason(next) || turned) {
      render();
      drawNow();
    }
    if (turned) redress();
  },
  minute: everyMinute,
  south,
});
function create(pet) {
  const wrap = document.createElement('div');
  wrap.className = 'friend-wrap';
  wrap.dataset.id = pet.id;
  const button = newButton('friend');
  // Friends blend into the desk: the name shows only while the pointer is on one, as a button
  // that opens a conversation, so talking needs no hidden gesture.
  const sprite = canvas(),
    bubble = document.createElement('div'),
    talk = newButton('talk');
  bubble.className = 'bubble';
  bubble.hidden = true;
  talk.append(icon('chat'), span('talk-name'));
  talk.onclick = () => api.openChat(pet.id);
  // Standing out here all day, a friend rests longer between gestures until someone is with it, and
  // is as lively as in the yard just after it comes out (pace.js CALM_SHARE).
  sprite._rhythm = calmRhythm(CALM_SHARE);
  liven(sprite._rhythm, performance.now(), LIVELY_MS);
  button.append(bubble, sprite);
  wrap.append(button, talk);
  document.getElementById('friends').append(wrap);
  const view = {
    wrap,
    button,
    talk,
    sprite,
    bubble,
    pet,
    asset: null,
    status: 'idle',
    pose: 'idle',
    until: 0,
    since: 0,
    drag: null,
    timer: null,
    look: null,
    lookedAt: 0,
  };
  button.onpointerdown = async e => {
    if (e.button !== 0) return;
    view.drag = { x: e.screenX, y: e.screenY, moved: false };
    liven(sprite._rhythm, performance.now(), LIVELY_MS);
    // Held, it follows the pointer with no glide behind it.
    halt(wrap);
    wrap.classList.remove('named');
    button.setPointerCapture(e.pointerId);
    drawNow();
    await api.dragStart(pet.id);
  };
  button.onpointermove = e => {
    if (view.drag) {
      if (Math.hypot(e.screenX - view.drag.x, e.screenY - view.drag.y) > 5) {
        view.drag.moved = true;
        view.pose = e.screenX >= view.drag.x ? 'right' : 'left';
        view.until = performance.now() + 150;
      }
      return;
    }
    // As in the yard: a resting friend follows the pointer with its eyes (v2 sheets have the
    // frames). The window stops getting events once the pointer leaves the friend, so the look
    // also expires on its own (see animate).
    const now = performance.now(),
      began = !view.look || now - view.lookedAt >= LOOK_MS;
    view.look = lookAt(button.getBoundingClientRect(), e.clientX, e.clientY);
    view.lookedAt = now;
    // The loop wakes every FOLLOW_MS while it looks, and then by the livelier rhythm.
    liven(sprite._rhythm, now, LIVELY_MS);
    if (began) drawNow();
  };
  button.onpointerleave = () => {
    view.look = null;
  };
  // Only the press that started a drag ends one: a right click (which opens the chat) is not a pat.
  button.onpointerup = async e => {
    if (!view.drag) return;
    const moved = view.drag.moved;
    view.drag = null;
    await api.dragStop();
    if (button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
    if (moved) return;
    // It counts toward closeness as a pat in the yard does, on the person's own day (commands/
    // friends.rs play); a level it reaches is cheered here, and the yard leaves it be.
    const r = await api.play('pet', pet.id, localDay(new Date()));
    if (r?.ok && r.data?.up && views.get(pet.id) === view) celebrate(view);
  };
  button.onpointercancel = () => {
    view.drag = null;
    api.dragStop();
  };
  // A right click (or the menu key) offers talking and taking the friend off the desktop; Enter talks.
  button.oncontextmenu = e => {
    e.preventDefault();
    api.desktopMenu(pet.id);
  };
  button.onkeydown = e => {
    if (e.key === 'Enter') api.openChat(pet.id);
    // The browser would open the same menu again from its own contextmenu.
    if (isMenuKey(e)) {
      e.preventDefault();
      api.desktopMenu(pet.id);
    }
  };
  return view;
}
// The part of the day on the computer's clock, which lights the lamps out here from evening on
// (worn.css): the desk is real, so the yard's own choice of time is the yard's.
let period = null;
function keepPeriod(now = new Date()) {
  const next = periodFor(now.getHours());
  if (next === period) return;
  document.documentElement.classList.remove(`period-${period}`);
  document.documentElement.classList.add(`period-${next}`);
  period = next;
  for (const v of decorations.values()) showLamp(v, period);
}
keepPeriod();
// Gifts, flowers and trees out here, brought in line with the garden, the season, the yard's night
// and the clock (decor-view.js): when one of those changed, never for a friend's step.
const night = () => data.nightDecor || [];
function redress() {
  for (const v of decorations.values()) dressDecor(v, data.garden, season, new Date(), night());
}
// A gift, a flower or a planted tree out on the desktop: dragged to move, poked to answer (yard/poke.js:
// a press let go where it started, as a friend's pat), and its menu takes it off the desktop.
function createDecor(id, kind) {
  const wrap = document.createElement('div'),
    button = newButton('decor');
  wrap.className = 'decor-wrap';
  wrap.append(button);
  document.getElementById('friends').append(wrap);
  const view = {
    id,
    wrap,
    button,
    kind,
    drag: null,
    growing: false,
    look: null,
    drawn: false,
    worn: null,
    dressLayer: null,
  };
  button.onpointerdown = async e => {
    if (e.button !== 0) return;
    view.drag = { x: e.screenX, y: e.screenY, moved: false };
    button.setPointerCapture(e.pointerId);
    await api.dragStart(id);
  };
  button.onpointermove = e => {
    if (view.drag && Math.hypot(e.screenX - view.drag.x, e.screenY - view.drag.y) > 5) view.drag.moved = true;
  };
  button.onpointerup = async e => {
    if (!view.drag) return;
    const moved = view.drag.moved;
    view.drag = null;
    if (!moved) {
      poke(view, { period, reduced: reduced.matches, ring: cue => ring(sound, cue) });
      // A flower, a tree or a quiet gift answers as in the yard; its bits fall in its box.
      const look = pressLook(view, data.garden, season);
      answer(view.button, look, { into: view.wrap, reduced: reduced.matches });
      // A flower or a tree rings one soft note; a gift rang its own (poke) or none.
      if (look?.bit) ring(sound, 'press');
      // Now and then the friend standing nearest says something about it, as on a visit.
      const friend = remarker(
        [...views.values()].filter(v => !v.drag),
        v => Math.abs(v.mid - view.mid),
      );
      if (friend) {
        say(friend, visitLine(view.kind, view.id));
        enliven(friend);
      }
    }
    await api.dragStop();
    if (button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
  };
  button.onpointercancel = () => {
    view.drag = null;
    api.dragStop();
  };
  button.oncontextmenu = e => {
    e.preventDefault();
    api.desktopMenu(id);
  };
  button.onkeydown = e => {
    if (isMenuKey(e)) {
      e.preventDefault();
      api.desktopMenu(id);
    }
  };
  return view;
}
function renderDecor(local) {
  for (const [id, v] of decorations)
    if (!local.some(p => p.id === id)) {
      if (v.drag) {
        v.wrap.style.visibility = 'hidden';
        continue;
      }
      v.wrap.remove();
      decorations.delete(id);
      // Taken in: shown again later, it arrives again.
      arrivals.delete(id);
    }
  for (const position of local) {
    let v = decorations.get(position.id);
    if (!v) {
      v = createDecor(position.id, position.decor);
      decorations.set(position.id, v);
    }
    // Drawn once the catalogue says what it is; until then each render asks again (cheap).
    if (!v.drawn)
      catalogue
        .then(() =>
          drawDecor(
            v,
            () => data.garden,
            () => season,
            night,
          ),
        )
        .then(() => drawnNow(v));
    v.wrap.style.visibility = 'visible';
    v.wrap.style.width = `${position.width}px`;
    v.wrap.style.height = `${position.height}px`;
    v.wrap.style.transform = `translate(${position.x - position.origin.x}px,${position.y - position.origin.y}px)`;
    // A size chosen in the yard, or a flower's next stage, settles in from the size it was.
    if (v.height && v.height !== position.height) growFrom(v.wrap, { height: v.height });
    v.height = position.height;
    v.mid = position.x + position.width / 2;
    if (arrivalOf(position, arrivals)) arriveOnceDrawn(v, () => thingArrives(v));
    // A hanging gift at a screen's top hangs from it (yard/poke.js).
    v.button.classList.toggle('hung', !!position.hung);
  }
}
// What came out while the app runs arrives once (arrive.js; overlay.rs marks it for a moment).
const arrivals = new Set();
// A friend drops in from the top of its screen once its sheet is in, lands in a puff of dust and
// waves hello.
function friendArrives(v, position) {
  v.button.classList.add('arrive-wait');
  const land = () => {
    v.button.classList.remove('arrive-wait');
    if (!reduced.matches) dust(v.wrap);
    v.pose = 'wave';
    v.since = performance.now();
    v.until = v.since + 1600;
    say(v, t('care.hello'));
    enliven(v);
  };
  const fall = position.y - position.origin.y + position.height;
  (v.asset ? sheetReady(v.asset) : Promise.resolve()).then(() => {
    v.button.classList.remove('arrive-wait');
    dropIn(v.button, fall, { reduced: reduced.matches, land });
  });
}
// A gift, a flower or a tree pops up, and the friend standing nearest hops and says something
// about it: not about a gift a friend here just brought, which told of it already (bringGift).
function thingArrives(v) {
  popUp(v.button, { reduced: reduced.matches });
  if (brought.delete(v.id)) return;
  const friend = remarker(
    [...views.values()].filter(f => !f.drag),
    f => Math.abs(f.mid - v.mid),
    { random: () => 0 },
  );
  if (!friend) return;
  friend.pose = 'jump';
  friend.since = performance.now();
  friend.until = friend.since + 1400;
  say(friend, visitLine(v.kind, v.id));
  enliven(friend);
}
function render() {
  const here = layout.filter(p => p.displayId === displayId),
    local = here.filter(p => !p.decor);
  renderDecor(here.filter(p => p.decor));
  for (const [id, v] of views)
    if (!local.some(p => p.id === id)) {
      // Preserve pointer capture in the source display during a cross-display drag.
      if (v.drag) {
        v.wrap.style.visibility = 'hidden';
        continue;
      }
      clearTimeout(v.timer);
      v.wrap.remove();
      views.delete(id);
      arrivals.delete(id);
    }
  for (const position of local) {
    const pet = data.pets.find(p => p.id === position.id);
    if (!pet) continue;
    let v = views.get(pet.id);
    const arrived = !v;
    if (!v) {
      v = create(pet);
      views.set(pet.id, v);
    }
    const was = drawing(v);
    v.pet = pet;
    v.asset = styledAsset(
      data.assets.find(a => a.id === pet.assetId),
      pet.visualStyle,
    );
    // Drawn now (below), and again the moment its sheet is in rather than at the next frame.
    if (arrived && v.asset) sheetReady(v.asset).then(() => drawNow());
    v.status = stateOf(data, pet.id);
    v.wrap.style.visibility = 'visible';
    // A stroll glides from step to step (glide.js); a held friend follows the pointer on whichever
    // screen it is, and with reduced motion a friend is set down where it goes.
    moveTo(
      v.wrap,
      'transform',
      [position.x - position.origin.x, position.y - position.origin.y],
      glideMs(v, position, reduced.matches),
    );
    v.box = position.height;
    // Roaming pets face the way they walk, their legs keeping time with the ground they cover
    // (legs.js; positions stream in via layout events).
    stepDesktop(v, position, performance.now());
    v.mid = position.x + position.width / 2;
    // Where its feet are on this window's page (FOOT under the sprite), to tell it is on the grass.
    v.feet = position.y - position.origin.y + position.height - FOOT;
    settle(v);
    if (arrivalOf(position, arrivals)) friendArrives(v, position);
    if (drawing(v) !== was) drawNow();
    const height = cellHeight(pet.size);
    // How much screen there is above the sprite: near the top edge the bubble slides down over
    // the sprite rather than off the screen.
    const room = Math.max(0, Math.round(position.y - position.origin.y + position.height - FOOT - height));
    if (room !== v.room) {
      v.room = room;
      v.button.style.setProperty('--room', `${room}px`);
    }
    // A walk streams positions many times a second; the rest changes only with the friend itself,
    // so it is written only then.
    // Its own key: `look` is where the friend's eyes turn.
    const name = nameOf(v),
      shape = `${position.width}x${position.height}|${pet.size}|${name}`;
    if (shape === v.shape) continue;
    v.shape = shape;
    v.wrap.style.width = `${position.width}px`;
    v.wrap.style.height = `${position.height}px`;
    v.sprite.style.width = `${pet.size}px`;
    v.sprite.style.height = `${height}px`;
    // Its drawing settles in from the size it was; its box glides on as it walks.
    if (v.height && v.height !== height) growFrom(v.sprite, { height: v.height });
    v.height = height;
    v.button.setAttribute('aria-label', t('yard.pat_name', { name }));
    v.talk.querySelector('.talk-name').textContent = name;
    v.talk.title = t('friend.talk', { name });
    v.talk.setAttribute('aria-label', v.talk.title);
    v.talk.style.maxWidth = `${Math.max(96, pet.size + 24)}px`;
  }
}
// The friend under the pointer (the backend tells, see overlay.rs) shows its name button.
let unname = null;
function showName(id) {
  clearTimeout(unname);
  if (id) {
    for (const [key, v] of views) v.wrap.classList.toggle('named', key === id && !v.drag);
    return;
  }
  unname = setTimeout(() => {
    for (const v of views.values()) v.wrap.classList.remove('named');
  }, NAME_LINGER_MS);
}
// Hearts for a pat, as in the yard; a treat or a wave says it in words only.
function hearts(v) {
  if (reduced.matches) return;
  for (let i = 0; i < 3; i++) {
    const heart = document.createElement('span');
    // A picture, as in the yard (overlay.css .heart), not a character each system draws its own way.
    heart.className = 'heart';
    heart.style.left = `${50 + (i - 1) * 12}%`;
    heart.style.setProperty('--dx', `${(Math.random() - 0.5) * 30}px`);
    heart.style.animationDelay = `${i * 90}ms`;
    // Over the body but under the bubble, as in the yard: the words stay readable as they rise.
    v.button.insertBefore(heart, v.bubble);
    setTimeout(() => heart.remove(), 1300 + i * 90);
  }
}
function say(v, message) {
  v.bubble.textContent = plain(message);
  v.bubble.hidden = !message;
  clearTimeout(v.timer);
  v.timer = setTimeout(() => (v.bubble.hidden = true), 6000);
}
// What a friend tells of a gift it brought or a level it reached stays this long before a pat's
// everyday answer may take its place.
const TELL_MS = 3500;
function tell(v, message) {
  say(v, message);
  v.toldUntil = performance.now() + TELL_MS;
}
const telling = v => performance.now() < (v.toldUntil || 0);
function hop(v) {
  v.pose = 'jump';
  v.since = performance.now();
  v.until = v.since + 1400;
  enliven(v);
}
// The day's leaf piles on the grass, in the falling leaves event by the calendar (piles.js).
function layPiles() {
  const now = new Date();
  lawn.piles.lay(eventOn(now, south)?.id ?? null, localDay(now));
}
// A friend whose stroll stops on a leaf pile, its feet in the grass, jumps in once it has stood a
// moment, as a free friend does in the yard: the leaves fly up and it says so as it lands. Looked at
// when a step comes, never in the frame loop; a step that follows puts it off.
const SETTLE_MS = 700;
function settle(v) {
  clearTimeout(v.settling);
  v.settling = setTimeout(() => {
    if (v.drag || views.get(v.pet.id) !== v || performance.now() < (v.until || 0)) return;
    const i = lawn.piles.under(v.mid);
    if (i < 0 || !lawn.onGrass(v.feet) || !lawn.piles.jump(i)) return;
    hop(v);
    drawNow();
    setTimeout(() => views.get(v.pet.id) === v && !telling(v) && say(v, pick(list('leaves.jump'))), 700);
  }, SETTLE_MS);
}
// A friend grew closer out here (a pat, or a gift it brought): it hops, hearts float up and it says
// so in its own voice. The yard cheers only what it saw (yard/bond.js celebrate).
function celebrate(v) {
  hop(v);
  hearts(v);
  ring(sound, 'level');
  tell(v, lineFor(v.pet, 'bond.up_line'));
}
// Gifts a friend here told of that have not arrived yet: they pop up with no other remark.
const brought = new Set();
/** The lines a friend says on bringing the gift `event` tells of (commands/friends.rs told): a
 * memento's, a thanks gift's or an everyday one's, or, for one that waits in the album because the
 * yard is full (no gift out here), where to find it. */
function giftLines(event) {
  // A packet's line, as in the yard (commands/friends.rs packet_told).
  if (event.packet) return packetLine(event.packet);
  if (!event.decorId) return 'decor.gift_album';
  if (event.memento) return 'decor.gift_memento';
  return event.thanks ? 'decor.gift_thanks' : 'decor.gift';
}
// A friend out here brought a gift while the yard was not seen: it hops and says so, the gift pops
// up beside it a moment later (thingArrives), and a level the gift's closeness reached comes after.
function bringGift(v, event) {
  if (event.decorId) brought.add(event.decorId);
  hop(v);
  if (event.memento) hearts(v);
  tell(v, pick(list(giftLines(event))));
  if (event.level) setTimeout(() => views.get(v.pet.id) === v && celebrate(v), TELL_MS);
}
// A friend's wish (yard/wish.js), made or come true while this window is open: a friend out here
// says it as in the yard, with the same line. What the first state holds was said before.
let wishHeard;
// A wish that came true while the yard was not seen and its friend is out here (commands/friends.rs
// wish_granted), told before the state that holds it: the friend hops and thanks the person, its
// gift pops up beside it (thingArrives) with its own line, or it says the gift waits in the album, and
// a level the wish reached comes last, each after the one before has been read. The state that
// follows says nothing more of it.
function wished(v, event) {
  wishHeard = `${localDay(new Date())}|${v.pet.id}|true`;
  if (event.decorId) brought.add(event.decorId);
  hop(v);
  hearts(v);
  tell(v, pick(list('wish.thanks')));
  const later = (n, fn) => setTimeout(() => views.get(v.pet.id) === v && fn(), n * TELL_MS);
  if (event.packet) later(1, () => tell(v, pick(list(giftLines(event)))));
  else if (event.decorId) later(1, () => tell(v, pick(list('wish.gift'))));
  // A gift that waits in the album (a full yard) is said as any desktop gift that does (giftLines).
  else if (event.gift) later(1, () => tell(v, pick(list('decor.gift_album'))));
  if (event.level) later(event.gift ? 2 : 1, () => celebrate(v));
}
function hearWish() {
  const wish = data.garden?.wish,
    key = wish ? `${wish.day}|${wish.friend}|${wish.granted}` : '';
  if (wishHeard === undefined || key === wishHeard) {
    wishHeard = key;
    return;
  }
  wishHeard = key;
  const v = wish && wish.day === localDay(new Date()) ? views.get(wish.friend) : null;
  if (!v) return;
  if (wish.granted) hearts(v);
  say(v, wish.granted ? pick(list('wish.thanks')) : wishLine(wish));
  enliven(v);
}
api.onChange(next => {
  pushed.state = pushed.layout = true;
  data = next;
  layout = next.desktopLayout;
  lawn.show(next.desktopGround);
  sound = next.sound;
  seasonChanged();
  render();
  redress();
  hearWish();
});
api.onEvent(event => {
  if (event.type === 'layout') {
    pushed.layout = true;
    layout = event.layout;
    lawn.show(event.ground);
    render();
    return;
  }
  if (event.type === 'grass') {
    lawn.see(event.over);
    return;
  }
  if (event.type === 'hover') {
    showName(event.petId);
    const v = views.get(event.petId);
    if (v) enliven(v);
    return;
  }
  // Kept for every friend, also one on another monitor now: it may walk over here later.
  if (event.type === 'status') applyStatus(data, event);
  for (const [id, v] of views) {
    if (event.petId && event.petId !== id) continue;
    if (['visit', 'status', 'say', 'play'].includes(event.type)) enliven(v);
    // The person was just with it: now and then the season falls around it (flurry.js). Not for an
    // agent's status or news, which come while the person works.
    if (event.petId && event.type === 'play' && !v.drag) lawn.fall(v.mid);
    // A friend that strolled over to a gift, a flower or a tree says something that fits it, as in
    // the yard.
    if (event.type === 'visit') say(v, visitLine(event.kind, event.decorId));
    if (event.type === 'status') {
      v.status = stateOf(data, id);
      say(v, event.message);
      drawNow();
    }
    if (event.type === 'say') say(v, event.message);
    if (event.type === 'brought') bringGift(v, event);
    if (event.type === 'wished') wished(v, event);
    if (event.type === 'play') {
      v.pose = event.action === 'wave' ? 'wave' : 'jump';
      v.until = performance.now() + 1400;
      v.since = performance.now();
      if (event.action === 'pet') hearts(v);
      drawNow();
      // A level this pat reached, or a gift just told of, keeps its words.
      if (!telling(v))
        say(v, event.action === 'treat' ? t('care.yum') : event.action === 'wave' ? t('care.hello') : t('care.happy'));
    }
  }
});
/** What a friend says about the gift, flower or tree `id` of `kind` it visits or sees pressed. A
 * find out is named by what it holds, which the garden keeps under its id. */
function visitLine(kind, id) {
  const holds = data.garden?.decor?.find(d => d.id === id)?.holds;
  return pick(findOutKind(kind) ? visitLines(kind, holds) : list(visitKey(kind))) || '';
}
// Someone was with this friend, or it has news: as lively as in the yard for a while. The loop may
// be resting until a calmer gesture, so it looks again now.
function enliven(v) {
  liven(v.sprite._rhythm, performance.now(), LIVELY_MS);
  drawNow();
}
function animate(now) {
  // Nobody on this screen (its window is kept a while, overlay.rs LINGER): no frames until one comes.
  if (!views.size) return Infinity;
  for (const v of views.values()) {
    if (!v.asset) continue;
    const state = now < v.until ? v.pose : v.status;
    const look = state === 'idle' && v.look && now - v.lookedAt < LOOK_MS && !v.drag ? v.look : null;
    // Standing goes by the loop's clock and each canvas's own idle rhythm, so still friends rarely
    // change cells at all (core/animation.js idleCell); a pose runs from when it began.
    const elapsed = now - v.since;
    const clock = now < v.until ? (Number.isFinite(v.until) ? poseClock(state, elapsed) : elapsed) : now;
    const walk = legsWalk(v, now) ? legsOf(v, state, now) : null;
    drawSprite(v.sprite, v.asset, walk?.state ?? state, clock, look, null, now, walk?.legs);
    // The backend takes the pointer only where the friend is drawn (overlay.rs hovered): it hears
    // each pose's row once, when the drawing moves to another.
    const body = bodyOf(v.sprite);
    if (body !== v.body) {
      v.body = body;
      api.setBody(v.pet.id, body);
    }
    crown(v.button, v.asset, cellHeight(v.pet.size));
  }
  return nextDraw(views.values(), now, { reduced: reduced.matches, lookMs: LOOK_MS });
}
const result = await api.bootstrap();
if (result.ok) {
  if (!pushed.state) data = result.data;
  sound = data.sound;
  // A language chosen in the yard reaches this window too (the page starts over in it).
  follow(data.language);
  if (!pushed.layout) {
    layout = data.desktopLayout;
    lawn.show(data.desktopGround);
  }
  // A frame comes when a cell ends (pace.js), or at once when a drawing changes (drawNow).
  drawNow = every(100, animate);
  // Motion turned back on: the friends move again now, not at the next change.
  reduced.addEventListener?.('change', () => drawNow());
  seasonChanged();
  render();
  hearWish();
  // A finished agent's state fades after a while, as in the yard; nothing else here may draw the
  // friends again for hours, so the page looks each minute. A flower out here grows by the clock.
  let looked = Date.now();
  everyMinute(at => {
    keepPeriod(at);
    redress();
    layPiles();
    const now = Date.now();
    if (fadedBetween(data, looked, now)) render();
    looked = now;
  });
}
