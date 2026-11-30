// Ornaments on the Christmas tree (docs/design/2026-11-09-a-winter-to-share.md, "Decorating the
// tree"): found flowers, trees, gifts and small finds hang on the tree's twelve hooks, as many in
// a day as are free, and stay all winter; the first hang of the next Christmas (from November 15, when the lights start)
// takes them down, so each Christmas starts a fresh tree. The backend keeps them and the rule
// (src-tauri/src/pets/garden.rs hang_ornament); this module says what hangs this Christmas and what
// still could, and draws it.
// Hook i is about the same place on the small and the grand drawing (catalog.json xmas_tree hooks
// and night.hooks), so the same ornaments show on both. A hook is a ball's centre and width. Every
// hook on the grand tree and five on the small one sit on a bauble painted on the drawing (its
// `baubles`), and the hung ball covers it at about its size, so an ornament reads as that bauble in
// a new tint rather than a sticker beside it; the small tree's other hooks are gaps between them.
//
// A bauble is tinted by its book and holds the find's drawing, as in the view that hangs them: the
// tree stands as tall as a tree, so in a full-width yard a bauble is 9 to 14 px on the small tree.
// One under 9 px (a small window) shows its tint alone (worn.css "Ornaments"). Each tree's layer is
// rebuilt only when what hangs on it changed, or a drawing in it has come in, not at every drawing
// of the gifts. A tree out on the desktop wears them too (overlay/wear.js, which loads the drawings
// first), so this module keeps to the catalogue and the drawings: no yard.

import { span } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { percent } from '../core/math.js';
import { artSize, artSvg } from './art.js';
import { FLOWERS, GIFTS, TREASURES, TREES, flowerKind, giftKind, treasureKind, treeKind } from './catalog.js';
import { flowerSvg, giftSvg } from './creatures.js';

/** The books an ornament comes from, in the order they are offered (album.js BOOKS ids). */
export const ORNAMENT_BOOKS = ['flower', 'tree', 'gift', 'treasure'];

const matureArt = tree => tree.stages.find(stage => stage.name === 'mature').art;
// Each book: its kinds in catalogue order, the ids found, one kind by id, and how it looks.
const BOOKS = {
  flower: {
    kinds: FLOWERS,
    found: d => Object.keys(d.album?.flowers || {}),
    kind: flowerKind,
    path: k => k.art,
    art: k => flowerSvg(k.id),
    name: k => `garden.kind_${k.id}`,
    tab: 'catch.tab_flowers',
  },
  tree: {
    kinds: TREES,
    found: d => Object.keys(d.album?.trees || {}),
    kind: treeKind,
    path: k => k.seasonArt?.autumn || matureArt(k),
    art: k => artSvg(k.seasonArt?.autumn || matureArt(k)),
    name: k => `tree.${k.id}`,
    tab: 'album.trees',
  },
  gift: {
    kinds: GIFTS,
    found: d => d.garden?.received || [],
    kind: giftKind,
    path: k => k.art,
    art: k => giftSvg(k),
    name: k => `decor.kind_${k.id}`,
    tab: 'catch.tab_gifts',
  },
  treasure: {
    kinds: TREASURES,
    found: d => Object.keys(d.album?.treasures || {}),
    kind: treasureKind,
    path: k => k.art,
    art: k => artSvg(k.art),
    name: k => `treasure.${k.id}`,
    tab: 'album.treasures',
  },
};
// A saved book is looked up only among the four, so one such as "constructor" finds nothing.
const bookOf = book => (Object.hasOwn(BOOKS, book) ? BOOKS[book] : null);
const known = o => !!bookOf(o.book)?.kind(o.id);

// The drawing an ornament holds.
const pathOf = o => bookOf(o.book)?.path(bookOf(o.book).kind(o.id));
/** The drawings of what hangs on the tree at `date`, for a window to load before it draws them (the
 * yard has every drawing from the start). */
export const ornamentArts = (garden, date) => treeOrnaments(garden, date).filter(known).map(pathOf);

/** A book's name as the album calls it ("Flowers", "Keepsakes"); empty for one not of the four. */
export const bookName = book => (bookOf(book) ? t(bookOf(book).tab) : '');

/** The Christmas whose ornaments `date` shows: its year from November 15, when the lights start, else
 * the year before. */
export function ornamentSeason(date) {
  const month = date.getMonth();
  return month === 11 || (month === 10 && date.getDate() >= 15) ? date.getFullYear() : date.getFullYear() - 1;
}
/** What hangs on the tree at `date`: the garden's ornaments while they are this Christmas's. */
export function treeOrnaments(garden, date) {
  return garden?.ornamentYear === ornamentSeason(date) ? garden.ornaments || [] : [];
}
/** The hooks (0 to `hooks` - 1) nothing hangs on at `date`, in order. */
export function freeHooks(garden, date, hooks) {
  const taken = new Set(treeOrnaments(garden, date).map(o => o.hook));
  return Array.from({ length: hooks }, (_, i) => i).filter(i => !taken.has(i));
}
/** What could hang at `date`: every find of the four books the catalogue still has, in book and
 * catalogue order, but the tree itself and what already hangs this Christmas. */
export function hangable(d, date) {
  const hanging = new Set(treeOrnaments(d.garden, date).map(o => `${o.book}:${o.id}`));
  return ORNAMENT_BOOKS.flatMap(book => {
    const b = BOOKS[book],
      found = new Set(b.found(d));
    return b.kinds
      .filter(k => found.has(k.id) && k.id !== 'xmas_tree' && !hanging.has(`${book}:${k.id}`))
      .map(k => ({ book, id: k.id }));
  });
}
/** How an ornament looks: its drawing, its name and its book's name; null for one unknown. */
export function ornamentLook(book, id) {
  const b = bookOf(book),
    k = b?.kind(id);
  if (!k) return null;
  return { art: b.art(k), name: t(b.name(k)), book: t(b.tab) };
}
/** A bauble tinted by the ornament's book; with `art`, the item's drawing inside. A span is only
 * drawn (aria-hidden); another tag is the caller's to name. */
export function bauble(o, { tag = 'span', art = false } = {}) {
  const node = document.createElement(tag),
    ball = document.createElement('span');
  node.className = `bauble ${o.book}`;
  ball.className = 'bauble-ball';
  if (art) ball.innerHTML = ornamentLook(o.book, o.id)?.art || '';
  node.append(ball);
  if (tag === 'span') node.setAttribute('aria-hidden', 'true');
  return node;
}

// The `.ornaments` layer that is a child of `parent`, made the first time.
function layerIn(parent) {
  const found = Array.from(parent.children).find(c => c.classList?.contains('ornaments'));
  if (found) return found;
  const layer = span('ornaments');
  layer.setAttribute('aria-hidden', 'true');
  parent.append(layer);
  return layer;
}
// Hangs `hanging` on `hooks` in `layer`; what has no hook there or no kind is left out. The same
// list as last time changes nothing.
function hang(layer, hanging, hooks, season) {
  const shown = hanging.filter(o => Number.isInteger(o.hook) && hooks[o.hook] && known(o)),
    // A drawing's size is in the key: one that came in since (the desktop loads them) draws again in
    // its own box.
    key = `${season}|${shown.map(o => `${o.book}:${o.id}:${o.hook}:${artSize(pathOf(o))}`).join(',')}`;
  if (layer.dataset.key === key) return;
  layer.dataset.key = key;
  layer.replaceChildren(
    ...shown.map(o => {
      const node = bauble(o, { art: true }),
        [x, y, width] = hooks[o.hook];
      node.style.left = percent(x);
      node.style.top = percent(y);
      node.style.width = percent(width);
      return node;
    }),
  );
}

/** Brings a Christmas tree's baubles in line with what hangs on it in `garden`: on the small
 * drawing in `button` (the yard's tree, or one out on the desktop), and on the grand one once the
 * yard has made it, with the grand tree's tree-shaped handle beside them. The yard runs it after
 * every drawing of the gifts, after the Christmas night check. */
export function drawTreeOrnaments(button, garden, now = new Date()) {
  if (!button) return;
  const season = ornamentSeason(now),
    hanging = treeOrnaments(garden, now),
    gift = giftKind('xmas_tree');
  hang(layerIn(button), hanging, gift.hooks, season);
  const art = button.querySelector('.xmas-art'),
    night = button.querySelector('.xmas-night');
  if (!art || !night) return;
  hang(layerIn(art), hanging, gift.night.hooks, season);
  if (!night.querySelector('.xmas-hit')) night.append(span('xmas-hit'));
}
