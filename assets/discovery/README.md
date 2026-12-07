# Discovery artwork

- Accepted generated originals for planted trees, found keepsakes and the
  digging shovel live here.
- Runtime exports: `src/art/trees/` and `src/art/discovery/`. The app does not
  load this source directory.

Recreate the atlas copies and SVG viewports from the repository root:

```sh
node scripts/pack-discovery.mjs
```

- `ART-SOURCES.json` records exact built-in ImageGen prompts, style references,
  source hashes and dimensions, reviewed crop rectangles and logical display
  sizes.
- The packer validates source hashes and crop geometry, copies the accepted
  pixels unchanged, and writes clipped viewports.
- A sheet a keepsake is cut from then loses what no drawing cuts, cleared to
  0,0,0,0 (`scripts/sheet-trim-lib.mjs`): a redrawn keepsake's old cell, the
  cicada shell. The source here stays as it was accepted. An export made
  smaller with oxipng since is kept when its pixels are the same.
- It does not draw or stretch trees or modify their transparency.
- Its source atlas crops were reviewed one by one; they are not inferred from
  equal atlas cells.

## Geometry

Trees:
- All tree wrappers use a bottom-center ground anchor.

| Stage | Viewport (logical pixels) |
| --- | --- |
| Seedling | 35 by 40 |
| Young tree | 70 by 95 |
| Mature tree | 160 by 170 |

- Broad mature canopies keep their natural proportions inside this box; they
  do not stretch to fill it.
- Tree trunks share the centerline of their species' source crop.
- Use the bottom-center point for the persistent world position and depth
  ordering; collision roots are smaller than canopies.

Keepsakes and shovel:
- Keepsakes use 40 by 40 viewports, keeping their material silhouettes.
- The shovel is 24 by 72, upright, handle at the top and steel blade at the
  bottom. Its bottom-center anchor is the spade tip.
- Handle center is about `(12, 5)` and shaft center about `(12, 36)` in the
  viewport.
- Place and rotate this separate prop around the hand instead of deforming a
  friend. It has no baked ground shadow.
- Ordinary discoveries: the first six keepsakes, bottle cap and toy robot.
  Uncommon: quartz, amber, tiny crown and star fragment.
- Appearance does not encode odds.
- The leaf fossil is a fern impression, without a commercial game's fossil
  symbol.

Seasonal trees:
- Base mature trees: cherry shows spring blossoms, maple has summer leaves,
  pine stays evergreen.
- Six accepted variants: cherry summer, autumn and winter; maple spring, autumn
  and winter.
- Their filenames append `-spring`, `-summer`, `-autumn` or `-winter` to the
  mature tree name.
- The summer cherry uses its own accepted transparent source with oval green
  leaves and no blossoms or fruit.
- The seasonal atlas repeated spring blossoms in its first cell; that cell and
  repeated pine cells are not exported.
- Seasonal records add a `frame` rectangle around the exact `crop` mask. The
  frame keeps a shared native scale and baseline; the crop clips every
  neighboring tree out of that frame.
- Source pixels stay unchanged.
- Winter trees keep a small root rosette from the accepted style reference;
  their canopies are bare.

Oak, birch and willow:
- Each uses one six-tree sheet. First row: seedling, young tree, mature summer
  tree. Second row: mature spring, autumn and winter.
- Oak has rounded lobed leaves and acorns; birch has pale marked bark; willow
  has hanging narrow leaves and twigs.
- Spring foliage is pale green, autumn turns copper or gold, winter branches
  are bare.
- Mature seasonal frames keep a shared scale and ground anchor within each
  species.
- Reviewed masks follow the actual silhouettes, not equal cells; oak and
  willow summer crowns extend slightly left of their nominal cells.
- All existing tree artwork stays intact.

Ginkgo, persimmon, bamboo, magnolia, crape myrtle and dawn redwood (2026-11-03):
- Same six-tree sheet layout as oak, birch and willow, one source each.
- Persimmon carries green fruit in summer and orange fruit in autumn and winter;
  ginkgo drops a few golden leaves in autumn; dawn redwood turns rust in autumn
  and is bare in winter.
- Bamboo stays evergreen like pine: only its first row is exported, so the
  sheet's seasonal bamboo is not runtime art.

Winter trees and the persimmon's growth (2026-11-10):
- `winter-trees-source.png` holds the cherry, maple and oak mature trees in
  winter, left to right; they were the same rounded brown bare tree before.
- The cherry is a wide umbrella with banded plum bark and pink buds, the maple
  a tall oval with red twig tips and seeds, the oak furrowed with dry leaves
  still clinging.
- Each keeps its species' height through `frame`; the cherry is limited by the
  viewport's width.
- `persimmon-growth-source.png` holds the persimmon seedling and young tree,
  which had looked like the magnolia's: round glossy leaves with copper tips,
  and green fruit on the young tree.
- Both sheets had alpha below 50 cleared to remove the generator's halo; the raw
  generations are not kept, and their hashes are in `ART-SOURCES.json`.

Eight more trees and redrawn seasons (2026-11-15):
- Wisteria, Korean fringe tree, fig, golden rain tree, chestnut, red plum, yuzu
  and juniper use the six-tree sheet layout, one source each. The mature tree is
  the look of the season the species belongs to; the second row holds the other
  three seasons.
- Yuzu stays evergreen and its second row is spring, summer and autumn; juniper
  exports only its first row, like pine and bamboo.
- `cherry-seasons-source.png` replaces the cherry's autumn tree (it had maple
  leaves) and winter tree (purple banded bark on another trunk).
- `winter-trees-2-source.png` replaces the maple, birch and dawn redwood winter
  trees, which were pale frosted twigs, so every bare tree is painted wood on
  its own mature tree's trunk. Of the 2026-11-10 winter trees, the oak stays;
  the cherry and the maple are replaced.
- `crape_myrtle-spring-source.png` replaces the spring crape myrtle, whose
  reddish leaves read as autumn.
- `pine-mature-source.png` replaces the mature pine, a spruce-like cone close to
  the Christmas tree gift, with a Korean red pine that matches its young tree.
- Mature frames of one species share a scale and the trunk's centerline; a
  redrawn tree is scaled to its species' mature crown.
- Alpha below 50 is cleared as before; raw hashes are in `ART-SOURCES.json`.

The chestnut burr (2026-11-15):
- `chestnut-burr-source.png` holds one split burr with three chestnuts, the
  thing a grown chestnut drops in autumn (a tree moment, not a keepsake).
- It was drawn with the chestnut tree's sheet and the old coin as references,
  so it matches the tree and the other small finds.
- Alpha below 50 is cleared as before; the raw hash is in `ART-SOURCES.json`.
- On 2026-11-16 it was cropped and halved like the fallen fruit below, so its
  WebP went from 575 KB to 164 KB.

Fallen fruit (2026-11-16):
- `persimmon-fruit-source.png`, `fig-fruit-source.png`, `yuzu-fruit-source.png`,
  `green-plums-source.png` and `acorns-source.png` hold what a grown persimmon,
  fig, yuzu, red plum and oak drop in the season their art shows the fruit.
- Each was drawn with the chestnut burr (style and scale) and its own tree's
  sheet as references, so the fruit matches the fruit on the branches.
- Each raw 1254 px generation was cropped to the drawing with a 24 px margin
  and halved with premultiplied averaging, so the WebP stays near 100 KB.
- Alpha below 50 is cleared as before; raw hashes are in `ART-SOURCES.json`.

The red plum redrawn (2026-11-16):
- `red_plum-source.png` replaces the 2026-11-15 red plum with a fuller crown,
  crimson blossom clusters along every branch and an S-curved trunk; the layout
  is the six-tree sheet as before.
- The summer tree's green plums match `green-plums-source.png`.
- The generator left coloured RGB under transparent pixels; clearing alpha
  below 50 to 0,0,0,0 removes it with the halo. The raw hash is in
  `ART-SOURCES.json`.
- The four mature frames share one scale and the trunk's centerline.

Four flowering trees (2026-11-20):
- Lilac, silk tree, sweet osmanthus and holly use the six-tree sheet layout, one
  source each, with the magnolia and the oak as style references. The mature tree
  is the look of the season the species belongs to (lilac blossom in spring,
  silk tree pompoms in summer, osmanthus flowers in autumn, holly berries in
  winter); the second row holds the other three seasons.
- The silk tree's crown spreads to the right of its trunk, so its mature frames
  are wider than the crown and it is drawn a little smaller to keep the trunk on
  the frame's centreline, as every species' mature frames do.
- Alpha below 50 is cleared as before; the hashes are in `ART-SOURCES.json`.

Nine more trees (2026-12-07):
- Apple, zelkova, rowan, kousa dogwood, smoke tree, poplar, olive, deodar cedar
  and windmill palm use the six-tree sheet layout, one source each, with the
  magnolia and the oak as style references.
- Each was chosen for a shape or colour no earlier tree has: the zelkova's vase
  of limbs, the dogwood's flat tiers, the smoke tree's purple leaves, the
  poplar's column, the olive's silver leaves, the cedar's layered plates and
  the palm's fans. A larch and a linden were drawn and left out because they
  read as the dawn redwood and as a plain round crown.
- Fruit and berries hang from stems among the leaves, in the leaves'
  scale; the prompts say so after first sheets drew them on top like stickers.
- The olive, cedar and palm are evergreen: their seasons change flowers, fruit,
  catkins and new growth, not the leaves. The cedar has no cones; drawn cones
  looked stuck on.
- The rowan's winter tree keeps one small berry cluster; the other three were
  cleared from the sheet with their stalks, leaving the twigs.
- Alpha below 50 is cleared as before; the hashes are in `ART-SOURCES.json`.

More finds (2026-11-03):
- `more-finds-source.png` holds the cicada shell, blue feather, pinecone, old
  key, paper boat, spinning top, freshwater pearl and four-leaf clover in
  reading order.
- The cicada shell cell is not exported: an insect part did not suit a dug-up
  keepsake. The old coin (`old-coin-source.png`) takes its place.
- The pearl and the clover are uncommon; the other six are ordinary.
- The old key is redrawn in `collection-extension/keepsakes-2` (2026-11-20, see
  `assets/art/COLLECTION.md`); its cell here is no longer exported. So is the
  old coin: `old-coin-source.png` is no longer an exported atlas, and stays
  only as the chestnut burr's style reference.

Whimsical finds:
- `whimsical-finds-source.png` holds the bottle cap, toy robot, tiny crown and
  star fragment in reading order.
- The bottle cap, toy robot and tiny crown are redrawn in
  `collection-extension/keepsakes-2` (2026-11-20); only the star fragment is
  still cut from this sheet, and the export keeps only its cell. The pottery
  shard and the old button of `finds-source.png` are redrawn there too.
- Their catalog records make them available year-round.
- The source sheets keep their original alpha and metadata; colored RGB under
  zero-alpha pixels is invisible when the app draws it.
- An image viewer that ignores alpha can show a colored halo that is not part
  of the visible sprite.

## Provenance and review

- The built-in `image_gen.imagegen` tool created these assets on 2026-10-19.
- Existing PlayPets props and collection art were style references; Clover's
  accepted sheet was inspected for the yard's illustration direction.
- No character sheet was replaced.
- Transparent backgrounds are genuine alpha, with no drawn checkerboard.
- Fully transparent pixels form most of the growth and find sheets; soft edge
  alpha is kept.
- Runtime art and source originals are intentional tracked copies: originals
  establish provenance; runtime paths are app inputs.
- Review captures and rejected variants belong in ignored `scratch/`; they are
  not packer inputs.
- Compact-size inspection confirms distinct keepsake shapes, readable shovel
  structure and growth silhouettes.
- Review the final scene's scale and occlusion separately before release.
