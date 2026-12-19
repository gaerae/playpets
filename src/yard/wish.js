// A friend's wish of the day: a few minutes into a day with the yard, one free friend wishes for
// something the yard can give right then (wish-rules.js), says so in its bubble and wears a small tag
// with its picture until the wish comes true or the day ends. The tag shows a few minutes, then rests
// until it is wanted (renderWish, wakeWish, lookAgain). Nothing more asks for it. When the
// person catches the fish or bug, or the flower blooms, the backend grants it once
// (src-tauri/src/pets/wish.rs): the friend thanks them, grows closer, and now and then sets a gift
// down. The desktop says the same line (overlay.js). Looked at once a minute and on a catch or a
// bloom, never in the frame loop. No AI is needed: the lines are the string tables'.
// Design: docs/design/2026-11-24-the-yard-plays-like-a-game.md (follow-up: a friend's wish).

import { list, t } from '../core/i18n.js';
import { onEscape } from '../core/keys.js';
import { pick } from '../core/math.js';
import { onPressOutside } from '../core/menu.js';
import { inTurn, unseen } from '../core/seen.js';
import { $, aiming, call, data, game, name, toast, views } from '../core/state.js';
import { everyMinute } from '../core/ticker.js';
import { previewSvg } from './art.js';
import { celebrate, showCloser } from './bond.js';
import { markNew } from './card.js';
import { BUGS, FISH, FLOWERS } from './catalog.js';
import { bugSvg, fishSvg } from './creatures.js';
import { giftEventNow, giftSpot, showBrought } from './decor.js';
import { localDay } from './growth.js';
import { chosenPeriod } from './sky.js';
import { cue } from './sound.js';
import { isFree, release, rest, stay, strolling } from './trips.js';
import { bubble, effect, pose } from './views.js';
import {
  answers,
  dayEnds,
  mayWish,
  pickWish,
  stillPossible,
  wishChoices,
  wishLine,
  wishName,
  wishOpen,
} from './wish-rules.js';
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
// How each book's wish comes true, on its card.
const ABOUT = { fish: 'wish.about_fish', bug: 'wish.about_bug', flower: 'wish.about_flower' };
// How long the tag shows when the wish comes, and each time something brings it back, before it rests.
const SHOWN_MS = 5 * 60_000;
// How long before the day passes a wish its tag comes back once, while it can still come true.
const LAST_CALL_MS = 30 * 60_000;

// Minutes the yard has been seen today, and the day they count for.
let seen = { day: '', minutes: 0 };
let asking = false;
let granting = false;
let fading = false;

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
  // shows only the picture, a touch screen has no hover) has the friend say them again and opens the
  // wish's card.
  mark.title = wishLine(wish);
  mark.append(art, word);
  return mark;
}
function sayAgain(event) {
  event.stopPropagation?.();
  // The tag is there only while its wish is open (renderWish).
  const wish = data.garden?.wish,
    v = wish && !wish.granted && !wish.letGo && views.get(wish.friend);
  if (!v) return;
  bubble(v, wishLine(wish), WISH_MS);
  openCard(v, wish);
}

// The card a press on the tag opens beside it: whose wish, what for, how it comes true and how that
// is found (the album's clues), then Talk, Let the wish go and Hide for today. Filled each time it
// opens; the album's clues and the chat come from app.js (setupWishCard).
let talk = () => {};
let hint = () => null;
function openCard(v, wish) {
  const card = $('wish-card');
  if (!card) return;
  $('wish-card-title').textContent = t('wish.card_title', { name: name(v.pet) });
  $('wish-card-art').innerHTML = picture(wish);
  $('wish-card-name').textContent = wishName(wish);
  $('wish-card-about').textContent = t(ABOUT[wish.book]);
  const how = hint(wish.book, wish.kind);
  $('wish-card-hint').replaceChildren(...(how ? [how] : []));
  const talkButton = $('wish-talk'),
    letGoButton = $('wish-let-go');
  talkButton.textContent = t('friend.talk_short');
  talkButton.onclick = () => {
    closeWishCard();
    talk(wish.friend);
  };
  letGoButton.textContent = t('wish.let_go');
  letGoButton.onclick = () => letGo(wish, 'wish.let_go_said');
  const hideButton = $('wish-hide');
  hideButton.textContent = t('wish.hide_today');
  hideButton.onclick = () => hideToday(wish);
  card.hidden = false;
  placeCard(card, v.wishMark);
  // Open over the yard: the press that closes it only closes it (walk-here.js pressClosed).
  shownFrom = v.wishMark;
  shownFrom?.setAttribute('aria-expanded', 'true');
}
let shownFrom = null;
// Beside the tag, kept inside the yard.
function placeCard(card, mark) {
  const yard = $('yard')?.getBoundingClientRect?.(),
    at = mark?.getBoundingClientRect?.();
  if (!yard?.width || !at) return;
  const width = card.offsetWidth || 0,
    height = card.offsetHeight || 0,
    left = Math.min(Math.max(8, at.left - yard.left - width / 2 + at.width / 2), yard.width - width - 8),
    below = at.bottom - yard.top + 6,
    top = below + height > yard.height - 8 ? Math.max(8, at.top - yard.top - height - 6) : below;
  card.style.left = `${Math.round(left)}px`;
  card.style.top = `${Math.round(top)}px`;
}
/** Puts an open card beside its tag again, where the yard now shows it (app.js refit). */
export function placeWishCard() {
  const card = $('wish-card');
  if (card && !card.hidden && shownFrom) placeCard(card, shownFrom);
}
/** Closes the wish's card. */
export function closeWishCard() {
  const card = $('wish-card');
  if (card) card.hidden = true;
  shownFrom?.removeAttribute('aria-expanded');
  shownFrom = null;
}

// The day's wish ends without coming true (commands/friends.rs let_go_wish): its tag comes off and
// its friend says one of `lines`, as it does when the person lets it go and when the day cannot give
// it any more.
function letGo(wish, lines) {
  return call('letGoWish', wish.day)
    .then(() => {
      wish.letGo = true;
      closeWishCard();
      renderWish(wish.day);
      const v = views.get(wish.friend);
      if (v) bubble(v, pick(list(lines)), WISH_MS);
    })
    .catch(() => {});
}

// Hide for today (commands/friends.rs hide_wish): the tag stays off until the day ends; the wish stays
// open, so a catch or a bloom still grants it.
function hideToday(wish) {
  return call('hideWish', wish.day)
    .then(() => {
      wish.hidden = true;
      closeWishCard();
      renderWish(wish.day);
    })
    .catch(() => {});
}

/** The friend `id` said in the chat that its wish can go (chat/mod.rs `wish-let-go`): the person is
 * asked first, since an AI may mishear. Only while that friend's wish is open on `today`. */
export function heardLetGo(id, today = localDay(new Date())) {
  const wish = data.garden?.wish;
  if (!wishOpen(wish, today) || wish.friend !== id) return;
  const pet = views.get(id)?.pet ?? data.pets?.find(p => p.id === id);
  toast(t('wish.let_go_ask', { name: name(pet) }), {
    action: { label: t('wish.let_go'), run: () => letGo(wish, 'wish.let_go_said') },
  });
}

/** Once a minute: the day's wish fades once the day cannot give it any more (wish-rules.js
 * stillPossible), and its friend says so. `at` is the yard as it is: the season, event, chosen time
 * of day and plants. */
export function fadeLost(now, at) {
  const today = localDay(now),
    wish = data.garden?.wish;
  if (!wishOpen(wish, today) || granting || fading) return;
  if (stillPossible(wish, { ...at, hour: now.getHours(), now: now.getTime(), dayEnds: dayEnds(now) })) return;
  fading = true;
  return letGo(wish, 'wish.faded').finally(() => {
    fading = false;
  });
}

/** Puts the tag on the friend whose wish is open on `today` (not hidden for it), and takes it off
 * everyone else. A tag shows until its `until` (ms), then rests: friends.css shows it again under the
 * pointer or the keyboard. Called with every drawing of the state (render.js) and once a minute, so
 * it rests in time and goes when the day ends. */
export function renderWish(today = localDay(new Date()), now = Date.now()) {
  const wish = data.garden?.wish,
    open = wishOpen(wish, today) && !wish.hidden,
    key = open ? `${wish.day}|${wish.book}|${wish.kind}` : '';
  for (const [id, v] of views) {
    const wanted = open && id === wish.friend ? key : '';
    if (v.wishMark?.dataset.key !== wanted) {
      v.wishMark?.remove();
      v.wishMark = null;
      if (!wanted) continue;
      v.wishMark = markOf(wish, key);
      v.wishMark.until = now + SHOWN_MS;
      // What it asks for was in the yard when it was wished (lookAgain).
      v.wishMark.here = true;
      v.wishMark.addEventListener('click', sayAgain);
      v.label.append(v.wishMark);
    }
    v.wishMark?.classList.toggle('resting', now >= v.wishMark.until);
  }
}

// The open wish's tag, and the wish, when `book` is what it asks for (any book without one).
function tagOf(today, book) {
  const wish = data.garden?.wish,
    mark = wishOpen(wish, today) && (!book || wish.book === book) && views.get(wish.friend)?.wishMark;
  return mark ? { wish, mark } : null;
}
// The tag shows again for a while.
function wake(mark, now) {
  mark.until = Math.max(mark.until, now + SHOWN_MS);
  mark.classList.remove('resting');
}

/** A friend took up the rod (catch.js): a wish for a fish shows its tag again for a while. */
export function wakeWish(book, now = Date.now()) {
  const tag = tagOf(localDay(new Date(now)), book);
  if (tag) wake(tag.mark, now);
}

/** Once a minute: a resting tag shows again for a while when what it asks for comes back to the
 * yard (it can come now and could not a minute ago), and once when the day is about to pass it.
 * `at` is the yard as it is (wishChoices' season, period, weather, event, fishing, wildlife,
 * plants) and `chosen`, the time of day picked (sky.js chosenPeriod). */
export function lookAgain(now, { chosen, ...at }) {
  const today = localDay(now),
    tag = tagOf(today),
    ms = now.getTime();
  if (!tag) return;
  const { wish, mark } = tag,
    ends = dayEnds(now),
    here = wishChoices({ ...at, now: ms, dayEnds: ends }).some(c => c.book === wish.book && c.kind === wish.kind);
  if (here && !mark.here) wake(mark, ms);
  mark.here = here;
  const soon = new Date(ms + LAST_CALL_MS),
    possible = when =>
      stillPossible(wish, { ...at, period: chosen, hour: when.getHours(), now: when.getTime(), dayEnds: ends });
  if (!mark.lastCall && localDay(soon) === today && possible(now) && !possible(soon)) {
    mark.lastCall = true;
    wake(mark, ms);
  }
}

// The yard as it is, for what a wish may ask for and whether it still can.
const yardNow = () => ({
  season: scene.season,
  period: scene.period,
  weather: scene.weather,
  event: scene.event,
  fishing: worldAllows(scene.world, 'fishing'),
  wildlife: worldAllows(scene.world, 'wildlife'),
  plants: data.garden?.plants ?? [],
});

// Once a minute: the day's wish may come, from a free friend, for what the yard can give now.
function offer(now) {
  const today = localDay(now);
  if (seen.day !== today) seen = { day: today, minutes: 0 };
  if (unseen()) return;
  seen.minutes += 1;
  const g = data.garden;
  if (!g || asking || !mayWish({ today, wish: g.wish, seen: seen.minutes, busy: !!game || !!aiming })) return;
  const free = [...views.values()].filter(v => isFree(v) && v.bubble.hidden);
  const choice = pickWish(wishChoices({ ...yardNow(), now: now.getTime(), dayEnds: dayEnds(now) }));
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
function thank(answer, received, before = 0) {
  // Told on the desktop, where its friend is (overlay.js wished); the yard is not seen. A first gift
  // of its kind waits in the album marked new, as any gift brought out there (decor.js bring); a
  // packet goes to a pocket and marks nothing.
  if (answer.desktop) {
    if (answer.gift && !answer.gift.packet && !received.has(answer.gift.kind)) markNew('gift');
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
        // How much closer it grew; a new level shows its own card after.
        if (!answer.up) showCloser(answer.friend, before, answer.points);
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
    received = new Set(data.garden?.received || []),
    before = data.bonds?.[wish.friend]?.points || 0;
  granting = true;
  // A bloom may grant it while the window is covered: the backend hears nobody sees the yard.
  call('grantWish', today, at.x, at.y, unseen(), giftEventNow())
    .then(answer => {
      wish.granted = true;
      renderWish(today);
      inTurn(thank(answer, received, before));
    })
    .catch(() => {})
    .finally(() => {
      granting = false;
    });
}

/** The card's wiring: `talk(id)` opens the chat with a friend, `hint(book, kind)` draws how a kind
 * is found (the album's clues) or null. It closes on a press outside it and on Escape. */
export function setupWishCard({ talk: chat, hint: how }) {
  talk = chat;
  hint = how;
  const card = $('wish-card');
  if (globalThis.document)
    onPressOutside(
      target => !card || card.hidden || card.contains?.(target) || !!target?.closest?.('.wish-mark'),
      closeWishCard,
    );
  // Escape is taken, so it does not go on to leave fullscreen too, and focus goes back to the tag.
  if (globalThis.document)
    onEscape(event => {
      if (!card || card.hidden) return;
      event.preventDefault();
      const from = shownFrom;
      closeWishCard();
      from?.focus?.();
    });
}

/** Wiring: the minute that offers the day's wish, fades one the day cannot give any more, rests
 * and wakes its tag and takes it off when the day ends. Called once, by app.js, with the card's
 * `talk` and `hint`. */
export function setupWish(card) {
  setupWishCard(card);
  everyMinute(now => {
    renderWish(localDay(now), now.getTime());
    const at = yardNow(),
      chosen = chosenPeriod();
    fadeLost(now, { ...at, period: chosen });
    lookAgain(now, { ...at, chosen });
    offer(now);
  });
}
