// Every day in the yard has a look of its own, made only of what the yard already draws and plays
// (src/yard/days.js): where the clouds stand, how hard the breeze blows and which birds call. A day
// begins with the morning, so it changes when the sky turns to morning and never while you watch.
import assert from 'node:assert/strict';
import test from 'node:test';

const { CLOUD_LAYOUTS, dayLook, yardDay } = await import('../src/yard/days.js');

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();

test('a yard day begins at five in the morning, as the morning does', () => {
  assert.equal(yardDay(at(19, 4, 59)), yardDay(at(18, 12)));
  assert.notEqual(yardDay(at(19, 5)), yardDay(at(19, 4, 59)));
  assert.equal(yardDay(at(19, 5)), yardDay(at(19, 23, 59)));
});

test('the same day always looks the same, and the next one stands its clouds elsewhere', () => {
  for (let d = 1; d < 60; d++) {
    const day = yardDay(at(1, 12)) + d;
    const { clouds, wind, birds } = dayLook(day);
    assert.deepEqual(
      [clouds, wind, birds(['a', 'b', 'c'])],
      [dayLook(day).clouds, dayLook(day).wind, dayLook(day).birds(['a', 'b', 'c'])],
    );
    assert.notEqual(dayLook(day).clouds, dayLook(day + 1).clouds, `day ${d}`);
    assert.ok(dayLook(day).clouds >= 0 && dayLook(day).clouds < CLOUD_LAYOUTS.length);
  }
});

test('most days have a light breeze, some are calm and some breezy, never three alike in a row', () => {
  const winds = Array.from({ length: 120 }, (_, d) => dayLook(20000 + d).wind),
    count = w => winds.filter(x => x === w).length;
  assert.ok(count('light') > count('calm') && count('light') > count('breezy'), JSON.stringify(winds));
  assert.ok(count('calm') >= 15 && count('breezy') >= 15);
  for (let i = 2; i < winds.length; i++)
    assert.ok(!(winds[i] !== 'light' && winds[i] === winds[i - 1] && winds[i] === winds[i - 2]), `day ${i}`);
});

test('a day keeps all but one of the birds that call in its scene, and the one left out changes', () => {
  const kinds = ['tit', 'trill', 'warble', 'dove'];
  const kept = Array.from({ length: 8 }, (_, d) => dayLook(20000 + d).birds(kinds));
  for (const birds of kept) assert.equal(birds.length, kinds.length - 1);
  assert.ok(new Set(kept.map(b => b.join())).size > 2);
  assert.deepEqual(dayLook(20000).birds(['tit']), ['tit'], 'a scene with one bird keeps it');
});

test('every cloud layout keeps both clouds in the sky band, apart and inside the window', () => {
  for (const { cumulus, small } of CLOUD_LAYOUTS) {
    for (const [x, y, w] of [cumulus, small]) {
      assert.ok(x >= 0 && x + w <= 1, `${x}+${w}`);
      assert.ok(y >= 0.08 && y <= 0.24, `${y}`);
    }
    const [cx, , cw] = cumulus,
      [sx, , sw] = small;
    assert.ok(sx > cx + cw + 0.04 || cx > sx + sw + 0.04, 'the two clouds stand apart');
  }
});

// Every sway in the yard follows the day's wind (garden.css, scenery.css, answer.css): on a still day
// the trees, the flowers and the grass in the corners all lean less, on a breezy one all more, only
// how far and never how fast. Each wind has keyframes of its own, as the compositor needs.
test("the day's wind marks the yard, and every sway leans by it", async () => {
  const { readFile } = await import('node:fs/promises');
  const { showDay, windMark } = await import('../src/yard/days.js');
  const day = yardDay(at(18, 12));
  showDay(at(18, 12), true);
  assert.equal(windMark(), `wind-${dayLook(day).wind}`);
  const sky = await readFile('src/yard/sky.js', 'utf8');
  assert.match(sky, /windMark\(\)/);
  assert.match(sky, /showDay\(/);
  const css = (
    await Promise.all(['garden.css', 'scenery.css', 'answer.css'].map(f => readFile(`src/styles/${f}`, 'utf8')))
  ).join('\n');
  const lean = name =>
    +css.match(new RegExp(`@keyframes ${name} \\{\\s*from \\{\\s*transform: skewX\\(-([\\d.]+)deg`))[1];
  for (const sway of ['breeze', 'breeze-flower']) {
    assert.ok(lean(`${sway}-calm`) < lean(sway) && lean(sway) < lean(`${sway}-breezy`), sway);
    for (const wind of ['calm', 'breezy'])
      assert.match(css, new RegExp(`\\.yard\\.wind-${wind}[^{]*\\{\\s*animation-name: ${sway}-${wind}[,;]`));
  }
  for (const wind of ['calm', 'breezy']) {
    assert.match(css, new RegExp(`\\.yard\\.wind-${wind} \\.living-tuft \\{\\s*animation-name: breeze-${wind};`));
    assert.match(css, new RegExp(`animation-name: breeze-${wind}, answer-rustle;`));
    assert.match(css, new RegExp(`animation-name: breeze-flower-${wind}, answer-bob;`));
  }
});

// Each day keeps its own birds and calls them as often as its wind lets (src/yard/sound.js).
test("the yard's birds are the day's, calling more on a still day and less on a breezy one", async () => {
  globalThis.playPets ??= {};
  const { birdKinds, callRate } = await import('../src/yard/sound.js');
  const day = n => new Date(2026, 6, n, 12).getTime(),
    wind = n => dayLook(yardDay(day(n))).wind;
  for (let n = 1; n <= 10; n++) {
    assert.deepEqual(birdKinds(10, day(n)), dayLook(yardDay(day(n))).birds(['tit', 'trill', 'warble', 'dove']));
    assert.equal(birdKinds(4, day(n)).length, 2, 'a quiet scene keeps two of its three');
    const rate = callRate('birds', 6, day(n));
    if (wind(n) === 'calm') assert.ok(rate > 6);
    if (wind(n) === 'breezy') assert.ok(rate < 6);
    assert.equal(callRate('crickets', 6, day(n)), 6, 'the wind does not hush the crickets');
  }
});

// The day turns at five on the wall clock, on the days the clocks change too (a child process in a
// zone with summer time, so the test does not depend on the machine's zone).
test('the yard day turns at five on the clock, on the days the clocks go forward or back', async () => {
  const { execFileSync } = await import('node:child_process');
  const script = `
    const { yardDay } = await import(${JSON.stringify(new URL('../src/yard/days.js', import.meta.url).href)});
    const at = (y, m, d, h, min = 0) => yardDay(new Date(y, m - 1, d, h, min).getTime());
    console.log(JSON.stringify([
      at(2027, 3, 14, 4, 59) === at(2027, 3, 13, 12), at(2027, 3, 14, 5, 30) === at(2027, 3, 13, 12) + 1,
      at(2027, 11, 7, 4, 30) === at(2027, 11, 6, 12), at(2027, 11, 7, 5) === at(2027, 11, 6, 12) + 1,
    ]));`;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    env: { ...process.env, TZ: 'America/New_York' },
  });
  assert.deepEqual(JSON.parse(out), [true, true, true, true]);
});

// The day's look changes only where nobody sees it change: when the yard is first painted, while it is
// not seen, or with a change of place, which repaints everything. Kept open, it waits for one of them,
// so no cloud jumps and no sway restarts in front of someone.
test("a new day's look waits until nobody watches or the place changes", async () => {
  const { shownDay, showDay } = await import('../src/yard/days.js');
  showDay(at(17, 12), true);
  assert.equal(shownDay(), yardDay(at(17, 12)));
  showDay(at(18, 6), false);
  assert.equal(shownDay(), yardDay(at(17, 12)), 'watched across the morning: still yesterday');
  showDay(at(18, 7), true);
  assert.equal(shownDay(), yardDay(at(18, 7)));
  assert.equal(
    (await import('../src/yard/days.js')).windMark(),
    `wind-${dayLook(yardDay(at(18, 7))).wind}`,
    'the mark is the shown day',
  );
  assert.match(await (await import('node:fs/promises')).readFile('src/yard/easel.js', 'utf8'), /shownLook\(\)/);
});
