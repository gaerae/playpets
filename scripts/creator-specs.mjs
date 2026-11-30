// Character facts are shared by downloadable specifications and every reusable prompt.
const identities = {
  aria: {
    name: 'Aria',
    age: 25,
    kind: 'person',
    identity: {
      description: 'Fictional adult woman, age 25; warm, thoughtful performer. Not a real person or celebrity.',
      face: {
        eyes: 'warm brown eyes, gentle curved brows and a steady welcoming gaze',
        nose: 'small softly defined nose with a rounded tip',
        mouth: 'soft pink lips with a subtle upward smile; preserve the cupid bow and mouth width',
      },
      hair: 'chestnut, shoulder-length flowing waves with the same part and curled ends',
      accessories: ['rose-gold flower pin on anatomical LEFT side of hair; never mirror it'],
      wardrobe: {
        baseline:
          'cropped ivory jacket over a rose bow blouse, dusty-rose pleated midi skirt, brown belt and ivory ankle boots',
        summer: 'light ivory short-sleeve bow blouse, dusty-rose pleated skirt and cream summer shoes, same flower pin',
        winter:
          'ivory coat, dusty-rose knit scarf, dark leggings and ivory ankle boots over the rose skirt, same flower pin',
      },
    },
  },
  noah: {
    name: 'Noah',
    age: 26,
    kind: 'person',
    identity: {
      description: 'Fictional adult man, age 26; gentle attentive performer. Not a real person or celebrity.',
      face: {
        eyes: 'warm brown almond-shaped eyes beneath soft straight brows',
        nose: 'slim straight nose with a softly rounded tip',
        mouth: 'natural rose lips, defined upper lip and a restrained friendly smile',
      },
      hair: 'dark brown wavy curtain hair, center part, unchanged forehead and side volume',
      accessories: ['brown watch on anatomical LEFT wrist; never mirror it'],
      wardrobe: {
        baseline: 'sage overshirt open over ivory tee, navy trousers and cream sneakers',
        summer: 'powder-blue short-sleeve linen overshirt open over ivory tee, beige trousers and cream sneakers',
        winter: 'dark navy coat, ivory knit scarf, dark trousers and dark brown ankle boots',
      },
    },
  },
  clover: {
    name: 'Clover',
    age: null,
    kind: 'animal',
    identity: {
      description: 'Fictional cream-and-ginger kitten gardener; animal companion, not a human.',
      face: {
        eyes: 'large round green eyes with dark pupils and clear bright highlights',
        nose: 'tiny pink triangular feline nose',
        mouth: 'small curved feline mouth on a pale cream muzzle; no human lips',
      },
      hair: 'soft cream fur, ginger ear and forehead patches, visible triangular ears, soft ginger-and-cream tail matching the accepted markings',
      accessories: [
        'baseline and summer straw gardener hat with sage ribbon and leaf/bow decoration on the character’s anatomical RIGHT; no flower on the straw hat. A small white daisy with a golden center sits on the front overalls pocket. Winter moves the white-and-gold daisy to the sage knit beanie; preserve the exact attachment side shown in each season reference, never mirror it',
      ],
      wardrobe: {
        baseline:
          'teal bib overalls with a small white daisy and golden center on the front bib pocket, straw hat with sage ribbon and leaf/bow decoration',
        summer:
          'light mint linen shorts-overalls with a small white daisy and golden center on the front bib pocket, straw hat with sage ribbon and leaf/bow decoration',
        winter:
          'fitted teal quilted coat, ivory knitted scarf and sage knit beanie with white daisy; ears remain visible',
      },
    },
  },
};

const baselineCats = {
  tabby: ['Tabby', 'ginger-orange', 'three darker orange forehead stripes, cream belly patch and dark tail tip'],
  smoky: [
    'Smoky',
    'blue-grey',
    'three subtle darker grey forehead stripes, cool ivory belly patch and darker tail tip',
  ],
  mochi: [
    'Mochi',
    'soft cream',
    'the exact forehead stripes, belly markings and curved tail in the accepted reference',
  ],
};
for (const [id, [name, coat, markings]] of Object.entries(baselineCats)) {
  identities[id] = {
    name,
    age: null,
    kind: 'animal',
    identity: {
      description: `Fictional ${coat} kitten; animal companion, not a human.`,
      face: {
        eyes: 'dark brown glossy eyes; preserve the accepted spacing and eyelid shape',
        nose: 'tiny pink feline nose',
        mouth: 'small curved feline mouth and short whiskers; no human lips',
      },
      hair: `${coat} short soft fur; ${markings}; keep the accepted anatomical tail side`,
      accessories: ['No clothes, collar or accessories in the approved baseline'],
      wardrobe: { baseline: 'Natural fur only, no clothing or accessories' },
    },
  };
}
identities.daisy = {
  name: 'Daisy',
  age: null,
  kind: 'person',
  identity: {
    description:
      'Fictional young explorer with a curious, friendly personality; she reads about 11-12 years old with the same chibi proportions. Not a real person.',
    face: {
      eyes: 'warm brown eyes, slightly smaller irises with few sparkle highlights, gentle defined eyebrows',
      nose: 'small softly rounded nose and subtle freckles, light blush',
      mouth: 'calm friendly smile above a slightly longer chin',
    },
    hair: 'chestnut hair just past the shoulders with soft bangs and loose waves',
    accessories: [
      'white daisy with a small yellow centre and two green leaves on the beret or headband, and a moss-green satchel on a thin brown strap worn crossbody from her right shoulder to her left hip; preserve each anatomical side from the approved reference',
    ],
    wardrobe: {
      baseline:
        'cream felt daisy beret, cream cable-knit cardigan over a white collared blouse and a butter-yellow dress, white socks, brown lace-up boots and moss-green satchel',
      summer:
        'cream fabric headband with a white daisy, sleeveless lemon-yellow sundress with a white peter-pan collar and small daisy print, white ankle socks, tan strapped shoes and moss-green satchel',
      winter:
        'cream felt daisy beret, honey-yellow wool toggle coat, long cream knitted scarf, dark brown tights, brown fur-trimmed boots and moss-green satchel',
    },
  },
};
identities.pip = {
  name: 'Pip',
  age: null,
  kind: 'animal',
  identity: {
    description:
      'Fictional cheerful caramel floppy-eared puppy who loves greeting friends; animal companion, not a human.',
    face: {
      eyes: 'warm dark eyes with the accepted spacing and gentle expression',
      nose: 'small dark canine nose; preserve accepted shape',
      mouth: 'soft pale canine muzzle and friendly mouth; no human lips',
    },
    hair: 'caramel puppy fur, floppy ears and pale muzzle; preserve accepted markings and tail',
    accessories: [
      'small white five-petal flower with a golden-yellow center on the anatomical LEFT chest; keep the same placement in every season; no bag, scarf, hat or overalls',
    ],
    wardrobe: {
      baseline:
        'washed medium-indigo denim chore jacket with a small rounded collar, ivory topstitching and cream buttons over an ivory T-shirt, white five-petal flower with a golden-yellow center, warm ivory cuffed shorts and exposed furry paws',
      summer:
        'short-sleeve lightweight indigo denim camp-collar shirt over an ivory T-shirt with the same white five-petal flower with a golden-yellow center, warm ivory cuffed shorts and exposed furry paws',
      winter:
        'lined indigo denim jacket with an ivory shearling collar and cuffs with the same white five-petal flower with a golden-yellow center, warm ivory long trousers and exposed furry paws; no scarf or hat',
    },
  },
};

identities.miso = {
  name: 'Miso',
  age: null,
  kind: 'animal',
  identity: {
    description:
      'Fictional gentle chestnut river otter who listens to the pond and notices small changes; animal companion, not a human.',
    face: {
      eyes: 'large warm brown eyes, rounded cream eyebrow markings and an attentive gentle gaze',
      nose: 'small rounded brown otter nose',
      mouth: 'small curved smile on a broad cream otter muzzle, delicate whiskers; no human lips',
    },
    hair: 'chestnut otter fur, small rounded ears, cream muzzle and eyebrow markings, short thick tapered tail; preserve the accepted face and markings',
    accessories: [
      'small white-petal daisy with a golden-yellow center on the anatomical LEFT chest; preserve its placement in every season',
    ],
    wardrobe: {
      baseline:
        'lavender cable-knit sleeveless vest over an ivory short-sleeve collared shirt, warm grey pleated shorts and exposed furry paws',
      summer:
        'airy light-lavender knit vest over an ivory short-sleeve collared cotton shirt, warm grey linen shorts and exposed furry paws',
      winter:
        'fitted lavender wool button cardigan over an ivory collared shirt, warm grey tailored trousers and exposed furry paws; no scarf or hat',
    },
  },
};

// The kit files the studio packs into a creation kit, as [file in the kit, name in the creation
// kit]. The site publishes only these from each kit (scripts/creator-kit.mjs).
export const STUDIO_REFERENCES = Object.freeze([
  ['identity-reference.png', 'identity-reference.png'],
  ['turnaround.png', 'turnaround.png'],
  ['face-detail.png', 'face-detail.png'],
  ['identity.json', 'identity.json'],
  ['spritesheet.png', 'original-atlas.png'],
]);

// Existing IDs are stable download aliases, while pet IDs match ordinary app entries.
export const kitEntries = [
  ['daisy', 'Daisy', 'daisy', true, true],
  ['clover', 'Clover', 'clover', true, true],
  ['pip', 'Pip', 'pip', true, true],
  ['miso', 'Miso', 'miso', true, true],
].map(([id, name, pet, hasDetailSheets, seasonal]) => ({
  id,
  name,
  pet,
  hasDetailSheets,
  seasons: seasonal ? ['summer', 'winter'] : [],
}));

export function kitSpec(id) {
  const character = id.replace(/-realistic$/, ''),
    base = identities[character];
  const entry = kitEntries.find(entry => entry.id === id);
  if (!base || !entry) throw new Error(`Unknown creator kit: ${id}`);
  const realistic = id.endsWith('-realistic');
  return {
    schemaVersion: 1,
    references: { detail: entry.hasDetailSheets ? 'available' : 'not-created', seasons: entry.seasons },
    id,
    character,
    ...base,
    style: realistic ? 'realistic' : 'illustrated',
    anatomy: realistic
      ? 'Preserve the accepted mature adult proportions, natural limbs and shoulders. Preserve the accepted face/head scale; no chibi conversion.'
      : base.kind === 'animal'
        ? 'Large round head and short soft body; retain the approved animal anatomy, paws, ears and tail.'
        : character === 'daisy'
          ? 'Stylized large-head explorer, short compact body; preserve the accepted youthful age and proportions.'
          : 'Deliberately stylized large-head illustrated proportions, short compact body; preserve the character’s adult identity and age.',
    workingAction:
      character === 'aria' && realistic
        ? 'standing focused book reading, visible small open book and reading hands'
        : 'focused laptop work with visible typing gestures, preserving the accepted seated or standing pose',
    targetIdleHeight: realistic ? 176 : { clover: 168, pip: 164, tabby: 151, smoky: 150, mochi: 150 }[character] || 163,
    turnaroundOrder: ['front', 'profile facing viewer left', 'back', 'profile facing viewer right'],
    facePanels: realistic
      ? {
          top: ['front', 'profile facing viewer left', 'three-quarter facing viewer right'],
          bottom: [
            'open eye',
            'closed eye',
            'nose front',
            'nose profile',
            'neutral mouth',
            'smiling mouth',
            'ear',
            character === 'aria' ? 'flower pin' : 'hairline',
          ],
        }
      : character === 'clover'
        ? {
            top: ['front', 'profile facing viewer left', 'three-quarter facing viewer right'],
            bottom: ['open eye', 'closed eye', 'nose', 'neutral mouth', 'smiling mouth', 'ear/fur edge', 'hat ribbon'],
          }
        : {
            top: [
              'front',
              'profile facing viewer left',
              character === 'miso' ? 'three-quarter facing viewer right' : 'three-quarter facing viewer left',
            ],
            bottom: [
              'eyes',
              'nose',
              'mouth',
              'ear',
              ['pip', 'miso'].includes(character) ? 'fur' : 'hair',
              ['pip', 'miso'].includes(character) ? 'signature flower patch' : 'signature daisy beret',
            ],
          },
    referencePolicy:
      'New turnaround and face details are extension references. The back view is newly inferred design, not a view recovered from runtime sprites. They do not increase runtime resolution or add animation states. Compare identity manually before using generated variants.',
    canonical: {
      width: 1536,
      height: 2288,
      cellWidth: 192,
      cellHeight: 208,
      columns: 8,
      rows: 11,
      usedFrames: [6, 8, 8, 4, 5, 8, 6, 6, 6],
      gaze: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
    },
  };
}

export function petManifest(spec) {
  return {
    id: `playpets-creator-${spec.id}`,
    displayName: kitEntries.find(entry => entry.id === spec.id)?.name || spec.name,
    kind: spec.kind,
    description: `${spec.identity.description} ${spec.style} creator-kit edition.`,
    spriteVersionNumber: 2,
    spritesheetPath: 'spritesheet.png',
    ...(spec.references?.seasons.length
      ? { seasonalSpritesheets: Object.fromEntries(spec.references.seasons.map(season => [season, `${season}.png`])) }
      : {}),
    ...(spec.style === 'realistic' ? { portraitPath: 'portrait.png' } : {}),
    source: {
      name: 'PlayPets creator kit',
      url: 'https://github.com/gaerae/playpets',
      creator: 'gaerae',
      license: 'MIT',
    },
  };
}

export function kitPrompts(spec) {
  const detail = spec.references.detail === 'available';
  const references = detail
    ? 'Attached turnaround.png and face-detail.png are identity references'
    : 'Detailed turnaround and face-detail sheets are not supplied. Attach identity-reference.png, expression-reference.png and spritesheet.png as the approved references; unseen back and facial details require a new design approval';
  const wardrobe = spec.references.seasons.length
    ? `Use [SEASON: summer or winter]. Summer: ${spec.identity.wardrobe.summer}. Winter: ${spec.identity.wardrobe.winter}.`
    : 'Use [REQUESTED CLOTHING]. No approved seasonal wardrobe is supplied; first approve a clothing reference while preserving the baseline identity.';
  const rendering =
    'ART DIRECTION: fine warm-brown outlines, matte painted color planes, restrained soft shading and simplified fur and fabric texture. Keep clear expressive eyes without glassy doll highlights, plastic gloss, airbrushed skin or individually rendered fur strands. Preserve the accepted silhouette, outfit, palette, markings and frame-by-frame gestures; do not redesign the character or flatten its body volume. Match the attached accepted illustration, including its line weight at small display sizes.';
  const lock = `IDENTITY LOCK: ${spec.name}. ${spec.identity.description} Style: ${spec.style}. ${rendering} ${spec.anatomy} Eyes: ${spec.identity.face.eyes}. Nose: ${spec.identity.face.nose}. Mouth: ${spec.identity.face.mouth}. Hair/fur: ${spec.identity.hair}. Accessories: ${spec.identity.accessories.join('; ')}. Baseline clothing: ${spec.identity.wardrobe.baseline}. Existing work action: ${spec.workingAction}. ${references}; preserve all recognizable features, anatomy and handed details. No real-person likeness. `;
  return {
    '01-identity-lock':
      lock +
      'Create an updated detailed identity reference with FOUR complete full-body views from left to right: front, profile nose toward viewer LEFT, back, profile nose toward viewer RIGHT. Same physical scale, lighting, clothing and body proportions throughout. Keep ears, hair, hands/paws, feet and accessories complete. Do not infer new runtime animation from this reference. Use a clean light neutral background; no labels or extra figures. Manually compare every view to the approved references; reject identity drift.',
    '02-face-detail':
      lock +
      'Create a high-resolution facial-detail reference, not an animation atlas: full face, both eyes with brows, nose, mouth/muzzle and one three-quarter expression view. Keep the exact eye spacing, eyelid shape, iris color, nose bridge/tip, lip or muzzle anatomy and skin/fur material. Do not beautify into another character, enlarge eyes, narrow the jaw or change age. Clean light neutral background, no labels. ' +
      (detail
        ? 'Match the attached face-detail layout and scale.'
        : 'These are newly designed details; compare against the accepted sprite face before approval.'),
    '03-wardrobe':
      lock +
      `Edit CLOTHING ONLY in the attached approved eight-pose source row. ${wardrobe} Preserve exact original row positions, gestures, expressions, gaze and head/body physical scale. Working preserves ${spec.workingAction}; waiting keeps its thoughtful gesture; jump keeps crouch, airborne and landing phases. Output exactly1536x1024 RGBA, FOUR columns TWO rows, eight complete poses, row-major order. True alpha0 outside continuous figures; no shadow, fog, floor, grid or text. Keep accessories on their established anatomical side. Do not shrink individual poses to fit clothes; regenerate a clipping pose.`,
    '04-state-row':
      lock +
      `Create ONE animation row [STATE] as eight sequential full-body poses, FOUR columns TWO rows on1536x1024 transparent RGBA. Preserve camera, physical scale and wardrobe. Insert the exact sequence here: [EIGHT POSES]. Consumed leading frames: idle6, right8, left8, wave4, jump5, error8, waiting6, working6, done6. Jump0/1 crouch and anticipation,2/3 clearly airborne,4 landing,5-7 recovery. The right and left walks are one full cycle in profile: 1 contact (near leg forward on its heel, far arm forward), 2 down, 3 passing (the legs pass, the near leg straight under the body), 4 up, 5-8 the same with the other leg; the arms swing against the legs, and a skirt, scarf, ears or tail sways with them (attach guides/gait-guide.png for where the limbs go, not its grey shapes). Walking right shows the character's right side and walking left its left side: a detail on the far side is hidden or only peeks, never moved to the near side. Error conveys sustained concern; waiting has the established thinking gesture; working preserves ${spec.workingAction}; done raises both hands/paws joyfully. Gaze row09 is N,NNE,NE,ENE,E,ESE,SE,SSE; row10 S,SSW,SW,WSW,W,WNW,NW,NNW. Gaze eyes open, body orientation stable. No substituted idle poses, unintended props, background, shadows or alpha bridges.`,
    '05-canonical-export':
      lock +
      `ASSEMBLY TASK, not a new drawing: pack eleven approved source rows00-idle through10-look into1536x2288 RGBA,8columns11rows,192x208cell,88cells. Order idle,right,left,wave,jump,error,waiting,working,done,look09,look10; active counts[6,8,8,4,5,8,6,6,6] plus16clockwise gaze from north. Use python3 scripts/creator-workflow.py pack-pet --rows my-character-rows --idle-height ${spec.targetIdleHeight} --id my-character --name "My character" --kind animal --output my-character.zip. Preserve shared scale and jump lift, minimum3px transparent cell margins, no clipping/ghosts. Review all88cells and actual176px playback in a small window atDPR1/2. Extra design references are not supported extra atlas rows. The ZIP holds pet.json with spriteVersionNumber2 and spritesheetPath spritesheet.png.`,
  };
}

export function kitFromQuery(search) {
  const id = new URLSearchParams(search).get('kit');
  return kitEntries.some(entry => entry.id === id) ? id : 'daisy';
}
