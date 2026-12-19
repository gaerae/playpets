# PlayPets developer guide

## Overview and audience
- PlayPets is a desktop companion: friends live in a painted yard window and step out onto the desktop to play.
- It stays open all day. Connect an AI to a friend to chat with it; friends react while a coding agent works.
- A Tauri v2 app: the page is web code with no build tool (`src/`), and the backend is Rust (`src-tauri/`).
- Runs on macOS, Windows and Linux.

| Reader | Where to read |
|---|---|
| People who change the code, build integrations or handle releases | This guide |
| People who use the app | The [user guide on the site](https://playpets.gaerae.com/guide/) and the repository [README](../README.md) |
| Contributors (PRs, check order) | [CONTRIBUTING](../CONTRIBUTING.md) |
| AI agents and review bots | [AGENTS.md](../AGENTS.md), a short version of these rules |

- The site also shows these documents, unchanged, under its "Developers" tab.

## Getting started
New here? Read in this order.

1. Get the tests passing and start the app: [Set up a development environment and run the app](getting-started.md).
2. Read the diagram and data flow in [Architecture: PlayPets app](architecture.md). Find the component that owns the part you want to change.
3. Read the standard for the area you change (the standards table under [Area map](#area-map)).
   - Page changes almost always touch Page code structure and Multilingual strings.
   - Backend changes almost always touch Backend locks and threads.
4. Run the checks in the order [CONTRIBUTING](../CONTRIBUTING.md) gives, then open a PR.
5. Add one line to `CHANGELOG.md` for any change users can see.

## Key concepts
- **One app, two windows:**
  - The yard window (the main window) and a transparent desktop window on each monitor that has a friend on it, kept a minute after the last one leaves.
  - Both windows draw only the state the backend holds.
- **Commands and notifications:**
  - The page calls the backend through a single `window.playPets.<command>()`.
  - On a state change, the backend sends the new state (`change`) to the yard window, and the part the desktop draws to each desktop window.
  - Things that happen once are sent as events (`event`), to the windows that act on them.
- **Pets and friends:**
  - A pet is a character file: `pet.json` plus a sprite sheet, in the Codex pet format.
  - A friend is a pet invited into the yard, with a name, a personality, a size and an AI connection.
- **AI connection:**
  - Not needed for ordinary movement, games, gardening and collecting.
  - It lets a friend hold an AI conversation.
  - Claude Code and Codex use their signed-in CLIs.
  - Those CLIs draw on subscription allowances and any paid extra usage. A CLI signed in with an API key can incur separate charges.
  - Ollama, OpenAI, xAI (Grok) and OpenAI-compatible servers use HTTP.
  - Local models have no hosted inference fees.
  - Remote services bill through their provider.
  - API keys saved by PlayPets live only in the OS secure storage.
- **Agent integration:**
  - `playpets hook …` or `playpets mcp` runs the app executable in CLI mode, with no window.
  - CLI mode sends status to the running app through a local HTTP bridge.
  - Node.js is not needed.
- **Strings tables:**
  - Text people read lives in two tables: one for the page, one for the backend.
  - Languages: Korean, English, Japanese and Simplified Chinese.
  - Code uses only keys.
- **Lock rule and page redraws:**
  - The backend never waits on the main thread while holding the state lock.
  - The page redraws frequently only while something moves.
  - Together they prevent freezes and battery drain.

## Area map
Pick a document by what you want to know.

| What you want to know | Document |
|---|---|
| Getting the repo, running tests and starting the app for the first time | [Set up a development environment and run the app](getting-started.md) |
| Root settings, directory ownership, generated files and common maintenance commands | [Repository layout and tooling](repository-layout.md) |
| How the app is built and what calls what | [Architecture: PlayPets app](architecture.md) |
| How coding agents reach the app; CLI, HTTP and MCP specs | [Architecture: coding agent integration](agent-integration.md) |
| Adding a backend command the page can call | [Add a backend command the page calls](how-to/add-a-command.md) |
| Adding, hiding or reordering community discovery links | [Add or change a discovery site](how-to/add-discovery-site.md) |
| Adding a selectable indoor or outdoor place | [Add a place for friends](how-to/add-a-world.md) |
| Adding a fish, a bug, a flower or a gift, a drawing or an effect, or changing the scenery | [Add to the yard](how-to/add-to-the-yard.md) |
| Game poses for any pet (digging, planting, a find, fishing) | [Standard: Pet file format, Game poses](standards/pet-files.md#game-poses) and [Game poses for every pet](design/2026-11-23-game-poses-for-every-pet.md) |
| Reproducing seasonal, game, collection and audio review fixtures | [Visual review](how-to/visual-review.md) |
| Setting up once: the updater key, the GitHub repository, secrets, the Homebrew tap, winget, signing accounts | [Set up the repository, keys and store accounts](how-to/set-up-the-repository.md) |
| Store identity, MSIX submission preparation, Apple certificates and notarization | [Prepare Microsoft Store and Apple signing](how-to/store-and-apple-signing.md) |
| Releasing a new version and distribution channels | [Release a new version](how-to/release.md) |
| Changing the site (intro, user guide, version pages) | [Edit and check the website](how-to/website.md) |
| Changing the site address | [Change the site address](how-to/site-address.md) |
| Adding a language the app speaks | [Add a language](how-to/add-a-language.md) |
| Where to look first when stuck | [Troubleshooting guide](troubleshooting.md) |

Read the standard for an area before you change it.

| Area | Standard |
|---|---|
| Page modules, styles | [Standard: Page code structure](standards/page-modules.md) |
| Buttons: kinds, sizes, states | [Standard: Buttons](standards/buttons.md) |
| Backend concurrency | [Standard: Backend locks and threads](standards/backend-locks.md) |
| Strings and translation | [Standard: Multilingual strings](standards/i18n.md) |
| Draw loops, animation, overlay | [Standard: Page and backend performance](standards/performance.md) |
| Tests | [Standard: Testing](standards/testing.md) |
| Branches, commits, what never goes in, history | [Standard: Commits, branches and history](standards/commits-and-branches.md) |
| Signing keys, tokens, certificates | [Standard: Managing signing keys and secrets](standards/keys-and-secrets.md) |
| Pet files | [Standard: Pet file format](standards/pet-files.md) |
| README, guides and the site's user guide | [Standard: Writing docs](standards/writing.md) |

Procedures for outages and incidents.

| Situation | Procedure |
|---|---|
| Updater signing key lost or leaked | [The updater signing key is lost or leaked](runbooks/updater-key-lost-or-leaked.md) |

## Deep dives and reference
**Decision records**: why the structure is the way it is. The standards cite them as their basis.
- [Keep the real-app e2e on all five platforms in every pull request](decisions/2026-12-07-e2e-on-every-platform.md)
- [Bring an event's gifts while it is on, and packets once every gift has come](decisions/2026-12-07-gifts-pace-and-packets.md)
- [Hold twelve of every kind in the yard](decisions/2026-11-20-twelve-of-each.md)
- [Let the scene, not the date, call up the yard's moments](decisions/2026-11-12-scenes-before-dates.md)
- [Make the yard livelier on the current renderer before reaching for a game engine](decisions/2026-11-11-living-yard-on-the-current-renderer.md)
- [Write release notes for each reader, with one user page per version for every system](decisions/2026-10-28-release-notes-by-audience.md)
- [Track the Linux GTK advisories without hiding them](decisions/2026-10-15-linux-gtk-advisories.md)
- [Keep releases compact and let GitHub define publication state](decisions/2026-10-16-release-assets-and-publication-state.md)
- [Keep Linux publication gated on the stable Tauri GTK migration](decisions/2026-10-16-linux-release-readiness.md)
- [Keep source art and optimize accepted exports](decisions/2026-10-12-art-storage.md)
- [Consolidate the October design reports into topic records before the first publication](decisions/2026-10-13-design-records.md)
- "[Real-app E2E runs a scenario script inside the app](decisions/2026-09-29-e2e-inside-the-real-app.md)"
- "[The backend is split into folders by role, and main.rs only wires things up](decisions/2026-09-30-backend-modules-by-role.md)"
- "[Never wait on the main thread while holding the app state lock](decisions/2026-09-30-no-waiting-on-main-thread-under-state-lock.md)"
- "[Page modules run nothing on import and do not import each other in cycles](decisions/2026-09-30-page-modules-run-nothing-on-import.md)"
- "[The version lives only in package.json, and a version tag creates a draft release](decisions/2026-09-30-releases-from-version-tags.md)"
- "[Strings live in two per-language tables, one for the page and one for the backend, and agent status is sent as codes](decisions/2026-09-30-strings-in-two-tables.md)"
- "[The page draws often only when something moves, and drawing loops run on timers](decisions/2026-09-30-timer-frame-loops.md)"
- "[GitHub releases are the source, auto-update, winget and a Homebrew tap point at those files, and code signing turns on with secrets](decisions/2026-10-01-distribution-channels-and-signing.md)"
- "[Publish the introduction, user guide, per-version pages and developer docs as one VitePress site on GitHub Pages](decisions/2026-10-03-website-on-github-pages.md)"
- "[Pet pictures in chat (images that fit the moment) are on hold](decisions/2026-10-05-pet-pictures-on-hold.md)"
- "[Lead with "a yard where your pets talk to each other", and treat Codex pet compatibility and hook reactions as the price of entry](decisions/2026-10-05-positioning-talking-friends.md)"

**Before a release**
- What to check before publishing: [Checks before a release](how-to/release.md#checks-before-a-release).
- Local checks and signed upgrade testing are separate gates.

**Design records and research**

Records are dated and never rewritten. When two disagree, the later one holds. The five records of 2026-10-11 and 2026-10-12 consolidate that period's design work ([decision](decisions/2026-10-13-design-records.md)).

- [Resizing friends and things](design/2026-12-19-resize-things.md) (2026-12-19): five sizes from Tiny to Huge in each thing's right-click menu and the desktop's Size submenu, drawn within a share of the yard.
- [Natural walking](design/2026-11-26-natural-walking.md) (2026-11-26): legs that pass and arms that swing, front and back walks, runs in games, and walking where the person points.
- [The yard plays like a game](design/2026-11-24-the-yard-plays-like-a-game.md) (2026-11-24): the game look across panels, dock, album and tags, a living yard, and follow-ups on a friend's wish.
- [Game poses for every pet](design/2026-11-23-game-poses-for-every-pet.md) (2026-11-23): digging, planting, a find and fishing poses as an optional part of the pet format, used by the four friends too.
- [Winter decorations](design/2026-11-21-winter-decor.md) (2026-11-21): the little Christmas tree redrawn in gold and cream, and ten more winter-lights gifts after Santa, with where a lit gift's light is.
- [Finds that come alive](design/2026-11-20-finds-come-alive.md) (2026-11-20): every find out of the album answers a click, fish keep their caught size, and sixteen more entries.
- [Christmas from mid-November](design/2026-11-20-christmas-from-mid-november.md) (2026-11-20): the Christmas tree and the baby reindeer from November 15, Santa kept for December.
- [Album cards that set out and bring back](design/2026-11-20-album-in-and-out.md) (2026-11-20): a card sets finds out and brings them back, and every notice closes with ×.
- [Album finds out on their own](design/2026-11-19-album-finds-out.md) (2026-11-19): a find set out as itself, without a bowl, jar, case or frame.
- [Flowers and trees out of the album](design/2026-11-19-album-take-out.md) (2026-11-19): a flower or tree found once can come out of its card again.
- [Desktop items that answer](design/2026-11-19-desktop-items-that-answer.md) (2026-11-19): gifts on the desktop light up at night, hold a friend and answer a press.
- [The desktop's edges](design/2026-11-19-desktop-edges.md) (2026-11-19): things that hang from the top of the screen by a cord.
- [Lively friends](design/2026-11-19-lively-friends.md) (2026-11-19): a standing friend's idle rhythm, turning to look, and the small physics of a walk, a lift and a landing.
- [Tree moments](design/2026-11-15-tree-moments.md) (2026-11-15): the friends who visit a red plum in bloom and the fruit a grown fruit tree drops for friends to pick up.
- [Agent workspaces](design/2026-11-11-agent-workspaces.md) (2026-11-11): what a friend does for each coding-agent state in every place, and the garden workshop built around desks, an approval spot by the bell and a rest corner.
- [The website](design/2026-10-12-website.md) (2026-10-12): four languages and their parity, the world-first landing, the companion gallery, the creator studio, release pages and captures.
- [In-app creation studio proposal](design/2026-10-17-in-app-studio.md) (2026-10-17): unimplemented, with a follow-up on the current web KIT and SKILL handoff. The maintained workflow is in [Edit and check the website](how-to/website.md#creation-kit-and-skill).
- [A winter to share](design/2026-11-09-a-winter-to-share.md) (2026-11-09): things to do with friends in winter, the snowman, decorating the Christmas tree and Christmas night.
- [Flower viewing](design/2026-11-09-flower-viewing.md) (2026-11-09): friends gathering under a blossoming tree in spring.
- [Gifts from friends](design/2026-10-29-gifts-from-friends.md) (2026-10-29): a gift follows what the person and a friend did together, not time passing.
- [Companion actions](design/2026-10-19-companion-animation.md) (2026-10-19): the four friends' digging, planting, find and fishing clips; its 2026-11-23 follow-up moves them into the pet format.
- [Discovery pockets and quiet updates](design/2026-10-19-discovery-pockets-and-quiet-updates.md) (2026-10-19): short play actions near the yard and update checks that never steal focus.
- [Quiet yard navigation and updates](design/2026-10-19-quiet-yard-navigation.md) (2026-10-19): the dock's entry points, kept apart from friend management and preferences.
- [Friend-led discovery and growing trees](design/2026-10-19-friend-led-discovery.md) (2026-10-19): asking a friend to explore or garden without an AI, and the friend menu.
- [Environmental discoveries and a calm collection pace](design/2026-10-19-environmental-discovery.md) (2026-10-19): where and when to dig, with no energy meter or streak.
- [Calm collection information](design/2026-10-19-calm-collection-information.md) (2026-10-19): a readable album in place of spontaneous seed pickup.
- [One hundred small discoveries](design/2026-10-19-hundred-small-discoveries.md) (2026-10-19): the album's ordinary nature, seasonal colour and everyday objects.
- [Replaceable backgrounds and four places](design/2026-10-13-background-packs.md) (2026-10-13): background packs of your own and the built-in places they sit beside.
- [Places: Woodland and Window studio](design/2026-10-11-places.md) (2026-10-11): the place registry, capabilities, floor geometry and fit, authored lighting, weather behind window panes and switching places. Follow-ups: four places, the garden workshop, and the sky-less room drawing removed.
- [Companions and pet identity](design/2026-10-11-companions.md) (2026-10-11): the historical companion catalog and compatibility contract. The current four-pet cast and accepted artwork: [Companion artwork](../assets/pets/README.md).
- [Art direction and the art pipeline](design/2026-10-11-art-direction.md) (2026-10-11): the sculpted cozy-game look, depth cues, raster layers and the procedural fallback, specimen art, accepting new art, the brand and where sources live.
- [Product direction](design/2026-10-11-product-direction.md) (2026-10-11): companions who talk to you and each other, claims kept precise, interface commitments and the bar for the first release.
- [Stronger agent integration, community import, personality and activity memory](design/2026-09-29-agent-link-import-persona.md): the design as of 2026-09-29. Some file paths have changed since.
- [A yard that grows with you](design/2026-10-09-a-yard-that-grows.md): the garden, gifts, fishing and bugs, the album and closeness, with their rules.
- [A painted yard](design/2026-10-09-a-painted-yard.md): how the backdrop is painted after hand-painted animation backgrounds.
- [Where things live in the window](design/2026-10-09-window-layout.md): one place for each kind of thing, one name per switch.
- [Yard sounds](design/2026-10-10-yard-sounds.md): the soundscape and its cues, made with Web Audio, and when they play.
- [Yard content as data](design/2026-10-10-yard-content-as-data.md): the catalogue, the composition, the drawings and the effects, apart from the code that runs them.
- [What do code signing and distribution channels cost for a desktop app, and in what order does PlayPets take them?](reference/code-signing-and-distribution.md): cost, units, identity checks, distribution channel requirements, and the order PlayPets takes. Kept up to date.
- [How do open-source desktop apps lay out their public websites?](reference/oss-desktop-app-websites.md): the case study behind the site's structure (2026-10-03).

**Repository automation**
| File | What it does |
|---|---|
| `.github/workflows/build.yml` | `build` job: lint, test, build and E2E on five environments. `site` job: builds the site, so a dead link fails the PR. Runs for every PR, on main when the crates or this workflow change, and weekly |
| `.github/workflows/release.yml` | Builds every environment from a version tag into a release draft |
| `.github/workflows/distribute.yml` | winget manifest and Homebrew cask from a published release |
| `.github/workflows/pages.yml` | Builds and publishes GitHub Pages when its source or shared inputs change on main |
| `.github/workflows/codeql.yml` | CodeQL analysis of the workflows, JavaScript, Python and Rust on every PR, on main and weekly |
| `.github/workflows/security.yml` | `pnpm run security:check` (redacted Git history, dependency audit, RustSec) on every PR, on main and weekly |
| `.github/workflows/store.yml` | After a release is published: builds and certifies the Microsoft Store MSIX and sends a new submission, while `STORE_SUBMISSION_ENABLED` is true |
| `.github/workflows/store-retry.yml` | By hand: sends a published release to Partner Center again with main's submission script |
| `.github/workflows/store-api.yml` | By hand: tests the Store API script, then reads the product with the Store credentials after approval |
| `website/` | The VitePress site. Developer docs are copied from `docs/` at build time |
| `packaging/` | Local distribution builds (macOS dmg; Linux and Windows through Docker) |
| `scripts/` | Icon generation, release, distribution file generation, CPU measurement, site preparation, screen capture, mascot pets |

**Common commands**
| Command | What it does |
|---|---|
| `pnpm test` | Rust unit tests and page tests |
| `pnpm run check` | Lint, unit tests and site build; run E2E separately |
| `pnpm run test:js` / `test:rust` | Focused Node / Rust tests |
| `pnpm run build:app` / `start` | Build the normal native executable / run that existing build |
| `pnpm run assets:audit` | Check image dimensions and references; save an inventory under ignored `scratch/asset-audit/` |
| `pnpm run lint` / `pnpm run format` | Check / tidy code layout (rustfmt, clippy, Oxlint, Oxfmt) |
| `pnpm run test:e2e` | Real-app E2E |
| `pnpm run measure` | CPU measurement in six states (macOS, Linux) |
| `pnpm run site:dev` / `site:build` | Site dev server / build (includes dead link check) |
| `pnpm run shots x.y.z` | Real-app screenshots in every app language (macOS) |
| `pnpm run og` | Redraw the four share cards (`website/public/og.png` in English, `og-ko.png`, `og-ja.png`, `og-zh-hans.png`) and the README banner |
| `pnpm run art` | Redraw the installer art (list below) |
| `pnpm run dist:mac`, `dist:windows`, `dist:linux` | Local distribution files (`release/<platform>/`) |
| `pnpm run release x.y.z` | Release commit and tag |
| `pnpm run icons` | Every icon from `assets/icon.png` |

What `pnpm run art` redraws:
- The macOS disk image background: `packaging/macos/dmg-background.png`.
- The Windows installer's sidebar and header: `packaging/windows/nsis-*.bmp`.
- The English screenshots Linux software centers show: `website/public/listing/en/`, from the current captures.
- Where each is used: `src-tauri/tauri.conf.json` (`bundle.macOS.dmg`, `bundle.windows.nsis`, `bundle.linux`) and `packaging/linux/app.playpets.metainfo.xml`.

## Frequently asked questions
**Can I change Windows code without checking it on Windows?**
- Check that it compiles with `pnpm run dist:windows` (Docker).
- The CI Windows runner runs E2E.
- For behavior you only see at run time, such as how windows act, say in the PR description that it still needs checking.

**Why does the page have no bundler?**
- The browser reads the page's ES modules as they are.
- With no build step, the file you edit is the file that runs.
- Tests enforce the module rules instead.
- Full reasoning: the decision "Page modules run nothing on import…".

**Do I need a signing key to develop?**
- No. Tests, E2E and local distribution builds all run without keys.
- Keys are used only in CI when a maintainer releases.

**How do I change a string?**
- Page sentence: edit `src/core/strings/<language>.js`.
- Backend sentence: edit `src-tauri/src/i18n/<language>.rs`.
- Change every language together. The Korean file is the reference.
- Rules: the Multilingual strings standard.
