export const copy = {
  diffNote:
    'ChatGPT and Codex are trademarks of OpenAI. PlayPets is an independent open-source app that reads the same pet files.',
  chatAlt: 'A conversation with a companion',
  github: 'View on GitHub',
  guide: 'Read the guide',
  more: 'Details',
  // No name of its own in this language: PlayPets is read as written.
  nativeName: '',
  // Steam's own names, in this language, for Desktop Companion and Idler (store.steampowered.com/tag/browse,
  // checked 2026-11-27); Cozy and Relaxing are its tags too and only join the keywords.
  steamTags: ['Desktop Companion', 'Idler'],
  keywords: ['PlayPets', 'desktop pet', 'Desktop Companion', 'Idler', 'Cozy', 'Relaxing', 'Codex pets', 'coding agent'],
  eyebrow: 'Free desktop pet app for macOS, Windows and Linux',
  download: 'Download PlayPets',
  meet: 'See them on your desktop',
  finalTitle: 'Download PlayPets',
  developerTitle: 'For people who make things',
  developerBody: 'PlayPets is open source under the MIT license. Read how it is built, or help make it.',
  developerLink: 'Read the developer guide',
  privacyTitle: 'What stays on my computer?',
  privacyBody:
    'Friends and settings are saved on your computer. Conversations go to the AI you connect, whose own data policy applies. PlayPets does not save chat history to a file.',
  releaseLabel: 'Version and release notes',
  faqLink: 'Questions before you install? Read the FAQ',
};
export const worldCopy = {
  places: ['Hill garden', 'Wild garden', 'Lakeside cottage', 'Garden workshop'],
  seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
  greetings: {
    daisy: 'There might be something lovely just around the corner.',
    clover: 'Let’s see what has grown today.',
    pip: 'You’re here! Shall we play for a little while?',
    miso: 'There’s room here for a quiet moment together.',
  },
  seasonLabel: 'Choose a season',
  previewNote:
    'An interactive scene sample with the app’s artwork. Select a friend to wave; games and weather live in the app.',
  greet: 'Say hello',
  title: ['Little friends on your desktop,', 'keeping you company all day.'],
  lead: 'Four friends play in a painted yard, then hop out onto your desktop and stay beside your work. Your Codex pets can come and play too.',
  worldsLead: 'Look around: pick a place and a season, say hello to a friend, or let them out onto the desktop.',
  viewLabel: 'Where your friends are',
  views: ['Yard window', 'On the desktop'],
  desktopNote:
    'On the desktop, friends stay in front of your other windows. Places and seasons are chosen in the yard window.',
  sceneLabel: 'Choose a place and season',
  pause: 'Pause animations',
  resume: 'Play animations',
  creatorTitle: 'Bring in or make your own pets',
  creatorBody:
    'Pets in your Codex pets folder show up on their own. You can also import them from community sites, or from a folder or ZIP file on your computer. To make a new friend, use the studio’s reference sheets and prompts.',
  creatorLink: 'Open the Character studio',
  creatorNote:
    'It opens on its own page, a tool rather than a guide: pick a look, describe it and download a kit for your AI tool to draw from.',
  discovery: 'Already have a Codex pet?',
  discoveryLink: 'How to import a pet',
};
export const sections = {
  // The map under the first screen: every section in groups, then the site's other pages.
  map: {
    label: 'On this page',
    groups: [
      [
        'On your desktop',
        [
          ['desktop', 'Out on the desktop'],
          ['agents', 'Coding agents'],
        ],
      ],
      [
        'In the yard',
        [
          ['play', 'Things to do'],
          ['places', 'Four places'],
          ['album', 'The album'],
          ['seasons', 'Seasonal events'],
          ['moments', 'Weather and closeness'],
        ],
      ],
      [
        'Friends',
        [
          ['companions', 'Starter friends'],
          ['chat', 'Friends chat together'],
          ['ai', 'What needs an AI'],
          ['codex-pets', 'Codex pets'],
          ['make', 'Bring in or make pets'],
        ],
      ],
      [
        'Before you start',
        [
          ['privacy', 'Privacy'],
          ['download', 'Download'],
        ],
      ],
    ],
    siteLabel: 'Elsewhere on the site',
    site: [
      ['/guide/', 'Guide'],
      ['/guide/creator-kit', 'Character studio'],
      ['/guide/background-kit', 'Background studio'],
      ['/guide/faq', 'FAQ'],
      ['/releases/', 'Release notes'],
    ],
  },
  play: {
    title: 'What you can do in the yard',
    lead: 'Every picture here is from the app. None of it needs an AI account: start from Play at the bottom of the yard.',
    reel: 'Filmed in the app: a find from digging, a catch at the lake, a chat, and a show in the night sky.',
    shots: [
      [
        'play-garden',
        'Garden and gifts',
        'Plant the flower seeds and saplings you dig up. Flowers bloom in 4 hours and trees grow in 12. A friend you played with brings a gift such as a bench or a swing, at most once every two days for the whole yard. Once every gift has come, it brings seeds or a sapling instead.',
      ],
      [
        'play-tag',
        'Tag, hide and seek, parade',
        'Choose one in Play → Group games. One runs at a time, and its end button stops it at once.',
      ],
      [
        'play-dig',
        'Digging',
        'Choose Play → Find → Dig, then click open ground. You get a flower seed, a sapling, a keepsake or nothing.',
      ],
      [
        'play-fishing',
        'Fishing and bugs',
        'Click the water, then click again when ! appears over the float. Click a bug outdoors on a clear day to catch it. What you find depends on the season, time of day and weather.',
      ],
      ['album', 'Album', '{count} entries in eight books. Ones you haven’t found yet say when and where to look.'],
    ],
    link: 'Read the full play guide',
  },
  placeCards: {
    title: 'Four places to play',
    lead: 'Choose one in Place & atmosphere. The three outdoor places each have their own fishing spots and a landscape for every season. Your album comes with you when you move.',
    about: {
      woodland: 'A cottage with a sage-green roof on an open hillside, and a round pond in the lawn.',
      courtyard: 'A meadow left to nature, with a little waterfall, a lily pond and a big oak. No buildings.',
      lakeside: 'A cottage on the shore of a wide lake, with a little wooden dock.',
      workshop:
        'Potting tables, a tea corner and a garden bench under a glass roof. A friend linked to a coding agent works here.',
    },
    seasonal: 'Four seasons',
    indoor: 'Indoors, the same all year',
    link: 'What you can do in each place',
    own: 'Make your own place in the background studio',
  },
  album: {
    title: 'Eight books to fill',
    lead: '{count} things to find, each in its own way. Nothing runs out and there is no deadline: a find you missed comes round again with its season. Any flower, tree or find you have can be set out again, in the yard or on the desktop.',
    books: {
      flowers:
        'Dig up seeds, then plant them with Play → Garden → Plant a seed. They bloom in four hours; each season has its own.',
      fish: 'Click the water and click again when ! shows over the float. Some come only at night, in rain or in one season.',
      bugs: 'Click one outdoors on a clear day: butterflies, dragonflies, beetles and grasshoppers by day, fireflies on spring and summer nights, crickets on autumn ones.',
      gifts:
        'A friend you played with brings one now and then. A few come only during an event, and the snowman you build together.',
      trees:
        'Dig up a sapling and plant it with Play → Garden → Plant a tree. It is kept here once it has grown, after twelve hours, and a grown fruit tree drops its fruit in season for a friend to pick up.',
      treasures: 'Choose Play → Find → Dig and click open ground. A friend may turn up a little treasure.',
      tracks:
        'In a winter yard, click the footprints in the snow and a friend follows them to the animal that left them.',
      shoots: 'In spring, shoots poke up after rain and on fair mornings. Click one and a friend digs it up.',
    },
    link: 'What you can find, and when',
  },
  recipe: { when: 'What it takes', or: 'or', also: 'Add' },
  year: {
    title: 'Something new every season',
    lead: 'Each event comes on its own on its dates. To have one on any other day, pick its season by hand in Atmosphere, with the time and weather it asks for.',
    pick: 'Any day, pick',
    letter: 'Year-end letter',
    christmas: 'Christmas night',
    gives: {
      blossom: 'Petals drift down. Call a flower viewing and friends gather under the cherry tree.',
      shoots: 'A few shoots come up. Click one to dig it up before it goes, six hours later.',
      rainy: 'Rain comes often, and snails and tree frogs come out in it. A friend brings an umbrella stand.',
      fireflies: 'More fireflies, a golden one among them. A friend brings a watermelon.',
      harvest: 'A big golden moon rises, and moonlight carp come up in the water. A friend brings a pumpkin.',
      leaves: 'Leaf piles lie on the grass, and friends jump in. A friend brings a leaf rake.',
      lights: 'Lights glow along the trees. Friends bring a little tree, a baby reindeer and Santa.',
      ornaments: 'Click the tree to hang album finds on its free spots.',
      christmas: 'The tree grows into a grand tree, and the one on your desktop grows too.',
      sleigh: 'Right after the tree grows, a sleigh crosses the moon and friends wave. Click Santa to call it again.',
      snowman: 'Roll and stack three snowballs with friends, then pick a hat, scarf and nose.',
      footprints: 'Click the tracks in the snow and a friend follows them to whoever left them.',
      letter: 'Your closest friend writes about your year together. Reply in up to 200 characters.',
      newyear: 'Friends greet the new year and bring a kite. Your reply comes back with a cheer.',
    },
    southWord: 'South',
    gifts:
      'An event’s gifts come only on its dates, one each day you play together, and a gift you have stays for good. From December 15 to 25, Santa’s sack leaves the Christmas gifts you haven’t had in the album.',
    link: 'All about the seasonal events',
  },
  moments: {
    title: 'The yard on its own',
    lead: 'With time and weather on Auto, the yard follows your clock and picks its own weather. Watch for these.',
    items: {
      rainbow: ['Rainbow', 'A rainbow stands for a few minutes. Dig where it ends.'],
      sunshower: ['Sunshower', 'Rain falls with the sun still out.'],
      mist: ['Autumn mist', 'Mist lies on the field.'],
      snowlight: ['Moonlit snow', 'The snow glitters under the moon.'],
      meteors: ['Shooting stars', 'They fall often, all night long.'],
      flock: ['Birds', 'Now and then a flock crosses the sky.'],
    },
    wishTitle: 'A wish for the day',
    wish: 'Now and then a friend wishes for something the yard can give today: a fish, a bug or a flower about to bloom. Find it the same day and the friend jumps for joy, grows a little closer, and sometimes brings you a gift.',
    wishLink: 'How wishes work',
    closenessTitle: 'Growing closer',
    closenessLead:
      'Hearts in the Friends panel and a friend’s right-click menu show how close it is. Time in the yard and things you do together count, a little each day.',
    levels: [
      'Where every friend starts.',
      'It welcomes you when the app opens and when you come back after a while.',
      'It goes fishing on its own now and then, and calls you when a fish bites.',
      'It brings you its memento, a gift only it can give.',
      'A flower blooms on its name tag, and now and then it says something just for you.',
    ],
    secret:
      'A few more surprises are tucked away in the yard. No guide lists them; you’ll come across them playing with your friends.',
    weatherLink: 'Time of day and weather',
    link: 'How closeness works',
  },
  compare: {
    caption: 'Pet features: what a Codex pet does on its own, and what PlayPets adds',
    head: ['Codex pet', 'With PlayPets'],
    rows: [
      [
        'Moving around',
        'Stays where you drag it, showing Running, Needs input, Ready and Blocked',
        'Strolls the yard with every action in its sheet, and your desktop too with Stroll on desktop',
      ],
      ['Pets at once', 'One at a time', 'Up to 12, playing together'],
      [
        'Conversation',
        'Starts a chat from your desktop',
        'Talks with you and with the other pets through the AI you choose',
      ],
      [
        'Coding agents',
        'Follows your ChatGPT and Codex threads in one pet',
        'Each agent reports to its own pet: Claude Code, Codex, Gemini CLI, Cursor and more',
      ],
      ['Play', '—', 'Four games, a garden, fishing and an album of {count} finds'],
      ['Places and seasons', '—', 'Four places with weather and time of day, seasonal events and seasonal outfits'],
    ],
    source: 'Codex pet column: OpenAI’s pet guide, October 2026',
    seePlay: 'See them play',
  },
  codexPlusTitle: ['Have ChatGPT pets?', 'Bring them along.'],
  codexPlusLead:
    'PlayPets reads pet files made for ChatGPT and Codex (pet.json and a sprite sheet) as they are. In the ChatGPT app one pet follows your threads; here up to 12 play, talk to each other and keep several coding agents company.',
  codexPlusLink: 'Bring in your Codex pets',
  discoveryGuide: 'See what you can discover',
  galleryCreate: 'Create with this friend',
  galleryDownload: 'Download',
  galleryDownloadHint:
    'One ZIP with every season’s outfit. Unzip it into your Codex pets folder (~/.codex/pets, or %USERPROFILE%\\.codex\\pets on Windows) and they join you in ChatGPT and Codex too.',
  petNotes: {
    daisy: 'A curious explorer who always wonders what is around the next corner.',
    clover: 'A gentle kitten gardener who can’t wait to show you what grew today.',
    pip: 'A cheerful puppy who always makes room for one more.',
    miso: 'A quiet otter who reads by the pond and keeps you company.',
  },
  galleryTitle: 'The four starter friends',
  galleryLead:
    'Daisy, Clover, Pip and Miso come with the app. After inviting one, choose its name, personality and how it relates to you.',
  galleryLabel: 'Choose a companion',
  posesLabel: 'Preview a pose',
  poses: ['Rest', 'Wave', 'Jump'],
  selectedLead: 'Pick one in Invite a friend and it joins the yard.',
  galleryGuide: 'Read their stories',
  connectionsTitle: 'AI is only for talking',
  connectionsLead:
    'Games, the garden, the album and desktop mode work without AI. The service you connect sets its own prices and limits.',
  connections: [
    [
      'Without AI',
      'Patting, picnic snacks, digging, planting flowers and trees, fishing, catching bugs and the four games (one only in winter).',
      '/guide/play',
    ],
    [
      'With AI',
      'Talking with a friend, talking with several at once, and Let them chat. Each friend gets its own name, personality, relationship and AI.',
      '/guide/chat',
    ],
  ],
  agentGuide: 'Connect a coding agent',
  connectionDetails: 'Which AI you can connect, and what it costs',
  connectionSetup:
    'Local Ollama is free and works offline. A signed-in Claude Code or Codex CLI runs within your subscription’s limits. OpenAI, xAI and OpenAI-compatible servers charge their own API prices.',
  heroFacts: ['Free and open source (MIT)', 'Play needs no AI account', 'English, 한국어, 日本語, 简体中文'],
  heroAgents: 'Reacts to',
  heroAgentsMore: 'and more',
  desk: {
    title: 'Out of the window, onto your desktop',
    lead: 'Turn on Show on desktop and your friends hop out of the yard window. They wander in front of your other apps, rest while you type, and their eyes follow your pointer.',
    points: [
      [
        'desktop',
        'On a strip of grass',
        'Grass on desktop lays a strip along the bottom of the screen for them to stroll on. Drag a friend anywhere, even onto another monitor.',
      ],
      [
        'gift',
        'The garden comes too',
        'Set out gifts, flowers and trees beside them. The lantern lights up in the evening, and the wind chime rings when you click it.',
      ],
      [
        'hourglass',
        'Quiet while you work',
        'Friends rest longer while no one is with them, and nothing is redrawn until something moves. Prefer a window? Shrink the yard to 300 × 210 and keep it on top.',
      ],
      [
        'laptop',
        'Company for your agent',
        'While Claude Code, Codex or another coding agent works, a friend tells you what it is doing and cheers when it is done.',
      ],
    ],
    kind: 'PlayPets is a Desktop Companion: a cozy app you leave open all day, with friends who keep you company while you get on with things.',
    link: 'All about desktop mode',
    agents: 'See a coding agent',
  },
  togetherTitle: 'Friends talk to each other too',
  togetherBody:
    'Bring another friend into a chat, or choose Play → Group games → Let them chat. Let them chat needs at least two friends with an AI connected.',
  togetherLink: 'How chatting together works',
  workTitle: 'Coding agents',
  workBody:
    'While your coding agent works, a friend tells you what it is doing. In Friends & settings → Settings → Coding tools, press Connect beside the tool you use. Ask your friend “What were you up to?” and it tells you what just happened.',
  workReports: [
    'Claude Code, Gemini CLI, Grok Build, Qoder and Kimi Code report each step.',
    'Cursor reports when it edits and when it finishes.',
    'Codex reports when it finishes a reply.',
  ],
  workNote:
    'The connection stays on this computer. Hooks leave out your prompts and tool inputs; short status reports can still mention your work.',
  chatPlay: 'Let them chat',
  chatAgain: 'Another chat',
  chatNote: 'Sample lines. In the app, the AI you connect writes what they say.',
  chats: [
    [
      ['daisy', 'Miso, I found a path behind the pond!'],
      ['miso', 'Again? Last time it was a puddle.'],
      ['daisy', 'This one has flowers. Probably.'],
      ['miso', 'Fine. I’ll bring my book.'],
    ],
    [
      ['pip', 'Clover! What are you digging?'],
      ['clover', 'Shh, the tomatoes are sleeping.'],
      ['pip', 'Can I nap next to them?'],
      ['clover', 'Only if you don’t snore.'],
    ],
    [
      ['daisy', 'Look, they’re still typing.'],
      ['pip', 'Let’s cheer louder!'],
      ['daisy', 'Shh. They’re almost done.'],
      ['pip', '(whispering) You can do it!'],
    ],
  ],
  start: {
    title: 'After installing',
    steps: [
      [
        'Invite a friend',
        'The first time you open it, the yard asks who to start with. Click one of the four friends, or choose your own pet in Friends & settings → Invite a friend.',
        '/guide/first-friend',
      ],
      [
        'Play',
        'Click a friend to pat it. Choose digging, fishing or a game from Play at the bottom of the yard.',
        '/guide/play',
      ],
      [
        'Connect if you like',
        'Connect an AI to talk, or a coding tool to hear about your work. Both are optional.',
        '/guide/chat',
      ],
    ],
  },
  agentLabel: 'Choose a coding agent',
  agentPlay: 'Play',
  agentReplay: 'Play again',
  agentPrompt: 'Fix the failing login test.',
  agentReply: 'Fixed it. All 12 tests pass.',
  agentAsk: 'Allow {name}?',
  agentAllow: 'Allow',
  agentNote: 'A replay of the events each tool sends. In the app, your friend follows your real session.',
  agentStatus: {
    thinking: 'Thinking',
    tool: 'Using {name}',
    editing: 'Editing files',
    command: 'Running a command',
    confirm: 'Needs your confirmation',
    done: 'Finished the task',
  },
};
// The card a link to this page shows (scripts/make-og.mjs): a line, then the one in bold.
export const card = {
  title: 'Little friends on your desktop,<b>keeping you company all day</b>',
  sub: 'Daisy, Clover, Pip and Miso play in a painted yard, step out onto your desktop and stay beside you while you work. Bring your own pets, and connect an AI when you want to talk.',
};
