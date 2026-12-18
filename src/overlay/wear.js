// What a gift out on the desktop wears, as the yard draws it: a snowman's dress over its drawing
// and the Christmas tree's ornaments on it, from the garden the overlay is sent, and the grand tree
// while the yard has its Christmas night. The yard's own modules draw all three (dress-layers.js,
// ornaments.js, grand-tree.js); this only keeps a desktop gift in step. A find out is drawn
// the same way (find-out.js).

import { t } from '../core/i18n.js';
import { reduced } from '../core/sprites.js';
import { loadArt } from '../yard/art.js';
import { giftKind } from '../yard/catalog.js';
import { dressLayers } from '../yard/dress-layers.js';
import { decorName, drawHeld, findOutKind, heldArt } from '../yard/find-out.js';
import { grandLayers, grandNameKey, nightLook, RISE_MS } from '../yard/grand-tree.js';
import { drawTreeOrnaments, ornamentArts } from '../yard/ornaments.js';

/** The drawings a gift of `kind` needs out on the desktop: its own, then what it can wear and its
 * night look. */
export function wearArt(kind) {
  const gift = giftKind(kind);
  if (!gift) return [];
  // A find out has no drawing of its own (find-out.js heldArt loads the find's).
  return [gift.art, ...(gift.dress || []).map(part => part.art), ...(gift.night ? [nightLook(kind).art] : [])].filter(
    Boolean,
  );
}

// The find the kind out `view` holds, drawn as the yard draws it (find-out.js drawHeld) once its
// drawing is in; its name says what it holds. A newer find asked for meanwhile wins.
async function showHeld(view, holds) {
  const key = holds.join();
  if (key === view.asked) return;
  view.asked = key;
  await loadArt(heldArt(view.kind, holds));
  if (view.asked !== key || !drawHeld(view, holds)) return;
  view.button.title = decorName(view.kind, holds);
  view.button.setAttribute('aria-label', view.button.title);
}

// A little tree stands grand while `grand` (the yard said so: christmas-night.js tells the backend,
// which tells this window). Out here when the night begins, it is grand at once; turning grand while out,
// it grows as in the yard, or crossfades with reduced motion.
function standGrand(view, grand) {
  const was = view.grand;
  view.grand = grand;
  if (was === grand || (was === undefined && !grand)) return;
  const button = view.button;
  if (grand) grandLayers(button, view.kind);
  clearTimeout(view.riseTimer);
  button.classList.remove('xmas-rise');
  button.classList.toggle('xmas-grand', grand);
  button.title = t(grand ? grandNameKey(view.kind) : `decor.kind_${view.kind}`);
  button.setAttribute('aria-label', button.title);
  if (grand && was === false && !reduced.matches) {
    button.classList.add('xmas-rise');
    view.riseTimer = setTimeout(() => button.classList.remove('xmas-rise'), RISE_MS);
  }
}

/** Brings what the desktop gift `view` ({ id, kind, button }) wears in line with `garden`, as of
 * `now`: what a snowman wears, drawn again only when that changed, and what hangs on the tree and
 * whether it stands grand (`night`: the kinds the yard shows in their night look). For the tree, it
 * resolves once the drawings of what hangs on it are in and drawn inside their baubles. */
export function wear(view, garden, now = new Date(), night = []) {
  if (findOutKind(view.kind)) showHeld(view, garden?.decor?.find(d => d.id === view.id)?.holds || []);
  if (giftKind(view.kind)?.dress) {
    const dress = garden?.decor?.find(d => d.id === view.id)?.dress || [];
    if (dress.join() !== view.worn) {
      view.worn = dress.join();
      if (!view.dressLayer) {
        view.dressLayer = document.createElement('span');
        view.dressLayer.className = 'dress-layers';
        view.button.append(view.dressLayer);
      }
      view.dressLayer.innerHTML = dressLayers(view.kind, dress);
    }
  }
  if (giftKind(view.kind)?.night) standGrand(view, night.includes(view.kind));
  if (view.kind !== 'xmas_tree') return;
  drawTreeOrnaments(view.button, garden, now);
  // Drawn at once as tinted baubles, then again with the finds inside once their drawings are in
  // (ornaments.js keys a tree's layer by its drawings' sizes, so a drawing already in changes nothing).
  // Only the latest call draws again: an older load must not hang back what was taken off meanwhile.
  const turn = (view.wearTurn = (view.wearTurn || 0) + 1);
  return loadArt(ornamentArts(garden, now)).then(() => {
    if (view.wearTurn === turn) drawTreeOrnaments(view.button, garden, now);
  });
}
