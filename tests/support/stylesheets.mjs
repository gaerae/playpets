// The yard page's stylesheets as the page loads them: index.html links src/styles/layers.css, which
// imports each area's file into its cascade layer, in order.
import { readFile } from 'node:fs/promises';

export const LAYERS_FILE = 'src/styles/layers.css';

/** Each stylesheet the yard page loads, in order, with its layer: `[{ file: 'base.css', layer: 'base' }]`. */
export async function yardStylesheets() {
  const css = await readFile(LAYERS_FILE, 'utf8');
  return [...css.matchAll(/@import\s+url\(["']?([\w-]+\.css)["']?\)\s+layer\(([\w-]+)\)\s*;/g)].map(
    ([, file, layer]) => ({ file, layer }),
  );
}

/** The layers in the order layers.css declares them. */
export async function layerOrder() {
  const css = await readFile(LAYERS_FILE, 'utf8');
  return (
    css
      .match(/@layer\s+([\w\s,-]+);/)?.[1]
      .split(',')
      .map(name => name.trim()) ?? []
  );
}
