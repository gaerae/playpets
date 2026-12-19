// How a desktop friend goes to each place the backend's layout gives it (core/ticker.js moveTo).

// A stroll's steps come every 40 ms (TICK in overlay.rs); a friend glides from one to the next over
// a little longer than that, and longer after a step that came late (core/ticker.js glideFor), so a
// late step never shows a stop.
export const GLIDE_MS = 52;
/** How long the friend `view` takes to reach the place its layout `row` gives. Held, it follows the
 * pointer at once in every window that draws it: the one the drag began in has the press
 * (`view.drag`), and one on another screen, which pointer capture never reaches, hears it from the
 * row (`row.dragging`, overlay.rs). With reduced motion (`still`) nothing glides. A new size (its box
 * `view.box` tall before) moves only the box's top, so it goes there at once and grows from its foot
 * (core/grow.js) instead of sinking below it on the way. */
export function glideMs(view, row, still) {
  const resized = view.box != null && view.box !== row.height;
  return view.drag || row.dragging || still || resized ? 0 : GLIDE_MS;
}
