// Santa's sack: in the days of an event's sack (events.json `sack`, the ten days before Christmas
// for the winter lights), the first minute the yard is seen each day, every gift of the event not
// yet received waits in the album at once (garden.rs sack). A person away on the holidays still has
// them all for Christmas, the sleigh's guests among them. A card with the sleigh says how many.

import { t } from '../core/i18n.js';
import { systemSouth } from '../core/season.js';
import { unseen, whenSeen } from '../core/seen.js';
import { call, data } from '../core/state.js';
import { everyMinute } from '../core/ticker.js';
import { artSvg } from './art.js';
import { markNew, showCard } from './card.js';
import { eventGifts, giftKind } from './catalog.js';
import { giftEvent, sackOn } from './events.js';
import { localDay } from './growth.js';
import { cue } from './sound.js';
import { scene } from './world.js';

// The day the sack was last asked for, so a day asks once; a failed ask is tried again next minute.
let asked = '';

/** Asks the backend for the sack when it comes at `now` and the yard is seen; resolves to the
 * gifts it brought. Null when there is nothing to ask. */
export function askSack(now = new Date()) {
  const g = data.garden,
    today = localDay(now);
  if (!g || asked === today || unseen()) return null;
  const event = giftEvent(now, systemSouth(), scene.event);
  if (!event || !sackOn(event, now) || eventGifts(event).every(kind => g.received?.includes(kind))) return null;
  asked = today;
  return call('santaSack', today, event)
    .then(sack => {
      // The gifts are in the album already: a yard hidden while asking gets the card once seen.
      if (sack?.length) whenSeen(() => showSack(sack));
      return sack;
    })
    .catch(() => {
      asked = '';
      return null;
    });
}

// The card: the sleigh that crosses the moon on Christmas night, and how many gifts it left.
function showSack(sack) {
  const sleigh = giftKind('xmas_tree')?.night?.sleigh;
  cue('gift');
  markNew('gift');
  // How many came, and that they wait in the album, is the news: it stays in view, and the card
  // leads to the Gifts book, open at the first of them.
  showCard(
    sleigh ? artSvg(sleigh) : '',
    t('decor.sack_title'),
    t('decor.sack', { count: sack.length }),
    false,
    'gift',
    null,
    { keep: true, added: true, kind: sack[0]?.kind },
  );
}

/** Wiring: the sack is looked for as the yard opens, then once a minute. Called once, by app.js. */
export function setupSantaSack() {
  // The ticker first wakes at the next whole minute; a yard opened on a sack day looks now.
  askSack();
  everyMinute(askSack);
}
