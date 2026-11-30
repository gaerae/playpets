// Views that need more room than a small window gives (window.js marks one `compact`: 640px wide
// or 480px tall and under). There a view's parts would not fit together: it would scroll inside its
// own scrolling dialog, and at the smallest size show next to nothing. Such a view says so instead,
// with Reset window size, and opens once the window has its usual size; a window made small closes
// it. Design: docs/design/2026-11-09-a-winter-to-share.md (follow-up 2026-12-01).

import { t } from './i18n.js';
import { call, toast } from './state.js';

/** Whether the window is small (window.js `compact`). */
export const smallWindow = () => document.body.classList.contains('compact');

// How long Reset window size waits for the window it asked for; a resize after that is the
// person's own and opens nothing.
const FIT_WAIT_MS = 1500;
let waiting = null;

function stopWaiting() {
  if (!waiting) return;
  clearTimeout(waiting.timer);
  globalThis.window?.removeEventListener('resize', waiting.resized);
  waiting = null;
}

/** In a small window, says `message` with Reset window size, which opens the view with `open` once
 * the window is no longer small. Returns whether the window was small (and nothing opened). */
export function needsRoom(message, open) {
  if (!smallWindow()) return false;
  toast(message, {
    action: {
      label: t('win.fit'),
      run: async () => {
        stopWaiting();
        // window.js listens first and has already marked the page small or not.
        const resized = () => {
          if (smallWindow()) return;
          stopWaiting();
          open();
        };
        waiting = { resized, timer: setTimeout(stopWaiting, FIT_WAIT_MS) };
        globalThis.window?.addEventListener('resize', resized);
        await call('windowFit');
      },
    },
  });
  return true;
}

/** Closes `dialog` when the window becomes small. Called from the dialog's setup, after window.js's. */
export function closeWhenSmall(dialog) {
  globalThis.window?.addEventListener('resize', () => {
    if (dialog.open && smallWindow()) dialog.close();
  });
}
