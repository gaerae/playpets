// Puts the painted backdrop on the yard: the sky behind the sun, moon and clouds, the land in
// front of them, and each drifting cloud. They are painted once and stand still; they are painted
// again only when the light changes (the time of day, the weather, the season) or the yard
// changes size, and the new painting fades in over the old one. Nothing here runs in between
// (docs/standards/performance.md). The colours come from the stylesheet (scenery.css and the
// season's), read off the yard after sky.js has set them.
import { seeded } from '../core/math.js';
import { paintLand } from './backdrop.js';
import { paintCloud, paintSky } from './clouds.js';
import { CLOUD_LAYOUTS, dayLook, yardDay } from './days.js';
import { environmentLook, paintEnvironment } from './environment.js';
import { paintFronts } from './fronts.js';
import { lightFor, readPalette } from './palette.js';
import { worldAllows, worldFor, worldHasSoil } from './worlds.js';

// Canvas pixels per yard pixel: sharp on a dense screen, but never more than this many in all,
// so a large window does not hold a huge picture. The sky is soft and needs fewer.
const MAX_PIXELS = 4.2e6;
const FADE_MS = 2400;

function sized(canvas, w, h, density) {
  const ratio = Math.min(density, Math.sqrt(MAX_PIXELS / (w * h)));
  canvas.width = Math.max(1, Math.round(w * ratio));
  canvas.height = Math.max(1, Math.round(h * ratio));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

// The picture a scene needs: its land.
const wanted = scene => environmentLook(scene).art;

/** A new painting laid over the one before, fading in; the one before goes once it is covered. */
function hang(slot, canvas, fade) {
  const before = [...slot.querySelectorAll('canvas')];
  slot.append(canvas);
  if (!fade || !before.length) {
    for (const old of before) old.remove();
    canvas.classList.add('shown');
    return;
  }
  // Painted while hidden, shown on the next frame, so the fade runs.
  requestAnimationFrame(() => canvas.classList.add('shown'));
  setTimeout(() => {
    for (const old of before) old.remove();
  }, FADE_MS + 100);
}

export function createEasel(yard, reduced, geometryChanged = () => {}) {
  const sky = yard.querySelector('.paint-sky'),
    land = yard.querySelector('.paint-land'),
    garden = yard.querySelector('.garden-layer'),
    clouds = [...yard.querySelectorAll('.cloud-lane .cloud')];
  let last = '',
    scene = null,
    timer = null,
    paintedWorld = null,
    // The yard rests (rest.js): nothing is painted until it wakes.
    resting = false;
  // Keep only the current picture decoded (about 6 MB).
  const images = new Map();
  const loading = new Set(),
    failed = new Set();
  const skyImages = new Map();
  let skyRequested = false;
  // The sky's cloud pictures, only for a place with a sky, and one repaint once all are in.
  function loadSky() {
    if (skyRequested) return;
    skyRequested = true;
    const names = ['cumulus', 'wisps', 'small', 'overcast'];
    let pending = names.length;
    for (const name of names) {
      const image = new Image();
      image.onload = image.onerror = () => {
        if (image.naturalWidth) skyImages.set(name, image);
        if (--pending) return;
        last = '';
        paint();
      };
      image.src = new URL(`../art/sky/${name}.webp`, import.meta.url).href;
    }
  }
  function loadEnvironment(name) {
    if (images.has(name) || loading.has(name) || failed.has(name)) return;
    loading.add(name);
    const image = new Image();
    const settle = ok => () => {
      loading.delete(name);
      if (ok) images.set(name, image);
      else failed.add(name);
      if (scene && wanted(scene) === name) {
        last = '';
        paint();
      }
    };
    const sources = worldFor(scene.world).imageSources;
    image.src = sources
      ? sources[name.slice(name.lastIndexOf(':') + 1)]
      : new URL(`../art/environments/${name}.webp`, import.meta.url).href;
    // Painted once decoded, as raster.js does: a picture only loaded is decoded inside the first
    // drawImage, on the main thread (a 1536 x 1024 picture, a frame of up to 90 ms). decode() works
    // it out off the main thread, and fails as the load would.
    image.decode().then(settle(true), settle(false));
  }
  function paint() {
    const w = yard.clientWidth,
      h = yard.clientHeight;
    if (resting || !scene || !w || !h) return;
    const density = Math.min(2, window.devicePixelRatio || 1),
      style = getComputedStyle(yard),
      pal = readPalette(name => style.getPropertyValue(`--${name}`).trim()),
      // Today's clouds (days.js): a new day begins with the morning, when the scene repaints anyway.
      layout = CLOUD_LAYOUTS[dayLook(yardDay(Date.now())).clouds],
      key = JSON.stringify([w, h, scene, pal, density, layout]);
    if (key === last) return;
    const art = wanted(scene);
    // The picture on the wall stays until the next has decoded: no flash of the painted
    // fallback, and fishing is not ended by a switch there and back.
    if (loading.has(art)) return;
    const fade = !!last && paintedWorld === scene.world && !reduced.matches && last.startsWith(`[${w},${h},`);
    paintedWorld = scene.world;
    last = key;
    const skyCanvas = document.createElement('canvas');
    const skyContext = sized(skyCanvas, w, h, Math.min(1, density));
    if (worldAllows(scene.world, 'sky')) paintSky(skyContext, w, h, pal, scene, skyImages, layout);
    hang(sky, skyCanvas, fade);
    const landCanvas = document.createElement('canvas');
    const landContext = sized(landCanvas, w, h, density),
      image = images.get(art);
    const illustrated = !!image;
    for (const name of images.keys()) if (name !== art) images.delete(name);
    const mode = illustrated ? 'illustrated' : 'painted',
      previousMode = yard.dataset.environment;
    yard.dataset.environment = mode;
    // Before the first painting the field already follows the picture's geometry (field.js), so a
    // painted land from the start moves the field too.
    if ((previousMode ?? 'illustrated') !== mode) geometryChanged();
    if (illustrated) paintEnvironment(landContext, image, w, h, scene);
    else if (worldAllows(scene.world, 'sky')) paintLand(landContext, w, h, pal, scene);
    else {
      landContext.fillStyle = '#9a7754';
      landContext.fillRect(0, 0, w, h);
    }
    hang(land, landCanvas, fade);
    paintFronts(garden, landCanvas, w, h, illustrated ? image : null);
    // Each drifting cloud, at the size it is shown.
    const lit = lightFor(scene.period, scene.weather);
    clouds.forEach((cloud, i) => {
      const cw = cloud.clientWidth,
        ch = cloud.clientHeight;
      if (!worldAllows(scene.world, 'sky') || !cw || !ch) return;
      const ctx = sized(cloud, cw, ch, density);
      ctx.clearRect(0, 0, cw, ch);
      const layer = skyImages.get(scene.weather === 'clear' ? (i % 2 ? 'wisps' : 'small') : 'overcast');
      if (layer) {
        ctx.globalAlpha = scene.period === 'night' ? 0.22 : scene.period === 'evening' ? 0.65 : 0.9;
        ctx.drawImage(layer, 0, 0, cw, ch);
      } else paintCloud(ctx, cw / 2, ch * 0.95, cw * 0.9, ch * 0.72, pal, seeded(61 + i * 7), lit);
    });
  }
  // A yard being resized is painted again once it has settled.
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(paint, last ? 250 : 0);
  }).observe(yard);
  return {
    /** The screen's density changed: paints again at the new one. */
    repaint: paint,
    /** The yard rests: the paintings let go of their pixels (about 20 MB at most) and stay
     * unpainted; the pictures they are painted from stay decoded for waking. */
    rest() {
      resting = true;
      clearTimeout(timer);
      last = '';
      for (const canvas of [...sky.querySelectorAll('canvas'), ...land.querySelectorAll('canvas'), ...clouds])
        canvas.width = canvas.height = 0;
    },
    /** Paints the scene again at once, before the yard is drawn, in place of what was let go. */
    wake() {
      if (!resting) return;
      resting = false;
      paint();
    },
    /** The light changed (or may have): paints again if what it shows is different. */
    set(next) {
      scene = {
        world: next.world ?? 'woodland',
        period: next.period,
        weather: next.weather,
        season: next.season,
        event: next.event ?? null,
      };
      yard.dataset.world = scene.world;
      yard.dataset.sky = String(worldAllows(scene.world, 'sky'));
      yard.dataset.soil = String(worldHasSoil(scene.world));
      yard.dataset.scenery = String(
        ['sky', 'weather', 'wildlife', 'seasonalEffects'].some(capability => worldAllows(scene.world, capability)),
      );
      if (worldAllows(scene.world, 'sky')) loadSky();
      // A failure holds while its picture is wanted (the light changes often), and is forgotten
      // once another is: wanted again, it may load now.
      const art = wanted(scene);
      if (!failed.has(art)) failed.clear();
      loadEnvironment(art);
      paint();
    },
  };
}
