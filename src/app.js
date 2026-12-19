// Entry point: sets every part of the page up in order, listens to the backend, and runs the frame loop.
// No other module does anything when it is imported; each has a setup function, called here.

import { setupConfirm } from './core/confirm.js';
import { openControls, openFriendMenu, openPlay, setupControls } from './core/controls.js';
import { apply, follow, t } from './core/i18n.js';
import { icons } from './core/icons.js';
import { setupInteractions } from './core/interactions.js';
import { onShortcut } from './core/keys.js';
import { setupNotices } from './core/notices.js';
import { setupProblemReports } from './core/problems.js';
import { seenNow } from './core/seen.js';
import { setSpriteSeason } from './core/sprites.js';
import {
  $,
  aiming,
  api,
  call,
  data,
  game,
  guard,
  pet,
  recallRun,
  selected,
  setData,
  setupToast,
  showError,
  toast,
  views,
} from './core/state.js';
import { applyBusy, applyHelpers, applyStatus, fadedBetween } from './core/status.js';
import { clip, plain } from './core/text.js';
import { every, everyMinute } from './core/ticker.js';
import { booksDone, findHint, renderAlbum, setupAlbum } from './panel/album.js';
import { chatEvent, messagesChanged, refreshChat, setupChat, syncBusy } from './panel/chat.js';
import { setupConnection } from './panel/connection.js';
import { openFriendSettings, setupFriendSettings } from './panel/friend-settings.js';
import { drawPortrait, renderPanel, select, setupFriend } from './panel/friend.js';
import { drawPreviews, importLink, invite, setupInvite } from './panel/invite.js';
import { setupSettings, showSection } from './panel/settings.js';
import { openInvite, openPanel, PANELS, setupTabs } from './panel/tabs.js';
import { announceInstalledUpdate, checkForUpdates, setupUpdates, updateFound, updateStatus } from './panel/update.js';
import { render } from './render.js';
import { setupWindow } from './window.js';
import { setupBackgrounds } from './yard/background-ui.js';
import { befriend, bondTick, levelOf, placeCloser, seen, setupBond } from './yard/bond.js';
import { setupCard } from './yard/card.js';
import { react, resizePicnic, setupCare, startChatter } from './yard/care.js';
import { endFishing, fishingNow, refitFishing, setupCatch, soloFishing } from './yard/catch.js';
import { callSleigh, christmasNightCheck, setupChristmasNight } from './yard/christmas-night.js';
import { loadContent } from './yard/content.js';
import {
  awayGiftTick,
  decorButton,
  giftTick,
  letGoOfGifts,
  putAway,
  refreshShownDecor,
  renderDecor,
  setupDecor,
  shownDecor,
  thanksTick,
} from './yard/decor.js';
import { openDecorating, placeOrnamentCard, renderDecorating, setupDecorating } from './yard/decorating.js';
import {
  autoDig,
  beginDiscovery,
  cancelDiscovery,
  cancelDiscoveryWork,
  canDigAt,
  digAt,
  digRested,
  sendDiscovery,
  setupDiscovery,
  syncDiscovery,
} from './yard/discovery.js';
import { dutyAfresh } from './yard/duty.js';
import { cancelFruitPicks, fruitMinute, renderFruit, setupFruit } from './yard/fallen-fruit.js';
import {
  bloomChoice,
  cancelPlanting,
  letGoOfFlowers,
  pullPlant,
  renderGarden,
  setSingleBloom,
  setupGarden,
} from './yard/garden.js';
import { seeToHelpers } from './yard/helpers.js';
import { hint } from './yard/hint.js';
import { cancelLeafJumps, leafPileTick, renderLeafPiles, setupLeafPiles } from './yard/leaf-piles.js';
import { setupLetters } from './yard/letter.js';
import { renderLiving } from './yard/living.js';
import { mailboxPress } from './yard/messages.js';
import { moveFriends } from './yard/motion.js';
import { setupNotes } from './yard/notes.js';
import { drawTreeOrnaments } from './yard/ornaments.js';
import { petalTick, setupPetals, wishAt } from './yard/petals.js';
import { letGoOfTrees, removeTree, renderTrees } from './yard/planted-trees.js';
import { after, endGame, gameTap, judge, playGame, setupPlay, startGame, syncGameUi } from './yard/play.js';
import { placeMark } from './yard/rainbow-end.js';
import { idleChatter, noteNews } from './yard/remarks.js';
import { settleSoon } from './yard/resettle.js';
import { resizeThing, sizeIndex } from './yard/resize.js';
import { setupRest } from './yard/rest.js';
import { setupSantaSack } from './yard/santa-sack.js';
import { cancelShootDigs, renderShoots, setupShoots, shootsMinute } from './yard/shoots.js';
import { learn, learned, setupShowHow } from './yard/show-how.js';
import { chosenSeason, restSky, setupSky, showSeason, wakeSky } from './yard/sky.js';
import { resizeTrail, setupSnowTrail } from './yard/snow-trail.js';
import { canDress, closeDress, openDress, renderDress, setupDress } from './yard/snowman-dress.js';
import { resizeSnowman, setupSnowman, showsWinter, snowmanTick } from './yard/snowman.js';
import { cue, setupSound, soundSeen } from './yard/sound.js';
import { setupTouches } from './yard/touches.js';
import { resizeTrails, setupTrails, trailsCheck, trailsSeen } from './yard/trails.js';
import { cancelTreeVisit, setupTreeMoments, syncTreeMoments, treeMomentTick } from './yard/tree-moments.js';
import { release } from './yard/trips.js';
import { refitViewing, setupViewing, viewing, viewingTick } from './yard/viewing.js';
import { bubble, place, refitYard, setupViews, syncView, syncViews } from './yard/views.js';
import { liftWalkMark, setupWalkHere } from './yard/walk-here.js';
import { drawWelcome, setupWelcome } from './yard/welcome.js';
import { setupWinter } from './yard/winter.js';
import { heardLetGo, placeWishCard, setupWish } from './yard/wish.js';
import { scene, scenery } from './yard/world.js';

// Whether the yard can be seen. The backend says so in a `window` event as it hides, shows or
// minimizes the window, and answers `bootstrap` and `windowReady` with it for what happened before
// this page could hear it (a start at login, a window shown or closed while the page loaded).
let shown = true,
  // How many `window` events the page has heard. Events and answers come by different ways and may
  // cross: an event heard while a question was on its way is as new as the answer, or newer.
  windowEvents = 0,
  // Until the yard is set up, a `window` event is only noted: what `seenAs` stops is not there yet.
  setUp = false;
// The backend's state, over the page's: a friend who joined, a new gift or a new find in it is
// something friends remember (yard/memories.js). A push and a reload may each bring it first.
function takeState(next) {
  noteNews(data, next);
  setData(next);
}
// Reloads everything from the backend, for actions that need the page current right away.
async function refresh() {
  takeState(await call('bootstrap'));
  render();
  refreshChat();
}
function openChat(id) {
  select(id);
  openPanel('pet');
  $('message').focus();
}

// The engine drawing the page, where styles differ in cost between the two (scenery.css clouds):
// only WebView2 (Windows) has `chrome.webview`.
document.documentElement.toggleAttribute('data-webview2', !!globalThis.chrome?.webview);
// The backend's word on the window, heard from before the first question: the window may be shown
// (the tray, the Dock, a link, the wait in window.rs) or closed while the page loads.
api.onEvent(event => {
  if (event.type !== 'window') return;
  windowEvents++;
  if (setUp) seenAs(event.shown);
  else shown = event.shown;
});
// The app's state first: the backgrounds (loadContent) and the place, season and weather picked
// (setupSky) are read from it, and whether this data folder owns the webview's old copies. A
// failure here is asked again, and shown, by the full start below.
const eventsBeforeBoot = windowEvents;
const booted = await call('bootstrap').catch(() => null);
setData(booted || data);
if (windowEvents === eventsBeforeBoot) shown = booted?.windowShown !== false;
// What the yard is made of (the catalogue, the scenery, the drawings), before anything is drawn.
// A friend's own game poses are not needed for that: a friend that has them asks for them as the
// yard draws it (views.js syncViews).
await loadContent();
// Words first: everything below builds its labels from them.
apply();
icons();
setupConfirm();
setupNotices();
setupToast();
setupProblemReports();
setupInteractions();
// The small layout leaves less room under the field, so the yard stands everything again.
setupWindow({ compactChanged: refitYard });
setupTabs({ beforeOpen: cancelDiscovery });
// A gift's own view, opened from its menu (core/controls.js) as everything is handled there: what
// its row says, and how it opens. Whatever has things to wear is dressed; the tree is decorated.
const ownView = id =>
  canDress(id)
    ? ['decor.dress', openDress]
    : data.garden?.decor.find(d => d.id === id)?.kind === 'xmas_tree'
      ? ['decor.decorate', openDecorating]
      : null;
setupControls({
  openChat,
  putAway,
  pullPlant,
  removeTree,
  decorate: id => ownView(id)?.[1](id),
  decorateWord: id => ownView(id)?.[0] ?? null,
  bloomChoice,
  setSingleBloom,
  sizeIndex,
  resizeThing,
  closeness: levelOf,
  canDigAt,
  digAt,
  thingMenuOpened: () => {
    if (learned('menu')) return;
    learn('menu');
    hint();
  },
  digWith: id => {
    select(id);
    beginDiscovery('dig');
  },
  // Its settings, one choice from the friend rather than through its panel's menu.
  friendSettings: id => {
    select(id);
    openFriendSettings();
  },
  beforeOpen: () => {
    cancelDiscovery();
    syncDiscovery();
  },
});
// Keyboard: the panels and the two views, with the keys the macOS menu bar shows (core/keys.js).
onShortcut('controls', openControls);
// The friend the keyboard is on, if any: that is the one being asked for.
onShortcut('friends', () => {
  const focused = [...views].find(([, v]) => v.button === document.activeElement)?.[0];
  if (focused) select(focused);
  openPanel('pet');
});
onShortcut('invite', () => openPanel('invite'));
// Play and the place open as the dock's buttons do; pressed again, the scene stays open.
const openScene = () => $('scene-menu')?.hidden && $('scene-button').click();
onShortcut('play', openPlay);
onShortcut('scene', openScene);
onShortcut('alwaysOnTop', () => $('always-on-top').click());
onShortcut('desktop', () => data.pets.length && guard(() => call('toggleDesktop'))());
// The winter yard's footprint trails, before the sky: its first paint checks them. A friend that
// follows one digs at its end, as the dig tool would send it, unless the window was hidden first.
setupTrails({
  dig: (v, point) => sendDiscovery(v, point, 'dig'),
  rested: digRested,
  visible: () => shown && !document.hidden,
});
// The spring shoots out, read back before the sky too: its first paint looks at them, and would
// otherwise sprout over the stored ones; and the same for the fruit under a grown fruit tree, which
// drops only while the yard is seen.
setupShoots();
setupFruit({ visible: () => shown && !document.hidden });
setupTreeMoments();
setupLeafPiles();
// A new window size or land: the work friends were sent to do (a dig, a seed to plant, a spring
// shoot, fallen fruit, a visit to a tree, a jump into a leaf pile) was worked out in yard pixels, so
// it ends, and each friend is let go where it is.
function cancelYardWork() {
  cancelDiscoveryWork();
  cancelPlanting();
  cancelShootDigs();
  cancelFruitPicks();
  cancelTreeVisit();
  cancelLeafJumps();
}
// What stands on the ground, drawn again where the yard now puts it: the garden, the gifts, the spring
// shoots, the trees, the fruit after the trees it lies under, and the falling leaves' piles.
function redrawGround() {
  renderGarden();
  renderDecor();
  renderShoots();
  renderTrees();
  renderFruit();
  renderLeafPiles();
}
// The yard framed anew (a new size, the land drawn the other way, another place): everything kept in
// yard pixels is placed again from the frame as it is now, and the friends are brought in line once
// it settles. The one list of it; tests/reframe.test.mjs keeps it whole
// (docs/standards/page-modules.md, Yard pixels).
function refit() {
  refitFishing();
  scenery.resize();
  resizeTrail();
  resizeSnowman();
  resizeTrails();
  resizePicnic();
  // What is in the hand goes back to its place before the ground is drawn again.
  letGoOfFlowers();
  letGoOfGifts();
  letGoOfTrees();
  redrawGround();
  renderLiving();
  placeMark();
  placeWishCard();
  placeCloser();
  refitViewing();
  liftWalkMark();
  placeOrnamentCard();
  // The hand tapping the water moves with the water (show-how.js).
  hint();
  settleSoon();
}
// The winter lights' question about the winter yard, checked at each repaint of the scene.
const winterCheck = setupWinter({ choice: chosenSeason, show: showSeason, visible: () => shown && !document.hidden });
// The year-end letter, written and brought while the yard is seen (letter.js); it comes as a message
// in its writer's conversation.
const letterCheck = setupLetters({ talk: openChat, visible: () => shown && !document.hidden });
// A friend's note on a day the two have been together a while (notes.js), a message there too.
const noteCheck = setupNotes({ talk: openChat, visible: () => shown && !document.hidden });
setupSky({
  seasonChanged: season => {
    // Each minute's repaint: a Christmas gift or a snowman comes or goes with the date and season.
    refreshShownDecor();
    // Spring shoots come up after rain and on fair mornings, and go after a few hours.
    shootsMinute();
    // A grown tree's moment comes and goes with the season, the hour and the weather: the red
    // plum's visits, and the fruit a fruit tree drops.
    syncTreeMoments();
    fruitMinute();
    // The falling leaves' piles lie while the yard shows the event.
    renderLeafPiles();
    winterCheck();
    letterCheck();
    noteCheck();
    // The winter yard's footprint trails come, soften and go under new snow.
    trailsCheck();
    // The place's own small motions (living.js), placed again only when the place changed.
    renderLiving();
    christmasNightCheck();
    // The decorating view ends at midnight with the season, not only when the yard is redrawn.
    renderDecorating();
    // The snowman is built only while the yard shows winter: another season or place stops it.
    if (game?.kind === 'snowman' && !showsWinter()) endGame();
    syncGameUi();
    if (setSpriteSeason(season) && data.assets.length) render();
    else renderAlbum();
  },
  seasonPicked: endFishing,
  // Another place: the game, the fishing and every trip end in the old one, then the friends, the
  // garden, the gifts and the hint are laid out in the new one.
  worldChanged: enter => {
    cancelDiscovery();
    closeDress(false);
    endGame();
    endFishing();
    for (const v of views.values()) {
      release(v);
      v.away = false;
      dutyAfresh(v);
    }
    enter();
    syncViews();
    // A place's saved friends may stand where its furniture is in this window (resettle.js).
    refit();
    syncTreeMoments();
    syncDiscovery();
    seeToHelpers();
  },
  // The land was drawn the other way (its picture, or the painted land when the picture could not
  // be loaded): the field may begin at another height (field.js fieldTop), so the fishing ends and
  // the friends, the garden and the gifts stand again on the land that shows.
  landChanged: () => {
    cancelYardWork();
    endFishing();
    for (const v of views.values()) place(v);
    refit();
  },
});
// Hidden for a while, the yard lets go of its paintings and is not drawn; seen again, it is painted
// before WebKit draws it (yard/rest.js).
const yardRest = setupRest({
  seen: () => shown,
  rest: () => {
    restSky();
    document.documentElement.toggleAttribute('data-resting', true);
  },
  wake: () => {
    document.documentElement.toggleAttribute('data-resting', false);
    wakeSky();
  },
});
setupTouches();
setupBackgrounds();
setupViews({
  gameTap,
  patted: id => {
    befriend(id, 'pat');
    cue('pat');
  },
  select,
  openChat,
  friendMenu: openFriendMenu,
  resized: () => {
    cancelYardWork();
    refit();
  },
});
setupPlay();
setupShowHow();
setupSnowman({ start: startGame, end: endGame, after });
setupCare();
setupGarden();
// The Christmas tree's night is checked whenever the gifts are drawn, and when the window is seen;
// its ornaments are drawn after that check, so the grand tree they also hang on is made first.
setupChristmasNight({ seen: () => shown });
setupDecor({
  drawn: () => {
    christmasNightCheck();
    drawTreeOrnaments(shownDecor('xmas_tree')?.button, data.garden);
    // The decorating view follows the tree: put away, back with Undo, or hidden with the yard's season.
    renderDecorating();
    // The dress tray follows its snowman the same way.
    renderDress();
  },
  // The mailbox takes a press while a letter waits in it, and Santa on Christmas night calls the
  // sleigh; otherwise a friend visits it. The tree and the snowman open their views from their
  // menus (ownView).
  press: {
    mailbox: { take: mailboxPress },
    santa: { take: callSleigh },
  },
});
setupDress({ redraw: renderDecor, button: decorButton });
setupSnowTrail();
setupDiscovery();
setupCatch({ wish: wishAt });
setupWalkHere({ busy: fishingNow });
setupViewing();
setupPetals();
setupWish({ talk: openChat, hint: findHint });
setupSantaSack();
setupAlbum();
setupDecorating();
setupCard();
setupSound();
setupFriend();
setupChat();
setupConnection({
  // The first friend that can talk: with two or more, they start talking among themselves at once
  // (the thing no other pet app does); with one, the chat box is ready for a first word.
  first: guard(async able => {
    refreshChat();
    // A word was waiting to be sent (written before the AI was there): it goes now, nothing else.
    if ($('message').value.trim()) return;
    if (able >= 2) {
      toast(t('toast.connected_many', { count: able }));
      await startChatter();
    } else {
      openPanel('pet');
      $('message').focus();
      toast(t('toast.first_chat'));
    }
  }),
});
setupFriendSettings({ refresh });
setupInvite({ refresh, showInvite: () => openPanel('invite') });
setupWelcome({ invite, more: openInvite });
setupSettings();
setupUpdates();

// Pushes that come together are drawn once: the start sends a few, each its own message. The
// state is taken at once, so the drawing always shows the latest; it comes on a zero timer, after
// the messages already waiting, as the page's other timing does (core/ticker.js). Who was talked
// with, and through what, is kept from before the first of them.
let pushed = null;
api.onChange(next => {
  if (!pushed) {
    pushed = { old: selected, ai: pet()?.providerId };
    setTimeout(drawPushed, 0);
  }
  takeState(next);
});
function drawPushed() {
  const { old, ai } = pushed;
  pushed = null;
  render();
  booksDone();
  // What the log says before a first word depends on whether the friend has an AI; a letter or a
  // note kept since it was drawn joins it.
  if (old !== selected || ai !== pet()?.providerId || messagesChanged()) refreshChat();
}
// The friends chat among themselves every so often when the setting is on: not while the window
// is hidden, not while someone is answering, and only with two friends who have an AI.
const AUTO_CHATTER_MS = 20 * 60 * 1000;
setInterval(() => {
  // A gathering under the blossom has its own talk (yard/viewing.js).
  if (!data.autoChatter || !shown || data.busy.length || viewing()) return;
  if (data.pets.filter(p => p.providerId).length < 2) return;
  // A round that could not start (someone left, an AI went away) is not worth a toast.
  startChatter().catch(() => {});
}, AUTO_CHATTER_MS);
// With Let them dig on, an idle friend digs a spot of its own every few minutes while the yard is
// shown; a game or a tool in the person's hand comes first (yard/discovery.js autoDig).
const AUTO_PLAY_MS = 4 * 60 * 1000;
setInterval(() => {
  if (data.autoPlay && shown) autoDig();
}, AUTO_PLAY_MS);
// A finished agent's state fades after a while (core/status.js): the page looks each minute, and
// is drawn again only when one did, so a picker or an open album is not rebuilt under the person.
let looked = Date.now();
everyMinute(() => {
  if (data.garden?.trees?.length) {
    call('growTrees').catch(console.error);
    renderTrees();
  }
  const now = Date.now();
  if (fadedBetween(data, looked, now)) render();
  looked = now;
});
// Speech bubbles from one conversation are spaced out by this much.
const BUBBLE_GAP = 1200;
let lastBubbleAt = 0;
function speak(event) {
  const v = views.get(event.petId);
  if (v) bubble(v, event.message);
}
// What each event from the backend does on this page; the chat panel hears every one first.
const ON_EVENT = {
  'open-controls': openControls,
  'open-play': openPlay,
  'open-scene': openScene,
  update: e => updateFound(e.update),
  'check-update': () => guard(checkForUpdates)(),
  'update-status': updateStatus,
  'open-panel': e => showSection(e.panel, e.section),
  select: e => openChat(e.petId),
  // Dress up from a snowman's menu on the desktop: its tray, as after a build; and the Christmas
  // tree's decorating from its menu there, as from its menu here.
  dress: e => openDress(e.id),
  decorate: () => openDecorating(),
  'import-request': e => importLink(e.url),
  // A friend's saved place changed; the view already stands there, the record follows.
  'pet-moved': e => {
    const p = data.pets.find(q => q.id === e.petId);
    if (p) Object.assign(p, { x: e.x, y: e.y });
  },
  say: speak,
  // A coding agent's hook sends one on every tool it uses: its friend, the panel when it shows that
  // friend, and the agents' summary are drawn again, not the whole page.
  status: e => {
    applyStatus(data, e);
    syncView(e.petId);
    if (e.petId === selected) renderPanel();
    hint();
    if (e.source === 'agent') speak(e);
  },
  // A coding agent's subagents started or ended: friends come to help or go back (helpers.js).
  helpers: e => {
    applyHelpers(data, e);
    seeToHelpers();
  },
  // A chat started or ended: the friends whose wait began or ended think or stop, and the panel's
  // buttons follow. The auto chatter reads `busy` on its own timer.
  busy: e => {
    for (const id of applyBusy(data, e)) syncView(id);
    syncBusy();
  },
  'chat-message': e => {
    const v = views.get(e.petId);
    // Answers that arrive together are shown one after another, so a group chat reads as one.
    const wait = Math.max(0, lastBubbleAt + BUBBLE_GAP - Date.now());
    lastBubbleAt = Date.now() + wait;
    if (v) setTimeout(() => bubble(v, clip(plain(e.message), 80), 0, null, true), wait);
  },
  // A friend said in the chat that its wish of the day can go: the person is asked (wish.js).
  'wish-let-go': e => heardLetGo(e.petId),
  play: react,
};
api.onEvent(event => {
  chatEvent(event);
  if (Object.hasOwn(ON_EVENT, event.type)) ON_EVENT[event.type](event);
});
// The window was hidden or shown: what only runs for someone watching stops or catches up.
function seenAs(visible) {
  shown = visible;
  seen(shown);
  soundSeen(shown);
  // CSS animations (the clouds) rest too; see base.css.
  document.documentElement.toggleAttribute('data-unseen', !shown);
  // News kept for someone to see it (core/seen.js) comes now.
  seenNow();
  yardRest.check();
  // Seen again, Christmas night catches up; hidden, its check stops the sleigh and the glints.
  christmasNightCheck();
  // Hidden, a friend on its way along a trail gives up (nobody would see the tail).
  trailsSeen();
}
// From here the backend's word reaches what it stops; what it said while the page was set up counts now.
setUp = true;
if (!shown) seenAs(false);
// The page shown again (a macOS window brought back from behind another app) gives kept news too.
document.addEventListener('visibilitychange', seenNow);

// Twenty frames a second while a friend moves (a walk, a pose, a game, a treat being placed) and
// while creatures fly or petals and leaves fall, fifteen in rain and while birds or a shooting star
// cross, twelve in snow, ten while the friends only stand and blink: every frame that changes a
// canvas costs a whole screen update. None at all
// while the window cannot be seen (macOS says so through document.hidden, and the backend says so
// for a window it hid or that was minimized); the loop only looks once a second whether it is back.
const BUSY_MS = 50,
  RAIN_MS = 66,
  SNOW_MS = 80,
  CALM_MS = 100,
  UNSEEN_MS = 1000,
  // The soonest the loop wakes again: for a sprite cell about to end, never a busy wait.
  SOONEST_MS = 8;
// What goes on in the yard between games, looked at every frame: each knows when it is due. The
// remarks on the weather and the hour rest while friends view the blossom.
const YARD_LIFE = [
  now => viewing() || idleChatter(now),
  giftTick,
  thanksTick,
  soloFishing,
  snowmanTick,
  viewingTick,
  petalTick,
  treeMomentTick,
  leafPileTick,
];
let last = 0,
  // The weather canvas moves at the yard's pace, not on a wake only for a sprite cell: when it last
  // moved, and when it moves next.
  sceneryLast = 0,
  sceneryDue = 0;
function pace(now) {
  if (game || aiming) return BUSY_MS;
  // A friend turning to look, or one whose lean is still moving (motion.js), moves too; one held
  // leaning toward the pointer does not.
  for (const v of views.values())
    if (v.target || v.drag || now < v.until || v.canvas?._turning || v.leaning) return BUSY_MS;
  if (scenery.lively()) return BUSY_MS;
  // Weather sets the pace only where it falls (not in a room without windows, nor with reduced motion).
  if (scenery.busy()) return scene.weather === 'snow' ? SNOW_MS : RAIN_MS;
  return CALM_MS;
}
// The yard's pace, or sooner when a walking friend's cell ends first (motion.js cellEnds), so a cell
// does not show for a frame too long, a limp. There is at most one early wake between two paced
// frames (`early`, this wake was one), however the steps fall: it is aimed at the walker due first,
// and every other walker whose cell ends within 25 ms takes its next one then (motion.js EARLY_MS).
// A cell ending within SOONEST_MS of the paced frame waits for it.
function interval(now, early) {
  const due = sceneryDue - now;
  let next = due;
  if (!early)
    for (const v of views.values()) {
      const left = v.cellEnds - now;
      if (left < Math.min(next, due - SOONEST_MS)) next = left;
    }
  return Math.max(SOONEST_MS, next);
}
function animate(now) {
  if (document.hidden || !shown) {
    // Nothing is drawn, but a gift that is due still comes, to a friend out on the desktop.
    awayGiftTick(now);
    return UNSEEN_MS;
  }
  const dt = Math.min(120, now - last);
  last = now;
  judge(now);
  moveFriends(now, dt);
  // Time together counts in games too; the rest of yard life waits for a game to end.
  bondTick(now);
  if (game) playGame(now, dt);
  else for (const tick of YARD_LIFE) tick(now);
  // A timer may fire a moment before the time it was set for.
  const early = now < sceneryDue - 1;
  if (!early) {
    scenery.frame(now, Math.min(120, now - sceneryLast));
    sceneryLast = now;
    sceneryDue = now + pace(now);
  } else sceneryDue = Math.min(sceneryDue, sceneryLast + pace(now));
  // Panel pictures move only while their panel is visible.
  if (!$('empty-yard').hidden && !$('welcome').hidden) drawWelcome(now);
  if (!$('side-panel').hidden) {
    if (!$('panel-pet').hidden) drawPortrait(now);
    if (!$('panel-invite').hidden) drawPreviews(now);
  }
  return interval(now, early);
}
try {
  if (!booted) setData(await call('bootstrap'));
  follow(data.language);
  const saved = recallRun('panel');
  // A first start opens on the yard alone: its card shows the starter pets.
  openPanel(PANELS.includes(saved) ? saved : null);
  render();
  setupBond();
  refreshChat();
  announceInstalledUpdate();
  // The window waited hidden, so it never showed white while the page loaded: the yard is drawn.
  showWindow();
  last = sceneryLast = performance.now();
  every(BUSY_MS, animate);
  // Growth during closed time is recorded once the yard is drawn, so the first friend does not wait
  // for a save: trees that grew are saved and come back as a change, like any other.
  await call('growTrees').catch(error => showError(error, 'error.start'));
} catch (e) {
  showError(e, 'error.start');
  showWindow();
}
// The backend shows the window only the first time, and never one a start at login keeps hidden.
// It answers whether the yard can be seen now: its word may have come before the page could hear it.
async function showWindow() {
  const asked = windowEvents;
  const visible = await call('windowReady').catch(() => null);
  if (typeof visible === 'boolean' && windowEvents === asked && visible !== shown) seenAs(visible);
}
