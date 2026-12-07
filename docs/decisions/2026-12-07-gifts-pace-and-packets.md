# Decision: Bring an event's gifts while it is on, and packets once every gift has come

## Context
- An everyday gift comes at most every 2 days, on a day the person plays with a friend (`GIFT_EVERY_DAYS`).
- An event's own gifts came one per gift day, so the winter lights' 13 gifts took at least 26 days. Someone who started on December 1 had eight or nine by Christmas.
- The Christmas sleigh needs the little tree, the baby reindeer and Santa out together (`christmas-night.js` `sleighReady`). It has no date of its own.
- Once every everyday gift had come, friends brought one already received again. That is not sustainable as a reward.
- Gifts and the small finds dug up were easy to confuse, as both were "things".

## Decision
| Rule | What it is | Where |
|---|---|---|
| A gift | Something for the yard a friend sets down (furniture, decorations, a memento) | `pets/garden.rs` `give` |
| A small find | A palm-size thing dug up, kept in the Keepsakes book | `pets/discovery.rs` |
| Event pace | While an event has gifts of its own left, one comes each day of play | `EVENT_GIFT_EVERY_DAYS`, `Garden::gift` |
| Event first | Closeness and wish gifts bring an event's gift before an everyday one | `Garden::thanks`, `Garden::wish_gift` |
| Santa's sack | December 15 to 25, the first time the yard is seen that day: every winter lights gift not yet received waits in the album | `sack` in `events.json`, `Garden::sack`, `src/yard/santa-sack.js` |
| After the set | No gift comes twice: about once a week a friend brings 3 seeds or a sapling; closeness and wish gifts do too | `PACKET_EVERY_DAYS`, `PACKET_SEEDS`, `Garden::packet` |
| Mementos | Still come as themselves | `Garden::thanks` |

- The sack's days are data (`events.json` `sack`), the same north and south of the equator. The page asks once a minute while the yard is seen; the backend checks the days and returns what it put in the album.
- A packet goes to the seed and sapling pockets, never into the yard. With both pockets full, nothing comes and the day stays free.
- The page keeps the same values before the state arrives (`src/core/limits.js` `eventGiftEveryDays`, `packetEveryDays`).

## Consequences
- Positive: the winter lights' gifts, the sleigh's guests first, come in 13 days of play, and all of them by Christmas for anyone who opens the app between December 15 and 25.
- Positive: a complete set keeps something coming that grows the yard: flowers and trees, which have books of their own.
- Negative: the sack gives what play would have brought. Someone who likes to wait for each gift gets the rest at once in those days.
- Neutral: event gifts still come only on their dates; picking a scene calls up the look, not the gifts ([scenes before dates](2026-11-12-scenes-before-dates.md)).

## Alternatives considered
| Alternative | Why rejected |
|---|---|
| Keep bringing duplicates after the set | Furniture twice is no reward, and the box filled with it |
| Stop gifts after the set | Friends would stop bringing anything, and closeness levels would bring nothing |
| A daily everyday gift | Faster to finish the set, and then nothing left to give sooner |
| The sack on December 24 and 25 only | Many people are away on those days; the ten days before give everyone the set for Christmas |
