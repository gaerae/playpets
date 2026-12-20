// Frequent yard actions have their own surface; the pointer menu delegates to the same handlers.

import { prepareCompanionAction } from './companion-actions.js';
import { isCompact } from './dom.js';
import { t } from './i18n.js';
import { clamp } from './math.js';
import { dropdown, menuNavigation } from './menu.js';
import { canvas, drawStill } from './sprites.js';
import { $, aiming, call, data, game, guard, name, recall, remember, selected, toast, views } from './state.js';
import { balanceTiles } from './tile-rows.js';

let surfaces = [];
let showControls = null;
let showPlay = null;
let showFriendMenu = null;
let showDecorMenu = null;
let showGrowingMenu = null;
// A thing's bar sits this far from the thing (room for its notch), and its notch keeps this far from
// the bar's ends.
const BAR_GAP = 12,
  BAR_NOTCH = 18;
const TAKES_AWAY = ['put-away', 'pull-plant', 'remove-tree'];
const yardFocus = button => (isCompact() ? $('yard') : button);

// The panels that open over the yard, by what each is for, so a panel added here is known to every
// module that has to keep clear of it.
/** The panels the dock opens over the yard. */
export const DOCK_PANELS = ['play-panel', 'yard-controls-panel', 'scene-menu'];
/** Everything a person works in over the yard: the side panel (Settings, a chat) and the dock's. */
export const OVER_YARD = ['side-panel', ...DOCK_PANELS];
// The dock's menus closeControls puts away, each with the button it opened from (the scene menu
// has closeScene).
const MENU_OPENERS = {
  'yard-controls-panel': 'yard-controls-toggle',
  'play-panel': 'play-button',
  'yard-context-menu': 'yard-controls-toggle',
};
/** The dock's menus closeControls puts away. */
export const CONTROL_MENUS = Object.keys(MENU_OPENERS);
/** Calls `fn` each time one of the panels `ids` opens or shuts. */
export function onPanelToggle(ids, fn) {
  if (!globalThis.MutationObserver) return;
  const observer = new MutationObserver(fn);
  for (const id of ids) if ($(id)) observer.observe($(id), { attributes: true, attributeFilter: ['hidden'] });
}

// Each panel opens in its one place above the dock, however it was reached (the dock, the right-click
// menu, a shortcut), so a person always finds it where it was last time.
/** Opens the panel in its corner above the dock. */
export function openControls() {
  showControls?.();
}
export function openPlay() {
  showPlay?.();
}
/** A friend's own right-click menu at a point in the window: talk, play, dig, the desktop, or its settings. */
export function openFriendMenu(id, point) {
  showFriendMenu?.(id, point);
}
/** Opens a gift's own menu (out to the desktop, its own view such as decorating, put away) at `point`. */
export function openDecorMenu(id, point) {
  showDecorMenu?.(id, point);
}
/** Opens a flower's own menu (out to the desktop, pull up) at `point`. */
export function openPlantMenu(id, point) {
  showGrowingMenu?.('plant', id, point);
}
/** Opens a planted tree's own menu (out to the desktop, remove) at `point`. */
export function openTreeMenu(id, point) {
  showGrowingMenu?.('tree', id, point);
}
/** The first time anything goes out on the desktop, how to talk to it and move it there. */
export function desktopTip() {
  if (recall('desktop-tip') === '1') return;
  remember('desktop-tip', '1');
  // Said once, so not under the panel the switch sits in.
  closeControls(false);
  toast(t('toast.desktop_tip'), {
    pictures: [
      { icon: 'tap-name', text: t('toast.desktop_chat') },
      { icon: 'drag', text: t('toast.desktop_move') },
      { icon: 'right-click', text: t('toast.desktop_off') },
    ],
  });
}
// One friend, gift, flower or planted tree, out to the desktop or back in (desktop/items.rs).
const sendOut = guard(async (id, on) => {
  await call('setOnDesktop', id, on);
  if (on) desktopTip();
});
export function closeUpdateDetails(focus = false) {
  const panel = $('update-dialog');
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  for (const id of ['update-pill', 'update-compact']) $(id)?.setAttribute('aria-expanded', 'false');
  const trigger = $(isCompact() ? 'update-compact' : 'update-pill');
  const target = trigger && !trigger.hidden ? trigger : $('yard');
  if (focus) target?.focus();
  return target;
}
export function closeControls(focus = true) {
  let target = null;
  for (const [id, button] of Object.entries(MENU_OPENERS)) {
    const panel = $(id);
    if (!panel || panel.hidden) continue;
    const surface = surfaces.find(item => item.panel === panel);
    if (surface) target = surface.box.close();
    else {
      panel.hidden = true;
      $(button)?.setAttribute('aria-expanded', 'false');
      target = yardFocus($(button));
    }
  }
  target = closeUpdateDetails() || target;
  if (focus && target) target.focus();
}
export function closeScene() {
  if (!$('scene-menu')) return;
  $('scene-menu').hidden = true;
  $('scene-button').setAttribute('aria-expanded', 'false');
}

/** A size's five words, Tiny to Huge, as a friend's size is named (yard/resize.js). */
export const SIZE_WORDS = ['size.xs', 'size.s', 'size.m', 'size.l', 'size.xl'];

export function setupControls({
  beforeOpen = () => {},
  openChat = () => {},
  canDigAt = () => false,
  digAt = () => {},
  digWith = () => {},
  friendSettings = () => {},
  putAway = () => {},
  pullPlant = () => {},
  removeTree = () => {},
  decorate = () => {},
  decorateWord = () => null,
  bloomChoice = () => null,
  setSingleBloom = async () => true,
  sizeIndex = () => null,
  resizeThing = async () => true,
  closeness = () => 0,
  thingMenuOpened = () => {},
} = {}) {
  surfaces = [];
  const closeOthers = (except, keepChat = false) => {
    beforeOpen();
    for (const surface of surfaces) if (surface.panel !== except) surface.box.close();
    closeUpdateDetails();
    closeScene();
    const side = $('side-panel');
    if (side && !side.hidden && !keepChat) $('close-panel').click();
  };
  const wire = (buttonId, panelId, toggleOnClick = true) => {
    const button = $(buttonId),
      panel = $(panelId);
    if (!button || !panel) return null;
    const box = dropdown(
      button,
      panel,
      () => {
        closeOthers(panel);
        panel.scrollTop = 0;
        for (const body of panel.querySelectorAll('.dock-panel-body')) body.scrollTop = 0;
        if (panelId === 'play-panel') renderPlay();

        // The game going on if there is one, else the first action in the page, not the head's Close.
        const visible = [...(panel.querySelector('.dock-panel-body') || panel).querySelectorAll('button')].find(
          action => !action.disabled && !action.hidden && action.getClientRects?.().length,
        );
        (
          panel.querySelector('.playing') ||
          visible ||
          panel.querySelector('.panel-tab') ||
          panel.querySelector('button:not(:disabled)')
        )?.focus();
      },
      () => yardFocus(button),
      { toggleOnClick, dismissOnTrigger: buttonId === 'yard' },
    );
    surfaces.push({ panel, box });
    return box;
  };
  const menu = wire('yard-controls-toggle', 'yard-controls-panel');
  const play = wire('play-button', 'play-panel', false);
  const renderPlay = () => {
    const pet = data.pets.find(p => p.id === selected) || data.pets[0];
    const asset = pet && views.get(pet.id)?.asset;
    for (const action of ['dig', 'plant', 'cast', 'wait', 'reel', 'discover']) prepareCompanionAction(asset, action);
    // The board is Play for all of it (the album, the picnic and the games are not one friend's);
    // the friend who digs, fishes and plants is the picture and the small name beside it.
    const who = $('play-who');
    if (who) {
      who.hidden = !pet;
      who.textContent = pet ? name(pet) : '';
    }
    const portrait = $('play-portrait');
    if (portrait) {
      portrait.hidden = !asset;
      if (asset) {
        const still = canvas();
        portrait.replaceChildren(still);
        drawStill(still, asset);
      }
    }
    $('play-empty').hidden = !!pet;
    $('play-sections').hidden = !pet;
    // Dig and Plant a tree also need soil; syncDiscovery (discovery.js) keeps those.
    for (const id of ['plant-tool', 'feed']) $(id).disabled = !pet || !!game;
    balancePlay();
  };
  // A small window's tiles are shared evenly over their rows (compact.css), from the names' widths now.
  const balancePlay = () => {
    const groups = [...$('play-panel').querySelectorAll('.play-actions')];
    if (isCompact()) balanceTiles(groups);
    else for (const group of groups) group.style.removeProperty('--tile-cols');
  };
  let balancing = 0;
  globalThis.window?.addEventListener('resize', () => {
    if ($('play-panel')?.hidden !== false || balancing) return;
    balancing = requestAnimationFrame(() => {
      balancing = 0;
      balancePlay();
    });
  });
  showControls = () => menu?.open();
  showPlay = () => play?.open();
  $('play-button')?.addEventListener('click', () => {
    if (!$('play-panel').hidden) closeControls();
    else openPlay();
  });
  $('close-controls')?.addEventListener('click', () => closeControls());
  $('close-play')?.addEventListener('click', () => closeControls());
  const context = $('yard-context-menu'),
    yard = $('yard');
  if (context && yard) {
    // One menu, three sets of items: the scenery's (where to go), a friend's and a gift's (what to do with it).
    let point = { x: 8, y: 8 },
      friend = null;
    const items = menuNavigation(context);
    const row = action =>
      [...context.querySelectorAll('[data-context-action]')].find(item => item.dataset.contextAction === action);
    const digHere = () => row('dig-here');
    const showYard = () => show('yard');
    // What a gift's, a flower's or a planted tree's menu is about, in the garden's own list.
    const ownList = forWhat =>
      ({ decor: data.garden?.decor, plant: data.garden?.plants, tree: data.garden?.trees })[forWhat];
    const show = (forWhat, id = null) => {
      friend = id;
      // The first one teaches the menu for good (hint.js 'hint.menu').
      if (forWhat !== 'yard') thingMenuOpened();
      for (const item of context.querySelectorAll('[data-context-for]'))
        item.hidden = !item.dataset.contextFor.split(' ').includes(forWhat);
      const pet = id && data.pets.find(p => p.id === id);
      // A thing's menu is a bar over it with its name on a plate; the scenery's stays a list at the
      // pointer, and so does every menu in a small window, where a row would not fit.
      const bar = forWhat !== 'yard' && !isCompact() && !!point.from;
      context.classList.toggle('thing-bar', bar);
      context.setAttribute('aria-orientation', bar ? 'horizontal' : 'vertical');
      const plate = [...context.children].find(child => child.classList?.contains('thing-plate'));
      const title = pet ? name(pet) : [point.from].flat()[0]?.dataset?.name || '';
      if (plate) plate.hidden = !bar || !title;
      if (plate && bar && title) {
        plate.querySelector('.thing-name').textContent = title;
        context.setAttribute('aria-label', title);
        const hearts = plate.querySelector('.thing-hearts'),
          level = pet ? closeness(id) : 0;
        hearts.hidden = !level;
        if (level) {
          hearts.dataset.level = String(level);
          hearts.setAttribute('aria-label', t(`bond.level_${level}`));
        }
      } else context.setAttribute('aria-label', t('controls.yard'));
      // On the bar the plate names the friend, so its choices say only what they do; the list says
      // whom each is with.
      if (pet) {
        const label = action => context.querySelector(`[data-context-action="${action}"] .context-label`),
          who = { name: name(pet) };
        label('talk').textContent = bar ? t('friend.talk_short') : t('friend.talk', who);
        label('play-friend').textContent = bar ? t('controls.play') : t('controls.play_with', who);
        const dig = label('dig-friend');
        if (dig) dig.textContent = bar ? t('discovery.dig_ask') : t('discovery.dig_with', who);
        const edit = label('settings-friend');
        if (edit) edit.textContent = t(bar ? 'friend.edit_short' : 'friend.edit');
      }
      const out = forWhat === 'friend' ? pet : ownList(forWhat)?.find(d => d.id === id);
      const check = [...context.querySelectorAll('[data-context-for]')].find(
        item => item.dataset.contextAction === `desktop-${forWhat}`,
      );
      check?.setAttribute('aria-checked', String(!!out?.onDesktop));
      // Not out yet: the desktop window it would land on gets ready while the menu is open, so
      // Show on desktop shows it at once (overlay.rs warm). Without it, it only shows a moment later.
      if (out && !out.onDesktop) call('warmDesktop', id).catch(() => {});
      // A gift with a view of its own (the snowman's tray, the tree's decorating) opens it here, the
      // row named for what it does there.
      if (forWhat === 'decor') {
        const word = decorateWord(id),
          row = context.querySelector('[data-context-action="decorate-decor"] .context-label');
        for (const item of context.querySelectorAll('[data-context-for]'))
          if (item.dataset.contextAction === 'decorate-decor') item.hidden = !word;
        if (word && row) row.textContent = t(word);
      }
      // A flower in bloom with a planted patch blooms as one flower or as that patch, each shown.
      if (forWhat === 'plant') showBloomChoice(id);
      showSize(forWhat, id);
      // Its choices come in one after another (shell.css).
      let order = 0;
      for (const item of context.querySelectorAll('[data-context-for]'))
        if (!item.hidden) item.style.setProperty('--order', String(order++));
    };
    // The Size row (yard/resize.js): the word for the size it is, and no step past Tiny or Huge.
    let sizeFor = null;
    // A choice that takes its thing out of the yard (closing the menu gives the focus elsewhere).
    let taking = false;
    const showSize = (forWhat, id, at = sizeIndex(forWhat, id)) => {
      const size = row('size');
      if (!size) return;
      sizeFor = forWhat;
      if (at === null) return void (size.hidden = true);
      size.querySelector('.context-size-word').textContent = t(SIZE_WORDS[at]);
      size.dataset.index = String(at);
      for (const button of size.querySelectorAll('[data-size-step]')) {
        const to = at + Number(button.dataset.sizeStep);
        button.disabled = to < 0 || to >= SIZE_WORDS.length;
      }
    };
    const showBloomChoice = id => {
      const choice = bloomChoice(id);
      for (const [action, single] of [
        ['one-bloom', true],
        ['patch', false],
      ]) {
        const item = row(action);
        if (!item) continue;
        item.hidden = !choice;
        if (!choice) continue;
        item.setAttribute('aria-checked', String(choice.single === single));
        const picture = item.querySelector('.context-picture'),
          drawn = single ? choice.one : choice.patch;
        if (picture.dataset.drawn !== drawn) {
          picture.dataset.drawn = drawn;
          picture.innerHTML = drawn;
        }
      }
    };
    const place = () => {
      if (context.hidden) return;
      context.style.removeProperty('max-height');
      const { width, height } = context.getBoundingClientRect();
      if (context.classList.contains('thing-bar')) return placeBar(width, height);
      context.style.left = `${clamp(point.x, 8, innerWidth - width - 8)}px`;
      const top = clamp(point.y, 8, innerHeight - height - 8);
      context.style.top = `${top}px`;
      context.style.setProperty('max-height', `${innerHeight - top - 8}px`);
    };
    // Over the thing and its name tag, centred, with room for the notch; below them near the top,
    // slid in at the sides with the notch still pointing at the thing.
    const placeBar = (width, height) => {
      const plate = [...context.children].find(child => child.classList?.contains('thing-plate')),
        tall = plate && !plate.hidden ? plate.getBoundingClientRect().height : 0;
      const boxes = [point.from].flat().map(node => node.getBoundingClientRect());
      // What it must also not cover (a friend's line over its head), above and below only: the notch
      // points at the thing. A line not showing measures nothing.
      const clear = [point.clear ?? []]
        .flat()
        .map(node => node?.getBoundingClientRect())
        .filter(b => b?.width > 0 && b.height > 0);
      const around = {
        left: Math.min(...boxes.map(b => b.left)),
        right: Math.max(...boxes.map(b => b.right)),
        top: Math.min(...[...boxes, ...clear].map(b => b.top)),
        bottom: Math.max(...[...boxes, ...clear].map(b => b.bottom)),
      };
      const centre = (around.left + around.right) / 2,
        left = clamp(centre - width / 2, 8, innerWidth - width - 8);
      // The plate rides on the side away from the thing.
      let top = around.top - height - BAR_GAP;
      context.dataset.side = 'above';
      if (top - tall < 8) {
        top = Math.min(around.bottom + BAR_GAP, innerHeight - height - tall - 8);
        context.dataset.side = 'below';
      }
      context.style.left = `${Math.round(left)}px`;
      context.style.top = `${Math.round(top)}px`;
      const notch = clamp(centre - left, BAR_NOTCH, width - BAR_NOTCH);
      context.style.setProperty('--notch', `${Math.round(notch)}px`);
    };
    const box = dropdown(
      yard,
      context,
      () => {
        // Only a choice leaves the chat: each destination closes it, and Esc comes back to it.
        closeOthers(context, true);
        const pin = context.querySelector('[data-context-action="pin"]');
        pin?.setAttribute('aria-checked', $('always-on-top')?.getAttribute('aria-pressed') || 'false');
        context.scrollTop = 0;
        place();
        items()[0]?.focus();
      },
      () => {
        $('compact-launcher')?.setAttribute('aria-expanded', 'false');
        // A thing's menu goes back to the thing, and to the yard it stood in when the choice took
        // it away; the scenery's goes back to the dock.
        const from = [point.from].flat()[0],
          gone = taking;
        taking = false;
        if (from) return gone || !from.isConnected ? $('yard') : from;
        return yardFocus($('yard-controls-toggle'));
      },
      { toggleOnClick: false },
    );
    surfaces.push({ panel: context, box });
    yard.addEventListener('contextmenu', event => {
      if (
        event.defaultPrevented ||
        event.target.closest(
          'button,input,textarea,select,a,label,[contenteditable="true"],.yard-pet,.pet-tag,.plant,.decor,.planted-tree',
        )
      )
        return;
      event.preventDefault();
      point = { x: event.clientX, y: event.clientY };
      showYard();
      // Bare ground offers digging right there, without a trip through Play.
      const dig = digHere();
      if (dig) dig.hidden = !canDigAt(point.x, point.y);
      box.open();
    });
    // Small windows hide the dock; one corner button opens the same menu the scenery's right-click does.
    const launcher = $('compact-launcher');
    // A press outside the menu closes it before the click arrives, so the press remembers it was open.
    let wasOpen = false;
    launcher?.addEventListener('pointerdown', () => {
      wasOpen = !context.hidden;
    });
    launcher?.addEventListener('click', () => {
      if (wasOpen || !context.hidden) {
        wasOpen = false;
        if (!context.hidden) closeControls();
        return;
      }
      const r = launcher.getBoundingClientRect();
      point = { x: r.right, y: r.top - 8 };
      showYard();
      const dig = digHere();
      if (dig) dig.hidden = true;
      box.open();
      launcher.setAttribute('aria-expanded', 'true');
    });
    showFriendMenu = (id, at) => {
      point = at;
      show('friend', id);
      box.open();
    };
    showDecorMenu = (id, at) => {
      point = at;
      show('decor', id);
      box.open();
    };
    showGrowingMenu = (forWhat, id, at) => {
      point = at;
      show(forWhat, id);
      box.open();
    };
    context.addEventListener('click', event => {
      const action = event.target.closest('[data-context-action]')?.dataset.contextAction;
      if (!action) return;
      // A size step: the menu stays for the next, and follows the thing's new size. Not saved, the
      // word goes back to what it still is.
      if (action === 'size') {
        const step = event.target.closest('[data-size-step]');
        if (!step || step.disabled) return;
        const id = friend,
          forWhat = sizeFor,
          to = Number(row('size').dataset.index) + Number(step.dataset.sizeStep);
        showSize(forWhat, id, to);
        if (step.disabled) row('size').querySelector('[data-size-step]:not(:disabled)')?.focus();
        resizeThing(forWhat, id, to).then(saved => {
          if (saved === false && friend === id && !context.hidden) showSize(forWhat, id);
          requestAnimationFrame(place);
        });
        return;
      }
      // One bloom or the patch: the menu stays to compare the two, and follows the flower's new size.
      if (action === 'one-bloom' || action === 'patch') {
        const id = friend,
          single = action === 'one-bloom';
        row('one-bloom').setAttribute('aria-checked', String(single));
        row('patch').setAttribute('aria-checked', String(!single));
        // Not saved, the tick goes back to what the flower still is.
        setSingleBloom(id, single).then(saved => {
          if (saved === false && friend === id && !context.hidden) showBloomChoice(id);
          requestAnimationFrame(place);
        });
        return;
      }
      taking = TAKES_AWAY.includes(action);
      closeControls();
      if (action === 'scene') {
        $('scene-button').click();
      } else if (action === 'play') openPlay();
      else if (action === 'pin') $('always-on-top').click();
      else if (action === 'fit') $('window-fit').click();
      else if (action === 'menu') showControls?.();
      else if (action === 'dig-here') digAt(point.x, point.y);
      else if (action === 'talk') openChat(friend);
      else if (action === 'play-friend') openPlay();
      else if (action === 'dig-friend') digWith(friend);
      else if (action === 'settings-friend') friendSettings(friend);
      else if (action === 'desktop-friend') sendOut(friend, !data.pets.find(p => p.id === friend)?.onDesktop);
      else if (['desktop-decor', 'desktop-plant', 'desktop-tree'].includes(action)) {
        const thing = ownList(action.slice('desktop-'.length))?.find(d => d.id === friend);
        sendOut(friend, !thing?.onDesktop);
      } else if (action === 'pull-plant') pullPlant(friend);
      else if (action === 'remove-tree') removeTree(friend);
      else if (action === 'decorate-decor') decorate(friend);
      else if (action === 'put-away') putAway(friend);
    });
    globalThis.window?.addEventListener('resize', place);
  }
  $('scene-button')?.addEventListener('click', () => {
    beforeOpen();
    closeControls(false);
    const side = $('side-panel');
    if (side && !side.hidden) $('close-panel').click();
  });
  for (const id of ['yard-controls-panel', 'play-panel']) {
    const panel = $(id);
    if (!panel) continue;
    // Inline games must not move the next target before its click arrives.
    panel.addEventListener('pointerdown', event => event.stopPropagation());
    panel.addEventListener('click', event => {
      const action = event.target.closest('button');
      if (!action) return;
      if (event.detail === 0 && aiming && ['feed', 'plant-tool'].includes(action.id)) return;
      if (action.hasAttribute('data-panel')) {
        // The destination already closed its opener before showing its task details; a chat
        // keeps the focus in its own box.
        if (action.dataset.panel !== 'pet') $('close-panel').focus();
      } else if (
        ['feed', 'chatter', 'plant-tool', 'fish-tool', 'bug-tool', 'album-button', 'dig-tool', 'tree-tool'].includes(
          action.id,
        ) ||
        action.hasAttribute('data-game')
      )
        closeControls();
    });
  }
}
