// The grass along the floor of the screen friends first come out on (desktop/grass.rs): a strip
// whose two ends are mossy pebbles to drag. The backend says where it reaches (`desktopGround`, and
// `ground` with each layout), takes the pointer only once it has rested on an end, and keeps what
// a drag ends with. This page only draws it and reports the drag.

import { t } from '../core/i18n.js';
import { clamp } from '../core/math.js';
import { remember } from '../core/state.js';
import { setupFlurry } from './flurry.js';
import { setupDeskPiles } from './piles.js';

/** A drag still going is told to the backend this often, so it keeps the pointer (grass.rs DRAG_STALE). */
const TELL_MS = 400;
/** How long the hand shows an end being pulled (overlay.css .ground-demo: two pulls), and how many
 * times the grass coming brings it before it is left to be found. */
const DEMO_MS = 5400;
const DEMOS = 3;
// What this page remembers of the hand; none at all (storage refused) and it never comes, rather
// than every time. Not state.js recall, which reads a refusal as nothing stored yet.
function stored(key) {
  try {
    return globalThis.localStorage.getItem(key);
  } catch {
    return undefined;
  }
}

/**
 * Builds the strip on this window's page. `show(view)` draws the backend's view (null hides it),
 * `see(over)` thins it while the pointer is over the bare grass, `season(name)` dresses it, and
 * `fall(x)` lets the season's petals, leaves or flakes fall around a friend standing at `x`, and
 * `piles` lays an event's leaf piles on it and finds the one a friend stands in (piles.js).
 * `wind()` and `gust(wind)` give the flurry the day's wind and a breeze over the plants.
 */
export function setupGround({ api, displayId, reduced, wind, gust }) {
  const ground = document.createElement('div');
  ground.className = 'ground';
  ground.hidden = true;
  ground.innerHTML =
    '<div class="ground-turf"></div><div class="ground-grip" data-end="left"></div><div class="ground-grip" data-end="right"></div>';
  // First, so everything out on the floor stands in front of it.
  document.body.insertBefore(ground, document.body.firstChild);
  let view = null;
  let drag = null;
  // While an end is held the backend is told now and then even with the pointer still, or after
  // grass.rs DRAG_STALE it would let the screen's clicks through mid-drag.
  let telling = 0;
  function letGo() {
    drag = null;
    clearInterval(telling);
  }
  // Each call runs on a backend thread of its own, so two sent together may be heard in either
  // order, and a pull heard after its let-go leaves the screen taking every click until grass.rs
  // DRAG_STALE. One goes at a time; a pull still waiting gives way to what is told after it.
  const waiting = [];
  let sending = false;
  async function tell(left, right, dragging) {
    if (waiting.at(-1)?.[2]) waiting.pop();
    waiting.push([left, right, dragging]);
    if (sending) return;
    sending = true;
    while (waiting.length) {
      try {
        await api.setGrass(...waiting.shift());
      } catch {
        // Not heard: the next one still goes, and a let-go after it says where the grass ends.
      }
    }
    sending = false;
  }
  const flurry = setupFlurry({ host: ground, reduced, wind, gust });
  const heaps = setupDeskPiles({ host: ground, reduced });
  // The event and day the piles were laid for, laid again when the strip's width changes.
  let laidFor = null;
  const relay = () => laidFor && heaps.lay(laidFor.event, laidFor.day, view ? view.right - view.left : 0);
  const grips = [...ground.querySelectorAll('.ground-grip')];

  // The pebbles say nothing until the pointer rests on one, so when the grass comes a painted hand
  // pulls the right one in and back (the same hand the yard teaches with), the first few times only.
  let hand = null,
    demoTimer = 0;
  function demo() {
    const seen = stored('grass-demos');
    if (seen === undefined || stored('grass-pulled') === '1' || Number(seen) >= DEMOS) return;
    remember('grass-demos', String(Number(seen) + 1));
    hand = document.createElement('i');
    hand.className = 'ground-hand';
    hand.setAttribute('aria-hidden', 'true');
    grips[1]?.append(hand);
    ground.classList.add('ground-demo');
    demoTimer = setTimeout(endDemo, DEMO_MS);
  }
  function endDemo() {
    clearTimeout(demoTimer);
    hand?.remove();
    hand = null;
    ground.classList.remove('ground-demo');
  }

  // Ends in logical pixels on the whole desktop; the window starts at its area's left. A layout comes
  // with every step of a stroll, mostly with the grass where it was, so the same place is not
  // written again.
  let placed = '';
  function place(left, right) {
    const key = `${left} ${right} ${view.areaLeft} ${view.areaRight}`;
    if (key === placed) return;
    placed = key;
    ground.style.left = `${left - view.areaLeft}px`;
    ground.style.width = `${right - left}px`;
    relay();
    // Across the whole floor an end runs off the screen with no fade.
    ground.classList.toggle('ground-edge-left', left <= view.areaLeft + 1);
    ground.classList.toggle('ground-edge-right', right >= view.areaRight - 1);
  }

  function show(next) {
    view = next && next.displayId === displayId ? next : null;
    if (!view) {
      letGo();
      endDemo();
      ground.classList.remove('ground-resizing', 'ground-see');
      ground.hidden = true;
      return;
    }
    if (ground.hidden) {
      ground.hidden = false;
      // It grows up from the floor when it first comes, unless motion is turned down.
      ground.classList.toggle('ground-rise', !reduced.matches);
      demo();
    }
    size();
    // What the person is pulling stays where the pointer is until it is let go.
    if (!drag) place(view.left, view.right);
  }

  // The strip's height and its grips' width, as the backend takes the pointer there (grass.rs view);
  // overlay.css keeps the same sizes for a view without them.
  let sized = '';
  function size() {
    const key = `${view.height} ${view.gripWidth}`;
    if (key === sized) return;
    sized = key;
    for (const [name, px] of [
      ['--ground-height', view.height],
      ['--grip-width', view.gripWidth],
    ])
      if (Number.isFinite(px)) ground.style.setProperty(name, `${px}px`);
  }

  function end(grip, event) {
    if (!drag) return;
    const { left, right } = drag;
    letGo();
    ground.classList.remove('ground-resizing');
    if (event?.pointerId !== undefined && grip.hasPointerCapture?.(event.pointerId))
      grip.releasePointerCapture(event.pointerId);
    if (view) view = { ...view, left, right };
    tell(left, right, false);
  }

  for (const grip of grips) {
    grip.title = t('desktop.grass_drag');
    // Put away, or spread across the floor again, from the desktop itself (menu.rs grass_choices).
    grip.oncontextmenu = event => {
      event.preventDefault();
      api.grassMenu();
    };
    grip.onpointerdown = event => {
      if (event.button !== 0 || !view) return;
      // Pulled once, it is known: the hand goes and does not come again.
      endDemo();
      remember('grass-pulled', '1');
      drag = { end: grip.dataset.end, left: view.left, right: view.right, told: event.timeStamp };
      grip.setPointerCapture(event.pointerId);
      ground.classList.add('ground-resizing');
      tell(view.left, view.right, true);
      clearInterval(telling);
      telling = setInterval(() => drag && tell(drag.left, drag.right, true), TELL_MS);
    };
    grip.onpointermove = event => {
      if (!drag || !view) return;
      const x = event.clientX + view.areaLeft;
      if (drag.end === 'left') drag.left = clamp(x, view.areaLeft, drag.right - view.min);
      else drag.right = clamp(x, drag.left + view.min, view.areaRight);
      place(drag.left, drag.right);
      if (event.timeStamp - drag.told > TELL_MS) {
        drag.told = event.timeStamp;
        tell(drag.left, drag.right, true);
      }
    };
    grip.onpointerup = event => end(grip, event);
    grip.onpointercancel = grip.onpointerup;
    // A capture lost some other way (another window took the pointer) ends the drag where it is.
    grip.onlostpointercapture = grip.onpointerup;
    // A double click spreads the grass across the whole floor again.
    grip.ondblclick = () => {
      if (!view) return;
      view = { ...view, left: view.areaLeft, right: view.areaRight };
      place(view.left, view.right);
      tell(view.left, view.right, false);
    };
  }

  return {
    show,
    see: over => ground.classList.toggle('ground-see', !!over && !drag),
    // The season the yard shows: the strip lies under its snow, petals or leaves (overlay.css).
    season: next => {
      ground.dataset.season = next;
      flurry.season(next);
    },
    // Ends in logical pixels on the whole desktop, as the layout gives a friend's.
    fall: x =>
      !!view && !drag && x >= view.left && x <= view.right && flurry.fall(x - view.left, view.right - view.left),
    // Whether feet at `y` on this page stand in the grass (its height at the window's foot).
    onGrass: y =>
      !!view &&
      Number.isFinite(y) &&
      y <= innerHeight + 2 &&
      y >= innerHeight - (Number.isFinite(view.height) ? view.height : 56),
    piles: {
      lay(event, day) {
        laidFor = { event, day };
        relay();
      },
      // Only on the grass as it lies, not while an end is being pulled.
      under: mid => (view && !drag ? heaps.under(mid, view) : -1),
      jump: i => heaps.jump(i),
    },
  };
}
