// The yard is framed anew when its size changes (the window, the side panel, small and full), when
// its land is drawn the other way, and when another place shows. What a module keeps in yard pixels
// was worked out for the old frame: unless something places it again, a glint floats in the sky, a
// friend stands on a table or a card drifts from its friend. app.js refit() is the one list of what
// follows a new frame, and each of the three changes runs all of it. Every module that measures the
// yard and writes a position on the screen says here how it keeps up, so a new one cannot be
// forgotten (docs/standards/page-modules.md, Yard pixels).
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

// Each module that measures the yard and places something by it, and how it follows a new frame:
// - refit: app.js refit() calls the named function, imported from the named module;
// - ground: drawn again by app.js redrawGround(), which refit() runs, through the named function;
// - cancelled: its work in yard pixels ends through app.js cancelYardWork(), by the named function;
// - own: it measures again itself, said how.
const FOLLOWS = {
  'catch.js': { refit: 'refitFishing' },
  'care.js': { refit: 'resizePicnic' },
  'living.js': { refit: 'renderLiving' },
  'rainbow-end.js': { refit: 'placeMark' },
  'show-how.js': { refit: 'hint', from: 'hint.js' },
  'snowman.js': { refit: 'resizeSnowman' },
  'snow-trail.js': { refit: 'resizeTrail' },
  'trails.js': { refit: 'resizeTrails' },
  'viewing.js': { refit: 'refitViewing' },
  'walk-here.js': { refit: 'liftWalkMark' },
  'wish.js': { refit: 'placeWishCard' },
  'scenery.js': { refit: 'resize' },
  'resettle.js': { refit: 'settleSoon' },
  'garden.js': { refit: 'letGoOfFlowers', ground: 'renderGarden', cancelled: 'cancelPlanting' },
  'decor.js': { refit: 'letGoOfGifts', ground: 'renderDecor' },
  'planted-trees.js': { refit: 'letGoOfTrees', ground: 'renderTrees' },
  'props.js': { ground: 'renderDecor' },
  'veil.js': { ground: 'renderDecor' },
  'christmas-night.js': { ground: 'renderDecor' },
  'snowman-dress.js': { ground: 'renderDecor' },
  'fallen-fruit.js': { ground: 'renderFruit', cancelled: 'cancelFruitPicks' },
  'leaf-piles.js': { ground: 'renderLeafPiles', cancelled: 'cancelLeafJumps' },
  'discovery.js': { cancelled: 'cancelDiscoveryWork' },
  'work.js': { cancelled: 'cancelDiscoveryWork' },
  'views.js': {
    own: 'its ResizeObserver measures the yard, fits every friend and stacks their bubbles before the refit',
  },
  'motion.js': { own: 'measures each step; resettle.js clears the ways it measured' },
  'fronts.js': { own: 'cut again from the picture on every paint (easel.js)' },
  'petals.js': { own: 'petals sit in the friend’s label, which moves with it' },
  'press-answer.js': { own: 'percentages of the pressed thing' },
  'decorating.js': { refit: 'placeOrnamentCard' },
  'background-ui.js': { own: 'column counts, not positions' },
  'album.js': { own: 'a panel, not the yard' },
  'bond.js': { refit: 'placeCloser' },
  'thing-more.js': { refit: 'hideThingMore' },
  'sky.js': { own: 'the sun and moon in percentages of the yard; its scenery is scenery.js' },
};
// Measures the yard: its size, the field and the picture's frame, or a box on the screen.
const MEASURES =
  /from '(?:\.\/|\.\.\/yard\/)(?:field|environment|workspace)\.js'|getBoundingClientRect|scenery\?*\.gather\(/;
// Writes a position on the screen.
const PLACES = /style\.(?:left|top|translate|transform|width|height)\s*=|setProperty\(\s*'--|\.gather\(/;

const app = await readFile('src/app.js', 'utf8');
const body = name => {
  const from = app.indexOf(`function ${name}()`);
  assert.ok(from >= 0, `app.js has ${name}()`);
  return app.slice(from, app.indexOf('\n}\n', from));
};
const hook = name => {
  const from = app.indexOf(`  ${name}:`);
  assert.ok(from >= 0, `app.js has the ${name} hook`);
  return app.slice(from, app.indexOf('\n  },', from));
};

test('every module that measures the yard and places something by it says how it follows a new frame', async () => {
  const unlisted = [];
  for (const dir of ['src/yard', 'src/panel'])
    for (const name of await readdir(dir)) {
      if (!name.endsWith('.js') || FOLLOWS[name]) continue;
      const text = await readFile(`${dir}/${name}`, 'utf8');
      if (MEASURES.test(text) && PLACES.test(text)) unlisted.push(name);
    }
  assert.deepEqual(unlisted, [], 'add each to FOLLOWS, with how it keeps up');
});

test('a new size, a land drawn anew and another place each run the whole refit', () => {
  for (const name of ['resized', 'landChanged', 'worldChanged']) assert.match(hook(name), /\brefit\(\);/, name);
});

test('the refit, the ground and the yard work hold what each module says they do', async () => {
  const refit = body('refit'),
    ground = body('redrawGround'),
    work = body('cancelYardWork');
  assert.match(refit, /\bredrawGround\(\);/);
  // What is in the hand is let go before the ground is drawn, so each thing is drawn at its place.
  for (const name of ['letGoOfFlowers', 'letGoOfGifts', 'letGoOfTrees'])
    assert.ok(refit.indexOf(`${name}()`) < refit.indexOf('redrawGround()'), name);
  for (const [name, how] of Object.entries(FOLLOWS)) {
    if (how.refit) {
      assert.match(refit, new RegExp(`\\b${how.refit}\\(\\)`), `${name}: refit() calls ${how.refit}()`);
      const from = how.from ?? name,
        text = await readFile(`src/yard/${from}`, 'utf8');
      assert.match(
        text,
        new RegExp(`export (?:(?:async )?function|const) ${how.refit}\\b|${how.refit}\\(\\)\\s*{|\\b${how.refit},`),
        name,
      );
    }
    if (how.ground)
      assert.match(ground, new RegExp(`\\b${how.ground}\\(\\)`), `${name}: redrawGround() calls ${how.ground}()`);
    if (how.cancelled)
      assert.match(work, new RegExp(`\\b${how.cancelled}\\(\\)`), `${name}: cancelYardWork() calls ${how.cancelled}()`);
  }
});

test('the yard places its friends at the new size before the refit, so what follows them reads them there', async () => {
  // The yard's ResizeObserver and the small layout's change (window.js) both run refitYard.
  const views = await readFile('src/yard/views.js', 'utf8'),
    start = views.indexOf('export function refitYard'),
    observer = views.slice(start, views.indexOf('\n}', start));
  assert.match(views, /new ResizeObserver\(refitYard\)/);
  assert.ok(
    observer.indexOf('fit(v, box, true)') >= 0 &&
      observer.indexOf('fit(v, box, true)') < observer.indexOf('resized?.()'),
  );
  // Their bubbles, once each stands where it does now.
  assert.ok(
    observer.indexOf('fit(v, box, true)') < observer.indexOf('restackBubbles()') &&
      observer.indexOf('restackBubbles()') < observer.indexOf('resized?.()'),
  );
});

// The window's own resize misses the side panel and small or full, and comes before the yard is
// measured again: only these use it, for what is not in the yard.
const WINDOW_RESIZE = {
  'background-ui.js': 'folds the panel’s sections in a small window',
};
test('nothing in the yard is placed again on the window’s own resize', async () => {
  for (const name of await readdir('src/yard')) {
    const text = await readFile(`src/yard/${name}`, 'utf8');
    if (/addEventListener\?*\.?\(\s*'resize'/.test(text)) assert.ok(WINDOW_RESIZE[name], name);
  }
});
