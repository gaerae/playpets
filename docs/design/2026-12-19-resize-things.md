# Resizing friends and things (2026-12-19)

Each person likes some things in the yard larger or smaller. A friend, a gift, a flower, a tree or an album find out in the yard can be made larger or smaller one at a time, in the yard and on the desktop, and the window's own scaling still works on top of it. The owner asked for something anyone finds in a few clicks with no explanation.

## Today

| What | Its size comes from | Saved |
|---|---|---|
| Friend | `pet.size` (64–192, step 32) × `zoomFor().friends` × `depthScaleAt` | `pet.size`, set by a slider in the friend's settings |
| Gift, album find out | `giftSize(kind, at, holds)` = catalog size × `GIFT_SCALE` × `propScale(at)` × `findScale` × `zoomFor().friends` | nothing |
| Flower (one bloom or a patch) | its kind's stature and the patch choice × `propZoom` × depth | the patch choice |
| Tree | its stage (age) × `propZoom` × depth (`planted-trees.js treeBox`) | nothing |
| Desktop | the same items as pixel boxes in `desktop/items.rs`, kept by their foot (`from_kept`, `from_bloom`) | positions |

- Every item already has one menu: right-click, the menu key or Shift+F10 (`core/controls.js` `openDecorMenu`, `openPlantMenu`, `openTreeMenu`); a friend's opens from its ⋯.
- The flower menu's one-bloom/patch rows already change an item in place and keep the menu open beside it.

## Approaches

| Approach | Find it | A press by mistake | Keyboard, screen reader | Small window, desktop strip |
|---|---|---|---|---|
| **A size row in the item's menu, reached also from a ⋯ on the item** (chosen) | The ⋯ shows on pointing or focus, and stays on a touch screen; the row is the menu's first | Low: one step a press, and the other button takes it back | Named buttons that say the size | One short row; the menu already fits a compact window |
| A handle on the item's corner | Shows only after a press, and a press already pats or waters | High: the corner is where a small flower is grabbed to move | Needs a second control | The handle covers the name tag and the dock |
| Scroll or pinch over the item | Hidden; needs a sentence to explain | High: the wheel turns while pointing | None | The yard does not scroll; the desktop has nothing to scroll on |

- Claude, Codex and Grok each compared the three and chose the menu row; Codex added the ⋯ so nobody has to know about right-click.
- Per item, not per kind: a per-kind size would change the next gift too, and album finds already size by what they hold.

## Design

- **The control.** The menu's first row is `Size − Medium +`. Each press changes one step and redraws once; the menu stays open and follows the item, like the one-bloom/patch rows. The word in the middle is the size now.
- **Steps.** Five, named with the friend words already in all four languages (`size.xs`–`size.xl`: Tiny, Small, Medium, Large, Huge): 0.5, 0.75, 1, 1.25, 1.5. A friend's five are its 64, 96, 128, 160, 192, so the friend row and the settings slider set the same `pet.size`.
- **The ⋯.** A small icon button (the button standard's quiet icon button) on an item under the pointer or keyboard focus, always shown on a touch screen. It opens the same menu right-click opens.
- **Saved.** A unitless `scale` on `Decor` and `Plant` (`pets/garden.rs`) and `Tree` (`pets/discovery.rs`): one of the five, left out at 1. A save without it loads as Medium; any other number is refused. One backend command next to `moveDecor`, `movePlant` and `moveTree`, as a row of `COMMANDS`.
- **Drawn size.** Catalog or stage × window zoom (`zoomFor`, `propZoom`) × `depthScaleAt` × step. The foot stays where it was, so the item grows up and out from where it stands.
- **Room.** At draw time an item is kept within a share of the yard's height (about 40%, 70% in a short strip) and clear of the name tag (28px), the dock (76px) and the compact bar (42px). The saved step stays, so a larger window shows it again.
- **What else follows the step.** A gift's width in `standsFree`, its hit box (no smaller than about 28px), the snowman's and the Christmas grand drawing's box (`giftSize`, `grandBox`), and the desktop's box (`desktop/items.rs`), which keeps the foot.
- **Cost.** One redraw per press, as a move; nothing added to the frame loop.

## Non-goals

- Free sizes or a drag handle.
- One size for every item of a kind.
- Resizing the yard's scenery (the house, the lake, the stones).

## Left to the builder

- The exact shares and the order of the clamps, checked at the small, compact and full window sizes.
- Where the ⋯ sits on each kind of item, clear of the name tag and a flower's head.
- Whether the friend's settings slider becomes the same row (the step words are the same either way).

## Follow-up (2026-12-19, building it)

- The Size row ends the menu instead of opening it: a menu gives its first row the focus, and a thing's own choices (Talk, Show on desktop) stay first.
- The ⋯ is one button that comes to the corner of the thing under the pointer or the focus (`yard/thing-more.js`). On a touch screen a tap leaves it there until the next tap lands elsewhere, instead of one on every thing. It takes no Tab stop: the menu key and Shift+F10 already open the menu.
- The 28 px reach covers gifts and finds (`props.js` `MIN_REACH`), which get the smallest. A flower's pot and shade are placed by shares of its box, and a tree takes the pointer only on what it draws, so both keep their drawn box.

## Follow-up (2026-12-20, the desktop menu)

- The desktop's right-click menu is the system's own (`menu.rs`), which has no − and + row. It has a **Size** submenu of the five words, the current one checked, just above **Take off the desktop**, which stays the last line wherever it shows (`rows`).
- A choice is saved through the same rule as the yard's (`pets::resize`: a friend's pixels, a thing's scale) and shown with `show_and_save`; the overlay keeps the feet as it does for a change made in the yard.

## Follow-up (2026-12-20, no ⋯)

- The ⋯ on things is gone: the owner found it one more thing on the screen for a menu a right-click already opens. `yard/thing-more.js` and its test are removed.
- In its place the yard's first steps (`hint.js`) teach the menu once, after the first pat: the line above the yard says it and a mouse with its right button lit presses on the first friend (`show-how.js`, `art/ui/right-click.webp`). The first menu opened on a friend or a thing ends it; a yard with something already on the desktop has used the menu and skips it.
