// Draws the living part of the yard on one canvas: rain, snow, petals and leaves, small creatures,
// now and then a flock of birds. Stars and shooting stars go on a second canvas behind the land
// (.star-layer), so they show only where the painted sky does. The rules (where drops spawn, how
// they fall) live in scene.js; this file only paints, and the light of stars, shooting stars and
// fireworks is light-art.js's.
// Every repaint of a canvas costs a screen update, so each is repainted only when something on it
// moved. Stars are drawn once (their twinkle is the CSS layer's, scenery.css). Butterflies, fireflies
// and falling petals or leaves come in spells: they are about for a while, leave, and the canvas
// rests until the next spell. While friends gather to view the blossom (viewing.js) a few more petals
// fall in a band around their spot, through the rests too: they last only as long as the gathering
// (at most 90 s), so that is bounded work, and without it the gathering could fall in a rest and
// show no petals. They land and go when the band is done, and never fall where petals do not.
// A falling petal can be caught during the blossom festival (catchPetal): it leaves the fall, twirls
// up and turns into a small glint; the twirls last about a second each, so that is bounded work too.
import { between } from '../core/math.js';
import { createAmbientArt, WING_BEAT, wingSpread } from './ambient-art.js';
import { bugChances, weighted, wildlifeGroup, yardSize } from './catalog.js';
import { environmentFrame, weatherPanes } from './environment.js';
import { boostOf } from './events.js';
import { drawMeteors, drawSparks, drawStars, letGlowsGo, lightYard } from './light-art.js';
import { shower as showerOf, wish } from './meteors.js';
import {
  dropCount,
  fallerCount,
  fireflyCount,
  flutterCount,
  spawnDrop,
  spawnFaller,
  stepDrops,
  stepFallers,
} from './scene.js';
import { createWeatherArt } from './weather-art.js';
import { worldAllows, worldFor } from './worlds.js';

const TAU = Math.PI * 2;
const INK = {
  rain: { day: '168,192,214', night: '190,208,230', sun: '255,236,186' },
  snow: '255,255,255',
  firefly: '236,240,150',
};
const PETALS = ['#f7c1d2', '#fbd7e3', '#f3a9c1'];
const LEAVES = ['#e6a03c', '#d65a3a', '#f0c25a', '#c4702f'];
// A caught petal rises RISE px (times the yard's scale) turning TURNS times over TWIRL ms, then a
// small four-point glint of GLINT_INK fades over GLINT_MS.
const TWIRL = 700,
  GLINT_MS = 400,
  RISE = 26,
  TURNS = 2,
  GLINT_INK = '#fff6d8';
// A shooting star now and then on an ordinary clear night, and every few seconds in a meteor
// shower: this long between them.
const STREAK_GAP = [18000, 48000];
const SHOWER_GAP = [1500, 4000];
// A flock crosses the sky now and then on a clear day: this long between flocks.
const FLOCK_GAP = [45000, 120000];
// A spell of small life lasts SPELL ms; the rest between spells is drawn from REST.
const SPELL = 24000,
  REST = [30000, 60000];
// Fireflies fade in and out over this long.
const FADE_MS = 1500;
// A firefly flashes once every BLINK ms unless its kind keeps its own rhythm (catalog.json look.blink,
// in ms); a blink of 0 is a steady light that never flashes.
const BLINK = 2100;
export const fireflyPace = look => TAU / (look.blink || BLINK);
export const fireflyLit = (look, phase) => (look.blink === 0 ? 0.85 : 0.5 + 0.5 * Math.sin(phase));
const grounded = kind => kind === 'beetle' || kind === 'cricket';
/** Crawling and short hops stay on the walkable field, below the painted water. */
export function stepGroundBug(c, dt, bounds, leaving = false, rng = Math.random) {
  c.phase += dt * 0.006;
  c.heading += (rng() - 0.5) * dt * 0.001;
  if (leaving) c.heading += Math.sin((c.x < bounds.width / 2 ? Math.PI : 0) - c.heading) * dt * 0.003;
  const hop = c.kind === 'cricket' ? Math.max(0, Math.sin(c.phase)) ** 8 : 0;
  const speed = c.kind === 'cricket' ? hop * 0.055 : 0.009;
  c.x += Math.cos(c.heading) * speed * dt;
  c.groundY = Math.max(
    bounds.top + 3 * bounds.scale,
    Math.min(bounds.bottom, c.groundY + Math.sin(c.heading) * speed * dt * 0.4),
  );
  c.y = c.groundY - hop * 3 * bounds.scale;
  if (c.x < -20 || c.x > bounds.width + 20) {
    if (leaving) return false;
    c.x = c.x < -20 ? bounds.width + 20 : -20;
  }
  return true;
}
/** A butterfly, dragonfly or firefly flies a step above the field; false once it has left. */
export function stepFlier(c, dt, { width, height }, spell, rng = Math.random) {
  c.phase += dt * (c.kind === 'firefly' ? fireflyPace(c.look) : c.kind === 'dragonfly' ? 0.05 : 0.02);
  // Its wings beat on their own time, slower than the phase that sways its flight (WING_BEAT).
  if (WING_BEAT[c.kind]) c.beat = ((c.beat ?? 0) + dt / WING_BEAT[c.kind]) % 1;
  c.heading += (rng() - 0.5) * dt * 0.004;
  if (c.kind === 'firefly') {
    c.light = Math.max(0, Math.min(1, c.light + (spell ? 1 : -1) * (dt / FADE_MS)));
    if (!spell && c.light === 0) return false;
  } else if (!spell) {
    // Leaving: it turns gently toward the nearer side.
    const away = c.x < width / 2 ? Math.PI : 0;
    c.heading += Math.sin(away - c.heading) * dt * 0.002;
  }
  const speed = c.kind === 'butterfly' ? 0.035 : c.kind === 'dragonfly' ? 0.06 : 0.014;
  c.x += Math.cos(c.heading) * speed * dt;
  c.y += Math.sin(c.heading) * speed * dt * 0.6 + Math.sin(c.phase * 0.4) * 0.02 * dt;
  if (c.x < -20 || c.x > width + 20) {
    // A dragonfly crosses once: darting back in from the far side, it would read as several.
    if (!spell || c.kind === 'dragonfly') return false;
    c.x = c.x < -20 ? width + 20 : -20;
  }
  // Creatures keep to the air just above the field.
  if (c.y < height * 0.42) {
    c.y = height * 0.42;
    c.heading = Math.abs(c.heading % TAU);
  } else if (c.y > height * 0.94) {
    c.y = height * 0.94;
    c.heading = -Math.abs(c.heading % TAU);
  }
  return true;
}
/**
 * A bug drawn plainly in its kind's shape and colours, for while its collection art is not ready. It
 * keeps its size among its kind (catalog.js yardSize), so a damselfly does not pass for the
 * dragonfly until the art arrives.
 */
export function paintPlainBug(ctx, c, scale) {
  const s = scale * (c.size ?? 1);
  if (grounded(c.kind)) paintGroundBug(ctx, c, s);
  else if (c.kind === 'dragonfly') paintDragonfly(ctx, c, s);
  else paintButterfly(ctx, c, s);
}
function paintGroundBug(ctx, c, scale) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.heading + Math.PI / 2);
  ctx.fillStyle = c.look.body || c.look.wing || '#4a3829';
  ctx.beginPath();
  ctx.ellipse(0, 0, (c.kind === 'beetle' ? 4 : 2) * scale, 5 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = c.look.edge || '#342a22';
  ctx.lineWidth = scale;
  for (const side of [-1, 1])
    for (const y of [-2, 1, 3]) {
      ctx.beginPath();
      ctx.moveTo(side * 2 * scale, y * scale);
      ctx.lineTo(side * (c.kind === 'cricket' && y === 3 ? 7 : 5) * scale, (y + 2) * scale);
      ctx.stroke();
    }
  ctx.restore();
}
// Seen from above: two pairs of clear wings and a long body, pointing where it flies.
function paintDragonfly(ctx, c, scale) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.heading + Math.PI / 2);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = c.look.wing;
  const shimmer = 0.7 + 0.3 * wingSpread(c.beat ?? 0);
  for (const [dx, dy] of [
    [-1, -1.5],
    [1, -1.5],
    [-1, 1],
    [1, 1],
  ]) {
    ctx.beginPath();
    ctx.ellipse(dx * 5 * scale, dy * scale, 5 * scale * shimmer, 1.5 * scale, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = c.look.body;
  ctx.fillRect(-0.8 * scale, -3 * scale, 1.6 * scale, 10 * scale);
  ctx.beginPath();
  ctx.arc(0, -3.5 * scale, 1.6 * scale, 0, TAU);
  ctx.fill();
  ctx.restore();
}
// A touch larger than life, so one is easy to click.
function paintButterfly(ctx, c, scale) {
  const flap = 0.25 + 0.75 * wingSpread(c.beat ?? 0),
    k = scale * 1.4;
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = c.look.edge;
  ctx.lineWidth = 0.8 * k;
  ctx.fillStyle = c.look.wing;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c.x + side * 3.2 * flap * k, c.y - k, 3.4 * flap * k, 4.4 * k, side * 0.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#5b4a3f';
  ctx.fillRect(c.x - 0.6 * k, c.y - 3.5 * k, 1.2 * k, 6 * k);
}
/** `fieldTop()`, when given, says where the field begins as a share of the yard's height
 * (field.js fieldTop), which follows the picture's frame; without it the place's own line is used. */
export function createScenery(canvas, reduced, artOptions, ambientOptions, starCanvas = null, { fieldTop } = {}) {
  const ctx = canvas.getContext('2d'),
    starCtx = starCanvas?.getContext('2d');
  // In a small yard everything drawn shrinks with it.
  let scale = 1,
    still = reduced.matches;
  let w = 1,
    h = 1,
    period = 'day',
    weather = 'clear',
    season = 'spring',
    // The seasonal event on (events.js), which can bring more small life and kinds of its own.
    event = null,
    world = 'woodland',
    panes = null,
    drops = [],
    fallers = [],
    // The gathering's band ({ x, width }) while one is on, else null.
    band = null,
    flock = null,
    nextFlock = 0,
    splashes = [],
    stars = [],
    critters = [],
    refillAt = 0,
    // Shooting stars crossing (meteors.js), and when the next comes.
    meteors = [],
    nextStreak = 0,
    // A meteor shower (sky-moments.js): shooting stars every few seconds; `soon` brings the next one
    // on as it begins, `calm` puts it off to an ordinary night's wait as it ends.
    shower = false,
    soon = false,
    calm = false,
    // A sunshower (sky-moments.js): the rain catches the sun.
    sunlit = false,
    // A wish asked for from the moon (where it is), sent on the next frame; sparks to be made then,
    // and those flaring.
    wishFrom = null,
    flaring = null,
    sparks = [],
    // Caught petals twirling up and glinting ({ x, y, since, tint }).
    twirls = [],
    // Whether a spell of small life is on, and when it ends (or the next begins).
    spell = true,
    spellTurn = 0,
    // Something changed that the canvas does not show yet.
    dirty = true,
    // The yard rests (rest.js): both canvases are let go until it wakes.
    resting = false,
    // Whether the yard has had a size: the first one lays the scene out, later ones carry it over.
    measured = false;
  const art = createWeatherArt(() => {
    if (!reduced.matches && worldAllows(world, 'seasonalEffects') && fallers.length) dirty = true;
  }, artOptions);
  const ambient = createAmbientArt(() => {
    if (worldAllows(world, 'wildlife') || worldAllows(world, 'sky')) dirty = true;
  }, ambientOptions);
  const precipitation = () => worldAllows(world, 'weather') && weather !== 'clear' && (!panes || panes.length > 0);
  const enabled = () =>
    precipitation() || ['sky', 'wildlife', 'seasonalEffects'].some(capability => worldAllows(world, capability));
  const clear = () => weather === 'clear';
  // Fireflies on spring and summer nights, a couple of crickets on autumn ones, two butterflies by
  // day until autumn, when one is left, and dragonflies with them in summer and autumn; in the rainy
  // season's rain, its snails and frogs. Which kinds fly
  // is the catalogue's (catalog.js).
  function lifeCount() {
    if (!worldAllows(world, 'wildlife')) return { glow: false, count: 0 };
    const warm = season === 'spring' || season === 'summer',
      group = wildlifeGroup(season, period, weather),
      glow = group === 'firefly',
      flutter = group === 'day';
    if (glow) return { glow, count: fireflyCount(period, w, h, boostOf(event, 'fireflies')) };
    // In rain, a couple of the kinds that like it, when the event that brings them is on.
    if (group === 'rain') return { glow, count: bugChances(season, period, weather, event).length ? 2 : 0 };
    if (flutter) return { glow, count: flutterCount(warm, boostOf(event, 'butterflies')) };
    return { glow, count: group === 'cricket' ? 2 : 0 };
  }
  // Ground bugs keep to the field, where friends stand.
  const groundBounds = () => ({
    width: w,
    top: h * Math.min(0.9, (fieldTop?.() ?? worldFor(world).geometry?.fieldTop ?? 0.66) + 0.035),
    bottom: h * 0.94,
    scale,
  });
  // The small life of a spell. Arriving, butterflies come in from the sides, fireflies fade in and
  // petals or leaves start above the yard; at the start they are already about.
  function spawnLife(arriving) {
    refillAt = 0;
    arriving = arriving && !reduced.matches;
    const { glow, count } = lifeCount();
    const population = bugChances(season, period, weather, event);
    critters = Array.from({ length: count }, () => critter(population, glow, arriving));
    // A spell's start keeps the band's petals in the air; a scene change starts them again.
    const kept = fallers.filter(f => f.band && f.band === band && !f.band.done);
    fallers = Array.from({ length: petalCount() }, () => {
      const f = spawnFaller(w, h, Math.random);
      if (arriving) f.y = -10 - Math.random() * h * 0.3;
      return f;
    });
    if (bandAllowed()) fallers.push(...(kept.length ? kept : bandFallers()));
    art.use(season, precipitation() ? weather : 'clear', !reduced.matches && worldAllows(world, 'seasonalEffects'));
    ambient.use(worldAllows(world, 'wildlife'), worldAllows(world, 'sky'), critters);
  }
  // One of the small life, of a kind drawn from `population`; arriving, it comes in from a side.
  function critter(population, glow, arriving) {
    const side = Math.random() < 0.5,
      bug = weighted(population, candidate => candidate.chance, Math.random),
      kind = bug?.kind || (glow ? 'firefly' : 'butterfly'),
      ground = grounded(kind) ? groundBounds() : null,
      y = ground ? ground.top + (ground.bottom - ground.top) * Math.random() : h * (0.5 + Math.random() * 0.4);
    return {
      kind,
      species: bug?.id || null,
      look: bug?.look || { wing: '#f6f4ea', edge: '#4a4a44' },
      // Its size among its kind (catalog.js yardSize), the art and the plain drawing alike.
      size: bug ? yardSize(bug) : 1,
      x: arriving && !glow ? (side ? -15 : w + 15) : Math.random() * w,
      y,
      ...(ground ? { groundY: y } : {}),
      heading: arriving && !glow ? (side ? 0 : Math.PI) + (Math.random() - 0.5) : Math.random() * TAU,
      phase: Math.random() * TAU,
      beat: Math.random(),
      light: arriving && glow ? 0 : 1,
    };
  }
  // How many petals or leaves fall at once in a yard this wide (a gathering's band adds its own).
  const petalCount = () =>
    reduced.matches || !worldAllows(world, 'seasonalEffects')
      ? 0
      : Math.round(fallerCount(season, period, weather, w) * boostOf(event, 'petals'));
  const star = () => ({
    x: Math.random() * w,
    y: Math.random() * h * 0.5,
    r: 0.5 + Math.random() * 1.1,
    alpha: 0.4 + Math.random() * 0.55,
  });
  // `list` kept to `count`: the first ones stay, and new ones from `make` fill what is missing.
  const sized = (list, count, make) => [
    ...list.slice(0, count),
    ...Array.from({ length: Math.max(0, count - list.length) }, make),
  ];
  // A new size (the panel opening, a drag at the window's edge) moves what is about to where it now
  // lies, each the same one as before: a mantis about to be caught, or a leaf someone was watching
  // fall, does not turn into another somewhere else. Only how many there are follows the size.
  function carry(fromW, fromH) {
    const sx = w / fromW,
      sy = h / fromH,
      move = p => {
        p.x *= sx;
        p.y *= sy;
        if (p.groundY !== undefined) p.groundY *= sy;
      };
    for (const list of [critters, fallers, drops, stars, splashes, twirls]) for (const p of list) move(p);
    if (flock) move(flock);
    // A show's sparks and a shooting star go from one point to another: both ends move.
    for (const s of sparks) {
      s.cx *= sx;
      s.tx *= sx;
      s.cy *= sy;
      s.ty *= sy;
      s.fall *= sy;
    }
    for (const m of meteors) {
      m.x *= sx;
      m.dx *= sx;
      m.tail *= sx;
      m.y *= sy;
      m.dy *= sy;
    }
    panes = weatherPanes(w, h, environmentFrame(w, h, { world }), worldFor(world).windowPanes);
    drops = sized(drops, precipitation() ? dropCount(weather, w, h) : 0, () => spawnDrop(weather, w, h, Math.random));
    if (stars.length) stars = sized(stars, Math.round(Math.min(90, w / 9)), star);
    // Between spells nothing is added: what comes next comes with the next spell.
    if (spell) {
      const banded = fallers.filter(f => f.band);
      fallers = [
        ...sized(
          fallers.filter(f => !f.band),
          petalCount(),
          () => spawnFaller(w, h, Math.random),
        ),
        ...banded,
      ];
      const { glow, count } = lifeCount();
      if (glow && critters.length) {
        const population = bugChances(season, period, weather, event);
        critters = sized(critters, count, () => critter(population, glow, false));
        ambient.use(worldAllows(world, 'wildlife'), worldAllows(world, 'sky'), critters);
      }
    }
    dirty = true;
  }
  // The band's petals fall where petals do: by day in clear spring or autumn weather, with motion.
  const bandAllowed = () =>
    !!band && !reduced.matches && worldAllows(world, 'seasonalEffects') && fallerCount(season, period, weather, w) > 0;
  const bandFallers = () =>
    Array.from({ length: Math.max(3, Math.min(6, Math.round(fallerCount(season, period, weather, w) * 0.6))) }, () => {
      const f = spawnFaller(w, h, Math.random, band);
      f.y = -10 - Math.random() * h * 0.3;
      return f;
    });
  /** A gathering's band ({ x, width }, in yard pixels) adds a few petals around it; `null` lets them
   * land and go. */
  function gather(next) {
    // A band that only moved (the yard was framed anew, as often as every frame while the window's
    // edge is dragged) takes its petals with it rather than adding more.
    if (band && !band.done && next) {
      for (const f of fallers) if (f.band === band) f.band = next;
      band = next;
      dirty = true;
      return;
    }
    if (band) band.done = true;
    band = next;
    if (bandAllowed()) {
      fallers.push(...bandFallers());
      dirty = true;
    }
  }
  function populate() {
    panes = weatherPanes(w, h, environmentFrame(w, h, { world }), worldFor(world).windowPanes);
    art.use(season, precipitation() ? weather : 'clear', !reduced.matches && worldAllows(world, 'seasonalEffects'));
    fallers = [];
    refillAt = 0;
    drops = Array.from({ length: precipitation() ? dropCount(weather, w, h) : 0 }, () =>
      spawnDrop(weather, w, h, Math.random),
    );
    flock = null;
    splashes = [];
    stars =
      worldAllows(world, 'sky') && period === 'night' && clear()
        ? Array.from({ length: Math.round(Math.min(90, w / 9)) }, star)
        : [];
    spell = true;
    spellTurn = 0;
    spawnLife(false);
    dirty = true;
  }
  // The screen's density the canvases were last fitted to, drawn at no more than twice.
  const density = () => Math.min(2, window.devicePixelRatio || 1);
  let fitted = 0;
  // Both canvases at the yard's size and the screen's density.
  function fit() {
    const ratio = density();
    fitted = ratio;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (starCanvas) {
      starCanvas.width = canvas.width;
      starCanvas.height = canvas.height;
      starCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
  }
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (resting || !r.width || !r.height) return;
    // A new place or the land drawn the other way refits the yard at the same size: the sky stays.
    if (measured && r.width === w && r.height === h && density() === fitted) return;
    const [fromW, fromH] = [w, h];
    w = r.width;
    h = r.height;
    scale = Math.max(0.5, Math.min(1, h / 560));
    fit();
    if (measured) carry(fromW, fromH);
    else populate();
    measured = true;
    paint(performance.now());
    paintStars(performance.now());
  }
  // At rest a canvas of nothing holds no pixels; drawing on it costs nothing.
  function rest() {
    resting = true;
    canvas.width = canvas.height = 0;
    if (starCanvas) starCanvas.width = starCanvas.height = 0;
  }
  // Awake, the same sky is painted again, its stars where they were; a yard of another size is laid
  // out anew.
  function wake() {
    if (!resting) return;
    resting = false;
    const r = canvas.getBoundingClientRect();
    if (r.width !== w || r.height !== h) return resize();
    fit();
    paint(performance.now());
    paintStars(performance.now());
  }
  function set(nextPeriod, nextWeather, nextSeason = season, nextEvent = event, nextWorld = 'woodland') {
    if (
      nextPeriod === period &&
      nextWeather === weather &&
      nextSeason === season &&
      nextEvent === event &&
      nextWorld === world
    )
      return;
    world = nextWorld;
    period = nextPeriod;
    weather = nextWeather;
    season = nextSeason;
    event = nextEvent;
    // A new scene takes what was crossing its sky with it; a resize keeps it (populate).
    meteors = [];
    sparks = [];
    letGlowsGo();
    populate();
    paint(performance.now());
    paintStars(performance.now());
  }
  // A small V of three to five birds, from one side to the other, high in the sky.
  function launchFlock(now) {
    const dir = Math.random() < 0.5 ? 1 : -1,
      size = 3 + Math.floor(Math.random() * 3);
    flock = {
      x: dir > 0 ? -60 : w + 60,
      y: h * (0.1 + Math.random() * 0.18),
      dir,
      speed: 0.045 + Math.random() * 0.02,
      since: now,
      birds: Array.from({ length: size }, (_, i) => ({
        dx: -dir * Math.ceil(i / 2) * 16,
        dy: Math.ceil(i / 2) * 7 * (i % 2 ? -0.4 : 1),
        phase: Math.random() * TAU,
      })),
    };
  }
  // Moves a creature; returns false once it has left (a butterfly off the side, a firefly faded).
  function roam(c, dt) {
    if (grounded(c.kind)) return stepGroundBug(c, dt, groundBounds(), !spell);
    return stepFlier(c, dt, { width: w, height: h }, spell);
  }
  // The sky layer: the stars, and a shooting star while one crosses.
  function paintStars(now) {
    if (!starCtx) return;
    starCtx.clearRect(0, 0, w, h);
    drawStars(starCtx, stars, ambient);
    if (meteors.length) drawMeteors(starCtx, meteors, now, ambient);
    if (sparks.length) drawSparks(starCtx, sparks, now, false, scale);
    starCtx.globalAlpha = 1;
  }
  // Rain or snow; indoors only the glass shows it, so drops elsewhere are stepped but not drawn.
  function paintWeather(now) {
    const seen = panes
      ? d => panes.some(p => d.x > p.x - 24 && d.x < p.x + p.width + 24 && d.y > p.y - 32 && d.y < p.y + p.height + 32)
      : () => true;
    if (drops.length && panes) {
      ctx.save();
      ctx.beginPath();
      for (const pane of panes) ctx.rect(pane.x, pane.y, pane.width, pane.height);
      ctx.clip();
    }
    if (weather === 'rain') paintRain(now, seen);
    if (weather === 'snow') paintSnow(seen);
    if (drops.length && panes) ctx.restore();
  }
  function paintRain(now, seen) {
    // The window clips the same rain used outdoors.
    const light = period === 'night' ? 'night' : sunlit ? 'sun' : 'day';
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgb(${INK.rain[light]})`;
    for (const d of drops) {
      if (!seen(d)) continue;
      // drops lit by the sun stand out against the bright sky behind them
      ctx.globalAlpha = (sunlit ? 0.4 : 0.22) + d.depth * 0.4;
      ctx.lineWidth = (0.6 + d.depth * 0.9) * scale;
      if (art.rain(ctx, d, scale, light)) continue;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - (d.vx / d.vy) * d.size * scale, d.y - d.size * scale);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    for (const s of splashes) {
      const t = (now - s.since) / 280,
        r = (2 + s.depth * 5) * t;
      ctx.globalAlpha = (1 - t) * (0.3 + s.depth * 0.4);
      if (art.ripple(ctx, s, scale, t, period === 'night')) continue;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, r * 1.8, r * 0.6, 0, 0, TAU);
      ctx.stroke();
    }
  }
  function paintSnow(seen) {
    ctx.fillStyle = `rgb(${INK.snow})`;
    for (const d of drops) {
      if (!seen(d)) continue;
      ctx.globalAlpha = 0.55 + d.depth * 0.45;
      if (art.snow(ctx, d, scale)) continue;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * scale, 0, TAU);
      ctx.fill();
      if (d.depth > 0.7) {
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * 2.2 * scale, 0, TAU);
        ctx.fill();
      }
    }
  }
  function paintFlock(now) {
    ctx.globalAlpha = period === 'evening' ? 0.6 : 0.5;
    ctx.strokeStyle = '#34464f';
    ctx.lineWidth = 1.4 * scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const b of flock.birds) {
      const x = flock.x + b.dx * scale,
        y = flock.y + b.dy * scale,
        span = 5.5 * scale,
        lift = Math.sin(b.phase + now * 0.009) * 2.6 * scale;
      if (ambient.bird(ctx, x, y, b.phase, flock.dir, scale, now)) continue;
      ctx.beginPath();
      ctx.moveTo(x - span, y - lift);
      ctx.quadraticCurveTo(x - span * 0.4, y - 1.5 * scale, x, y);
      ctx.quadraticCurveTo(x + span * 0.4, y - 1.5 * scale, x + span, y - lift);
      ctx.stroke();
    }
  }
  function paintFallers(now) {
    for (const f of fallers) {
      const palette = season === 'spring' ? PETALS : LEAVES;
      ctx.globalAlpha = 0.6 + f.depth * 0.35;
      if (art.faller(ctx, f, season, scale, now)) continue;
      ctx.fillStyle = palette[Math.floor(f.tint * palette.length) % palette.length];
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.phase * 0.8 + f.spin * now);
      ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(f.phase)));
      ctx.beginPath();
      if (season === 'spring') ctx.ellipse(0, 0, f.size * scale, f.size * 0.6 * scale, 0, 0, TAU);
      else {
        const r = f.size * 1.2 * scale;
        ctx.moveTo(-r, 0);
        ctx.quadraticCurveTo(0, -r * 0.8, r, 0);
        ctx.quadraticCurveTo(0, r * 0.8, -r, 0);
      }
      ctx.fill();
      ctx.restore();
    }
  }
  // A caught petal turns as it rises, then a four-point glint fades where it ends.
  function paintTwirls(now) {
    for (const k of twirls) {
      const age = now - k.since;
      if (age < 0) continue;
      if (age < TWIRL) {
        const t = age / TWIRL,
          lift = 1 - (1 - t) ** 2;
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = PETALS[Math.floor(k.tint * PETALS.length) % PETALS.length];
        ctx.save();
        ctx.translate(k.x, k.y - RISE * scale * lift);
        ctx.rotate(t * TURNS * TAU);
        // It tumbles as it turns, and a paler fold along one side keeps it from a flat oval.
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(t * TURNS * Math.PI)));
        ctx.beginPath();
        ctx.ellipse(0, 0, 5 * scale, 3 * scale, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = PETALS[1];
        ctx.beginPath();
        ctx.ellipse(-1 * scale, -0.9 * scale, 2.6 * scale, 1 * scale, -0.3, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else {
        const t = Math.min(1, (age - TWIRL) / GLINT_MS),
          r = (2.5 + 3 * Math.sin(t * Math.PI * 0.5)) * scale,
          pinch = r * 0.3;
        ctx.fillStyle = GLINT_INK;
        // A faint halo first, so the glint glows rather than cuts.
        ctx.globalAlpha = 0.28 * (1 - t);
        ctx.beginPath();
        ctx.arc(k.x, k.y - RISE * scale, r * 1.5, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 0.85 * (1 - t);
        ctx.beginPath();
        ctx.moveTo(k.x, k.y - RISE * scale - r);
        ctx.quadraticCurveTo(k.x + pinch, k.y - RISE * scale - pinch, k.x + r, k.y - RISE * scale);
        ctx.quadraticCurveTo(k.x + pinch, k.y - RISE * scale + pinch, k.x, k.y - RISE * scale + r);
        ctx.quadraticCurveTo(k.x - pinch, k.y - RISE * scale + pinch, k.x - r, k.y - RISE * scale);
        ctx.quadraticCurveTo(k.x - pinch, k.y - RISE * scale - pinch, k.x, k.y - RISE * scale - r);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  // Each creature as its collection artwork, or a drawing of its kind until that is ready.
  function paintCritter(c) {
    if (c.kind === 'firefly') return paintFirefly(c);
    ctx.globalAlpha = 0.95;
    if (ambient.bug(ctx, c, scale)) return;
    paintPlainBug(ctx, c, scale);
  }
  function paintFirefly(c) {
    const lit = fireflyLit(c.look, c.phase);
    // Each kind glows in its own light (catalog.json look.glow), so a rare one can be found.
    if (ambient.firefly(ctx, c, scale, lit)) return;
    // Without a canvas for its light, the same halo and core as plain dots.
    const size = (c.look.size ?? 1) * scale;
    ctx.fillStyle = c.look.glow || `rgb(${INK.firefly})`;
    ctx.globalAlpha = (0.08 + lit * 0.47) * c.light * 0.4;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 5.5 * size, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = (0.15 + lit * 0.85) * c.light;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 3.25 * size, 0, TAU);
    ctx.fill();
  }
  function paint(now) {
    dirty = false;
    ctx.clearRect(0, 0, w, h);
    if (!enabled()) return;
    paintWeather(now);
    if (flock) paintFlock(now);
    paintFallers(now);
    if (twirls.length) paintTwirls(now);
    for (const c of critters) paintCritter(c);
    if (sparks.length) {
      lightYard(ctx, sparks, now, w, h);
      drawSparks(ctx, sparks, now, true, scale);
    }
    ctx.globalAlpha = 1;
  }
  // One step: moves what is moving and repaints only if something did.
  function frame(now, dt) {
    if (!enabled()) return;
    if (still !== reduced.matches) {
      still = reduced.matches;
      if (still) {
        fallers = [];
        twirls = [];
        flock = null;
        // A shooting star half way across is wiped from the sky layer, not left frozen there.
        if (meteors.length || sparks.length) {
          meteors = [];
          sparks = [];
          paintStars(now);
          letGlowsGo();
        }
        wishFrom = null;
        flaring = null;
        splashes = [];
        // Creatures arriving from outside or fading in remain available to catch.
        for (const c of critters) {
          c.x = Math.max(12, Math.min(w - 12, c.x));
          c.light = 1;
        }
        if (!critters.length && !refillAt && lifeCount().count > 0) refillAt = now + between(Math.random, REST);
        dirty = true;
      }
    }
    if (still) {
      // Reduced motion keeps collecting available, with one still refill after the usual rest.
      if (!critters.length && refillAt && now >= refillAt) {
        spawnLife(false);
        dirty = true;
      }
      if (dirty) paint(now);
      return;
    }
    let moved = dirty;
    if (drops.length) {
      for (const s of stepDrops(drops, weather, dt, w, h, Math.random))
        if (!panes && weather === 'rain' && splashes.length < 60) splashes.push({ ...s, since: now });
      splashes = splashes.filter(s => now - s.since < 280);
      moved = true;
    }
    // Spells of small life: on for SPELL, then the creatures leave and the petals that are falling
    // land, and the canvas rests for a while.
    if (!spellTurn) spellTurn = now + SPELL;
    if (now >= spellTurn) {
      spell = !spell;
      spellTurn = now + (spell ? SPELL : between(Math.random, REST));
      if (spell) spawnLife(true);
    }
    if (critters.length) {
      critters = critters.filter(c => roam(c, dt));
      moved = true;
    }
    if (fallers.length) {
      fallers = stepFallers(fallers, dt, w, h, Math.random, spell);
      moved = true;
    }
    if (twirls.length) {
      twirls = twirls.filter(k => now - k.since < TWIRL + GLINT_MS);
      moved = true;
    }
    if (flock) {
      flock.x += flock.dir * flock.speed * dt;
      if (flock.x < -120 || flock.x > w + 120) flock = null;
      moved = true;
    } else if (worldAllows(world, 'wildlife') && clear() && period !== 'night' && now >= nextFlock) {
      if (nextFlock) launchFlock(now);
      nextFlock = now + between(Math.random, FLOCK_GAP);
    }
    const lit = meteors.length > 0 || sparks.length > 0;
    if (stars.length) {
      meteors = meteors.filter(m => now < m.since + m.life);
      if (soon && nextStreak) nextStreak = Math.min(nextStreak, now + 1500);
      if (calm) nextStreak = now + between(Math.random, STREAK_GAP);
      soon = calm = false;
      if (wishFrom) {
        const sent = wish(wishFrom, w, h, now);
        meteors.push(sent.meteor);
        sparks.push(sent.glow, ...sent.dust);
      }
      if (now >= nextStreak) {
        // On an ordinary night one star now and then; in a shower one to three every few seconds.
        if (nextStreak) meteors.push(...(shower ? showerOf(w, h, now) : showerOf(w, h, now).slice(0, 1)));
        nextStreak = now + between(Math.random, shower ? SHOWER_GAP : STREAK_GAP);
      }
    }
    wishFrom = null;
    if (flaring) sparks.push(...flaring(w, h, now));
    flaring = null;
    if (sparks.length) {
      sparks = sparks.filter(s => now < s.since + s.life);
      moved = true;
    }
    if (lit || meteors.length || sparks.length) paintStars(now);
    // The sky is dark again: the glows it was lit with are let go.
    if (lit && !meteors.length && !sparks.length) letGlowsGo();
    if (moved) paint(now);
  }
  // Whether the canvas will change on the next frame (app.js runs the yard faster while it does).
  const busy = () =>
    enabled() &&
    !reduced.matches &&
    (drops.length > 0 ||
      twirls.length > 0 ||
      !!flock ||
      meteors.length > 0 ||
      !!wishFrom ||
      !!flaring ||
      sparks.length > 0);
  // Whether creatures or falling petals and leaves are out, moving every frame: app.js runs the
  // yard at its busy pace then, as at its calm pace they crossed in visible hops.
  const lively = () => enabled() && !reduced.matches && (critters.length > 0 || fallers.length > 0);
  // The sky layer's extras; each says whether it could be shown here and now.
  const showers = on => {
    soon = on && !shower;
    calm = !on && shower;
    shower = on;
  };
  const sunlights = on => {
    sunlit = on;
  };
  // A wish from the moon at `from` (yard pixels); one at a time.
  const shoot = from => {
    if (!from || reduced.matches || !stars.length || wishFrom || meteors.some(m => m.wish)) return false;
    wishFrom = from;
    return true;
  };
  const flare = build => {
    if (reduced.matches || !starCtx || !worldAllows(world, 'sky')) return false;
    flaring = build;
    return true;
  };
  // The creature within `reach` of a point in the yard, nearest first, or null.
  function near(x, y, reach = 22) {
    if (!worldAllows(world, 'wildlife')) return null;
    let best = null,
      bestD = reach;
    for (const c of critters) {
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestD && c.species && (c.kind !== 'firefly' || c.light > 0.3)) [best, bestD] = [c, d];
    }
    return best;
  }
  /** Catches the creature at a point: it leaves the canvas and its kind is returned, or null. */
  function catchAt(x, y, reach) {
    const c = near(x, y, reach);
    if (!c) return null;
    critters = critters.filter(other => other !== c);
    if (!critters.length) refillAt = performance.now() + between(Math.random, REST);
    dirty = true;
    return { kind: c.kind, species: c.species, x: c.x, y: c.y };
  }
  // The falling petal within reach of a point, nearest first, when petals can be caught: in the
  // blossom festival, with motion, where petals fall. Not one still above the yard.
  function petalNear(x, y) {
    if (event !== 'blossom' || season !== 'spring' || reduced.matches || !worldAllows(world, 'seasonalEffects'))
      return null;
    let best = null,
      bestD = Math.max(14, 18 * scale);
    for (const f of fallers) {
      const d = Math.hypot(f.x - x, f.y - y);
      if (f.y >= 0 && d < bestD) [best, bestD] = [f, d];
    }
    return best;
  }
  /** Catches the falling petal at a point: it leaves the fall and twirls into a glint, and its
   * point is returned, or null. */
  function catchPetal(x, y) {
    const f = petalNear(x, y);
    if (!f) return null;
    fallers = fallers.filter(other => other !== f);
    twirls.push({ x: f.x, y: f.y, since: performance.now(), tint: f.tint });
    dirty = true;
    return { x: f.x, y: f.y };
  }
  return {
    resize,
    rest,
    wake,
    set,
    frame,
    busy,
    lively,
    near: (x, y, reach) => !!near(x, y, reach),
    /** Where the creature nearest a point within `reach` is ({x, y}), or null. */
    whereNear(x, y, reach) {
      const c = near(x, y, reach);
      return c && { x: c.x, y: c.y };
    },
    catchAt,
    nearPetal: (x, y) => !!petalNear(x, y),
    catchPetal,
    gather,
    shower: showers,
    sunlit: sunlights,
    shoot,
    flare,
  };
}
