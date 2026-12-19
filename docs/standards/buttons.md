# Standard: Buttons

Every pressable thing in the page is one of a few kinds. A new button takes a kind, its size and its states from here; it gets no look of its own. `tests/buttons.test.mjs` checks the classes, sizes and states below.

## Kinds

| Kind | Classes | Look | Height | Use for |
|---|---|---|---|---|
| Main | `.button.primary` | ink fill, light words | `--button-md` | the one act that finishes a dialog or a form |
| Second | `.button.secondary`; a message's act `.toast-action` | paper, 1px line | `--button-md`, `.small` `--button-sm`, a message's `--button-xs` | other acts beside it, a row's own act |
| Quiet | `.button.text` | bare, muted words | as Second | Cancel, Back, a way out |
| Chip | `.button.chip`, `.detect-chip`, `.relation-chip`, `.intro-chip`, `.ornament-chip`, `.decorating-kind`, `.letter-reply` | pill, 1px line, `--font-xs` | `--button-xs` | picking or filtering among several, a suggestion |
| Icon | `.icon-button`, `.close-button`, `.send-button`, `.cancel-button`, `.compact-launcher`, `.update-compact`, `.tree-button` | bare picture, a tint under the pointer, `--radius-control` | `--icon-button`; `.quiet` `--icon-button-quiet` | Close, Undo, ⋯, the window buttons, Send |
| Tile | `.play-action`, `.discovery-tool`, `.dress-toggle`, `.trail-follow`, `.starter` | card, a picture above one word | by its grid | an act on the Play board or a tool strip |
| Row | menu rows (`shell.css`), `.view-button`, `.link-button`, `.text-link`, `.panel-tab`, `.companion-toggle`, `.shelf-open` | full width, no edge, `--font-md` 600 | `--button-md`; About's row of small links (`.text-link`) `--button-sm`, a shelf's Show more `--button-xs`, a row that opens a page or folder (`.link-button`) and the small window's section list 40px | a menu, a list or a settings row |
| Dock | `.scene-button`, `.yard-controls-toggle`, `.yard-play-toggle`, `.update-pill` | in the wood dock | `--button-md` | the dock's three buttons; Play is the only one larger and filled |
| Card | `.choice-card`, `.background-card`, `.asset-card`, album picks and tabs | a picture or a short description | by its content | choosing one thing that needs a picture or a line to tell apart |
| Thing | `.yard-pet`, `.decor`, `.snowball`, `.ornament-hook`, `.friend`, `.talk`, `.dress-done`, `.asset-remove`, `.connect-cta` | the drawing itself, or a kind above it in the same element | — | a friend, gift, plant or ornament pressed in the yard or on the desktop |

- Modifiers change a kind, never make a new one: `.small`, `.quiet`, `.danger`, `.push-left`, `.game`, `.view-toggle`, `.menu-destination`, `.tiny-dismiss`, `.remove`.
- A class not in this table fails the test: add it to a kind here first.

## Sizes

| Token | Value | For |
|---|---|---|
| `--button-md` | 36px | every text button, row and dock button |
| `--button-sm` | 32px | a text button in a row or a card (`.small`) |
| `--button-xs` | 28px | a chip, a message's or a list's small act |
| `--icon-button` | 32px | an icon button, Close included |
| `--icon-button-quiet` | 24px | an icon button in a message's line or the window bar |

- A touch screen (`pointer: coarse`) makes every button and icon button 44px.
- Words are `--font-md` 650 in a text button, `--font-sm` in `.small`, `--font-xs` in a chip.

## States

| State | Look |
|---|---|
| Under the pointer | the kind's tint: `--control-hover` on paper; an icon button tints its own ink (`currentColor` 12%) |
| Pressed | gives to 0.96 and springs back (`base.css`, one press rule) |
| Chosen or on | `--control-selected` with `var(--chosen-ring)`, and no other color or weight: a tool in hand, a game being played, a worn part, an album find out, a checked menu row; a picture card adds 1px outside (`tests/readable-controls.test.mjs`) |
| Off | `:disabled` fades to 0.45 and takes no hover; one that says why stays focusable with `aria-disabled` |
| Keyboard | `--focus-ring` outside the button |

## Edges

| Edge | Token | On |
|---|---|---|
| Frame | `--garden-frame-border`: 2px wood (`--garden-rim-width`) | every panel, dialog, Play, the first-run steps, the dock, menus, notices and cards |
| Round edge | `--garden-border`: 2px wood | a round button or picture over the scenery |
| Line | `1px solid var(--line)` | a Second button, a chip, a field, a card, a row |
| Chosen | `var(--chosen-ring)`: 2px inside | anything chosen or on (States) |

- One width for every frame: a 6px panel beside a 2px message read as two designs.
- A frame is never thicker for being larger; depth comes from the shadow (`--shadow-garden`).

## Words and pictures

- An icon alone only for an act everyone knows: Close ×, Undo ↶, ⋯ for more, the window buttons, Send. It says its name aloud and under the pointer (`data-i18n-aria-label` and `data-i18n-title`, or `aria-label` and `title` from the string tables).
- Otherwise a picture and one word, or a word.
- A button made in code is `dom.js newButton(className)`; a Close is `closeButton()`; an icon is `icons.js icon(name)`.
- Undo sits where a Close sits and looks like one: a quiet icon button in the message's line.

## Change history
- 2026-12-19 First version: ten kinds, three heights, two icon sizes and one set of states, from an inventory of every button in the mock yard
