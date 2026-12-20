# Standard: Page code structure

## Applies to
- All page code under `src/`:
  - the yard window (`index.html`, `app.js`, `core/`, `yard/`, `panel/`, `styles/`)
  - the desktop overlay window (`overlay.html`, `overlay/`)
- Not covered: test code in `tests/` and development tools in `scripts/`.
  - They run in Node, where page initialization order does not matter.
  - Oxlint and Oxfmt still apply to the whole repository.

## Rules
### Modules
- A module does not touch the page when it is imported.
  - Button wiring, timers, and creating canvases and observers go inside `setup…()` functions.
  - Only the entry points (`src/app.js`, `src/overlay/overlay.js`) call those functions.
  - Computing pure values at module level (such as a list built from strings) is fine.
- Every module but the two entry points imports without a page.
  - Nothing at its top level reads `window`, `document`, `matchMedia` or the bridge, so Node can import it and test its logic.
  - Read them inside functions, where they are available.
- Modules do not import each other in a cycle.
- When a lower layer (a drawing module such as `yard/views.js`) needs behavior from a higher layer (play, opening a panel), it receives the function as a `setup` argument instead of importing it.
- The `import` paths and names in a new module match what the imported file actually exports.
- Do not write sentences shown on the page in code; use keys from the strings table ([i18n standard](i18n.md)).
- Markup written as a string (`innerHTML`, `outerHTML`, `insertAdjacentHTML`) carries only the app's own art and fixed tags.
  - Words go in afterwards with `textContent`, a friend's above all ([SECURITY.md](../../SECURITY.md): replies are drawn as plain text).
  - Each module that writes markup is listed, with how many times, in `tests/markup.test.mjs`; a new write is added there by hand.
- Loops and animations that redraw the page follow the [performance standard](performance.md).

### Yard pixels
- The yard is framed anew when its size changes, when its land is drawn the other way and when another place shows.
  - Its size changes with the window, the side panel, and small or full; the window's own `resize` event misses most of these.
  - Friends and what stands on the ground keep field places (0 to 1); the picture's water, furniture and stations follow its frame, which scales differently.
- Keep a place in field or picture units; turn it into yard pixels when it is drawn.
- Whatever keeps yard pixels follows a new frame through `refit()` in `src/app.js`, the one list run on all three changes:
  - placed again from the frame as it is now (the room's light and dust, the rainbow's end, a card beside its tag);
  - drawn again with the ground (`redrawGround()`);
  - or, for work a friend was sent to in pixels, cancelled through `cancelYardWork()`, and what it held goes back (a seed to the hand).
- What is in the hand (a flower, a gift or a tree being dragged) is let go in `refit()` before the ground is drawn: the drag measured the old frame, so it goes back to its place and its drop keeps nothing.
- The friends' bubbles are stacked again by the yard's `ResizeObserver` (`views.js`), after each friend is placed.
- Something already moving ends gently rather than jumping: a mark fades, a friend left on furniture fades in on the floor beside it (`yard/resettle.js`).
- A module that measures the yard and writes a position on the screen is listed in `tests/reframe.test.mjs` with how it follows; a new one fails that test until it is.

### Styles
- `index.html` links one stylesheet, `layers.css`, which imports the others in this order, and new rules go in the file for their area:
  1. `base.css`
  2. `shell.css`
  3. `scenery.css`: what stands behind the friends: the sky's and land's colours (read by the painter in `src/yard/easel.js`), the sun and moon, clouds, weather
  4. The yard's files:
     1. `yard.css`: the frame and the field
     2. `friends.css`: bodies, tags, bubbles, agent dots
     3. `garden.css`: plants, gifts and their effects, digging
     4. `answer.css`: how a flower, tree or gift answers a press, in the yard and on the desktop
     5. `worn.css`: what gifts wear (lights, ornaments, a snowman's dress), shared with `overlay.html`
     6. `caption.css`: the scene picker, view controls and hint
     7. `tools.css`: the toolbar and the games' menu
     8. `welcome.css`: an empty yard's card
     9. `play.css`: games and fishing
     10. `compact.css` last: responsive changes at small window sizes
  5. The panel's files:
     1. `panel.css`: the panel and what every tab uses
     2. `invite.css`
     3. `friend.css`: the Friend tab's head and menu
     4. `chat.css`: the conversation and the message box
     5. `settings.css`: the Settings sheet and the AI connection dialog's choices
  6. `dialog.css`
- A small window's variant of a rule (`body.compact`) goes beside it, at the end of the same file.
- `compact.css` holds the small-window variants of the yard, the dock and its menus.
- Responsive changes to the panel go at the end of the panel file that owns the element, after that file's own rules, not in `compact.css`.
- `layers.css` puts each file in a cascade layer: `base` (`base.css`), `frame` (`shell.css`), `yard` (`scenery.css` to `play.css`), `compact` (`compact.css`) and `panels` (`panel.css` to `dialog.css`).
  - Between layers the later layer wins, whatever a selector's weight: a panel's rule beats the yard's, a small window's beats the yard's.
  - Inside a layer, the order above decides which media rules apply last and which of two equally specific rules wins.
  - A new file is imported in `layers.css` into its area's layer; `tests/ui-style.test.mjs` lists the files of each layer.
  - A later layer's rule also wins where it is less specific, so a component leaves alone what `base.css` sets for a state: a resting value it changes is written `:where(:not(:hover))` or `:where(:not(:focus))` (`chat.css` `.composer-select`), not for every state.
  - A button's cursor comes from `base.css` (`button`, and the default for `button:disabled`); a component on a button sets none, or its disabled buttons would point.
  - The desktop page (`overlay.html`) links `overlay.css`, `worn.css` and `answer.css` itself, without layers and without `base.css`.
- Style select boxes completely instead of relying on the engine's default look. One stylesheet has to look the same in WebKit (macOS, Linux) and WebView2 (Windows).

### Stacking
- What stands over what takes a named step from `base.css`, never a new number:
  - `--z-*` for the window, bottom to top: the dim behind Settings, a sheet, the drag strip, the yard's messages, the dock panels, the dock, what opens over the dock, a menu, the resize corner.
  - `--z-yard-*` inside the yard, which stacks on its own (`isolation: isolate` in `yard.css`).
- Friends, plants and gifts in the yard take depths 1 to 101 from `depthAt` (`yard/field.js`), set by script; `--z-yard-float` stands over all of them.
- A bare number from −4 to 6 only orders the parts inside one thing (the sky's layers, a dialog's pieces).
- The desktop page's stylesheets use bare numbers, since it does not load `base.css`.

### Sizes, surfaces and window tiers
- The interface takes its colours from tokens in `base.css`, each with a light and a dark value.
  - Words on their surfaces keep 4.5:1 in both schemes (`tests/contrast.test.mjs` lists the pairs).
  - A themed surface (the decorating night) names its palette as tokens on its own root.
  - Drawn things keep colours of their own: `scenery.css`, `garden.css`, `play.css` and the marks the test lists (the sun dot, the state dots, glows, particles, the decorating scene).
- A size of words is one step of the type scale in `base.css`; nothing a person reads is under 11px.

  | Token | Size | Used for |
  |---|---|---|
  | `--font-xs` | 11px | badges, counts, notes under a row |
  | `--font-sm` | 12px | small-window rows, secondary labels |
  | `--font-md` | 13px | body text, buttons, rows |
  | `--font-base` | 14px | panel titles, names |
  | `--font-lg` | 15px | a card's title |
  | `--font-xl` | 17px | a dialog's title in a small window |
  | `--font-display` | 18px | a dialog's title |

- Drawn marks (a heart on a tag, a bite, a plus, a sparkle) keep their own sizes; they are pictures, not words.
- Each kind of surface takes its width and shadow from one token, wherever it was opened from:

  | Surface | Width | Shadow |
  |---|---|---|
  | Dock panel: Place & atmosphere, Play, Friends & settings | `--dock-panel-width` (360px) | `--shadow-dock` (also the right-click menu) |
  | Menu opened from a control | its content | `--shadow-menu` |
  | Sheet beside the yard: a friend, Invite | `--sheet-width` (440px) | `--shadow-sheet` |
  | Settings over the yard | `--settings-width` × `--settings-height` (720 × 560px) | `--shadow-settings` |

- Play in a full window is a dock panel as wide as a sheet (`--sheet-width`): winter's five Together tiles share one row there, every name whole.

- A border is one of a few kinds (`tests/ui-style.test.mjs`); a drawn mark (a chevron, a bobber, a decoration) keeps its own:

  | Kind | Border | Used for |
  |---|---|---|
  | Frame | `--garden-frame-border` (2px wood); the bars, messages and dropdowns on the yard take it from one rule in `shell.css` | every panel, dialog, Play, the first-run steps, the dock, the window buttons, notices, cards, menus |
  | Round edge | `--garden-border` (2px wood) | a round button or picture over the scenery: the small window's corner buttons, a place picture |
  | Line | `1px solid var(--line)` | a control, a field, a card, a row, a chip |
  | Chosen | `var(--chosen-ring)` on `--control-selected` (a picture card: its own edge in `--chosen-rim` and 1px outside it, two pixels like the ring) | the tool in hand, a pressed tile, a chosen place, card or friend |

- Every Close is `base.css .close-button`, a bare × at one size, a rounded square (`--radius-control`) under the pointer and the keyboard like every icon button; a message's is `.close-button quiet`. It says Close aloud and under the pointer (`data-i18n-aria-label` and `data-i18n-title` of `common.close`); one made in code is `dom.js closeButton()`.
- Every `<button>` in `index.html` says its `type`.
- One way for each common thing (`tests/consistency.test.mjs`):

  | What | Use | Why |
  |---|---|---|
  | Escape | `keys.js onEscape(run, target)` | skips a key that ends a composition and one already answered; call `preventDefault()` when it closes something, so the window does not leave fullscreen too |
  | Undo on a message | `toast(message, { action: { label, icon: 'undo', run } })` | a quiet icon button like the message's ×, named aloud and under the pointer |
  | A failure | `state.js showError(e, fallback, say)` | says the backend's sentence or the fallback (inside `say`'s sentence when given), and puts a page's own error in the problem report |
  | A press outside closes it | `menu.js onPressOutside(inside, close)` | listens in the capture phase, so a friend, a gift or a plant that stops its own press still closes it |
  | The menu key | `keys.js isMenuKey(event)` | the ContextMenu key and Shift+F10, alike everywhere |
  | A button made in code | `dom.js newButton(className, type)` | always says its `type`, like the ones in `index.html` |
  | An icon made in code | `icons.js icon(name)` or `setIcon(el, name)` | one drawing per name; `icons()` runs once per entry point |
  | Which of a group is pressed | `dom.js pressOnly(buttons, isOn)` | writes `aria-pressed` only where it changed |
  | The small window | `dom.js isCompact()` | one reading of body's `compact` |
  | A notice line kept while read | `state.js` `keepLine` | held while the keyboard is on it; under the pointer, a few times over |
- Every control moves alike: `transition: var(--control-transition)` at one quick pace (`--duration-quick`), one spring (`--ease-spring`), and one press in `base.css` (it gives to 0.96 and springs back; rows and menu items keep a 1px nudge). A new control joins that rule instead of a press of its own.
- An AI kind, a relationship and a look are one `.choice-card`: the same line, corner and hover; a kind keeps only its size and spacing.
- Code text is `--font-mono`; a Play tile's shadow is `--shadow-tile`, lifted `--shadow-tile-hover`.
- A weight is 400, 500, 600, 650, 700 or 800; a corner is a `--radius-*` token, except drawn marks.
- A Settings section names a group only when it has two or more: Friends & AI and About PlayPets do, Language & startup and Coding tools open on their rows or a lead line.

- A media query on the window's size uses one of these tiers:

  | Tier | Query | What changes |
  |---|---|---|
  | Small window | `max-width: 640px`, `max-height: 480px` | `body.compact` (`src/window.js`); dialogs fill the window |
  | Small but wide | `min-width: 480px` | a small window's sheets keep their width instead of spanning it |
  | Tiniest | `max-width: 400px`, `max-height: 280px` | notes, pictures and suggestions give way to the controls |
  | Narrowest | `max-width: 360px` | icons beside names give way |
  | Wide | `max-width: 1100px`, `min-width: 640px` | the header's subtitle; the empty yard's four picks |
  | Short | `max-height: 720px` | the scene panel's places keep to one row, the menu's three places sit side by side and the album's large picture is smaller, so Weather, Sound, Quit and a kind's hint still fit |

- A new tier changes the list in `tests/ui-style.test.mjs` and this table together.

### Shortcuts, menus and classes
- A keyboard shortcut is a row in `SHORTCUTS` (`src/core/keys.js`).
  - The module that owns the action registers it with `onShortcut`.
  - The macOS menu bar (`src-tauri/src/menu.rs`) shows the same key.
- What opens from a button uses `dropdown` (a panel) or `popup` (a menu, with arrow keys) from `src/core/menu.js`, so every menu opens, closes and moves focus the same way.
- Each class on the yard element has one owner.
  - The scene (`yard/sky.js`) sets only its own classes: `period-…`, `weather-…`, `season-…`, `event-…`, `look-…` and `moon-full`.
  - The module that sets `aiming` (`care.js`), `playing` (`play.js`), `can-catch` (`catch.js`) or `moment-…` (the sky's moments, set by `showMoment` in `sky.js`) owns that class and removes it again.
  - No other module adds or removes it, and the scene's updates leave it in place.
- A menu whose rows come from something in code is built from a table, not written in the markup.
  - The Games menu is built from the games' rules (`RULES` in `yard/play.js`: icon, name, tooltip), so a new game adds no markup.

### Example

```js
// panel/example.js — does nothing when imported.
import { t } from '../core/i18n.js';
import { $, call, guard, toast } from '../core/state.js';

export function setupExample({ refresh }) {
  $('example-button').onclick = guard(async () => {
    await call('exampleCommand');
    await refresh();
    toast(t('toast.example_done'));
  });
}
```

- In `app.js`, add `setupExample({ refresh });` next to the other `setup` calls.

## Recommendations
Follow these when you can. When you cannot, say why in the PR.
- Shapes:
  - The yard menu and task panels use `--panel-surface` and `--radius-garden` (14px); a field or a card inside them uses `--radius-control` or `--radius-card`.
  - Buttons, fields, close and overflow actions use `--radius-control` (5px).
  - Content cards use `--radius-card` (6px).
  - Reserve round shapes for switches, status marks and filter chips.
  - Keep a panel as one surface; divide settings rows with rules instead of nested cards.
- Tabs:
  - Related views use short tab labels with one selected state and a visible keyboard focus ring.
  - Friends, Settings and Window are peer management tabs.
  - Destinations within a tab are actions, clear at rest.
  - Keep tab navigation outside the scrolling body and show only the selected group.
- Colours:
  - A colour that several rules use for the same thing is a token in `base.css`: its light value in `:root`, its dark value in the dark `:root`.
  - A rule that uses such a token needs no dark override.
  - A token that only dark rules need (each light rule has a colour of its own) has only a dark value, and only dark rules read it.

| Role | Use | Shape and state |
|---|---|---|
| Task panel | Friend, Invite, Settings | One `--panel-surface` with `--radius-garden`; divide content with spacing and rules |
| Action | Save, import, menu tools | `--radius-control`; fill only a primary or selected action, hover with `--control-hover` |
| Icon action | Close, overflow, back, Undo | `--radius-control` at `--icon-button` (32px), a message's at `--icon-button-quiet` (24px); coarse pointers get 44px. Leave the resting surface clear ([buttons](buttons.md)) |
| Navigation | Menu destinations | Text at rest with a subtle hover surface |
| View tabs | Management groups, album books | Short labels, one selected state, fixed navigation above the selected body; do not wrap tab labels |
| Filter | Pet kind and similar multi-choice filters | `--radius-pill`, selected with `--control-selected` and `--chosen-ring` |
| Field | Search, selects, text entry | `--field-surface`, `--radius-control`, a visible label and keyboard focus |

## Exceptions
| When | How |
|---|---|
| An external library initializes itself when imported | Explain the reason in the PR description; a maintainer approves it. No library does this today |
| A module that is not an entry point has to listen to a page-wide event | Register it in that module's `setup`, and note it in the call-order comment in `app.js` |

Breaking a rule without recording an exception is a violation, not an exception.

## Rationale
- The page has no build tool; the browser reads the ES modules directly.
- If a module touches the page the moment it is imported, import order becomes initialization order, and a cycle means reading values that are not ready yet.
- When one entry point owns the order and the rest only export functions, each module can be tested on its own.
- Based on: decision “[Page modules run nothing on import and do not import each other in cycles](../decisions/2026-09-30-page-modules-run-nothing-on-import.md)”

## Automated checks
- `tests/modules.test.mjs` catches:
  - import cycles
  - code that runs on import in modules other than entry points
  - a module other than an entry point that cannot be imported without a page
  - mismatched import paths and names
  - a stylesheet the page names that does not exist
- `tests/ui-style.test.mjs` catches:
  - select box appearance, button shape rules, the panel tabs as siblings
  - other cross-engine rules: no sideways overscroll, the system font, the yard filling its window at small sizes
  - a declaration always replaced by a later rule for the same selector (such as a media rule written before the base rule it is meant to change)
  - a custom property a stylesheet reads that no stylesheet defines and no code sets
  - a token with only a dark value read by a rule that is not dark
  - a font size off the type scale, and a media query on the window's size off the tiers
  - a colour written into a rule instead of a token, outside the drawn things
  - a stylesheet the yard page loads outside its layer, or out of order
  - a z-index that is neither a step of the stacking scales nor a small order inside one thing
- `tests/reframe.test.mjs` catches:
  - a module that measures the yard and writes a position on the screen without saying how it follows a new frame
  - a new size, land or place that does not run the whole `refit()`, or a `refit()` missing what a module says it calls
  - something in the yard placed again on the window's own `resize`
- `tests/contrast.test.mjs` catches words that fall under 4.5:1 on their surface in either scheme.
  - It does not check whether two different selectors compete for one element after rules are reordered; review that when you move rules between files.
- `tests/i18n.test.mjs` catches Korean left in page code and markup, and keys missing from the table.
- `tests/markup.test.mjs` catches:
  - markup written as a string in a module not on its list, or more often than listed
  - a sentence, a name or someone's words put into such markup
- Oxlint in `pnpm run lint:oxlint`:
  - Correctness checks for JavaScript, TypeScript and Vue script blocks; warnings fail the command.
  - Beyond correctness: `eqeqeq`, `no-undef`, `prefer-const` and the other JavaScript checks of Biome's recommended set, which the repository used before.
  - It does not read CSS or JSON.
  - `.oxlintrc.json` excludes generated copies and local output.
  - The website build and review cover Vue template correctness.
  - Conditional expressions whose branches both call functions are allowed for the existing canvas drawing code.
  - Keep intentional snapshots of live DOM collections when fixing spread warnings.
- Oxfmt in `pnpm run lint:js` (`oxfmt --check`): formatting and import sorting for JavaScript, TypeScript, CSS and JSON.
- Biome in `pnpm run lint:css` (`biome.jsonc`): Biome's recommended CSS checks (unknown properties, invalid values, duplicate selectors and the like); warnings fail the command.
  - It reads only CSS; its formatter and import sorting are off, so Oxfmt stays the one formatter.
  - `noDescendingSpecificity` is off: it would order unrelated components by specificity across a file.
  - It stays at 2.5: 2.6.3 crashes with an access violation on Windows on Arm, and `.github/dependabot.yml` ignores newer versions.
  - Before raising it, check that `pnpm run lint:css` passes on the `windows-arm64` CI job.
  - An `!important` that has to win (`[hidden]`, a paused page, reduced motion) carries a `biome-ignore` comment with its reason.
- JSON has no linter; Oxfmt formats it and the repository's tests check the files they read.
- Oxlint runs first, then Oxfmt, then Biome. None of them replaces the repository-specific tests.
- `tests/lint-config.test.mjs`:
  - broken page, tooling, test and Vue script fixtures fail Oxlint, while generated outputs are skipped;
  - Oxfmt formats JavaScript, CSS and JSON and leaves HTML, SVG, Vue and Markdown as written;
  - a broken CSS fixture fails Biome, and Biome does not read JavaScript.

All of these run with `pnpm test` and `pnpm run lint`, and CI runs the same commands.

## Change history
- 2026-10-01 First version — moved from "Where code lives" in CONTRIBUTING and organized as rules
- 2026-10-10 Every module but the entry points imports without a page; menus from `core/menu.js`; one owner per class on the yard; menus built from tables; corrected what `ui-style.test.mjs` checks; shortcuts from `core/keys.js`; the yard's and the panel's styles split by area
- 2026-10-12 The mini window's changes to the panel go at the end of the panel's files; shared colours as tokens in `base.css` (a recommendation); `ui-style.test.mjs` checks custom properties
- 2026-10-15 Menu and task-panel components share surface, shape and state roles; close actions no longer have a separate circular style
- 2026-10-30 Oxfmt formats and sorts imports in place of Biome, and Oxlint takes over Biome's JavaScript checks; Biome keeps linting CSS alone, and JSON has no linter beyond the repository's tests
- 2026-11-11 A type scale, one width and shadow per kind of surface, named window-size tiers and colours from light and dark tokens, each checked by `ui-style.test.mjs`; contrast pairs checked by `contrast.test.mjs`
- 2026-12-04 Yard pixels follow a new frame through one `refit()`, checked by `reframe.test.mjs`
- 2026-12-19 Borders come in five kinds and every Close is one component, both checked by `ui-style.test.mjs`; one chosen look, one menu row, one stamp, one choice card, one pace; shared helpers for a press outside, the menu key, buttons, icons and pressed groups (`consistency.test.mjs`)
- 2026-12-21 The yard page's stylesheets load in cascade layers from `layers.css`, and stacking takes named steps from `base.css`, both checked by `ui-style.test.mjs`
- 2026-12-21 Markup written as a string carries only art and fixed tags, from listed modules (`markup.test.mjs`)

## Quiet yard controls

### Window and dock
- The landscape fills one freely resizable window, down to 300 × 210.
- In a large window, the dock holds one caption for the current scenery, Play, and Friends & settings.
- Keep the scenery caption to one line.
- Its accessible name and title still describe the Place & atmosphere action.
- Do not repeat a category heading above the current state.

### Small windows and the pointer menu
- At 640 pixels wide or less, or 480 pixels tall or less, hide the dock.
- Right-click empty scenery for Place & atmosphere, Play, Friends & settings, Reset window size and Always on top; on bare ground, Dig here comes first.
- Cmd/Ctrl+Shift+P opens management.
- The pointer menu stays inside the window and scrolls when needed.
- It supports the arrow keys, Home, End and checked pinning.
- Friends and objects keep their own context actions.

### Groups
- Show only the group the person requested.
- Play uses the same four-action board at every size.
- Planting and group games open their own subviews.
- Closing a group or pressing Escape returns to the scenery.
- Friends & settings has three short tabs: Friends, Settings and Window.
  - Keep their tab row fixed and scroll only the selected body.
  - Friends offers chat and invitations.
  - Settings links directly to four tasks.
  - Window holds window and desktop controls.
- Do not repeat scenery or play actions in management, expose every group at once, or reveal controls on hover.

### Back, invite and compact panels
- Back from a settings task opened from the menu returns to its Settings tab.
- The settings shortcut and tray open a task list instead, and Back returns there.
- Invite keeps Import in its header and folds away only the search filters.
- Compact task panels offer fullscreen but do not resize the window on their own.
- Changing window size never changes game rules or ends a game.

### Always on top and fullscreen
- Always on top is an independent saved switch in the pointer menu, Window tab, tray and macOS menu bar.
- Cmd/Ctrl+Shift+M toggles it without resizing.
- Fullscreen is a switch in Window; its name stays the same while it is on.
- Esc dismisses open surfaces before leaving fullscreen.
- Returning to the previous size restores the normal bounds and pinning.
- Transparent targets along the top and the edges move and resize the window.
- In compact layouts, restore focus to a visible opener or the yard.
- The logo belongs in About.
- The scenery shows the time of day, so the yard needs no clock.

### App updates
- App updates are the first group of Settings → About PlayPets, under the app's name; update progress, retry and explicit install-and-restart stay in that group.
- A small window uses a 32px update icon with an unread dot and a version in its accessible name.
- Coarse pointers keep a 44px hit area.
- Opening it goes directly to About PlayPets, with the details open.
- Progress and errors do not steal focus or reopen the task.
- Store-managed packages keep their separate update path.
