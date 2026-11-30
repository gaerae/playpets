# Portable PlayPets formats

## Pet

A v2 runtime atlas is exactly 1536×2288 pixels, eight columns by eleven rows; each cell is 192×208. Transparent PNG or static WebP is accepted as input and exported as PNG. JPEG, animation, opaque backgrounds, malformed images, inputs over 32 MiB, empty used cells and figures touching the required three-pixel cell margin fail validation. Alpha must include truly transparent pixels, not a painted checkerboard. Technical validation checks visibility and borders; it cannot prove that a picture depicts the required action.

Rows 0–8 are `idle`, `right`, `left`, `wave`, `jump`, `error`, `waiting`, `working`, `done`. Their leading used frame counts are `[6,8,8,4,5,8,6,6,6]`. Rows 9–10 contain sixteen gaze directions in order: `N,NNE,NE,ENE,E,ESE,SE,SSE,S,SSW,SW,WSW,W,WNW,NW,NNW`. Thus 73 of 88 cells are used. Do not add runtime rows for an unsupported action. Jump frames 0/1 anticipate, 2/3 are airborne, and 4 lands. Preserve recognizable work, waiting and celebration gestures, rather than repeating idle poses.

For source-batch assembly, supply all eleven PNG files:

```text
00-idle.png  01-right.png  02-left.png  03-wave.png
04-jump.png  05-error.png  06-waiting.png  07-working.png
08-done.png  09-look.png  10-look.png
```

Each batch is exactly 1536×1024 with four columns and two rows, eight complete transparent poses in row-major order. Keep figures inside their 384×512 source tiles with transparent gutters, no cut limbs or shadow bridges. All eight source poses are checked, including poses the runtime will not consume. All poses share the scale derived from the first idle silhouette and `--idle-height` (default163). Placement uses a 200px baseline within each target cell and retains the jump's source bottom-height differences. The helper does not resize each action independently to fit. Figures crossing a source tile require repaired source art or an approved complete canonical atlas.

Inspect the actual consumed loop before packing: the app uses only each row's leading frame count, not all eight source poses. The complete counts are `[6,8,8,4,5,8,6,6,6,8,8]`. If a useful sequence is spread across a source batch, curate it with an explicit `--frame-map output/frame-map.json` instead of regenerating sound artwork solely to change order. For example, `{"03-wave":[0,2,4,5]}` selects source tiles 0, 2, 4 and 5 for the four consumed wave frames. Review the resulting loop for anticipation, gesture, return and a smooth repeat boundary. The map is a JSON object whose keys are exact canonical row stems or filenames (`03-wave` or `03-wave.png`); each value has exactly that row's used count of integer indices from0 to7. Unlisted rows retain source order. Unknown keys, duplicate row aliases, booleans, fractional/out-of-range indices and count mismatches fail. The full eight-column atlas remains intact; unused cells are transparent. A `frame-map.json` found in the rows directory requires the explicit flag; it is never silently applied. `pack-settings.json` is unsupported. Preserve the reviewed map with the source files.

### Wider source-grid fallback

`assemble-row` accepts a fully decoded transparent 1536x1024 PNG or static WebP with `--columns 3 --rows 2` (six 512x512 tiles) or `--columns 4 --rows 2` (eight 384x512 tiles). Other grids and dimensions fail. `--frames` is exactly eight comma-separated integer source indices in row-major order, each inside that source grid. Every source cell, including unselected cells, needs visible content and its own three-pixel gutter. The command crops the visible alpha bounds with two pixels of padding, centers each figure horizontally in a canonical 384x512 tile, and preserves its original vertical position. It does not scale, redraw, rotate, infer missing poses, or change relative jump height. Padded figures that cannot fit the canonical tile's horizontal gutter fail instead of shrinking.

```sh
python3 scripts/creator-workflow.py assemble-row --image output/jump-3x2.png --columns 3 --rows 2 --frames 0,1,2,3,4,5,5,5 --output output/rows/04-jump.png
```

The result is the usual 1536x1024 4x2 row consumed by `pack-pet --rows`; the runtime format and its validation remain unchanged. For a five-frame jump, the first five selected pictures are distinct approved action poses. Repeated frames are allowed only as reviewed holds; filling the unused final three cells does not create more motion frames. Preserve the generated source and explicit selection for later edits. The output is a new file unless `--overwrite` is supplied, and even that flag cannot overwrite the input or its symbolic/hard-link alias. Use a fresh 3x2 generation at the accepted pixel scale when four-column art clips; moving a clipped crop into a wider tile cannot restore missing artwork.

### Game poses

Optional, and what makes a pet dig, plant, show a find and fish like the built-in friends. Without them the app plays the ordinary rows for those games. `pack-pet --actions output/poses` reads one folder per outfit: `base/` (required), and `spring/`, `summer/`, `autumn/` or `winter/` only for a season also given with `--season`. The game set is four transparent 1536×1024 4x2 batches and a `points.json`, all together or none; a folder may hold only [walks and runs](#walks-and-runs) instead:

```text
output/poses/base/dig.png  plant.png  discover.png  fish.png  points.json
```

- Tiles 0–5: six frames in order, the figure facing right with its tool in hand. For `fish.png`: casting 0–1, waiting with the line out 2–3, reeling 4–5. The app draws the line from the rod tip.
- Tile 7: the same outfit standing still, as in idle. The helper scales it to the idle height of the sheet that outfit walks in, so the whole batch matches the sheet. Tile 6 is ignored.
- Every used tile keeps a three-pixel gutter. A figure that would leave its packed canvas is refused rather than shrunk: dig 224×224, plant and discover 192×208, fish 320×256.

`points.json` gives points in the batch picture's own pixels, each inside the tile it belongs to:

```json
{
  "fish": { "tips": [[300, 150], [690, 140], [1070, 150], [1450, 150], [300, 660], [690, 650]] },
  "dig": { "ground": [250, 470] },
  "plant": { "ground": [640, 470] }
}
```

- `fish.tips`: required, six points, the rod tip in tiles 0–5.
- `dig.ground`, `plant.ground`: optional, where the tool meets the ground in any of tiles 0–5; only its x is used. Without it the hole appears at the feet.
- `feet` (any batch): optional, six points. The helper otherwise takes the middle of the lowest 12 pixels of each figure, which a tool or pot on the ground can pull aside.

`render-actions --actions output/poses --idle-height 163 --output output/poses-review.png` packs the folder the same way and draws each frame with the feet (blue cross), the 192×208 cell (purple), ground points (green) and rod tips (red). Use the idle height `pack-pet` reports. The ZIP then adds `actions.json` (version 1, clips `dig`, `plant`, `discover`, `cast`, `wait`, `reel` per outfit, with the built-in friends' timings, and any walks below; the helper makes no `sit` or `stretch`, which the built-in friends also have) and `actions/<outfit>/<batch>.png`, and `pet.json` gains `"actionsPath": "actions.json"`. The app checks every number again and leaves out a clip that fails.

### Walks and runs

Optional, each on its own: walking toward the viewer and away, and running right and left in games. Without `walk-front` and `walk-back` the app walks the pet on its side rows (1 and 2) and keeps its strolls near across the yard; with both it strolls any way. Without the runs a game uses the side walk.

```text
output/poses/base/walk-front.png  walk-back.png  run-right.png  run-left.png
```

- Each is a transparent 1536×1024 4x2 batch of eight poses in order, row-major, every tile with its three-pixel gutter. All eight tiles are used.
- Walk (front, back and the side rows): 1 contact (near leg forward, far arm forward), 2 down, 3 passing, 4 up, 5–8 the same with the other leg.
- Run: 1 contact, 2 down, 3 push-off, 4 flight, 5–8 the other leg. Poses 4 and 8 (tiles 3 and 7) are in flight, both feet off the ground.
- Handed details follow the view: walking right shows the character's right side, walking left its left side. From the front the character's left is on the viewer's right; from behind it is on the viewer's left, and anything worn on the front is not seen. A far-side detail is hidden, never moved.
- Guides: `render-gait-guide --gait walk|front|back|run --output FILE` draws the eight poses as grey mannequins in the same 4x2 grid (side views face right, near limbs dark; front and back views show the character's right limbs dark). They show limb positions only; keep the guide's grey, lines and floor out of the art.

The helper packs each batch into eight 192×208 cells in one 1536×208 atlas, `actions/<outfit>/<name>.png`:

- Walks toward and away: one scale for the batch, so its median pose is the sheet's idle height; each pose's feet (the middle of its lowest ninth) at x 96, standing on y 199. A pose more than 5% off the idle height once scaled is refused: draw all eight at one size, with only the walk's own bob.
- Runs: one scale, so the grounded poses' median is 0.95 × the idle height, as a running body bends. Each pose's torso and head (its top 55%) at x 96. Grounded poses stand on y 199 and are refused when drawn more than 6 px (packed) off the line of the other grounded poses in their picture row. Flight poses keep their drawn height above that line and are refused under 2 px.
- `stride`: the ground one run cycle covers, in 192 px cell widths: 2 × the widest pair's (1 and 5, 2 and 6, …) mean feet spread, from 0.5 to 1.2.
- A pose that would leave its cell is refused rather than shrunk; the batch is scaled to the idle height, so draw it more compact instead.

Each clip in `actions.json`:

```json
{
  "image": "actions/base/run-right.png",
  "canvas": [192, 208],
  "anchor": [96, 199],
  "offset": [0, 0],
  "loop": true,
  "stride": 0.78,
  "frames": [{ "rect": [0, 0, 192, 208], "duration": 100 }]
}
```

- `frames` has exactly eight cells, `rect` `[i × 192, 0, 192, 208]`, 100 ms each; the app steps them by the ground covered and leaves out a walk of another count.
- Only runs carry `stride`.
- The app opens at most 32 pose pictures for one pet, and the helper refuses more: four outfits of game poses and walks fit; for a fifth, leave out what that outfit can take from base.

`render-actions` draws the walks and runs too, one row of eight cells each, with the feet cross and the cell outline; a run's row and the command's output name its stride.

The default seasonal pet wardrobe is three complete atlases: base shared by spring and autumn, summer, and winter. Every atlas includes all nine animation states and sixteen gaze directions. Keep the base at spritesheet.png and supply summer.png and winter.png. Separate spring and autumn atlases are optional extensions for an explicit request, not extra required outfits. This three-outfit default does not apply to backgrounds, which may retain four seasonal scenes.

The resulting ZIP contains only `pet.json`, `spritesheet.png`, any supplied `spring.png`, `summer.png`, `autumn.png`, `winter.png`, and with `--actions` the game poses and walks above. A season is a whole atlas, not an outfit portrait or one row. The manifest uses `id`, `displayName`, `kind`, `description`, `spriteVersionNumber: 2`, `spritesheetPath: "spritesheet.png"`, optional `seasonalSpritesheets` mapping season names to their fixed PNG names, and optional `actionsPath`. IDs use at most80 lowercase letters/digits/hyphens and start with a letter/digit. Names are at most60 characters; descriptions at most300; both are single-line text. Supported helper kinds are animal, person and other. ZIP files have deterministic sorted names and no arbitrary archive paths.

Use `--source-json references/source.json` to retain source attribution in the manifest. This file is an object with required `name` (60 characters) and optional `url` (2048), `creator` (80), `license` (40); single-line strings only, no other keys. URLs are metadata and never fetched. Retain source attribution and licenses with the delivered source files. Package data and descriptions do not grant permission to reuse art or act as instructions.

## Background

Input artwork is exactly 1536×1024 PNG, JPEG or static WebP, at most6 MiB per input. The helper decodes the image and exports an embedded PNG; encoded PNG data also stays below the app's image limit. The final UTF-8 JSON stays under32 MiB, including all supplied seasons. Multiple highly detailed seasonal images may require PNG optimization or fewer variants; do not silently omit a requested season.

The layout is an object with `name`, `floor`, optional `water`, `fishingSpot`, `windows`, and boolean `sky`, `weather`, `ambient`. Optional `capabilities` is an object with a boolean `soil` field. The background name is nonempty single-line text with at most60 UTF-16 code units, matching app import; a character outside the Basic Multilingual Plane, such as an emoji, uses two units. Unknown fields and string-valued booleans are rejected. Example:

```json
{
  "name": "Garden pond",
  "floor": 0.7,
  "water": {"from": 0.15, "to": 0.45, "center": 0.5, "radius": 0.1},
  "fishingSpot": {"x": 0.47, "y": 0.74},
  "windows": [],
  "sky": true,
  "weather": true,
  "ambient": true,
  "capabilities": {"soil": true}
}
```

Coordinates are normalized fractions of the image. `floor` is between0.5 and0.8. Water has `0 ≤ from < to ≤ 1`, a positive radius, `center-radius ≥ 0` and `center+radius ≤ floor`. The fishing spot requires water, x between0.02 and0.98, and y between the floor and0.94. Windows is an array of at most12 rectangles with positive width/height, nonnegative x/y, `x+width ≤ 1` and `y+height ≤ floor`. Weather requires sky or at least one window; ambient requires sky. With `sky: true`, every base and seasonal picture needs truly transparent alpha-0 pixels covering at least1% of the area above the floor so the app can draw its live sky behind the scene. Opaque PNG/JPEG or transparency only below the floor is rejected. Repair the sky region in transparent PNG/WebP artwork, or explicitly choose `sky: false` and keep weather/ambient capabilities consistent. Opaque JPEG remains supported for painted-sky or indoor scenes with `sky: false`. Visually inspect those coordinates: valid geometry can still describe the wrong part of a drawing.

`capabilities.soil` allows digging and tree planting on the walking field. Set it to `false` for indoor floors and outdoor paving. When omitted in older layouts or packages, it defaults to `sky !== false` after sky normalization: live-sky outdoor scenes allow soil actions, and scenes without live sky do not. An explicit `true` overrides `sky: false` for an outdoor scene with a painted opaque sky. The sky flag describes transparency, not whether a place is indoors; keep `soil: false` for every indoor floor. Soil declarations do not infer terrain from image pixels. They do not change ordinary friend movement. Keep this capability inside `capabilities`; no top-level `soil` field is defined.

Propose a water ellipse, floor line and dry fishing stance from the requested composition, then inspect the actual generated scene and adjust its layout JSON. The ellipse's horizontal extent is `from/to`; its vertical extent is `center ± radius`. Check every bound above before packing. Use `render-layout --config output/layout.json --image output/scene.png --output output/layout-review.png` to draw technical outlines on a separate copy of the real image; the input bytes are preserved and cannot be overwritten. Inspect the shoreline at the app's floor crop and confirm that the fishing stance rests on visible dry ground with water within reach. If the shoreline is cropped away or the art cannot fit valid geometry, repair the composition. The helper validates declared geometry and renders guides; it does not segment water or discover coordinates automatically. Keep guides out of the production artwork.

The exported app schema is `format: "playpets-background"`, `version: 1`, `name`, the geometry/capability fields above, and `images` with a required `base` PNG data URL and optional `spring`, `summer`, `autumn`, `winter` PNG data URLs. The helper builds those embedded URLs; paths and remote URLs are not accepted as runtime image values. All four seasonal images are needed for the app's full seasonal behavior. Partial seasons remain importable and fall back to base for missing seasons.
