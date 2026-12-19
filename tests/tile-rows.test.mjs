import assert from 'node:assert/strict';
import { test } from 'node:test';
import { balanceTiles, tileColumns } from '../src/core/tile-rows.js';

// Four games in a small window were three and one, the fourth alone under a full row; the rows
// share the tiles evenly instead, as many a row as their names leave room for.
test('a group of tiles never leaves one alone under fuller rows', () => {
  assert.equal(tileColumns(4, 3), 2, 'four where three fit: two and two');
  assert.equal(tileColumns(4, 4), 4);
  assert.equal(tileColumns(4, 9), 4);
  assert.equal(tileColumns(5, 3), 3, 'three and two');
  assert.equal(tileColumns(5, 4), 3, 'three and two, not four and one');
  assert.equal(tileColumns(6, 4), 3, 'three and three');
  assert.equal(tileColumns(7, 3), 4, 'four and three, not three, three and one');
  // Where two fit and three tiles would leave one alone, all three share the row (a long name is cut).
  assert.equal(tileColumns(3, 2), 3);
  assert.equal(tileColumns(3, 3), 3);
  assert.equal(tileColumns(1, 0), 1);
  assert.equal(tileColumns(2, 1), 2);
  for (let count = 2; count <= 9; count++)
    for (let fit = 1; fit <= 9; fit++) {
      const cols = tileColumns(count, fit),
        rows = Math.ceil(count / cols),
        last = count - (rows - 1) * cols;
      assert.ok(rows === 1 || last > 1, `${count} tiles where ${fit} fit: ${cols} a row`);
    }
});

// The widest name decides how many fit: measured at its own width, then the group's columns are set.
test('balancing measures each name at its own width and sets the group its columns', () => {
  const style = { paddingLeft: '2px', paddingRight: '2px', columnGap: '2px' };
  globalThis.getComputedStyle = () => style;
  const classes = new Set(),
    widths = [60, 92, 70, 64];
  const tiles = widths.map(width => ({
    hidden: false,
    get offsetWidth() {
      return classes.has('measuring') ? width : 0;
    },
  }));
  const hidden = { hidden: true, offsetWidth: 500 };
  const props = new Map();
  const group = {
    hidden: false,
    clientWidth: 4 + 3 * 92 + 2 * 2 - 1,
    classList: { add: c => classes.add(c), remove: c => classes.delete(c) },
    querySelectorAll: () => [...tiles, hidden],
    style: { setProperty: (k, v) => props.set(k, v), removeProperty: k => props.delete(k) },
  };
  balanceTiles([group]);
  assert.equal(props.get('--tile-cols'), '2', 'three of 92px do not fit, so four are two and two');
  assert.ok(!classes.has('measuring'));
  group.clientWidth = 4 + 4 * 92 + 3 * 2;
  balanceTiles([group]);
  assert.equal(props.get('--tile-cols'), '4');
  delete globalThis.getComputedStyle;
});
