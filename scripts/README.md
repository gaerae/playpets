# Maintainer tools

- Run tools from the repository root.
- Prefer the named `pnpm run` command when there is one.
- `*-lib.mjs` files and the content/specification modules are reusable helpers;
  import them instead of importing a command that writes files.
- The tools that draw pictures (icons, share cards, installer art, creator kits, captures, atlas
  packing) start their browser through `launchBrowser()` in `browser-lib.mjs`:
  - an installed Google Chrome, or
  - Playwright's own Chromium (`pnpm exec playwright-core install chromium`) when Chrome is missing.
- Only the capture backdrop in `shots.mjs` needs Google Chrome.
- Shared helpers live with their owner:
  - data URLs and sprite-sheet loading: `art-lib.mjs`;
  - pose isolation: `atlas-lib.mjs`;
  - PNG header size, row unfiltering and hashing: `png-lossless-lib.mjs`.

| Area | Commands and sources | Outputs |
| --- | --- | --- |
| Local execution and Docker builds | `local.mjs` via `pnpm start`, `dist:linux`, `dist:windows` | Native app process or ignored `release/<platform>/`; Windows MSIX goes to `msix-test/` by default, unsigned `msix-store/` for inspection with all three Store identity variables (see [Store setup](../docs/how-to/store-and-apple-signing.md)) |
| Linux desktop checks | `linux-e2e.sh` via `test:e2e:linux` (build and run) or with `node tests/e2e.mjs` (CI prebuilt binary) | Isolated D-Bus/Xvfb/Openbox session; waits for a window manager before testing native pin and fullscreen |
| Security review | `pnpm run security:check` with Gitleaks 8.30.1 and cargo-audit 0.22.2 installed | Redacted full-history secret scan, pnpm high-severity dependency audit and RustSec review; advisory warnings stay visible |
| Dependency notices | `licenses.mjs`, `licenses-lib.mjs` via `licenses:generate` and `licenses:check`; `prepare-appimage-licenses.mjs` before Linux packaging; `appimage-license.mjs` on the finished image | Native dependency notice and fingerprint under `packaging/licenses/`; collected distro copyright files and an exact AppImage system-source manifest during a release build |
| Website preparation | `site-prepare.mjs`, `site-lib.mjs`, `site-content.mjs`, `site-motion.mjs`, `site-images.mjs`, `site-album.mjs`, `site-releases.mjs` via `site:prepare` | Generated docs, downloads, artwork and metadata under `website/`; with `GH_TOKEN` set, the published releases' files for the download links |
| Releases | `release.mjs`, `release-lib.mjs`, `release-notes.mjs`, `release-page.mjs`, `package-smoke.mjs` | Version changes, a commit and a tag; the release pages read per system and checked against the release notes rules (`node scripts/release-page.mjs x.y.z` prints each system's text); native package install-and-launch verification runs in release CI |
| Distribution metadata | `distribute.mjs`, `distribute-lib.mjs` | Updater, Homebrew and winget manifests |
| Download counts | `stats.mjs` (with `stats-lib.mjs`, `stats-store.mjs`, `stats-report.mjs`) via `stats store <file>`, `stats traffic <file>` and `stats <folder> [store file] [traffic file]`; run daily by `.github/workflows/stats.yml` | The Store job reads Partner Center's daily acquisitions, markets, channels, listing funnel and ratings with the read-only `microsoft-store-stats` environment. The traffic job reads the repository's 14 days of views, clones and referrers with `STATS_TOKEN` in the `repository-traffic` environment, and is left out without it. The GitHub job adds the release files' counts, update checks and stars to `<folder>` (`downloads.csv`, `files.csv` with a row only when a file's count moved, `community.csv`, `traffic.csv`, `store.json`, `traffic.json`) and makes `downloads.svg`, `README.md` and `summary.json`: each installer on its own row as counted, update checks with an estimate of copies open, and what else fetches the files. In CI the folder is the `stats` branch, which holds only that data. `GH_TOKEN` is optional; `STATS_DATE` sets the day (UTC) |
| Store API | `store-api.mjs` via `store:verify`, `store-submit.mjs` via `store:submit`, `store-notes.mjs` | Redacted read-only credential check; the release's Store submission and its What's new from the website release pages, run by `store.yml`, or `store-retry.yml` for a fix after the tag (see [Store automation](../docs/how-to/store-and-apple-signing.md#submission-automation-and-first-submission-setup)) |
| Brand exports | `make-icons.mjs`, `make-installer-art.mjs`, `make-og.mjs` via `icons`, `art`, `og` | Tracked native, installer and site artwork; `icons` includes the illustrated Clover face for the app and every platform’s tray; it needs macOS (`iconutil` makes the `.icns`); `og` takes each card's words from the site's landing copy (`website/.vitepress/theme/landing-<language>.ts` `card`) |
| Native captures | `shots.mjs`, `shots-lib.mjs`, `shot-windows.swift` via `shots` | Localized captures and listing media; macOS capture host required |
| Moving pictures | `shot-video.swift` via `SHOT_SCENE=reel` `shots`; `reel.mjs`, `reel-lib.mjs` via `reel` | The landing's film and its still in each site language, and the README's `assets/demo.gif`; needs macOS 15, ffmpeg and cwebp |
| Performance and visual review | `measure.mjs`, `visual-audit.mjs`, `asset-audit.mjs` | Local measurements and review evidence; asset inventory defaults to `scratch/asset-audit/` |
| Portable creation skill | `creator-skill.mjs` via `creator:skill`, source `assets/creator-skill/playpets-creator/`, `creator-workflow.py` launcher | Generated skill and plugin ZIPs and per-layout references under `website/public/creator-kit/skill/`; offline pet ZIP and background JSON from the supplied helper |
| Creator references | `creator-kit.mjs`, `creator-specs.mjs`, `creator-bundle-lib.mjs` | Accepted reference sheets and metadata; on the site only the files the studio packs (`STUDIO_REFERENCES`), and each starter friend's `playpets-<id>.zip` with the app's lossless WebP sheets |
| Atlas preparation | `pack-*.mjs`, atlas/art/normalization helpers | Explicit destination files from approved image sources |
| Companion action packing | `companions:pack -- plan.json output.png`, source `pack-companion-actions.py` | Bounded action atlases from approved RGBA art, with 192 × 208 cells by default; requires Pillow, honors `PLAYPETS_PYTHON`, rejects clipped frames and preserves shared scale and foot anchors |
| Album artwork | `art:pack`: `pack-collection.mjs`, `pack-discovery.mjs`, then `art-webp.mjs` | One command after adding or changing a drawing the album shows: the wrappers, the trimmed sheets and their shipped WebP and previews. Packing again with nothing new changes nothing. To make a new sheet smaller, run `assets:optimize <sheet>` and `art:pack` again |
| Discovery artwork | `node scripts/pack-discovery.mjs`, source records in `assets/discovery/` | Tracked tree, keepsake and shovel PNG atlases in `assets/art/` and clipped SVG viewports in `src/art/trees/` and `src/art/discovery/`; keepsake sheets lose the cells no drawing cuts (`sheet-trim-lib.mjs`, used by `pack-collection.mjs` too) |
| Outdoor sky edges | `node scripts/soften-sky-edges.mjs [--keep-white] [--again] [--holes] <picture.png> ...`, helpers in `sky-edge-lib.mjs` | The places' outdoor PNGs in `assets/art/environments/`, rewritten in place: an antialiased line against the sky with no pale ring; without `--keep-white`, paper-white patches along the sky cleared too (not for snow or blossom); `--holes` clears only white ringed by leaves, which keeps snow and blossom. A picture already soft is skipped unless `--again`. Run `assets:webp` after |
| Shipped art | `art-webp.mjs`, `art-webp-lib.mjs` via `assets:webp`; `--check` needs no encoder | Near-lossless WebP in `src/art/` from the PNG exports in `assets/art/`, each sample checked against the PNG, 400-pixel previews of the places' daylight backdrops for the place gallery, and a crop at twice its card size of each drawing the album shows, in `src/art/album/`; hashes in `assets/art/webp.json`. Lossless WebP of the built-in friends' sheets in `src-tauri/pets/<id>/`, with a `pet.json` naming them, for each friend `src-tauri/src/pets/builtin.rs` lists; every pixel checked against the PNG in `assets/pets/`; hashes in `assets/pets/webp.json` |

### Companion action plans

- Run `pnpm run companions:pack plan.json output.png` with Python and Pillow
  available.
- The plan names an RGBA source, one shared `scale`, and explicit frame
  rectangles, foot anchors and durations.
- Optional frame `tip` coordinates keep a fishing line attached to the painted
  rod.
- The PNG output is written atomically.
- The printed JSON includes packed frame rectangles, canvas settings, durations
  and source and output SHA-256 hashes.
- Cells default to 192 × 208.
- A plan may choose a bounded `canvas` up to 384 × 416 to keep a long tool
  without shrinking the character.
- Its `anchor` and `offset` together keep the canonical ground point at
  `[96, 199]`.
- Canvas geometry belongs to each accepted outfit and action. Example: Pip's
  baseline fishing atlas uses 320 × 256 cells, anchor `[128, 239]` and offset
  `[-32, -40]` to keep its full backward cast and body size.
- The packer refuses visible artwork outside a cell instead of silently clipping
  it or scaling individual poses differently.
- Keep accepted source PNGs, plans and provenance together under
  `assets/sources/companion-actions-2026-10-19/`; the packed atlases belong in
  each friend's `assets/pets/<id>/actions/<outfit>/`, named by its `actions.json`,
  and `pnpm run assets:webp` makes their shipped copies in `src-tauri/pets/`.
- A successful pack verifies geometry, not the visual quality of motion.

Linux Docker builds:

- The local Linux Docker build follows the same two-pass AppImage notice
  collection as CI, then verifies the finished image and exports its
  system-source manifest.
- Old package and manifest outputs are cleared before bundling.
- Container builds use the compiler already installed in their Rust image,
  including the Windows cross target, rather than downloading another toolchain
  because of the checkout's root configuration.
- `BUNDLES=deb pnpm run dist:linux` skips AppImage collection and never exports
  an older image or manifest from the build cache.
- Local Debian builds are development checks; CI uses Ubuntu for the published
  packages.

Art tools and the site:

- Website preparation packages existing references; it does not invent missing
  character views.
- Art tools can overwrite their documented outputs: compare results with the
  accepted files before keeping a change.
- Exact character prompts and sources are in `assets/pets/` and `assets/art/`.

Notices and lint:

- Install the pinned native notice generator with
  `cargo install cargo-about --version 0.9.2 --locked --features cli`.
- Run `pnpm run licenses:generate` after dependency changes.
- `pnpm run licenses:check` verifies the tracked native report fingerprint before
  a Tauri build.
- The website build emits a license asset for the dependencies in its actual
  bundle.
- `pnpm run lint:js` runs Oxlint, then Oxfmt's format and import-order check
  (`oxfmt --check`).
- `pnpm run lint:css` runs Biome's CSS checks (`biome.jsonc`); JSON has no
  linter.
- `pnpm run lint:oxlint`: static checks alone. `pnpm run format:js`: format
  source with Oxfmt (`.oxfmtrc.jsonc`).
- Do not apply spread fixes blindly to live DOM collections; removing a snapshot
  can skip nodes or attributes during mutation.
- Tool checks belong in `tests/*.test.mjs`. Export pure transformations where
  useful; keep process execution behind the command entry point.
- See [repository tooling](../docs/repository-layout.md) and
  [release instructions](../docs/how-to/release.md).

Public captures:

- Public captures have a version independent of the app package.
- `CAPTURE_VERSION` in `site-content.mjs` selects the default capture directory
  for the site; captions show that actual version.
- The README's three screenshots name that directory too; change their paths
  with `CAPTURE_VERSION` (a website test checks them).
- Update it only after real native captures for the new version exist in every
  site language and have been visually checked.
- Never copy an earlier version's images into a newer version's directory.
- Release pages can name an explicit capture version when they need a
  historical image.
- The site build leaves out every capture file no built page names
  (`unusedShots` in `site-lib.mjs`), including whole versions; the repository
  keeps them all.
- The default `pnpm run shots` capture includes seasonal scenes, all four places,
  small windows and the app panels in every language.
- Ordinary captures start in clear spring daylight; summer evening and night
  scenes and the winter comparison are explicit feature views.
- The four companions stay visible beside the chat sheet.

To refresh only seasonal landing scenes in every language:

```bash
SHOT_SCENE=seasons SHOT_LANGS=en,ko,ja,zh-hans pnpm run shots
```

To refresh seasonal scenes, all four places and small windows together:

```bash
SHOT_SCENE=places SHOT_LANGS=en,ko,ja,zh-hans pnpm run shots
```

To refresh only `friend-chat` and `companions` in every language:

```bash
SHOT_SCENE=chat SHOT_LANGS=en,ko,ja,zh-hans pnpm run shots
```

To refresh only the small-window yard and conversation after a responsive layout change:

```sh
SHOT_SCENE=small SHOT_LANGS=en,ko,ja,zh-hans pnpm run shots
```

To refresh only the four friends (Daisy, Clover, Pip and Miso) in every language:

```sh
SHOT_SCENE=companions SHOT_LANGS=en,ko,ja,zh-hans pnpm run shots
```

To refresh only `desktop` (and its store picture) in every language:

```bash
SHOT_SCENE=desktop SHOT_LANGS=en,ko,ja,zh-hans pnpm run shots
```

- The desktop picture is the app's own overlay window laid on the backdrop page, never a region of the screen.
- The screen-sharing indicator, notifications and the screen's corners stay out.

To refresh the moving pictures (the landing's `reel.mp4` and `reel.webp`, and the README's `assets/demo.gif`), film a take in every language and cut it:

```bash
SHOT_SCENE=reel SHOT_LANGS=en,ko,ja,zh-hans pnpm run shots
pnpm run reel
```

- The take is the app window alone, recorded by `shot-video.swift` (ScreenCaptureKit, macOS 15 or later) into `scratch/reel/<lang>/take.mov` with `marks.json`.
- The first take asks for Screen Recording permission for the terminal.
- There is no sound: the page plays it from a WebKit process the window capture does not carry.
- `reel.mjs` needs ffmpeg and cwebp (`brew install ffmpeg webp`); the cuts are in `reel-lib.mjs`.
- Check the frames before committing: a dig must have found something and the catch card must show.

To refresh only the play pictures (`play-garden`, `play-tag`, `play-dig`, `play-fishing`, `album`) in every language:

```bash
SHOT_SCENE=play SHOT_LANGS=en,ko,ja,zh-hans pnpm run shots
```

- They start from a lived-in garden (`playGarden` in `shots-lib.mjs`) in a data folder of their own, so the other pictures are unchanged.
- Keyboard focus is cleared before every picture, so no focus ring shows.

- Chat captures cancel existing walks and place the actual views beside the real
  panel.
- A bounds check logs every friend's canvas and stops if any of the four is
  clipped or covered.

## Lossless PNG size checks

Install `oxipng` separately (`brew install oxipng` on macOS), then run:

```bash
node scripts/optimize-png.mjs --report-dir scratch/asset-size/review-1
# Narrow a run to selected runtime artwork:
node scripts/optimize-png.mjs --report-dir scratch/asset-size/review-2 assets/pets/clover
```

- Default scope: PNG artwork in `assets/art/`, `assets/pets/` and
  `assets/creator-kit/`, plus the banner and public Open Graph images.
- Excluded: Git-ignored files, generated website copies, original generation
  folders, source rows, and pet identity originals.
- Explicit paths only narrow that scope.
- The tool runs `oxipng -o 2 --nx`, independently decodes 8-bit RGB/RGBA PNGs,
  and compares every sample byte (including RGB beneath transparent pixels), the
  PNG header, and all ancillary chunks.
- It never resizes, reduces colors, strips metadata or enables alpha
  optimization.
- Unsupported PNG formats and changes to metadata such as C2PA are skipped and
  reported.
- Only smaller verified files replace their originals.
- Original bytes and a per-file JSON report stay in the ignored run directory;
  use a new directory for each run.
- A canonical pet's adjacent `ART-SOURCES.json` hash is updated only when it
  matches the original sprite hash.
- Its optimization history records both byte hashes and the decoded sample hash.
- Source-row and generation records stay unchanged.
- After accepting optimized artwork: review the report's skipped files, run the
  repository checks, and rebuild the app and site.
- Regenerating an export can restore its larger encoding; rerun this tool after
  regeneration.

Background creation:

- `background-specs.mjs` supplies shared layout presets, the creation request and
  the SVG placement guide.
- `creator-skill.mjs` packages these with a self-contained skill and the
  canonical `assets/creator-skill/playpets-creator/scripts/creator-workflow.py`;
  the repository-level Python command stays a thin launcher.
- Site preparation includes the generated files.
- The website does not inspect or convert finished images.
- Run the portable helper in an AI workspace with Python 3 and the Pillow
  version in the skill's `requirements.txt`.
- Use `PLAYPETS_PYTHON` to select a Python environment for the real helper
  tests; CI installs that pinned dependency before unit tests.
- The helper does not install packages or call a model.
- Helper commands (run `--help` for each contract):
  - `render-layout` creates technical PNG guides;
  - `pack-pet` assembles approved rows or uses an existing atlas;
  - `render-actions` draws the review sheet of a pet's game poses, walks and runs;
  - `render-gait-guide` draws the mannequin guide of a walk or run;
  - `pack-background` creates the final app JSON.
- Keep the website's ZIP request and the skill instructions consistent with
  these tested commands.
- Layout coordinates belong to each background, not a global pond position.
- Tests cross-check the supplied helper against `src/yard/background-pack.js`.
- Keep that validator and its `src/core/season.js` dependency in Pages path
  filters.
- Accepted built-in image provenance is recorded in
  [`assets/art/environments/FOUR-PLACES-PROVENANCE.md`](../assets/art/environments/FOUR-PLACES-PROVENANCE.md).

### High-resolution website companions

- `pnpm run preview:pack source-row.png idle-row.png destination.png idle 165`
  packs an approved transparent 1536×1024 eight-pose row into a 3072×416 website
  strip.
  - The second file is the approved idle row shared by every state.
  - The final number is its intended runtime silhouette height.
  - Use `wave` or `jump` instead of `idle` for those states.
- The exporter keeps pose scale and jump lift, rejects clipping, and refuses
  sources too small for a genuine double-resolution preview.
- It reads optional `pack-settings.json` beside the source row:
  - validated `rowScales` apply once;
  - `jumpLifts` place each jump phase using canonical pixels (doubled in the
    preview).
- Pass the uncorrected character idle height even when a row has a scale
  correction.
- It never generates or redraws artwork.
- Store accepted strips at `assets/pets/<id>/preview/{idle,wave,jump}.png` with
  the character's provenance.
- Seasonal strips live at
  `assets/pets/<id>/preview/{summer,winter}/{idle,wave,jump}.png`; spring and
  autumn reuse the base strips.
- Pack each seasonal source against its own accepted idle row and corresponding
  `pack-settings.json`.

| Character | Seasonal source | Idle height |
| --- | --- | --- |
| Daisy | `assets/sources/daisy-2026-11-24` rows | 163 |
| Clover | accepted 2026-10-14 seasonal sources | 168 |
| Pip | denim seasonal `canonical` rows | 164 |
| Miso | seasonal `canonical` rows | 163 |

- Do not use a lower-resolution runtime atlas as a source.
- The shared 0.8 normalization of Pip and Miso source rows does not change the
  requested runtime height or justify upscaling an inadequate source.
- `site:prepare`:
  - validates every available strip before replacing public files;
  - exports it as a WebP at the size the site draws it (`PREVIEW_STRIP`:
    2304 × 312, 288 px cells) into generated
    `website/public/pets/previews/<id>/`;
  - records base availability in `petPreviews` and seasonal availability in
    `petSeasonalPreviews` in `generated.json`.
- Seasonal exports keep the `<season>/<state>.webp` suffix.
- It draws with the headless browser; without one it warns, publishes no
  strips, and the landing plays those rows from the whole atlas.
- A row without a strip plays from the whole atlas, the copy in the pet's
  creator kit (`website/public/creator-kit/<id>/`):
  - the base `spritesheet.png` is always there, as the studio packs it;
  - `summer.png` and `winter.png` ship only when a seasonal strip is missing
    (`seasonStripsComplete`), so a missing pose keeps the season's clothes.
- Logical display size, frame counts and reduced-motion behavior stay unchanged;
  the extra pixels help Retina displays without enlarging the character.
- The Pages workflow already watches `assets/**` and `scripts/**` and runs this
  validation through `site:build`.

### Motion strips for the landing's moving scenes

- `site:prepare` cuts the walking, coding-agent and gaze rows
  (`MOTION_ROWS` in `site-preview-lib.mjs`) out of each sample pet's base,
  summer and winter atlas.
- Each row becomes one small WebP strip in generated
  `website/public/pets/motion/<id>/<sheet>/<state>.webp`, so a visitor never
  downloads a whole atlas for a walk.
- Availability goes into `petMotions` in `generated.json`.
- It draws with the headless browser (`browser-lib.mjs`); without one it warns,
  and the scenes play those rows from the whole atlas instead.

### Album pictures for the landing

- `site-album.mjs` paints each kind the landing shows (`ALBUM_SAMPLES` and `YEAR` in `site-content.mjs`) from the app's own SVG wrapper, with its atlas inlined.
- Each becomes a WebP, 136 px tall, in generated `website/public/yard/album/<book>-<id>.webp`; the folder is cleared first, so a kind taken off the landing leaves nothing behind.
- Sizes and paths go into `albumArt` in `generated.json`.
- It draws with the headless browser (`browser-lib.mjs`); without one it warns, and the landing shows the books' words alone.

### Companion batch scale corrections

- `node scripts/pack-companion-batches.mjs source-directory destination.png 163`
  packs eleven original four-by-two pose batches using the idle reference scale.
- An optional `pack-settings.json` in the source directory can contain
  `{"rowScales":{"7":0.9}}` to correct a whole generated row whose model size
  drifted.
  - Every frame in that row uses the same factor; frame-specific shrinking is
    not supported.
  - Compare the face and body with the idle reference before choosing a
    correction.
  - Invalid rows, nonpositive or nonnumeric factors fail.
  - The existing cell-margin check still rejects clipped gestures.
- The output JSON records base scale, row factors, effective scales and jump
  displacement.
- `frame-map.json` independently chooses existing generated poses and can
  reorder a gaze sequence without redrawing it.
- The same settings file can provide `jumpLifts`: eight nonnegative offsets in
  canonical 192 × 208 cell pixels, in destination frame order.
  - Use them when the generated batch has inconsistent vertical gutters.
  - Crouch and landing stay at zero; takeoff, apex and descent keep their
    measured displacement.
  - Omitting the array keeps source-relative displacement.
  - The packer rejects poses whose size plus lift would clip; the correction
    never redraws or stretches a pose.
  - High-resolution previews multiply these offsets by their cell-height ratio
    to 208.
- Keep settings beside accepted source batches so future seasonal exports can
  reproduce their geometry.

Brand and installer art:

- Brand groups keep Daisy, Clover, Pip and Miso in that order; Clover stays the
  main mascot.
- `art-lib.mjs` normalizes their approved idle silhouettes to the same visible
  height for installer and sharing art; `shots-lib.mjs` applies the same rule to
  native captures.
- Recheck silhouette measurements when replacing starter art.
- Regenerate installer artwork with `pnpm run art`.
- macOS (DMG):
  - The renderer reads the window and icon positions from
    `src-tauri/tauri.conf.json`.
  - Keep the entire native icon and label area on its solid sage surface.
  - Continue that color through the header and footer instead of splitting the
    window into bands. It gives black and white Finder labels at least 4.5:1
    contrast.
  - Scenery and the four friends belong in the header, away from the drag path.
  - After changing it, inspect a mounted DMG in light and dark appearance; the
    PNG alone cannot confirm Finder label placement.
- Windows (NSIS):
  - Sidebar and header exports stay at NSIS's native sizes (164 × 314 and
    150 × 57).
  - The sidebar uses two rows so all four friends stay legible; the header fits
    them in one row without clipping.
  - Only the brand is baked into the image; the installer supplies translated
    instructions and buttons.
  - NSIS offers English, Korean, Japanese and Simplified Chinese through its
    language selector, configured in `bundle.windows.nsis`.
- Linux:
  - Uses the system's package installer rather than a custom wizard.
  - After changing installation artwork, review its AppStream description and
    the four software-center captures under `website/public/listing/en/`.

Creator skill install check:

- The creator distribution test can also exercise `skills@1.7.2` against the
  local source with
  `PLAYPETS_TEST_SKILLS_INSTALL=1 node --test tests/creator-distribution.test.mjs`.
- This network-dependent check installs only into an isolated temporary project
  and HOME, verifies Codex and Claude Code copies, then removes the temporary
  files.
- It is opt-in, not part of the offline test suite.
- Set `PLAYPETS_PYTHON` to a Python environment with Pillow when needed.
- Public install commands require a published ref containing
  `assets/creator-skill/playpets-creator/`.
- No npm package, Git push, plugin marketplace submission or account setup
  happens during the build.

Retiling a six-pose sheet:

- For image generators that cannot keep a wide gesture inside a four-column
  batch,
  `creator-workflow.py assemble-row --image SOURCE --columns 3 --rows 2 --frames 0,1,2,3,4,5,5,5 --output ROW`
  retiles a newly generated six-pose sheet into the canonical eight-tile source
  row.
- It keeps pixels, common character scale and vertical offsets; it neither draws
  nor resizes art.
- All source gutters and target widths are checked.
- Suits a five-frame jump, not an eight-frame walk needing eight distinct
  generated poses.
- See the skill's format reference before using it on accepted art.

## MSIX identity

- `scripts/msix-manifest.mjs` validates and XML-escapes the Store identity before
  the Windows Docker build compiles the app.
- `packaging/windows/build.sh` calls it through `pnpm run dist:windows`.
- Tests:
  - `tests/msix-manifest.test.mjs` covers identity validation;
  - `tests/windows-packaging.test.mjs` exercises the package hand-off.
- `MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER` and `MSIX_PUBLISHER_DISPLAY_NAME` are
  public metadata, not secrets.
- Supply all three for Store packaging, or none for local test packaging.
- The normal build CI already runs these tests; release files and Store
  submissions stay separate.
- `pnpm run test:msix:ci` calls `packaging/windows/msix/ci.ps1` only on ephemeral
  GitHub Windows runners.
  - The build workflow keeps the production executable before rebuilding with
    the E2E feature, then packages both for native x64/ARM64 installation and
    updater checks.
  - `tests/msix-scenario.mjs` supplies the browser probe.
  - `release/windows/msix-ci/` holds JSON reports and logs; CI uploads those
    files even on failure, never signing keys or test packages.
  - This gate uses its own test identity and no Store credentials.
- `MSIX_ARCHITECTURE` selects `x64` or `arm64` for manifest generation; the
  Docker distribution stays x64.
- From app version `1.0.0`, MSIX uses the same three components with a final
  `.0`; it does not add one to the app major version.
- The generator rejects pre-1.0 and prerelease inputs for this Store version
  series.
- The Store Docker build regenerates `msix-store/README.txt` from the same
  validated version and identity as the manifest, so a previous build cannot
  leave stale version instructions.
  - That package is for inspecting the Store identity only (x64, MinGW, no
    `resources.pri`); the `store` workflow's `store-bundle` is what gets submitted.
- `packaging/windows/msix/store.ps1` assembles the native Windows binaries in the
  `store` workflow, which runs when a release is published.
  - It uses the same manifest generator and Store identity as the Docker
    package.
  - Its unsigned packages are for Partner Center, not direct local installation.
  - With `-Symbols`, it also keeps the linker's public-symbols PDB as the package's `.appxsym`.
- `packaging/windows/msix/wack.ps1` runs the Windows App Certification Kit on a copy of the x64 package,
  signed with a certificate made on the runner, and fails on `OVERALL_RESULT="FAIL"`.
- `packaging/windows/msix/bundle.ps1` bundles the x64 and ARM64 packages and wraps the bundle with
  both `.appxsym` as the one `.msixupload` the Store gets.
- `store.ps1` and `ci.ps1` index `Assets` into `resources.pri` with `makepri` (`msix/resources.ps1`).
  - Windows finds the unplated taskbar icons (`Square44x44Logo.targetsize-*_altform-unplated.png`) only through it.
  - Without them it draws the icon on a plate of the accent color.
  - The Docker package has no `makepri`, so its icon keeps the plate.
- The `store` workflow:
  - checks package contents before the `microsoft-store` approval;
  - refuses a product without a published submission, any pending draft and a
    version the Store already has;
  - never calls the publish endpoint;
  - submits only with `STORE_SUBMISSION_ENABLED=true`.
