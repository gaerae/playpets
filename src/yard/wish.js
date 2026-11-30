// A friend's wish of the day: a few minutes into a day with the yard, one free friend wishes for
// something the yard can give right then (wish-rules.js), says so in its bubble and wears a small tag
// with its picture until the wish comes true or the day ends. Nothing more asks for it. When the
// person catches the fish or bug, or the flower blooms, the backend grants it once
// (src-tauri/src/pets/wish.rs): the friend thanks them, grows closer, and now and then sets a gift
// down. The desktop says the same line (overlay.js). Looked at once a minute and on a catch or a
// bloom, never in the frame loop. No AI is needed: the lines are the string tables'.
// Design: docs/design/2026-11-24-the-yard-plays-like-a-game.md (follow-up: a friend's wish).

import { list, t } from '../core/i18n.js';
import { pick } from '../core/math.js';
import { inTurn, unseen } from '../core/seen.js';
import { aiming, call, data, game, views } from '../core/state.js';
import { everyMinute } from '../core/ticker.js';
import { previewSvg } from './art.js';
import { celebrate } from './bond.js';
import { markNew } from './card.js';
import { BUGS, FISH, FLOWERS } from './catalog.js';
import { bugSvg, fishSvg } from './creatures.js';
import { giftSpot, showBrought } from './decor.js';
import { localDay } from './growth.js';
import { cue } from './sound.js';
import { isFree, release, rest, stay, strolling } from './trips.js';
import { bubble, effect, pose } from './views.js';
import { answers, dayEnds, mayWish, pickWish, wishChoices, wishLine, wishOpen } from './wish-rules.js';
import { scene } from './world.js';
import { worldAllows } from './worlds.js';

// How long the wish line stays, and how long after a catch the friend thanks the person: after the
// catching friend's own cheer and the find's card.
const WISH_MS = 4500;
const THANK_AFTER = 1600;
// A gift, when one comes, after the thanks, and a new level this long after the thanks.
const GIFT_AFTER = 2200;
const LEVEL_AFTER = 4400;
const KINDS = { fish: FISH, bug: BUGS, flower: FLOWERS };

// Minutes the yard has been seen today, and the day they count for.
let seen = { day: '', minutes: 0 };
let asking = false;
let granting = false;

// The wished thing's picture: its album preview, or the drawing of a fish or bug that has none.
function picture(wish) {
  const kind = KINDS[wish.book]?.find(k => k.id === wish.kind);
  if (!kind) return '';
  if (kind.art) return previewSvg(kind.art);
  return wish.book === 'fish' ? fishSvg(kind) : bugSvg(kind);
}
// The tag: the picture and one word, in the friend's label so it walks with it (friends.css).
function markOf(wish, key) {
  const mark = document.createElement('span'),
    art = document.createElement('i'),
    word = document.createElement('span');
  mark.className = 'wish-mark';
  mark.dataset.key = key;
  mark.dataset.kind = wish.kind;
  art.innerHTML = picture(wish);
  word.textContent = t('wish.mark');
  // The friend's own words for it, on hover, for whoever missed the bubble; a press (a small window
  // shows only the picture, a touch screen has no hover) has the friend say them again.
  mark.title = wishLine(wish);
  mark.append(art, word);
  return mark;
}
function sayAgain(event) {
  event.stopPropagation?.();
  // The tag is there only while its wish is open (renderWish).
  const wish = data.garden?.wish,
    v = wish && !wish.granted && views.get(wish.friend);
  if (v) bubble(v, wishLine(wish), WISH_MS);
}

/** Puts the tag on the friend whose wish is open on `today`, and takes it off everyone else. Called
 * with every drawing of the state (render.js) and once a minute, so it goes when the day ends. */
export function renderWish(today = localDay(new Date())) {
  const wish = data.garden?.wish,
    open = wishOpen(wish, today),
    key = open ? `${wish.day}|${wish.book}|${wish.kind}` : '';
  for (const [id, v] of views) {
    const wanted = open && id === wish.friend ? key : '';
    if (v.wishMark && v.wishMark.dataset.key === wanted) continue;
    v.wishMark?.remove();
    v.wishMark = null;
    if (!wanted) continue;
    v.wishMark = markOf(wish, key);
    v.wishMark.addEventListener('click', sayAgain);
    v.label.append(v.wishMark);
  }
}

// Once a minute: the day's wish may come, from a free friend, for what the yard can give now.
function offer(now) {
  const today = localDay(now);
  if (seen.day !== today) seen = { day: today, minutes: 0 };
  if (unseen()) return;
  seen.minutes += 1;
  const g = data.garden;
  if (!g || asking || !mayWish({ today, wish: g.wish, seen: seen.minutes, busy: !!game || !!aiming })) return;
  const free = [...views.values()].filter(v => isFree(v) && v.bubble.hidden);
  const choice = pickWish(
    wishChoices({
      season: scene.season,
      period: scene.period,
      weather: scene.weather,
      event: scene.event,
      fishing: worldAllows(scene.world, 'fishing'),
      wildlife: worldAllows(scene.world, 'wildlife'),
      plants: g.plants,
      now: now.getTime(),
      dayEnds: dayEnds(now),
    }),
  );
  if (!free.length || !choice) return;
  const v = pick(free);
  asking = true;
  call('makeWish', v.pet.id, choice.book, choice.kind, today)
    .then(wish => {
      // Kept at once, so the tag shows before the backend's state comes back.
      if (data.garden) data.garden.wish = wish;
      renderWish(today);
      if (views.get(v.pet.id) !== v) return;
      pose(v, 'wave', 1300);
      bubble(v, wishLine(wish), WISH_MS);
    })
    .catch(() => {})
    .finally(() => {
      asking = false;
    });
}

// The friend whose wish came true thanks the person, and a gift and a new level follow: the steps
// told in turn (core/seen.js inTurn), each waiting while the yard is not seen.
function thank(answer, received) {
  // Told on the desktop, where its friend is (overlay.js wished); the yard is not seen. A first gift
  // of its kind waits in the album marked new, as any gift brought out there (decor.js bring).
  if (answer.desktop) {
    if (answer.gift && !received.has(answer.gift.kind)) markNew('gift');
    return [];
  }
  let v = null;
  const here = () => !!v && views.get(answer.friend) === v;
  const steps = [
    [
      THANK_AFTER,
      () => {
        v = views.get(answer.friend) ?? null;
        if (!v) return false;
        // A hop where it stands: a stroll stops there first (its spot kept) and waits a while. One
        // on its way where the person sent it keeps going and says it walking, as one held does: the
        // walk would cut a hop short.
        if (strolling(v)) {
          release(v);
          stay(v);
        }
        rest(v);
        if (!v.drag && !v.target) pose(v, 'jump', 1300);
        effect(v, 'heart');
        cue('level');
        bubble(v, pick(list('wish.thanks')), 3500);
      },
    ],
  ];
  if (answer.gift)
    steps.push([
      GIFT_AFTER,
      () => {
        if (here()) showBrought(v, answer.gift, { say: 'wish.gift', detail: 'decor.brought' }, received);
      },
    ]);
  if (answer.up)
    steps.push([answer.gift ? LEVEL_AFTER - GIFT_AFTER : LEVEL_AFTER, () => celebrate(answer.friend, answer.level)]);
  return steps;
}

/** A fish or bug was just caught, or a flower bloomed (`book`, `kind`): when it is what the day's
 * wish asked for, the backend grants it (once) and its friend thanks the person. catch.js and
 * garden.js call this. */
export function wishAnswered(book, kind) {
  const today = localDay(new Date()),
    wish = data.garden?.wish;
  if (granting || !answers(wish, today, book, kind)) return;
  const v = views.get(wish.friend),
    at = v ? giftSpot(v) : { x: 0.5, y: 0.8 },
    received = new Set(data.garden?.received || []);
  granting = true;
  // A bloom may grant it while the window is covered: the backend hears nobody sees the yard.
  call('grantWish', today, at.x, at.y, unseen())
    .then(answer => {
      wish.granted = true;
      renderWish(today);
      inTurn(thank(answer, received));
    })
    .catch(() => {})
    .finally(() => {
      granting = false;
    });
}

/** Wiring: the minute that offers the day's wish and takes the tag off when the day ends. Called
 * once, by app.js. */
export function setupWish() {
  everyMinute(now => {
    renderWish(localDay(now));
    offer(now);
  });
}
