// How a group of Play tiles fills its rows in a small window: as many side by side as their names
// leave room for, then spread evenly over the rows the group needs, so a fourth game never stands
// alone under three.

/** Columns for `count` tiles where `fit` fit side by side: the fewest rows, shared evenly, and never
 * one tile alone under fuller rows (a row more of room is taken instead, cutting a long name). */
export function tileColumns(count, fit) {
  if (count <= 1) return 1;
  for (let most = Math.max(1, Math.min(count, fit)); ; most++) {
    const rows = Math.ceil(count / most),
      cols = Math.ceil(count / rows);
    if (rows === 1 || count - (rows - 1) * cols > 1 || most >= count) return cols;
  }
}

/** Sets each shown group's `--tile-cols` (compact.css) from its widest tile, measured at its own
 * width. Called when Play opens and when the window's size changes while it is open. */
export function balanceTiles(groups) {
  for (const group of groups) {
    const tiles = [...group.querySelectorAll('.play-action')].filter(tile => !tile.hidden);
    if (group.hidden || !tiles.length) continue;
    group.classList.add('measuring');
    const widest = Math.max(...tiles.map(tile => tile.offsetWidth));
    group.classList.remove('measuring');
    const style = getComputedStyle(group),
      gap = parseFloat(style.columnGap) || 0,
      room = group.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    const cols = tileColumns(tiles.length, Math.floor((room + gap) / (widest + gap)));
    group.style.setProperty('--tile-cols', String(cols));
  }
}
