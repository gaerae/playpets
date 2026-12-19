// The screenshot script reads the screen's size from system_profiler, not from the Finder (whose
// AppleScript prompt would sit in every picture).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as shots from '../scripts/shots-lib.mjs';
import { mainDisplay } from '../scripts/shots-lib.mjs';

const report = screens => JSON.stringify({ SPDisplaysDataType: [{ spdisplays_ndrvs: screens }] });

test('capture conversations use the active language even when every locale shares the same pet names', () => {
  for (const [lang, answer] of Object.entries({
    ko: 'KO reply',
    en: 'EN reply',
    ja: 'JA reply',
    'zh-hans': 'ZH reply',
  })) {
    const localized = { chat: [['question', `${lang} direct`]], talk: { Daisy: answer } };
    assert.equal(
      shots.captureReply(localized, [
        { role: 'system', content: 'You are named Daisy' },
        { role: 'user', content: 'group talk' },
      ]),
      answer,
    );
    assert.equal(shots.captureReply(localized, [{ role: 'user', content: 'question' }]), `${lang} direct`);
  }
  assert.equal(shots.captureReply({ chat: [], talk: {} }, []), '...');
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  assert.match(source, /captureReply\(script\[captureLanguage\], messages\)/);
  assert.doesNotMatch(source, /Object\.values\(script\)/);
});

test('the main display is read in points, whichever display is listed first', () => {
  const laptop = { _spdisplays_resolution: '1728 x 1117 @ 120.00Hz', _spdisplays_pixels: '3456 x 2234' };
  const external = { _spdisplays_resolution: '2560 x 1440 @ 60.00Hz' };
  assert.deepEqual(mainDisplay(report([laptop])), { width: 1728, height: 1117 });
  assert.deepEqual(mainDisplay(report([external, { ...laptop, spdisplays_main: 'spdisplays_yes' }])), {
    width: 1728,
    height: 1117,
  });
  assert.equal(mainDisplay('not json'), null);
  assert.equal(mainDisplay(report([])), null);
});

test('the screenshot script never asks the Finder over AppleScript', () => {
  assert.ok(!/osascript|tell application "Finder"/.test(readFileSync('scripts/shots.mjs', 'utf8')));
});

test('window capture selects only the child PID and exact requested outer bounds', () => {
  const rect = { x: 80, y: 170, width: 1180, height: 780 };
  const windows = [
    { id: 1, pid: 99, layer: 0, bounds: rect },
    { id: 2, pid: 42, layer: 0, bounds: { ...rect, width: 460 } },
    { id: 3, pid: 42, layer: 0, bounds: { ...rect, x: 80.5 } },
    { id: 4, pid: 42, layer: 3, bounds: { ...rect, width: 320 } },
  ];
  assert.equal(shots.captureWindow(windows, 42, rect).id, 3);
});

test('an always-on-top small window remains capturable by its PID and bounds', () => {
  const bounds = { x: 1100, y: 650, width: 460, height: 320 };
  assert.equal(shots.captureWindow([{ id: 7, pid: 42, layer: 3, bounds }], 42, bounds).id, 7);
  assert.throws(() => shots.captureWindow([{ id: 7, pid: 42, layer: -1, bounds }], 42, bounds), /capture window/i);
});

test('missing, ambiguous or malformed native windows fail closed', () => {
  const rect = { x: 0, y: 0, width: 460, height: 320 };
  const valid = { id: 9, pid: 42, layer: 0, bounds: rect };
  for (const windows of [
    [],
    [valid, { ...valid, id: 10 }],
    [{ ...valid, id: 0 }],
    [{ ...valid, bounds: { ...rect, width: NaN } }],
  ])
    assert.throws(() => shots.captureWindow(windows, 42, rect), /capture window/i);
  assert.throws(() => shots.captureWindow([valid], 99, rect), /capture window/i);
});

test('every capture takes one window, never a screen region the system can draw over', () => {
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  const calls = source.match(/spawnSync\(\s*'screencapture'[^)]*\)/g) || [];
  assert.ok(calls.length > 0);
  for (const call of calls) assert.match(call, /'-l'/);
  assert.doesNotMatch(source, /'-R'|'-D'|'-m'/);
  assert.match(source, /desktopWindow\(appWindows\(pid\), pid, rect\)/);
});

test('the desktop picture is the one overlay window of the app that holds the whole rect', () => {
  const rect = { x: 400, y: 500, width: 820, height: 480 };
  const overlay = { id: 5, pid: 42, layer: 101, bounds: { x: 0, y: 0, width: 1728, height: 1117 } };
  const main = { id: 6, pid: 42, layer: 0, bounds: { x: 1248, y: 757, width: 460, height: 320 } };
  const indicator = { id: 7, pid: 1, layer: 2000, bounds: { x: 1500, y: 1000, width: 228, height: 40 } };
  assert.equal(shots.desktopWindow([main, indicator, overlay], 42, rect).id, 5);
  const second = { ...overlay, id: 8, bounds: { x: -1728, y: 0, width: 1728, height: 1117 } };
  assert.equal(shots.desktopWindow([second, overlay], 42, rect).id, 5);
  for (const windows of [
    [main, indicator],
    [{ ...overlay, pid: 1 }],
    [{ ...overlay, bounds: { ...overlay.bounds, width: 1000 } }],
    [overlay, { ...overlay, id: 9 }],
    [{ ...overlay, layer: -1 }],
  ])
    assert.throws(() => shots.desktopWindow(windows, 42, rect), /desktop overlay/i);
  assert.throws(() => shots.desktopWindow([overlay], 42, { ...rect, width: 0 }), /desktop overlay/i);
});

test('clean composition scales its controlled margin to native pixels and fills alpha corners', () => {
  const calls = [];
  const ctx = {
    createLinearGradient: () => ({ addColorStop: (...args) => calls.push(['color', ...args]) }),
    fillRect: (...args) => calls.push(['fill', ...args]),
    drawImage: (...args) => calls.push(['draw', ...args]),
  };
  const canvas = { getContext: () => ctx };
  const image = { naturalWidth: 2360, naturalHeight: 1560 };
  shots.composeWindow(canvas, image, 1180, 28);
  assert.deepEqual([canvas.width, canvas.height], [2472, 1672]);
  assert.deepEqual(
    calls.filter(c => c[0] === 'color').map(c => c[2]),
    ['#eaf3ef', '#e5edf0', '#f4efe4'],
  );
  assert.deepEqual(
    calls.find(c => c[0] === 'fill'),
    ['fill', 0, 0, 2472, 1672],
  );
  assert.deepEqual(
    calls.find(c => c[0] === 'draw'),
    ['draw', image, 56, 56],
  );
  assert.ok(calls.findIndex(c => c[0] === 'fill') < calls.findIndex(c => c[0] === 'draw'));
});

test('seasonal captures select explicit seasons with a bright ordinary scene', () => {
  assert.deepEqual(shots.seasonalScenes(), [
    { name: 'yard-spring', season: 'spring', weather: 'clear' },
    { name: 'yard-summer', season: 'summer', weather: 'clear' },
    { name: 'yard-winter', season: 'winter', weather: 'snow' },
  ]);
  const changed = shots.seasonalScenes();
  changed[0].season = 'winter';
  assert.equal(shots.seasonalScenes()[0].season, 'spring');
});

test('capture preparation clears transient focus without changing selected controls', () => {
  let blurred = 0;
  const classes = new Set();
  const root = { classList: { add: name => classes.add(name) } };
  const selected = { checked: true, value: 'summer', blur: () => blurred++ };
  shots.clearCaptureFocus({ activeElement: selected, documentElement: root });
  assert.equal(blurred, 1);
  assert.equal(selected.checked, true);
  assert.equal(selected.value, 'summer');
  // The page then draws focus as it does after a click: no keyboard ring on what gains it later.
  assert.ok(classes.has('pointer-input'));
  assert.doesNotThrow(() => shots.clearCaptureFocus({ activeElement: null }));
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  assert.match(source, /clearCaptureFocus\.toString\(\)/);
  assert.match(source, /parkPointer\(\)/);
  // Focus is cleared and the page given a moment to repaint before each picture is measured.
  assert.match(source, /clearFocus\(document\);\s*await wait\(\d+\)/);
  // The film too: closing the chat returns focus to the friend it was opened from.
  assert.match(source, /clearFocus\(document\);[^\n]*\n[^\n]*video-start/);
});

test('the play pictures start from a lived-in garden that state.json accepts', () => {
  const now = Date.UTC(2026, 9, 28);
  const state = shots.playGarden(now);
  const catalog = JSON.parse(readFileSync('src/content/catalog.json', 'utf8'));
  const ids = list => new Set(list.map(item => item.id));
  const { garden, album } = state;
  // Spring flowers in bloom (planted well before the four hours a bloom takes) in the spring scene.
  const flowers = ids(catalog.flowers);
  assert.ok(garden.plants.length >= 4);
  for (const plant of garden.plants) {
    assert.ok(flowers.has(plant.kind), plant.kind);
    assert.equal(catalog.flowers.find(f => f.id === plant.kind).season, 'spring');
    assert.ok(now - plant.planted > 4 * 3600e3);
  }
  for (const tree of garden.trees) assert.ok(ids(catalog.trees).has(tree.kind) && tree.stage === 2 && tree.matured);
  const gifts = ids(catalog.gifts);
  for (const item of garden.decor) assert.ok(gifts.has(item.kind) && garden.received.includes(item.kind), item.kind);
  for (const item of [...garden.plants, ...garden.decor, ...garden.trees])
    assert.ok(item.x >= 0 && item.x <= 1 && item.y >= 0 && item.y <= 1, item.id);
  assert.ok(garden.decor.length <= 12 && garden.plants.length <= 12 && garden.trees.length <= 12);
  for (const [book, kinds] of Object.entries(album))
    for (const kind of Object.keys(kinds)) assert.ok(ids(catalog[book]).has(kind), `${book} ${kind}`);
  assert.ok(Object.keys(album.fish).length >= 6, 'the album has a page of fish to show');
});

test('the play pass pictures fishing, tag, digging, the garden and the album in every site language', () => {
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  for (const name of ['play-garden', 'play-tag', 'play-dig', 'play-fishing', 'album'])
    assert.match(source, new RegExp(`shot\\('${name}'\\)`), name);
  assert.match(source, /playGarden\(/);
  assert.match(source, /SHOT_SCENE === 'play'/);
});

test('refreshing captures keeps the accepted WebP until its replacement is encoded', () => {
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  // No accepted capture is deleted ahead of time; the new one is renamed over it once encoded.
  assert.doesNotMatch(source, /\b(?:rm|unlink)\([^)]*\.webp/);
  assert.match(source, /await rename\(pending, target\)/);
});

test('brand captures give the four companions equal visible height and one ground line', () => {
  const cast = shots.companionCast();
  assert.deepEqual(
    cast.map(p => p.name),
    ['Daisy', 'Clover', 'Pip', 'Miso'],
  );
  assert.deepEqual(
    cast.map(p => p.x),
    [0.2, 0.4, 0.6, 0.8],
  );
  assert.deepEqual(
    cast.map(p => p.y),
    [0.58, 0.58, 0.58, 0.58],
  );
  const heights = [163, 168, 164, 163];
  cast.forEach((pet, i) => {
    assert.ok(Math.abs((pet.size * heights[i]) / 192 - 150) < 0.01);
  });
  const margins = cast.map(p => (9 * p.size) / 192);
  assert.ok(Math.max(...margins) - Math.min(...margins) < 1);
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  assert.doesNotMatch(source, /size:(?:128|150|176)[,}]/);
  assert.match(source, /full\('playpets-pip'\)/);
});

test('ordinary captures start in sunny spring and include the fourth friend', () => {
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  assert.match(source, /\$\('scene-season'\)\.value='spring'/);
  assert.doesNotMatch(source, /\$\('scene-season'\)\.value='autumn'/);
  assert.match(source, /coat\('Miso'\)/);
  assert.match(source, /full\('playpets-miso'\)/);
  assert.match(source, /\[p1.id,p2.id,p3.id,p4.id\]/);
});

test('yard captures finish the first AI connection before photographing the small window', () => {
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  const connected = source.indexOf("must('attach4'");
  const mini = source.indexOf("shot('mini')");
  assert.ok(connected >= 0, 'the controlled capture provider reaches every companion');
  assert.ok(mini >= 0, 'the mini capture exists');
  assert.ok(connected < mini, 'the onboarding card is complete before the mini capture');
});

test('chat captures reject a missing or panel-covered fourth friend', () => {
  const yard = { left: 0, top: 0, right: 1180, bottom: 780 };
  const panel = { left: 796, top: 0, right: 1180, bottom: 780 };
  const bodies = Array.from({ length: 4 }, (_, i) => ({
    id: String(i),
    left: 20 + i * 180,
    top: 460,
    right: 170 + i * 180,
    bottom: 650,
  }));
  assert.equal(shots.assertChatCast(bodies, panel, yard), true);
  assert.throws(() => shots.assertChatCast(bodies.slice(0, 3), panel, yard), /four/i);
  assert.throws(
    () => shots.assertChatCast([...bodies.slice(0, 3), { ...bodies[3], right: 850 }], panel, yard),
    /covered/i,
  );
  assert.throws(
    () => shots.assertChatCast([...bodies.slice(0, 3), { ...bodies[3], top: NaN }], panel, yard),
    /bounds/i,
  );
});

test('SHOT_SCENE=reel films one take with a mark at each part the moving pictures are cut from', () => {
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  assert.match(source, /const reelOnly = process.env.SHOT_SCENE === 'reel'/);
  const film = source.slice(source.indexOf('const mark=m=>'), source.indexOf("L('video-end')"));
  const marks = new Set([...film.matchAll(/(?:mark|card)\('(\w+)'\)/g)].map(m => m[1]));
  // Every mark the edits use (reel-lib.mjs).
  assert.deepEqual([...marks].sort(), [
    'bite',
    'caught',
    'chat',
    'dig',
    'end',
    'fish',
    'found',
    'garden',
    'show',
    'tag',
    'walk',
  ]);
  // The window alone is recorded, and the take ends with its marks beside it.
  assert.match(source, /path\.join\(captureTools, 'video'\)/);
  assert.match(source, /'marks\.json'/);
  // A coding agent reports in through the binary's own hook mode.
  assert.match(source, /hook_event_name: 'PreToolUse'/);
});

test('captures start in a yard whose first lessons are learned, so no painted hand points in a picture', async () => {
  const kept = new Map();
  shots.learnYard({ setItem: (key, value) => kept.set(key, value) });
  // The pat, the lake, the album and every tool on the ground (yard/hint.js, yard/show-how.js).
  for (const key of ['patted', 'fished', 'shown-album', 'shown-dig', 'shown-tree', 'shown-seed', 'shown-treat'])
    assert.equal(kept.get(key), '1', key);
  const { hintKey } = await import('../src/yard/hint.js');
  assert.equal(hintKey({ friends: 4, patted: true, fished: true, soil: true, seeds: 3, found: true }), null);
  const source = readFileSync('scripts/shots.mjs', 'utf8');
  // Both passes learn the yard in their own webview before the first friend comes in.
  const passes = source.split(/function (?:scenario|playScenario)\(lang\)/).slice(1);
  assert.equal(passes.length, 2);
  for (const pass of passes) {
    const learn = pass.search(/learnYard\.toString\(\)\}\)\(localStorage\)/),
      first = pass.indexOf('playPets.addPet(');
    assert.ok(learn >= 0 && learn < first, 'learned before any friend is added');
  }
});

// Cards come on their own, one after another and at any moment (in December: the winter lights,
// Santa's sack): pictures had the sleigh's card over the spring yard and the lights' over the garden,
// and waiting them out let the friends' lines fade. Both still passes keep the card out of sight
// from their start and close an open one before each picture.
test('the still captures never show a card', () => {
  const source = readFileSync(new URL('../scripts/shots.mjs', import.meta.url), 'utf8');
  // The first pass hides it outright; the play pass too, unless it films the reel, which shows a find's card.
  assert.match(source, /const shot=async\(name,rect\)[^\n]*\n {2}hideCards\(\);\n {2}try\{/);
  assert.match(source, /const scene=async[^\n]*\n {2}if\(!\$\{reelOnly\}\)hideCards\(\);\n {2}try\{/);
  assert.equal(source.match(/#catch-card\{visibility:hidden!important\}/g)?.length, 2);
  for (const pass of source.match(/const shot=async[^\n]*/g)) assert.match(pass, /await settleCards\(\);clearFocus/);
});

// The pictures show the yard as someone who knows it sees it: every hand or picture hint the app
// remembers as learned (show-how.js learn) is learned before capturing. The right-click hint was not,
// and its mouse stood beside Daisy in every small window picture.
test('captures start with every hint the yard teaches already learned', () => {
  const store = new Map();
  shots.learnYard({ setItem: (key, value) => store.set(key, value) });
  const source = ['src/yard/hint.js', 'src/yard/show-how.js']
    .map(file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'))
    .join('\n');
  const keys = [...source.matchAll(/learned\('([a-z-]+)'\)/g)].map(([, key]) => `shown-${key}`);
  assert.ok(keys.length >= 4);
  for (const key of keys) assert.equal(store.get(key), '1', key);
});

// Santa's sack brings its card at any moment in December, and it stays until closed: the films had
// it over the garden, the walk and the lake, where a find's card was meant to be filmed. The reel
// closes the sleigh's card whenever it shows and waits for a card that is not it.
test('the reel closes the sleigh card on sight and films only a find card', () => {
  const source = readFileSync(new URL('../scripts/shots.mjs', import.meta.url), 'utf8');
  assert.match(source, /t\('decor\.sack_title'\)/);
  assert.match(source, /setInterval\(\(\)=>\{if\(sleighCard\(\)\)\$\('catch-card'\)\.click\(\);\},100\)/);
  assert.match(source, /const card=async name=>\{if\(!await until\(\(\)=>!\$\('catch-card'\)\.hidden&&!sleighCard\(\)/);
});
