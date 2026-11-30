// Smaller copies of the pictures the site shows before anything else: its scenes as WebP (from the
// lossless 1536×1024 source PNGs in assets/, about 3 MB each) and a 96 px icon for the tab, the top bar and
// search results (assets/icon.svg wraps the whole 1024 px PNG). Each scene also gets a half-size
// copy, for pictures drawn at card size (the landing's places).
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { dataUrlBytes } from './art-lib.mjs';
import { BACKGROUND_REFERENCES } from './background-specs.mjs';
import { launchBrowser } from './browser-lib.mjs';

const SCENE_QUALITY = 0.82;
const SMALL_WIDTH = 768;

// The places' scenes and each studio kit's reference, once each: a studio card shows the small copy.
export function sceneSources(environments) {
  return [...new Set([...environments, ...Object.values(BACKGROUND_REFERENCES)])].sort();
}

export function siteImagePlan(sources) {
  return {
    scenes: sources.map(source => {
      const name = path.basename(source, '.png');
      return {
        name,
        source,
        destination: `website/public/yard/scenes/${name}.webp`,
        small: `website/public/yard/scenes/${SMALL_WIDTH}/${name}.webp`,
      };
    }),
    smallWidth: SMALL_WIDTH,
    icon: { source: 'assets/icon.svg', destination: 'website/public/icon.png', size: 96 },
  };
}

// Returns the scenes written, for generated.json. Without a browser the site still builds: the
// scenes then show the app's own WebP and the icon is the app's own 1024 px one.
export async function exportSiteImages(launch = launchBrowser) {
  const folder = 'assets/art/environments';
  const sources = (await readdir(folder)).filter(name => name.endsWith('.png')).map(name => `${folder}/${name}`);
  const plan = siteImagePlan(sceneSources(sources));
  await mkdir(path.dirname(plan.icon.destination), { recursive: true });
  let browser;
  try {
    browser = await launch();
  } catch (error) {
    console.warn(`Site images skipped: ${String(error.message).split('\n')[0]}`);
    await writeFile(plan.icon.destination, await readFile('src-tauri/icons/icon.png'));
    return [];
  }
  try {
    const page = await browser.newPage();
    const encode = (source, { width, height, type, quality }) =>
      page.evaluate(
        async ({ source, width, height, type, quality }) => {
          const image = new Image();
          image.src = source;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = width ?? image.naturalWidth;
          canvas.height = height ?? image.naturalHeight;
          const context = canvas.getContext('2d');
          context.imageSmoothingQuality = 'high';
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL(type, quality);
        },
        { source, width, height, type, quality },
      );
    await mkdir(path.dirname(plan.scenes[0].small), { recursive: true });
    for (const scene of plan.scenes) {
      const source = `data:image/png;base64,${(await readFile(scene.source)).toString('base64')}`;
      await writeFile(
        scene.destination,
        dataUrlBytes(await encode(source, { type: 'image/webp', quality: SCENE_QUALITY })),
      );
      // The scenes are 3:2 (1536 × 1024).
      const small = { width: plan.smallWidth, height: (plan.smallWidth * 2) / 3 };
      await writeFile(
        scene.small,
        dataUrlBytes(await encode(source, { ...small, type: 'image/webp', quality: SCENE_QUALITY })),
      );
    }
    const icon = `data:image/svg+xml;base64,${(await readFile(plan.icon.source)).toString('base64')}`;
    const { size } = plan.icon;
    await writeFile(
      plan.icon.destination,
      dataUrlBytes(await encode(icon, { width: size, height: size, type: 'image/png' })),
    );
  } finally {
    await browser.close();
  }
  return plan.scenes.map(scene => scene.name);
}
