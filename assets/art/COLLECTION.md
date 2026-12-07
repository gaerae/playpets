# Collection specimen artwork

- Generated with the built-in imagegen tool on 2026-10-11.
- The PNG atlases are unchanged tool outputs, with actual alpha.
- SVG wrappers select reviewed specimen bounds and keep each existing display size.
- No script redraws or alters the generated artwork.
- Later: on 2026-12-08 the fish and gift atlases were toned lighter (see
  [Album tone](#album-tone-2026-12-08)); their untoned tool outputs are kept in
  `assets/sources/album-tone-2026-12-08/untoned/`. The bug atlas was bright
  enough and is unchanged.

- Fish: 19 specimens in a four-column atlas, final slot empty. Source generation: exec-f7ebb832-0567-49f7-acfe-142a0a777802.png.
- Bugs: 16 specimens in a four-column atlas. Source generation: exec-934c7618-72fc-44d7-8342-e5b9174d0f93.png.
- Gifts: 12 remaining decorations, complementing the six existing props. Source generation: exec-96ab43e5-df4a-472f-8aa5-d9dbba2a24fa.png.

- Style references: `decor/props.png` and `flowers/specimens.png`.
- Remove a specimen's `art` field to get back the existing procedural fish or bug drawing and its `look` data.
- The original gift SVGs are unchanged; the catalogue selects new wrappers under `decor/sculpted/`.

- Inspection: all 47 subjects were reviewed for identity, complete silhouettes, alpha, and crop isolation against light and dark backgrounds.
- Atlas spacing varies, so wrapper bounds are measured one by one instead of assuming exact cells.
- These are stylized game collectibles, not scientific identification plates.
- The moon carp and golden firefly are fantasy event collectibles.

## Fish prompt

Use case: stylized-concept. Asset type: production transparent game specimen atlas for a cozy desktop pet game.
Create ONE atlas of exactly 19 DIFFERENT freshwater fish in a strict FOUR columns by FIVE rows grid, row-major. Final cell row5 col4 MUST be empty. Canvas landscape-ish 1536x1920 if possible. Each cell equal 384x384. One complete fish centered per cell, facing RIGHT, side profile. Entire fish including all fins, whiskers and tail fits inside the central 84% of its cell, 8% clear padding on every side. No elements cross cell boundaries.
Style: professionally art-directed softly sculpted miniature collectible, subtle pearlescent scales, rounded friendly shapes but authentic species anatomy, restrained soft highlights, believable dimensional fins, clean silhouette readable at 80px. References are STYLE/MATERIAL ONLY: same softly sculpted warmth as flowers and props, not their subjects/background. True transparent alpha background, NO painted background, NO cards, NO gridlines, NO labels, NO pedestal, NO water, NO shadows outside subject, no glow halos.
EXACT grid species:
Row1: (1) olive bronze round crucian carp with tall body and no whiskers; (2) bronze common carp with two small mouth barbels and burnt-orange fins; (3) tiny pale beige Japanese ricefish/medaka, short translucent fins and upturned mouth; (4) slender silver minnow, subtle pink horizontal side stripe.
Row2: (1) round orange fancy goldfish with flowing split fan tail; (2) dark grey broad-headed catfish, long whiskers, cream underside; (3) olive freshwater eel long slender S-curved body, cream underside, continuous low fin, NOT snake; (4) icy silver slender smelt, translucent pale blue fins.
Row3: (1) slim sage green sweetfish/ayu, distinct GOLD spot behind gill, pale cream belly; (2) rainbow trout olive back, pink horizontal band and small dark speckles; (3) ochre freshwater mandarin fish Siniperca, irregular dark brown mottling and spiny dorsal fin, NOT tropical marine mandarin dragonet; (4) luminous warm gold common carp with barbels, NOT fancy goldfish.
Row4: (1) slender mottled brown loach with small mouth barbels and rounded small fins; (2) deep round bluegill, blue gill patch, golden belly and dark vertical body bars; (3) olive largemouth bass, large mouth and dark horizontal side stripe; (4) long dark olive snakehead fish, mottled sides, broad head, long low dorsal fin.
Row5: (1) small sandy gudgeon, darker lateral spots and small barbels; (2) silver blue salmon, subtle rosy underside and muted red lateral band, streamlined with small adipose fin; (3) fantasy moon carp, ivory pearl body, golden fins and small golden speckles, fine barbels; (4) EMPTY transparent.
Keep fish individually recognizable. Do not merge specimens. Exactly19 fish. Most fish width about300px within384px cell; eel bends to fit. No text anywhere.

## Bug prompt

Use case: stylized-concept. Create ONE professional game specimen atlas, exactly SIXTEEN different insect collectibles in a strict 4 columns × 4 rows grid, one specimen centered per cell. Square canvas, equal square cells. Reference flowers are STYLE/MATERIAL reference only: softly sculpted dimensional miniature, elegant soft modeling, delicate veins, warm studio highlights, restrained gloss, readable silhouettes at 80px. True transparent alpha. NO scenery, floor, colored haze, cards, text, numbers, grid lines or drop shadows.
All insects seen from ABOVE with heads UP. Their entire silhouette including antennae/legs/wingtips stays inside central80% of their cell, 10% clear padding. Butterflies four natural wings extended symmetrically, realistic antennae and small body; dragonflies exactly four fine translucent veined wings, long segmented abdomen, six legs; fireflies clearly beetles with six tiny legs, antennae, dark wing covers and luminous abdominal tip, not butterflies or wasps.
EXACT row-major grid:
Row1: white cabbage butterfly with charcoal wing tips and paired black spots; lemon yellow butterfly with ochre edges; small powder blue butterfly with darker blue thin edges; yellow swallowtail with bold black stripes and two trailing hindwing tails.
Row2: black swallowtail with blue-green iridescent hindwing sheen and two hindwing tails; warm rusty red peacock butterfly with FOUR distinct blue-centered eye spots; powder-blue dragonfly with silvery translucent wings; vivid red dragonfly with very pale warm translucent wings.
Row3: common firefly dark olive-black beetle, coral-red thorax, soft pale yellow-green luminous abdomen tip; orange-tip butterfly cream wings with ORANGE patches restricted to forewing tips; purple emperor butterfly purple-violet upper wings with white diagonal bands and dark brown margins; brimstone butterfly pale sulphur yellow, pointed leaf-shaped wings, tiny central orange spot.
Row4: delicate slender turquoise damselfly, four narrow transparent wings held slightly open, extra slim abdomen; emperor dragonfly green thorax and rich green/blue segmented abdomen, broad clear four wings; smaller Heike firefly dark brown beetle, orange-red thorax, lime-green luminous abdomen tip; fantasy golden firefly bronze-black beetle, amber thorax, rich warm GOLDEN luminous tip.
Exactly16, do not duplicate species, do not add objects. Glow confined close to abdominal tip with soft alpha, not broad background halos. No wings or antennae clipped. Preserve anatomical differences and fine natural textures.

## Gift prompt

Use case: stylized-concept. Create ONE production game atlas of exactly TWELVE cozy garden gift props, strict FOUR columns × THREE rows, one complete object centered in each equal square cell, landscape4:3 canvas. Style matches reference props ONLY for material: softly sculpted professionally rendered miniature game art, warm wood grain, gentle natural detail, clean modeling, pleasing restrained colors, dimensional but readable at80px. Three-quarter view consistent with reference bench. Background MUST be actual fully transparent alpha, NO painted background/haze, no scenery, no grid lines, no labels/text/numbers, NO contact shadows outside objects.
Every object fits wholly in its cell, including poles, antenna-like tops and base, within central80% of cell; at least10% transparent padding. Natural individual proportions, don't stretch tall objects.
EXACT grid left-right row-major:
Row1 col1: small vintage dark bronze garden lantern on a slim freestanding pole with sturdy base, warm amber glass panels, complete from finial to feet.
Row1 col2: pale turquoise wooden birdhouse on a wood post with sturdy small base, terracotta gabled roof, circular entrance and little perch, a tiny golden songbird perched on roof.
Row1 col3: cheerful red yellow blue green four-blade paper pinwheel on a slim wood stick, complete stick and small stand/base.
Row1 col4: rustic wooden A-frame garden swing, two A-frame sides and crossbeam, two ropes carrying a wood plank seat, plausible complete structure.
Row2 col1: terracotta flowerpot of small white daisies with yellow centers, green leaves.
Row2 col2: low rounded tree stump stool, visible concentric rings on cut top, textured bark, tiny leaf sprig at side.
Row2 col3: blank two-direction wooden signpost with one arrow pointing left and one right, no lettering, small leafy grass base.
Row2 col4: pale blue glass Japanese wind bell with pink flower motif and yellow paper strip, hanging from a gracefully curved dark metal freestanding stake, complete base.
Row3 col1: small cherry blossom sapling with soft pink blossom clusters, slender branching trunk in glazed blue flowerpot.
Row3 col2: striped round green watermelon with ONE red cut triangular wedge beside it, black seeds and cream rind.
Row3 col3: full ripe orange pumpkin with dimensional ribs, short curled woody stem, one green leaf.
Row3 col4: friendly two-snowball snowman, black top hat, red knitted scarf, carrot nose, dark pebble eyes and buttons, twig arms, complete rounded snow base.
Distinct12 objects only. No neighboring items overlap. All silhouettes clean and unclipped. Cohesive materials with the supplied props reference, but do not copy any subjects from it.

- The row 3, column 4 snowman is no longer drawn (2026-11-09): the yard and the album show the plain
  three-ball snowman from `collection-extension/snowman-set`; see [Snowman](#snowman-2026-11-09).

## Hundred-entry extension (2026-10-19)

- 21 new specimens: eight seasonal flowers, four aquatic creatures, two ground insects,
  five common keepsakes and two ordinary gifts.
- Accepted sources, prompts, hashes and per-atlas IDs:
  `assets/sources/collection-extension-2026-10-19/accepted-art.json`.
- SVG viewports stay in `collection.json`; reproduce them with `node scripts/pack-collection.mjs`.

- The originally proposed carp-like fish, extra dragonflies and extra butterflies were
  rejected for visual overlap.
- Content references only accepted IDs.
- Crops follow measured silhouettes, not assumed equal grid cells, which keeps antennae,
  claws and watering-can handles.
- Ground bugs read their own atlas at runtime; they do not inherit the original butterfly atlas.

- The 2026-10-20 revision keeps the cricket and replaces its brown viewport with
  `collection-extension/green-cricket.png`.
- Follow-up, 2026-11-10: the green looked like the katydid, so a brown redraw
  replaced it (see "Look-alikes redrawn (2026-11-10)") and the green atlas was
  removed; its source stays in `assets/sources/collection-extension-2026-10-19/`.
- The earlier ground-bugs atlas stays active for the ladybug only.
- The separate green sprite keeps complete antennae and jumping legs.
- The proposed stag beetle is not runtime content.

## Lake and yard extension (2026-11-03)

- 15 new specimens in four atlases: four fish, three other water creatures, four
  crawling insects and four flying or hopping ones.
- Accepted sources, prompts, hashes and per-atlas IDs:
  `assets/sources/collection-extension-2026-11-03/accepted-art.json`.
- Crops follow measured silhouettes with a 14-pixel margin; reproduce the wrappers
  with `node scripts/pack-collection.mjs`.
- Ground bugs face up in their atlases, so heading rotation stays correct.

## Album of 150 (2026-11-03)

- 21 new specimens in six atlases: four fish, one other water creature, two
  night bugs, eight flowers (two per season) and six gifts.
- Accepted sources, prompts, hashes and per-atlas IDs:
  `assets/sources/album-150-2026-11-03/accepted-art.json`.
- Runtime atlases: `collection-extension/lake-fish-2`, `lake-creatures-2`,
  `aucha-perch`, `night-bugs`, `flowers-2` and `village-props`.
- The pond frog in `lake-creatures-2` is not exported; the Korean aucha perch
  replaced it, since a frog does not belong in the fish book.
- The first flowers sheet painted a cream haze behind the plants and was
  regenerated with an explicit transparency line, recorded in its prompt.
- Gift viewports use the gift's catalog size; flowers use 40 by 54 like the
  earlier specimens.
- New trees and keepsakes are discovery art; see `assets/discovery/README.md`.

## Christmas gifts (2026-11-09)

- Three specimens in two atlases: a small Christmas tree in
  `collection-extension/christmas-trees`, a baby reindeer and Santa in
  `collection-extension/christmas-guests`.
- Each atlas is a composed sheet from the generated originals; the baby
  reindeer's nose is recoloured cocoa brown so it does not read as a famous
  character.
- Alpha below 50 is cleared to fully transparent: the generator leaves a soft
  halo that shows as a ring on a dark ground.
- Crops follow measured silhouettes with a 14-pixel margin; reproduce the
  wrappers with `node scripts/pack-collection.mjs`.
- The grand tree (right of `christmas-trees`) and the sleigh (right of
  `christmas-guests`) are cropped the same way and drawn only on Christmas
  night (the sleigh as a mirrored silhouette with a gold rim, so its small red
  noses never show).
- Accepted sources, prompts, hashes and measured boxes:
  `assets/sources/christmas-2026-11-09/accepted-art.json`.

## Snowman (2026-11-09)

- Four specimens in two atlases: the snowball and the plain three-ball snowman in
  `collection-extension/snowman-set`, the hat, scarf and carrot nose in
  `collection-extension/snowman-dress`.
- The plain snowman replaces the old two-ball one from the gift atlas in the yard
  and the album; `snowman` keeps its wrapper path, `decor/sculpted/snowman.svg`.
- One ball drawing is scaled for all three balls the friends roll, so they read as
  one snow; the medium and small balls in `snowman-set` stay in the atlas unused.
- The hat, scarf and nose are drawn over the snowman by the anchors in
  `src/content/catalog.json` (`snowman.dress[].at`), measured on a fit sheet at
  yard and album size.
- Alpha below 50 is cleared to fully transparent; that cut leaves no ring on a
  light or dark ground and keeps the white balls' soft edge.
- Crops follow measured silhouettes with a 14-pixel margin; reproduce the
  wrappers with `node scripts/pack-collection.mjs`.
- Accepted sources, prompts, hashes and measured boxes:
  `assets/sources/snowman-2026-11-09/accepted-art.json`.
- Later: the scarf was redrawn on 2026-11-12 as it looks worn (`snowscarf-worn`):
  the first one was a loop seen from above, whose open inside showed on the
  snowman. It takes the old scarf's place in `snowman-dress`; the hat and the
  nose are unchanged. The hat now rests on the crown, turned a little
  (`snowman.dress[].turn`).

## Winter tails and trail bushes (2026-11-09)

- Eleven drawings in two atlases: the eight trail animals' tails in
  `collection-extension/winter-tails` (`tail_<id>`), and the snowy bush, the bare
  twig bush and the snow puff in `collection-extension/winter-bush`.
- The tail atlas is a composed sheet: the generated raccoon dog had a ringed
  tail and read as a raccoon, so its cell holds a separately generated raccoon
  dog with an unringed tail, scaled to the fox's height.
- Alpha below 50 is cleared to fully transparent: the generator leaves a soft
  halo that shows as a ring on a dark ground.
- Each tail crop is the rear only (tail, haunch and hind legs; for the sparrow
  and magpie the tail and the raised wing), cut before the shoulder, so no head,
  eye, ear or nose is inside and the animal is never shown whole. The cut side
  has no margin; the drawing fades out there behind the bush.
- Tail crops add 14 pixels on the other three sides; bush, twigs and puff crops
  follow measured silhouettes with a 14-pixel margin. Reproduce the wrappers with
  `node scripts/pack-collection.mjs`.
- Accepted sources, prompts, hashes, cut columns and measured boxes:
  `assets/sources/tracks-2026-11-09/accepted-art.json`.
- Later: the sparrow, the magpie and the bush's base were redrawn on 2026-11-10
  (see Season art pass) and again on 2026-11-22 (see Winter peeks).
- Later: from 2026-11-22 the album draws an animal followed three times whole
  (see Whole winter animals); the yard still shows only its tail.

## Spring shoots (2026-11-09)

- Eight specimens in one atlas, `collection-extension/spring-shoots`: shepherd's
  purse, mugwort, fiddlehead, wild garlic, bamboo shoot, horsetail shoot,
  asparagus and morel, each a young shoot on a tiny earth mound, in a 4 by 2 grid
  of 384 x 512 cells.
- Alpha below 50 is cleared to fully transparent: the generator leaves a soft
  halo that shows as a dark haze on a dark ground; the cut leaves clean edges.
- Crops follow measured silhouettes with a 14-pixel margin; reproduce the
  wrappers with `node scripts/pack-collection.mjs`.
- Accepted sources, prompt, hash and measured boxes:
  `assets/sources/spring-shoots-2026-11-09/accepted-art.json`.
- Later: the eight shoots were redrawn on flat earth on 2026-11-10 (see Season
  art pass).

## Look-alikes redrawn (2026-11-10)

- Three specimens that read as copies of a neighbour got their own drawing:
  - the firefly and the Heike firefly in `collection-extension/fireflies`;
  - the gudgeon (next to the loach) in `collection-extension/gudgeon`.
- The firefly is drawn as a Genji firefly: long and slim, a black cross on a
  pink thorax and two lit segments.
- The Heike firefly is about two thirds as long and rounder: one black stripe
  on an orange thorax, one mint-green lit segment.
- The gudgeon is pale and sandy, with a long pointed snout, eyes set high and
  cloudy speckles, against the loach's even row of round blotches.
- Their old cells in `bugs/specimens` and `fish/specimens` stay in the atlases,
  unused.
- The field cricket, leaf green like the katydid beside it, is redrawn chestnut
  brown in `collection-extension/field-cricket`: the same broad body and pose,
  lighter than the Emma cricket and darker than the grasshopper.
- Its yard sprite colours in `catalog.json` follow the new drawing.
- Alpha below 50 is cleared to fully transparent; crops follow measured
  silhouettes with a 14-pixel margin. Reproduce the wrappers with
  `node scripts/pack-collection.mjs`.
- The Heike firefly's crop is as tall as the firefly's, so the album shows it at
  its drawn size beside the firefly, about half as tall. Fitted to its own
  silhouette, it filled the frame and read like the late firefly.
- Accepted sources, prompts, hashes and measured boxes:
  `assets/sources/look-alikes-2026-11-10/accepted-art.json`.

## Season art pass (2026-11-10)

- The sparrow and magpie tails come from new birds diving head first, tail and
  feet up. Each crop keeps the top of the bird (sparrow 58 percent, magpie 73
  percent of its height), so the head, eyes and beak stay below the cut; the
  cut sits in the bush's crown and fades out there.
- The bush and the bare twigs are redrawn without the white snow plate under
  them; the snow puff is kept from the 2026-11-09 atlas.
- The eight shoots sit on a flat oval of smooth earth instead of a lumpy mound;
  the fiddlehead is larger and a deeper green so it reads in the mini window.
- Alpha below 50 is cleared as before; crops follow measured silhouettes with a
  14-pixel margin, except a bird's, which ends at its cut.
- In the yard, shoots and a trail's bush and tail shrink with the window only to
  three quarters of their size (`shootScale`, `endZoom`).
- Accepted sources, prompts, hashes, processing and measured boxes:
  `assets/sources/season-leftovers-2026-11-10/accepted-art.json`.

## Winter peeks (2026-11-22)

- The sparrow and magpie tails come from new birds sitting behind the bush with
  their heads bowed out of sight, the tail raised to the upper left; each crop
  keeps the rows above the face (tail, back, folded wings).
- The bush and the bare twigs stand in a low, uneven snow drift instead of
  ending in a straight cut; the snow puff is kept.
- The bush and twigs crops keep their width and height, so the other tails keep
  their places against the bush.
- Accepted sources, prompts, hashes and measured boxes:
  `assets/sources/winter-peeks-2026-11-22/accepted-art.json`.

## Whole winter animals (2026-11-22)

- `collection-extension/winter-animals` holds the eight trail animals whole
  (`whole_<id>`), in the tail atlas's order in a 4 by 2 grid of 384 x 512 cells:
  sitting (the birds perched) in a three-quarter front view, face to the viewer.
  The album shows one on an animal's card once it has been followed three times.
- The raccoon dog's cell is a separately generated raccoon dog with a tail of
  one colour, scaled to the first one's height: the first one's banded tail
  read as a raccoon, as in the tail atlas.
- Alpha below 50 is cleared; crops follow measured silhouettes with a 14-pixel
  margin, stopped halfway to the next animal, since some reach a few pixels past
  their cell.
- Accepted sources, prompts, hashes, processing and measured boxes:
  `assets/sources/winter-animals-2026-11-22/accepted-art.json`.

## Eight more flowers (2026-11-15)

- `collection-extension/flowers-3` holds two new flowers for each season in
  reading order: bleeding heart and pasque flower (spring), daylily and
  hollyhock (summer), buckwheat and gentian (autumn), flowering kale and winter
  heath (winter).
- Each has one feature that reads at album size: the bleeding heart's row of
  hearts, the pasque flower's silky seed head, the daylily's orange trumpets,
  the hollyhock's white spike, buckwheat's red stems under white froth, the
  gentian's closed cobalt tubes, the kale's creamy rosette and the heath's
  magenta mound.
- The hollyhock is drawn tallest and stands taller in the yard
  (`stature` 1.3 in `catalog.json`); every new flower has a measured `foot`.
- Alpha below 50 is cleared to fully transparent; crops follow measured
  silhouettes. Reproduce the wrappers with `node scripts/pack-collection.mjs`.
- Accepted source, prompt, hashes and measured boxes:
  `assets/sources/more-kinds-2026-11-15/accepted-art.json`.

## Hanging gifts (2026-11-19)

- `collection-extension/hanging-gifts` holds two gifts on the wind chime's kind
  of hooked stand: a hanging flower pot and a wooden mobile. Each one's hanging
  piece is its `part` in `catalog.json`; on the desktop it can hang from a
  screen's top without its stand.
- Crops follow measured silhouettes with a 2-pixel margin; reproduce the
  wrappers with `node scripts/pack-collection.mjs`.
- Alpha below 190 is cleared in the hanging sheet (it had a soft haze behind
  the mobile).
- Accepted source, prompt, hashes and measured boxes:
  `assets/sources/edges-2026-11-19/accepted-art.json`.

## Flowers and keepsakes for the album of 203 (2026-11-20)

- `collection-extension/flowers-4` holds two new flowers for each season in
  reading order: lily of the valley and peony (spring), rose and lily (summer),
  marigold and Japanese anemone (autumn), poinsettia and amaryllis (winter).
  `flowers-3` was the style reference.
- The lily and the amaryllis stand a little taller in the yard (`stature` 1.2
  and 1.15 in `catalog.json`); every new flower has a measured `foot`.
- `collection-extension/keepsakes` holds four keepsakes in reading order: a
  heart locket, a tiny perfume bottle, a pearl ribbon clip and a seashell
  mirror. `cute-props` was the style reference.
- Alpha below 50 is cleared to fully transparent; crops follow measured
  silhouettes with a 14-pixel margin. Reproduce the wrappers with
  `node scripts/pack-collection.mjs`.
- Three were redrawn the same day in `collection-extension/flowers-5`, because
  they looked like older flowers: the Japanese anemone is white (it had been
  pink like the cosmos), the marigold is a red-and-gold French marigold (it had
  been orange like the chrysanthemum), and the rose is three long stems (it had
  been a bush like the peony). Their cells in `flowers-4` are no longer used.
  The anemone and the marigold share three columns, so their crops stop at the
  shared edge instead of taking the margin.
- Accepted sources, prompts, hashes and measured boxes:
  `assets/sources/album-plus-2026-11-20/accepted-art.json`.

## Seven keepsakes redrawn (2026-11-20)

- Seven older keepsakes were redrawn to sit with the locket, perfume bottle,
  ribbon clip and shell mirror: the same kinds, prettier drawings. The spinning
  top and the striped pebble keep their first drawings.
- `collection-extension/keepsakes-2` holds, in reading order: the porcelain
  shard (cream with a painted flower sprig and a gold rim, was a terracotta
  piece), the bottle cap (mint enamel with a small heart, was a rusty teal
  cap), the toy robot (mint and cream, rosy cheeks), the tiny crown (gold
  filigree with three pearls), the old coin (warm gold-bronze with a red thread
  bow, still a coin with a square hole), a spinning top, the old key (a
  heart-shaped filigree bow), a striped pebble, and the old button
  (flower-shaped mother-of-pearl, was wood). `keepsakes` was the style
  reference. The top and the pebble keep their first drawings, so their cells
  are cleared.
- Alpha below 50 is cleared to fully transparent, and each half-clear edge
  pixel takes the colour of the opaque pixels next to it: the generator left a
  red fringe there. Crops follow measured silhouettes with a 14-pixel margin.
- Every keepsake's drawing sits on the bottom of its box
  (`preserveAspectRatio="xMidYMax meet"`), as the discovery keepsakes always
  did; wide ones such as the crown, the bottle cap and the wooden whale had
  hovered over the spot they were set down on.
- `pack-collection.mjs` and `pack-discovery.mjs` clear what no drawing cuts from
  every sheet a keepsake comes from (`scripts/sheet-trim-lib.mjs`), here
  `finds`, `cute-props` and `keepsakes-2`; the app's keepsake sheets went from
  3.6 MB to 2.3 MB.
- The name of the shard follows its new drawing in English, Japanese and
  Simplified Chinese (porcelain, not pottery); the Korean name already covers
  both.
- Accepted source, prompt, hashes and measured boxes:
  `assets/sources/keepsake-redraw-2026-11-20/accepted-art.json`.

## Winter decorations (2026-11-21)

- The little Christmas tree and its grand night version are redrawn in gold and
  cream: sage fir, snow on the tiers, gold and cream baubles, cream bows, a
  gold star, a gold pot (small) and three cream gifts at the foot (grand).
  `collection-extension/christmas-trees` now holds this pair; the 2026-11-09
  pair is in Git history.
- The tree keeps its twelve ornament hooks and its Christmas night. Its hooks,
  painted baubles, star and bulbs were measured again on the new drawing; the
  small tree paints four baubles (was five), so the other eight hooks are gaps.
- Ten new winter-lights gifts in two atlases:
  - `collection-extension/christmas-trees-2`: a coquette ribbon tree and a
    pastel retro tree, each small and big, as separate album cards.
  - `collection-extension/winter-props`: a stack of gift boxes, a string-light
    arch, a wreath stand, a candy cane star lamp, a sundries cart and a
    gingerbread house.
- Generated with soft alpha: only alpha 1 or 2, and alpha below 25 more than
  6 px from the drawing, is cleared. The edge keeps its antialiasing, where the
  2026-11-09 rule (clear all alpha below 50) left it hard.
- Crops follow measured silhouettes with a 14-pixel margin; reproduce the
  wrappers with `node scripts/pack-collection.mjs`.
- Accepted sources, prompts, hashes and measured boxes:
  `assets/sources/winter-decor-2026-11-21/accepted-art.json`.

## Wedding keepsakes (2026-12-07)

- Fourteen wedding keepsakes join the Keepsakes book, from five sheets:
  - `collection-extension/keepsakes-wedding`: the bridal bouquet (ivory garden
    roses and baby's breath in a satin wrap). Its first rings, its carved geese
    (they read as ducks) and its first cake are not used, so their cells are
    cleared.
  - `collection-extension/keepsakes-wedding-2`: the stacking rings, the pearl
    earrings, the pearl hair comb and the satin wedding shoes. Its necklace is
    not used and its ring box was redrawn on `keepsakes-wedding-6`; their cells
    are cleared.
  - `collection-extension/keepsakes-wedding-3`: the wedding rings (two matte
    gold bands tied with an ivory bow) and the pearl necklace (a pearl drop on a
    V of fine chain).
  - `collection-extension/keepsakes-wedding-5`: the wedding cake (option B,
    2026-12-08: three ivory tiers with piped white lace and pearl dots, blush
    peonies and white roses on top and at the side, on a pale gold scalloped
    stand). The generator's 1131 × 1391 px was cut to a square around the cake,
    where it takes 85% of the height, and scaled to 1024 px. The first cake, a
    small one on the first sheet, is no longer drawn.
  - `collection-extension/keepsakes-wedding-6` (2026-12-08): four dresses seen
    from the front on gold dress forms, which the owner chose from eight, a
    groom's tuxedo, so the dresses come as a pair, and the ring box. Three cells
    of 768 px across, two down.
    - `wedding_dress`: a peony ball gown (puff tulle straps, blush peonies at
      the waist, a blush-tinted tulle skirt).
    - `pearl_lace_gown`: pearl straps, a satin bow at the waist and a scalloped
      lace hem.
    - `off_shoulder_gown`: off-shoulder satin with a small bow.
    - `cape_veil_gown`: lace with a sheer pearl-edged cape veil.
    - `wedding_tuxedo`: charcoal black with satin peak lapels, a white shirt, a
      bow tie and a blush peony buttonhole; it stands a touch taller than the
      dresses. It is dark by design: its shirt and lapels reach L 95, so it
      reads at night.
    - `ring_box`: a round brilliant solitaire on six claws in a blush velvet box
      with cream lace and pearl trim, like the cake.
    - Each picture was cut to a square around its drawing, where it takes 85%
      of the height, and scaled to its cell; the ring box's specks of haze were
      cleared first.
    - The ring box's crop has 32 px of room instead of 14, so it comes out the
      same size as before beside the shoes and the rings.
    - The back-view dress it replaces (`keepsakes-wedding-4`: off-shoulder satin
      with a big bow and long tails at the back) is removed with its raw
      picture; Git history keeps them.
- The wedding rings and the tuxedo are rare (one tuxedo beside four dresses
  comes seldom); the other twelve are common, which keeps the Keepsakes book at
  9 rare of 43, about one in five.
- Sheets 2 and 3 used `keepsakes-2` as the style reference, the cake's sheet the
  back-view dress, and the dresses, the tuxedo and the ring box the lace cake; the first
  sheet's generation log does not record its reference.
- Alpha below 50 is cleared to fully transparent and alpha 245 and over made
  whole; on the cake's sheet four specks of haze off the drawing are cleared
  too. Crops follow measured silhouettes with a 14-pixel margin.
- Set out, the cake stands by a friend's height (`stands` in `catalog.json`):
  taller than the bouquet, shorter than the dress.
- Sheets 2 to 4 are toned so their pale pieces hold on the album's cream paper
  (`#fffaf0`): gamma 1.35 on CIE Lab L only, a* and b* unchanged, no
  saturation change, alpha unchanged (as `accepted-art.json` records; an
  earlier note here said per-channel gamma and saturation ×1.12). The bouquet
  and the cake were not toned.
- Later: on 2026-12-08 every album sheet was lifted the same way (see Album
  tone); sheets 2 to 4 went up a little more, the bouquet's and the cake's
  sheets were already bright enough and are unchanged.
- Raw sheets, prompts, hashes and measured boxes:
  `assets/sources/wedding-2026-12-07/accepted-art.json`.

## Wedding decorations (2026-12-08)

- `collection-extension/wedding-decor` holds six everyday gifts, in reading
  order: a flower arch (brushed gold, ivory and blush roses, a chiffon drape),
  a white flower stand (a fluted pedestal with a gold bowl of roses), fairy
  lights (a garland of lit bulbs, leaves and roses between two gold
  shepherd's-hook posts), a ribbon bench (ivory wood, blush bows), a candle
  table (three candles in glass on a clothed round table) and a petal aisle
  runner lying flat.
- Each was generated alone, one call each, with a composite of `decor/props.png`
  (the bench, the tent, the mailbox) and the wedding bouquet and cake as the
  style and palette reference, then scaled into the sheet.
- The fairy lights are the second try: the first, a bare string of small bulbs
  on thin posts, read as two lines at yard size.
- The same day the arch, the stand, the bench and the aisle were redrawn with
  lights of their own in the lace cake's palette (ivory lace, blush peonies,
  pale gold): bulbs woven through the arch's flowers and the bench's garland, a
  lantern on the bench's right bow, three taper candles in the stand's flowers,
  and tea lights along both edges of a lace-bordered aisle.
- Each redraw had its first drawing and the cake as references and keeps the
  first drawing's legs and base; the first drawings are removed from the
  sources (git history keeps them) and the redraws are `<id>-lit.png`.
- All six glow from evening on and switch with a click; each one's halo is a
  share of its own width (`light`), with its pool narrowed in proportion.
- `collection-extension/wedding-decor-2` holds five more for a garden
  ceremony, in reading order: a pergola (ivory posts, a lattice top, chiffon,
  a strand of bulbs and a low floor friends stand on), a peony flower wall, a
  dessert table (the three-tier sweets stand on a lace-clothed round table
  with two tea lights), a pair of lanterns and, below, a pair of lace chairs.
- They are the five the owner chose from a sheet of concepts. Each was drawn
  again for production with its concept and the cake as references, keeping
  the concept's design; the dessert table sets the concept's stand on a
  table so it does not stand on the grass. The concepts are not kept.
- Each holds small lights and glows and switches like the first six.
- Alpha 1 or 2, and alpha below 25 more than 6 px from the drawing, is cleared;
  alpha 245 and over is made whole. Crops follow measured silhouettes with a
  14-pixel margin; reproduce the wrappers with `node scripts/pack-collection.mjs`.
- Raw sources, prompts, hashes, scales and measured boxes:
  `assets/sources/wedding-decor-2026-12-08/accepted-art.json`.

## Album tone (2026-12-08)

- The album's pictures looked dark beside the friends: the friends' sprites
  sit at CIE Lab L 58 to 66 on average with their light parts (95th
  percentile) at 93 to 96; the album's books were at 47 to 67 with their
  light parts at 80 to 91 (fish 52 and 80).
- Every sheet an album picture or a collection specimen is cut from is lifted
  by `assets/sources/album-tone-2026-12-08/tone.py`, 43 sheets in all; 17 more
  (the wedding decorations among them) were bright enough already.
- Not lifted: the discovery sheets (the yard's trees, which the Trees book
  shows, and the keepsakes in `discovery/*finds` and `fixes/freshwater_pearl`),
  because `pnpm run art:pack` copies them afresh from their accepted sources;
  the friends, the backgrounds and the UI icons.
- Measured per sheet over the opaque pixels (alpha 245 and over) of the crops
  cut from it, in CIE Lab L (sRGB, D65).
- The curve is on L only: a* and b* are kept (a yellow cast cannot creep in),
  alpha is kept exactly, saturation is not touched, and fully clear pixels keep
  their bytes.
- The curve is a monotone cubic through these points:
  - L 0 to 25 unchanged, so outlines and blacks stay dark;
  - the sheet's median raised by 0.4 of the lift;
  - the sheet's 95th percentile raised to 92 (the lift), at most by 12;
  - L 100 kept at 100.
- The lift is aimed once more when colours past the sRGB gamut land it short;
  there a saturated petal can lose a little chroma, but each book's mean b*
  moves by 0.25 at most.
- Each book after the lift: fish L 57 (light parts 90), bugs 50 (92), flowers
  58 (92), gifts 62 (93), keepsakes 68 (93), footprints 64 (92), shoots 66 (92).
- A sheet already at 92 or over is left as it is.
- A dark subject keeps its colour: with no cap, the black top hat went chalky
  grey, the knitted scarf pale pink and the mitten crab washed out. Thirteen
  sheets reach the cap; the darkest stay darkest (the brown cricket at L 68,
  the hat, scarf and nose at 72, the mitten crab's sheet at 75).
- The ring box and the satin shoes were then lifted on their own, within their
  crops, to the lace cake's mean L (82.6, the ring box 61.5 to 81.8, the shoes
  69.8 to 82.1), so they stand as light as the cake beside them: the same kind
  of curve with L up to 15 kept and the highlights under L 97.
- The redrawn ring box (2026-12-08) came out at mean L 84.1 and the four dresses
  at 88.8 to 89.9, already as light as the cake, so they are not lifted. Their
  sheet's light parts are over L 92, so the album tone keeps it as it is; the
  tuxedo keeps its black.
- Each sheet's numbers before and after, its lift and its curve's points:
  `assets/sources/album-tone-2026-12-08/tone.json`.
- Running `tone.py` again changes nothing: it skips a sheet whose pixels are
  the ones it wrote, a sheet already at 92 and a drawing already as light as
  the cake.
- A new sheet goes through the same step before `pnpm run assets:webp`;
  `tests/album-tone.test.mjs` fails on a sheet whose light parts are under L 88
  unless the record shows it capped, and on a ring box or shoes more than 2
  darker than the cake.
- Untoned tool outputs with no other copy (the first fish, gift, flower and
  prop atlases) are kept in `assets/sources/album-tone-2026-12-08/untoned/`;
  the other sheets' generated originals were already kept with their records.
