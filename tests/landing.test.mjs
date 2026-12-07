import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const read = file => readFileSync(file, 'utf8');
test('landing introduces every built-in companion before optional AI setup', () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.ok(landing.indexOf('<PetGallery') < landing.indexOf('class="connections"'));
  assert.ok(landing.indexOf('class="connections"') < landing.indexOf('class="developer-note"'));
  assert.match(landing, /<details class="developer-note"/);
  assert.doesNotMatch(landing, /class="terminal"/);
  assert.doesNotMatch(landing, /const copy =|const worldCopy =/);
  const gallery = read('website/.vitepress/theme/PetGallery.vue');
  assert.match(gallery, /LANDING_PETS/);
  assert.match(gallery, /:aria-pressed="selected.id === pet.id"/);
  assert.match(gallery, /VisibleSprite/);
  assert.match(gallery, /idle.*wave.*jump/s);
  assert.match(gallery, /observer\?\.disconnect/);
  assert.match(gallery, /preview-paused.*portraitVisible/);
  assert.match(gallery, /:state="selected.id === pet.id \? pose : 'idle'"/);
  assert.match(gallery, /class="pet-portrait pet-shelf"/);
  assert.doesNotMatch(gallery, /:pet="selected.id"/);
  assert.match(read('website/.vitepress/theme/landing.css'), /\.preview-paused \.sprite i[\s\S]*animation: none/);
});

test('the landing lets visitors play a chat and a coding session instead of looking at captures', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.ok(landing.indexOf('<PetGallery') < landing.indexOf('class="together-story'));
  // The yard first, then friends out on the desktop beside a coding agent, the reason most
  // visitors come, then the agents themselves.
  assert.ok(landing.indexOf('class="hero"') < landing.indexOf('class="desk-story"'));
  assert.ok(landing.indexOf('class="desk-story"') < landing.indexOf('class="work-story'));
  assert.ok(landing.indexOf('class="work-story') < landing.indexOf('<PetGallery'));
  assert.ok(landing.indexOf('class="together-story') < landing.indexOf('<ChatDemo'));
  assert.ok(landing.indexOf('class="work-story') < landing.indexOf('<AgentDemo'));
  // Talk, coding company and the desktop play as live scenes, not captures.
  assert.doesNotMatch(landing, /shotUrl\('yard-talk'\)/);
  assert.doesNotMatch(landing, /shotUrl\('desktop'\)/);
  assert.match(landing, /path\('\/guide\/desktop'\)/);
  // The install command follows the visitor's system, inside the download block.
  assert.match(landing, /<Downloads>/);
  assert.doesNotMatch(landing, /brew-line/);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.equal(sections.heroFacts.length, 3, lang);
    for (const key of [
      'togetherTitle',
      'togetherBody',
      'workTitle',
      'workBody',
      'workNote',
      'heroAgents',
      'heroAgentsMore',
    ])
      assert.ok(sections[key]?.length, `${lang}: ${key}`);
    // Which tool reports what is a short list, not one long sentence.
    assert.equal(sections.workReports.length, 3, `${lang}: workReports`);
  }
});

test('the first screen names the coding agents and every question on the landing has an answer', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.match(landing, /class="hero-agents" :href="path\('\/guide\/agents'\)"/);
  assert.ok(landing.indexOf('class="hero-agents"') < landing.indexOf('<WorldPreview'));
  // "Have ChatGPT pets?" is answered by the page for them, once.
  assert.match(landing, /class="codex-note">\{\{ t\.diffNote \}\} <a :href="path\('\/chatgpt-pets'\)">/);
  assert.equal(landing.match(/path\('\/chatgpt-pets'\)/g).length, 1);
  // A phone gets the small chat window, whose words stay readable at that width.
  assert.match(landing, /<source media="\(max-width: 640px\)" :srcset="shotUrl\('mini-chat'\)"/);
});

// Most visitors have no Codex pet yet: the first words say friends come with the app, and Codex
// pets come after, as ones that can join.
test('the first title and the search result say friends come with the app, not only Codex pets', async () => {
  const config = read('website/.vitepress/config.mts');
  const descriptions = [...config.matchAll(/^ {6}description:\s*'([^']+)'/gm)].map(([, d]) => d);
  assert.equal(descriptions.length, 4);
  for (const [i, lang] of ['en', 'ko', 'ja', 'zh-hans'].entries()) {
    const { worldCopy } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const page = read(`website/${lang === 'en' ? '' : `${lang}/`}index.md`);
    const template = page.match(/^titleTemplate: (.+)$/m)[1];
    for (const [what, text] of [
      ['title', worldCopy.title.join('')],
      ['titleTemplate', template],
    ])
      assert.doesNotMatch(text, /Codex/, `${lang}: ${what}`);
    // The lead and the description name the four friends before Codex pets.
    for (const [what, text] of [
      ['lead', worldCopy.lead],
      ['description', descriptions[i]],
    ]) {
      const four = text.search(/four|넷|4人|四位/i);
      assert.ok(four >= 0 && four < text.indexOf('Codex'), `${lang}: ${what}`);
    }
  }
});

// People search in their own script: the landing names the app as it is said there, once, where a
// search engine reads it, and uses the words Steam files this kind of app under (its real tags).
test('each landing says the app’s name in its own script and the kind of app it is', async () => {
  const config = read('website/.vitepress/config.mts');
  const descriptions = [...config.matchAll(/^ {6}description:\s*'([^']+)'/gm)].map(([, d]) => d);
  const { STEAM_TAGS } = await import('../scripts/site-content.mjs');
  assert.deepEqual(STEAM_TAGS.slice(0, 2), ['Desktop Companion', 'Idler']);
  assert.ok(!STEAM_TAGS.includes('Desktop Pet'), 'not a Steam tag');
  for (const [i, lang] of ['en', 'ko', 'ja', 'zh-hans'].entries()) {
    const { copy, sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const page = read(`website/${lang === 'en' ? '' : `${lang}/`}index.md`);
    const template = page.match(/^titleTemplate: (.+)$/m)[1];
    if (lang === 'ko' || lang === 'ja') {
      assert.ok(copy.nativeName?.length, lang);
      for (const [what, text] of [
        ['eyebrow', copy.eyebrow],
        ['titleTemplate', template],
        ['description', descriptions[i]],
      ])
        assert.equal(text.split(copy.nativeName).length, 2, `${lang}: ${what} names it once`);
    } else assert.equal(copy.nativeName, '', `${lang}: no name of its own`);
    // Chinese has no settled name for it, so the words people search with carry it.
    if (lang === 'zh-hans') for (const text of [template, descriptions[i]]) assert.match(text, /桌面宠物/);
    // Steam's own names for the genre in this language: Desktop Companion, then Idler. The
    // description and the keywords carry both; one line a person reads says the first.
    assert.equal(copy.steamTags.length, 2, lang);
    for (const tag of copy.steamTags) {
      assert.ok(descriptions[i].includes(tag), `${lang}: description says ${tag}`);
      assert.ok(copy.keywords.includes(tag), `${lang}: keywords say ${tag}`);
    }
    assert.ok(sections.desk.kind.includes(copy.steamTags[0]), `${lang}: desk kind`);
  }
  // It says so where it shows them out on the desktop.
  const landing = read('website/.vitepress/theme/Landing.vue');
  const desk = landing.slice(landing.indexOf('class="desk-story"'), landing.indexOf('class="work-story'));
  assert.match(desk, /t\.desk\.kind/);
});

// The comparison answers people who know ChatGPT's pets; it waits low on the page, after what
// PlayPets is on its own, and stays short.
test("lower on the landing, a compact block sets a Codex pet's features beside PlayPets', in every language", async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.ok(landing.indexOf('class="connections"') < landing.indexOf('class="codex-plus"'), 'after the AI block');
  assert.ok(landing.indexOf('class="codex-plus"') < landing.indexOf('id="download"'), 'before the download');
  // A real table, so a screen reader and an answer engine read each row as Codex pet / PlayPets.
  // Phones restyle it as a grid, which drops table semantics in Safari, so the roles are explicit.
  assert.match(landing, /<table class="codex-compare" role="table">/);
  for (const role of ['rowgroup', 'row', 'columnheader', 'rowheader', 'cell'])
    assert.match(landing, new RegExp(`role="${role}"`), role);
  assert.match(landing, /<caption class="visually-hidden">\{\{ t\.compare\.caption \}\}/);
  assert.match(landing, /v-for="\(\[label, codex, ours\]\) in t\.compare\.rows"/);
  assert.match(landing, /<th scope="row" role="rowheader">\{\{ label \}\}/);
  // The Codex column is dated and sourced, and the difference from OpenAI's feature sits under it.
  assert.match(landing, /href="https:\/\/learn\.chatgpt\.com\/docs\/pets">\{\{ t\.compare\.source \}\}/);
  assert.match(landing, /class="codex-note">\{\{ t\.diffNote \}\}/);
  assert.match(landing, /path\('\/chatgpt-pets'\)">\{\{ t\.codexPlusLink \}\}/);
  const en = (await import('../website/.vitepress/theme/landing-en.ts')).sections.compare;
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { copy, sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const { compare } = sections;
    assert.equal(compare.head.length, 2, lang);
    assert.equal(compare.rows.length, en.rows.length, lang);
    assert.ok(compare.rows.length <= 6, `${lang}: a compact block`);
    for (const row of compare.rows) assert.ok(row.length === 3 && row.every(cell => cell.length), lang);
    assert.match(compare.source, /2026/, lang);
    assert.match(copy.diffNote, /OpenAI/, lang);
    assert.equal(sections.codexPlusTitle.length, 2, lang);
    assert.match(sections.codexPlusTitle[0], /ChatGPT/, lang);
  }
});

test('real captures show play right after the coding agents, the same pictures in every language', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.ok(landing.indexOf('class="work-story') < landing.indexOf('id="play"'));
  assert.match(landing, /v-for="\(\[name, title, body\]\) in t\.play\.shots"/);
  const { CAPTURE_VERSION } = await import('../scripts/site-content.mjs');
  const en = (await import('../website/.vitepress/theme/landing-en.ts')).sections;
  // Moving comes first: it is what a Codex pet does not do.
  assert.match(en.compare.rows[0][2], /Stroll on desktop/);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const names = sections.play.shots.map(([name]) => name);
    // The album has a tab of its own beside these, so no capture of it here.
    assert.deepEqual(names, ['play-garden', 'play-tag', 'play-dig', 'play-fishing'], lang);
    for (const [name, title, body] of sections.play.shots) {
      assert.ok(title.length && body.length, `${lang}: ${name}`);
      assert.ok(existsSync(`website/public/shots/${CAPTURE_VERSION}/${lang}/${name}.webp`), `${lang}: ${name}`);
    }
    for (const key of ['title', 'lead', 'link']) assert.ok(sections.play[key]?.length, `${lang}: play.${key}`);
  }
});

// The owner's first appeal: friends step out of the window onto the desktop and stay all day. The
// scene draws them on the app's own desktop grass, and each point wears a painted icon.
test('right after the yard, the landing takes the friends out onto the desktop, in every language', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.match(landing, /<section class="chapter" id="desktop"><div class="desk-story">/);
  assert.match(landing, /href="#desktop">\{\{ t\.meet \}\}/);
  assert.match(landing, /<DeskStory /);
  const desk = read('website/.vitepress/theme/DeskStory.vue');
  assert.match(desk, /src\/art\/ambient\/desktop-grass\.webp/);
  for (const part of ['IntersectionObserver', 'observer?.disconnect', 'prefers-reduced-motion', 'onBeforeUnmount'])
    assert.ok(desk.includes(part), part);
  assert.doesNotMatch(desk, /setInterval/);
  // The yard's own desktop view stands its friends on the same grass.
  assert.match(read('website/.vitepress/theme/WorldPreview.vue'), /class="world-grass"/);
  const icons = {
    desktop: 'src/art/ui/desktop.webp',
    gift: 'src/art/ui/gift.webp',
    hourglass: 'src/art/ui/hourglass.webp',
    laptop: 'website/public/art/laptop.webp',
  };
  for (const file of Object.values(icons)) assert.ok(existsSync(file), file);
  const en = (await import('../website/.vitepress/theme/landing-en.ts')).sections.desk;
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const { strings } = await import(`../src/core/strings/${lang}.js`);
    const { desk } = sections;
    for (const key of ['title', 'lead', 'kind', 'link']) assert.ok(desk[key]?.length, `${lang}: desk.${key}`);
    assert.deepEqual(
      desk.points.map(([icon]) => icon),
      en.points.map(([icon]) => icon),
      lang,
    );
    for (const [icon, title, body] of desk.points) {
      assert.ok(icon in icons, `${lang}: ${icon}`);
      assert.ok(title.length && body.length, `${lang}: ${icon}`);
    }
    // The switches it names are the app's own.
    assert.ok(desk.lead.includes(strings['desktop.show']), `${lang}: names Show on desktop`);
    assert.ok(desk.points[0][2].includes(strings['desktop.grass']), `${lang}: names Grass on desktop`);
  }
});

test('the download block says what to do after installing, in three steps that lead to the guide', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  const download = landing.slice(landing.indexOf('id="download"'));
  assert.ok(download.indexOf('<Downloads>') < download.indexOf('class="start-steps"'));
  assert.match(download, /v-for="\(\[title, body, link\]\) in t\.start\.steps"/);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.ok(sections.start.title.length, lang);
    assert.equal(sections.start.steps.length, 3, lang);
    for (const [title, body, link] of sections.start.steps)
      assert.ok(title.length && body.length && link.startsWith('/guide/'), `${lang}: ${title}`);
  }
});

test('the landing counts the album from the catalog, so a new find needs no copy change', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.match(landing, /import catalog from '\.\.\/\.\.\/\.\.\/src\/content\/catalog\.json'/);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const source = read(`website/.vitepress/theme/landing-${lang}.ts`);
    assert.doesNotMatch(source, /\b100\b/, lang);
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.match(sections.album.lead, /\{count\}/, lang);
    assert.ok(
      sections.compare.rows.some(row => row[2].includes('{count}')),
      lang,
    );
  }
});

test('every page leads back to the landing from the nav', () => {
  const config = read('website/.vitepress/config.mts');
  for (const [label, link, match] of [
    ['Home', '/', '^/$'],
    ['홈', '/ko/', '^/ko/$'],
    ['ホーム', '/ja/', '^/ja/$'],
    ['首页', '/zh-hans/', '^/zh-hans/$'],
  ])
    assert.ok(config.includes(`{ text: '${label}', link: '${link}', activeMatch: '${match}' }`), label);
});

test('every landing makes download a primary destination in the nav and hero', async () => {
  const config = read('website/.vitepress/config.mts');
  for (const [label, link] of [
    ['Download', '/#download'],
    ['다운로드', '/ko/#download'],
    ['ダウンロード', '/ja/#download'],
    ['下载', '/zh-hans/#download'],
  ])
    assert.ok(config.includes(`{ text: '${label}', link: '${link}'`), `${label}: ${link}`);
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.match(landing, /href="#download">\{\{ t\.download \}\}/);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { copy } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.equal(typeof copy.download, 'string', lang);
    assert.ok(copy.download.length > 2, lang);
  }
  const words = read('website/.vitepress/theme/words.ts');
  assert.match(words, /download: 'Download PlayPets'/);
  assert.match(read('website/.vitepress/theme/Downloads.vue'), /\{\{ words\.download \}\}/);
  assert.match(read('website/.vitepress/theme/index.ts'), /setupSiteLocale\(\{ base \}\)/);
});

test('the landing offers four places, outdoor seasons and an explicitly labelled interactive sample', async () => {
  const locales = await Promise.all(
    ['en', 'ko', 'ja', 'zh-hans'].map(lang => import(`../website/.vitepress/theme/landing-${lang}.ts`)),
  );
  for (const { worldCopy } of locales) {
    assert.equal(worldCopy.places.length, 4, 'one name for each place the preview shows');
    assert.equal(worldCopy.seasons.length, 4);
    assert.ok(
      worldCopy.previewNote && worldCopy.greet && worldCopy.seasonLabel && worldCopy.viewLabel && worldCopy.desktopNote,
    );
    // The scene shows the app's two real forms: the yard in its own window, or friends loose on the desktop.
    assert.equal(worldCopy.views.length, 2);
    assert.deepEqual(Object.keys(worldCopy.greetings).sort(), ['clover', 'daisy', 'miso', 'pip']);
  }
  const { PREVIEW_PLACES } = await import('../scripts/site-content.mjs');
  // Each place the preview shows is a shipped one with its pictures; the garden workshop has one
  // picture and no season, so the season choices stay in place but cannot be pressed.
  const shipped = JSON.parse(read('src/content/worlds.json'));
  assert.deepEqual(PREVIEW_PLACES.map(p => p.id).sort(), shipped.map(w => w.id).sort());
  for (const shown of PREVIEW_PLACES) {
    const world = shipped.find(w => w.id === shown.id);
    assert.equal(!!shown.still, world.capabilities.seasonalEffects === false, `${shown.id}: one picture indoors`);
    const files = shown.still ? [shown.still] : ['spring', 'green', 'autumn', 'winter'].map(s => shown.seasons + s);
    for (const file of files) assert.ok(existsSync(`src/art/environments/${file}.webp`), file);
  }
  const preview = read('website/.vitepress/theme/WorldPreview.vue');
  assert.match(preview, /:aria-pressed=/);
  assert.match(preview, /:disabled="seasonless"/);
  // The desktop has neither, so its row says why instead of showing dead chips.
  assert.match(preview, /v-if="loose" class="dock-row"><p class="dock-note">\{\{ words.desktopNote \}\}/);
  assert.match(preview, /IntersectionObserver/);
  assert.match(preview, /observer\?\.disconnect/);
  assert.match(preview, /clearTimeout\(greetingTimer\)/);
  assert.doesNotMatch(preview, /setInterval/);
});
test('a friend keeps its pose until the next one is decoded, and the scene warms its moving rows', () => {
  const sprite = read('website/.vitepress/theme/Sprite.vue');
  assert.match(sprite, /whenDecoded\(/);
  assert.match(sprite, /:style="shown\.style"/);
  const preview = read('website/.vitepress/theme/WorldPreview.vue');
  assert.match(preview, /whenDecoded\(sheetFor\(/);
  for (const state of ['right', 'left', 'look-0', 'look-1']) assert.match(preview, new RegExp(`'${state}'`));
});

test('every choice on the landing uses one control, and the scene keeps its choices in one dock', () => {
  const preview = read('website/.vitepress/theme/WorldPreview.vue');
  assert.match(preview, /class="world-dock"/);
  assert.equal(preview.match(/class="choice-group/g)?.length, 4);
  assert.ok(preview.indexOf('class="living-world"') < preview.indexOf('class="world-dock"'));
  // The stage reads as a computer screen: a wallpaper, a menu bar, a work window, and the yard
  // as an app window on top of them, so visitors see what they would install.
  for (const part of ['desk-bar', 'desk-work', 'yard-window', 'yard-titlebar'])
    assert.match(preview, new RegExp(`class="${part}[" ]`), part);
  assert.match(preview, /class="choice-group view-choices"/);
  assert.ok(preview.indexOf('class="choice-group view-choices"') < preview.indexOf('class="living-world"'));
  assert.match(preview, /'view-desktop': loose/);
  // The page's own controls (the view switch and pause) sit outside the pretend screen.
  assert.ok(preview.indexOf('class="world-motion"') < preview.indexOf('class="living-world"'));
  assert.doesNotMatch(preview, /class="desk-bar">[\s\S]*?class="world-motion"[\s\S]*?<\/div>/);
  assert.match(read('website/.vitepress/theme/PetGallery.vue'), /class="choice-group/);
  const css = read('website/.vitepress/theme/landing.css');
  assert.match(css, /\.choice-group button\[aria-pressed="true"\]/);
  for (const old of ['.scene-choices', '.season-choices', '.world-console', '.world-greeting'])
    assert.ok(!css.includes(old), old);
  // A chosen pose stays chosen, as in the gallery; only a tap on a friend is a short greeting.
  assert.match(preview, /:aria-pressed="held === state" @click="hold\(state\)"/);
  // Phone-sized touch targets for every chip and the pause button.
  assert.match(css, /\.choice-group button,\s*\.world-motion \{\s*min-height: 44px;/);
});

test('sprite previews preserve their space and load only when visible', () => {
  const preview = read('website/.vitepress/theme/VisibleSprite.vue');
  assert.match(preview, /whenVisible/);
  assert.match(preview, /v-if="loaded"/);
  assert.match(preview, /onBeforeUnmount/);
});

test('landing connection and gallery copy has the same contract in every language', async () => {
  const { SITE_LANGS, LANDING_PETS } = await import('../scripts/site-content.mjs');
  const sections = Object.fromEntries(
    await Promise.all(
      SITE_LANGS.map(async lang => [lang, (await import(`../website/.vitepress/theme/landing-${lang}.ts`)).sections]),
    ),
  );
  assert.equal(LANDING_PETS.length, 4);
  assert.deepEqual(
    LANDING_PETS.map(pet => pet.displayName),
    ['Daisy', 'Clover', 'Pip', 'Miso'],
  );
  for (const lang of SITE_LANGS) {
    assert.deepEqual(Object.keys(sections[lang]).sort(), Object.keys(sections.en).sort(), lang);
    assert.deepEqual(Object.keys(sections[lang].petNotes).sort(), LANDING_PETS.map(pet => pet.id).sort(), lang);
    assert.equal(sections[lang].poses.length, 3, lang);
    assert.equal(sections[lang].connections.length, 2, lang);
    assert.deepEqual(
      sections[lang].connections.map(option => option[2]),
      ['/guide/play', '/guide/chat'],
    );
  }
});

test('localized landing data has one active contract without removed feature tables', async () => {
  const locales = await Promise.all(
    ['en', 'ko', 'ja', 'zh-hans'].map(lang => import(`../website/.vitepress/theme/landing-${lang}.ts`)),
  );
  for (const locale of locales) {
    // Every language file has the same exports, so Landing.vue reads them all the same way, and the
    // share card's words (scripts/make-og.mjs).
    assert.deepEqual(Object.keys(locale).sort(), ['card', 'copy', 'sections', 'worldCopy']);
    const { copy, worldCopy } = locale;
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(locales[0].copy).sort());
    assert.deepEqual(Object.keys(worldCopy).sort(), Object.keys(locales[0].worldCopy).sort());
    for (const key of ['why', 'diff', 'how', 'states', 'agents', 'features', 'title', 'lead', 'scene'])
      assert.equal(key in copy, false, key);
    assert.equal(typeof copy.chatAlt, 'string');
    assert.ok(copy.chatAlt.length);
  }
});

test('every landing companion leads to its own creator kit', async () => {
  const { LANDING_PETS } = await import('../scripts/site-content.mjs');
  const { kitEntries } = await import('../scripts/creator-specs.mjs');
  for (const pet of LANDING_PETS) {
    assert.ok(pet.kit, `${pet.id} has a creator destination`);
    assert.ok(
      kitEntries.some(kit => kit.id === pet.kit),
      pet.kit,
    );
  }
  const gallery = read('website/.vitepress/theme/PetGallery.vue');
  assert.match(gallery, /selected\.kit/);
  assert.match(gallery, /words\.galleryCreate/);
});

test('every landing companion can be taken home by itself, and the guide says where it goes', async () => {
  const { SITE_LANGS } = await import('../scripts/site-content.mjs');
  const gallery = read('website/.vitepress/theme/PetGallery.vue');
  assert.match(gallery, /petDownload\(selected\.id\)/);
  assert.match(gallery, /download[ >]/);
  assert.match(gallery, /words\.galleryDownload/);
  assert.match(gallery, /words\.galleryDownloadHint/);
  for (const lang of SITE_LANGS) {
    const prefix = lang === 'en' ? '' : `${lang}/`,
      guide = read(`website/${prefix}guide/first-friend.md`);
    assert.match(guide, /playpets-/, lang);
    assert.match(guide, /~\/\.codex\/pets/, lang);
  }
});

test('landing groups preserve the four-friend order and normalize the approved idle silhouettes', async () => {
  const { castHeightFactor } = await import('../website/.vitepress/theme/site-runtime.mjs');
  for (const [pet, height] of [
    ['daisy', 326],
    ['clover', 337],
    ['pip', 329],
    ['miso', 325],
  ])
    assert.ok(Math.abs(height * castHeightFactor(pet) - 326) < 0.001);
  for (const file of ['Landing.vue', 'PetGallery.vue', 'WorldPreview.vue'])
    assert.match(read(`website/.vitepress/theme/${file}`), /equal-height/);
});

test('the sunny landing uses the shared four-friend cast and direct motion controls', () => {
  const preview = read('website/.vitepress/theme/WorldPreview.vue');
  assert.match(preview, /LANDING_PETS/);
  assert.match(preview, /const season = ref\(0\)/);
  assert.match(preview, /words\.poses/);
  assert.match(preview, /aria-live="polite"/);
  assert.match(preview, /document\.hidden/);
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.match(landing, /LANDING_PETS/);
  assert.doesNotMatch(landing, /\['daisy', 'clover', 'pip'\]/);
});

test('every first-friend guide introduces all four characters without promising fixed AI behavior', () => {
  for (const lang of ['', '/ko', '/ja', '/zh-hans']) {
    const guide = read(`website${lang}/guide/first-friend.md`);
    assert.match(guide, /id="companion-stories"/);
    for (const pet of ['Daisy', 'Clover', 'Pip', 'Miso']) assert.match(guide, new RegExp(`### ${pet}`));
  }
});

const backendAgentStrings = lang => {
  const file = read(`src-tauri/src/i18n/${lang.replace('-', '_')}.rs`);
  return Object.fromEntries([...file.matchAll(/\("agent\.(\w+)", "([^"]*)"\)/g)].map(([, key, text]) => [key, text]));
};

test('the chat and coding demos say the same things in every language, in the app’s own words', async () => {
  const { SITE_LANGS, LANDING_PETS } = await import('../scripts/site-content.mjs');
  const ids = LANDING_PETS.map(pet => pet.id);
  const en = (await import('../website/.vitepress/theme/landing-en.ts')).sections;
  for (const lang of SITE_LANGS) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    for (const key of [
      'chatPlay',
      'chatAgain',
      'chatNote',
      'agentLabel',
      'agentPlay',
      'agentReplay',
      'agentAllow',
      'agentPrompt',
      'agentReply',
      'agentNote',
    ])
      assert.ok(sections[key]?.length, `${lang}: ${key}`);
    assert.match(sections.agentAsk, /\{name\}/, lang);
    // Every language plays the same scenes, with the same friend speaking on each line.
    assert.equal(sections.chats.length, 3, lang);
    assert.deepEqual(
      sections.chats.map(scene => scene.map(([speaker]) => speaker)),
      en.chats.map(scene => scene.map(([speaker]) => speaker)),
      lang,
    );
    for (const scene of sections.chats) {
      assert.equal(new Set(scene.map(([speaker]) => speaker)).size, 2, lang);
      for (const [speaker, line] of scene)
        assert.ok(ids.includes(speaker) && line.length && line.length < 40, `${lang}: ${line}`);
    }
    // A friend's status bubble is exactly what the app shows for that hook event.
    const app = backendAgentStrings(lang);
    for (const [key, text] of Object.entries(sections.agentStatus)) assert.equal(text, app[key], `${lang}: ${key}`);
  }
});

test('each coding demo replays the events that agent really reports', async () => {
  const { AGENT_DEMOS } = await import('../website/.vitepress/theme/agent-demo.mjs');
  const { LANDING_PETS } = await import('../scripts/site-content.mjs');
  const { sections } = await import('../website/.vitepress/theme/landing-en.ts');
  const bridge = read('src-tauri/src/agent/bridge.rs');
  const hooks = read('src-tauri/src/agent/hooks.rs');
  assert.deepEqual(
    AGENT_DEMOS.map(demo => demo.name),
    ['Claude Code', 'Codex', 'Gemini CLI', 'Cursor'],
  );
  assert.deepEqual(
    AGENT_DEMOS.map(demo => demo.pet),
    LANDING_PETS.map(pet => pet.id),
  );
  for (const demo of AGENT_DEMOS) {
    assert.equal(demo.steps[0].kind, 'prompt', demo.id);
    assert.equal(demo.steps.at(-1).kind, 'reply', demo.id);
    assert.equal(demo.steps.at(-1).state, 'done', demo.id);
    for (const step of demo.steps) {
      if (step.state) assert.match(bridge, new RegExp(`"${step.state}"`), `${demo.id}: ${step.state}`);
      if (step.say) assert.ok(step.say in sections.agentStatus, `${demo.id}: ${step.say}`);
      assert.equal(step.say === 'tool', Boolean(step.tool), `${demo.id}: tool name`);
    }
  }
  // Codex only reports at the end of a reply; Cursor never asks through a hook.
  assert.deepEqual(
    AGENT_DEMOS[1].steps.filter(step => step.state).map(step => step.state),
    ['done'],
  );
  assert.ok(!AGENT_DEMOS[3].steps.some(step => step.kind === 'ask'));
  for (const [agent, event] of [
    ['claude', 'Notification'],
    ['gemini', 'Notification'],
  ])
    assert.match(hooks, new RegExp(`\\("${agent}", "${event}"\\)`));
});

test('the moving scenes wait until they are seen and stop for paused or reduced motion', () => {
  for (const file of ['WorldPreview.vue', 'ChatDemo.vue', 'AgentDemo.vue']) {
    const source = read(`website/.vitepress/theme/${file}`);
    assert.match(source, /IntersectionObserver/, file);
    assert.match(source, /observer\?\.disconnect/, file);
    assert.match(source, /prefers-reduced-motion/, file);
    assert.match(source, /onBeforeUnmount/, file);
    assert.doesNotMatch(source, /setInterval/, file);
  }
  const preview = read('website/.vitepress/theme/WorldPreview.vue');
  // Friends look toward the pointer with the app's own gaze rows.
  assert.match(preview, /lookFrame/);
  assert.match(preview, /strollTimer/);
});

// The app's idle rhythm (docs/design/2026-11-19-lively-friends.md): a standing friend plays its idle
// row once now and then and otherwise stands, and friends do not move together.
test('friends standing in the previews rest between idle gestures, each at its own moment', async () => {
  const css = read('website/.vitepress/theme/landing.css');
  const { animationSpec } = await import('../src/core/animation.js');
  const rest = css.match(/animation-name: sprite-rest;\n {4}animation-duration: (\d+(?:\.\d+)?)s;/);
  assert.ok(rest, 'idle sprites in the previews play the resting cycle');
  const gesture = css.match(
    /@keyframes sprite-rest \{[\s\S]*?\n {2}([\d.]+)% \{\n {4}background-position-x: calc\(var\(--frames\) \* -192px\);\n {4}animation-timing-function: step-start;/,
  );
  assert.ok(gesture, 'the gesture ends at once on the first cell');
  const seconds = (Number(gesture[1]) / 100) * Number(rest[1]);
  assert.ok(
    Math.abs(seconds - animationSpec('idle').seconds) < 0.01,
    `the gesture takes the idle row's ${animationSpec('idle').seconds} s`,
  );
  assert.ok(Number(rest[1]) >= 4 * animationSpec('idle').seconds, 'and the friend mostly stands');
  // Paused previews, still sprites and reduced motion keep their own rules.
  assert.match(
    css,
    /@media \(prefers-reduced-motion: no-preference\) \{\n {2}:is\(\.living-friend, \.desk-friend\) \.sprite\[data-state="idle"\]:not\(\.sprite-still, \.preview-paused \*\) i \{/,
  );
  const delays = [1, 2, 3].map(
    i =>
      css.match(
        new RegExp(`:is\\(\\.friend-${i}, \\.desk-friend-${i}\\) \\.sprite i \\{\\n {2}animation-delay: (-[\\d.]+)s;`),
      )?.[1],
  );
  assert.ok(delays.every(Boolean), 'friends after the first start from their own point');
  assert.equal(new Set(delays).size, delays.length);
});

// The app string keys a recipe's chips are named with (SceneChips.vue).
const chipKeys = tokens =>
  tokens.flatMap(token => {
    const [type, value] = token.split(':');
    const values = value.split(/[|>]/);
    if (type === 'season') return values.map(v => `catch.season_${v}`);
    if (type === 'period' || type === 'weather' || type === 'change')
      return values.map(v => `${type === 'period' ? 'period' : 'weather'}.${v}`);
    if (type === 'gift') return [`decor.kind_${value}`];
    return ['controls.play', value];
  });

// A visitor sees everything there is to collect and every time of year the yard changes, and how
// to take part in each, not only the games.
test('the landing shows every album book and every seasonal event with how to enjoy it, in every language', async () => {
  const { ALBUM_BOOKS } = await import('../src/yard/catalog.js');
  const { ALBUM_SAMPLES, YEAR } = await import('../scripts/site-content.mjs');
  const { letterTime } = await import('../src/yard/letter.js');
  const catalog = JSON.parse(read('src/content/catalog.json'));
  // The books the app's album counts are the ones the landing counts and shows.
  const appBooks = [...read('src/panel/album.js').matchAll(/^ {4}kinds: ([A-Z]+),$/gm)]
    .map(([, list]) => list.toLowerCase())
    .filter(list => list in catalog);
  assert.deepEqual(appBooks, [...ALBUM_BOOKS]);
  assert.deepEqual(Object.keys(ALBUM_SAMPLES), [...ALBUM_BOOKS]);
  for (const [book, ids] of Object.entries(ALBUM_SAMPLES))
    for (const id of ids)
      assert.ok(
        catalog[book].some(kind => kind.id === id),
        `${book}: ${id}`,
      );
  // Every seasonal event has its place in the year, each picture is a kind the album knows.
  const shown = YEAR.flatMap(season => season.items);
  for (const { id } of JSON.parse(read('src/content/events.json')).events)
    assert.ok(
      shown.some(item => item.id === id && item.event),
      id,
    );
  for (const item of shown)
    for (const [book, id] of item.art)
      assert.ok(
        catalog[book].some(kind => kind.id === id),
        `${item.id}: ${id}`,
      );
  // Christmas night is called up by the scene, not the calendar (docs/decisions/2026-11-12): a
  // winter card of its own with no dates, apart from the winter lights.
  const christmas = shown.find(item => item.id === 'christmas');
  assert.ok(christmas && !christmas.event && !christmas.from, 'christmas night has no dates');
  assert.ok(YEAR.find(s => s.season === 'winter').items.includes(christmas));
  // The letter's days are the app's.
  const letter = shown.find(item => item.id === 'letter');
  const day = md => new Date(2026, Number(md.slice(0, 2)) - 1, Number(md.slice(3)));
  assert.equal(letterTime(day(letter.from)), 'write');
  assert.equal(letterTime(day(letter.to)), 'write');
  assert.equal(letterTime(new Date(day(letter.from).getTime() - 864e5)), null);
  // Each card is a recipe: the conditions as chips named by the app's own words, and what happens
  // in one short line. Christmas night's chips are the scene christmas-night.js waits for.
  const recipe = id => shown.find(item => item.id === id).recipes;
  const [grows, sleigh] = recipe('christmas');
  for (const token of ['season:winter', 'period:evening|night', 'weather:snow', 'gift:xmas_tree'])
    assert.ok(grows.when.includes(token), `christmas: ${token}`);
  assert.equal(sleigh.gives, 'sleigh');
  for (const token of ['gift:baby_reindeer', 'gift:santa', 'period:night'])
    assert.ok(sleigh.when.includes(token), `sleigh: ${token}`);
  const gives = new Set(shown.flatMap(item => (item.recipes ?? [{}]).map(r => r.gives ?? item.id)));
  const tokens = shown.flatMap(item => (item.recipes ?? []).flatMap(r => r.when));
  for (const token of tokens) {
    const [type, value] = token.split(':');
    assert.ok(['season', 'period', 'weather', 'change', 'gift', 'play'].includes(type), token);
    if (type === 'gift')
      assert.ok(
        catalog.gifts.some(kind => kind.id === value),
        token,
      );
  }
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const { strings } = await import(`../src/core/strings/${lang}.js`);
    for (const book of ALBUM_BOOKS) assert.ok(sections.album.books[book]?.length > 20, `${lang}: ${book}`);
    // One short line each: a card is read at a glance, the guide holds the rest.
    for (const id of gives) {
      const line = sections.year.gives[id];
      assert.ok(line?.length > 8 && line.length <= (lang === 'en' ? 110 : 60), `${lang}: ${id}`);
    }
    for (const key of chipKeys(tokens)) assert.ok(strings[key], `${lang}: ${key}`);
    for (const key of ['title', 'lead', 'southWord', 'link', 'letter', 'christmas', 'pick', 'gifts'])
      assert.ok(sections.year[key]?.length, `${lang}: year ${key}`);
    for (const key of ['title', 'lead', 'link']) assert.ok(sections.album[key]?.length, `${lang}: album ${key}`);
    for (const key of ['when', 'or', 'also']) assert.ok(sections.recipe[key]?.length, `${lang}: recipe ${key}`);
  }
  // An event card also shows the scene that calls it up on any day, read from events.json, and the
  // section says once that gifts keep to the dates.
  for (const { id, scene } of JSON.parse(read('src/content/events.json')).events)
    assert.ok(scene?.seasons?.length, `${id}: scene`);
  assert.match(read('website/.vitepress/theme/YearStory.vue'), /<SceneChips[^>]*:event="item\.id"/);
  assert.match(read('website/.vitepress/theme/SceneChips.vue'), /events\.json[\s\S]*\?\.scene/);
  // South of the equator an event's own dates sit on its card beside the north's (events.js
  // monthDays, so the rainy season's own southern dates show), not in a sentence below the year.
  const year = read('website/.vitepress/theme/YearStory.vue');
  assert.match(year, /monthDays\(/);
  assert.match(year, /class="year-south-days"/);
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.doesNotMatch(landing, /t\.year\.south\b/);
  assert.match(landing, /t\.year\.gifts/);
  assert.match(landing, /ALBUM_BOOKS/);
  assert.ok(landing.indexOf('class="play-story"') < landing.indexOf('<AlbumBooks'));
  assert.ok(landing.indexOf('<AlbumBooks') < landing.indexOf('<YearStory'));
});

test('the landing shows the weather’s moments and every closeness level, in every language', async () => {
  const { strings } = await import('../src/core/strings/en.js');
  const levels = Object.keys(strings).filter(key => /^bond\.level_\d$/.test(key)).length;
  assert.ok(levels >= 5);
  // The moments' chips come from the app's own rows, so the landing cannot drift from them.
  const { MOMENTS } = await import('../src/yard/sky-moments.js');
  const { SKY_SCENES } = await import('../scripts/site-content.mjs');
  assert.deepEqual(
    SKY_SCENES.map(m => m.id),
    [...MOMENTS.map(m => m.id), 'flock'],
  );
  for (const moment of MOMENTS)
    assert.equal(
      SKY_SCENES.find(m => m.id === moment.id),
      moment,
      moment.id,
    );
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const { moments } = sections;
    assert.deepEqual(
      Object.keys(moments.items),
      SKY_SCENES.map(m => m.id),
      `${lang}: weather moments`,
    );
    for (const [title, line] of Object.values(moments.items))
      assert.ok(title.length && line.length > 8 && line.length <= (lang === 'en' ? 100 : 50), `${lang}: ${title}`);
    // One line per level the app has, read beside the app's own level name.
    assert.equal(moments.levels.length, levels, `${lang}: closeness levels`);
    for (const key of ['title', 'lead', 'closenessTitle', 'closenessLead', 'secret', 'link', 'weatherLink'])
      assert.ok(moments[key]?.length, `${lang}: moments ${key}`);
    const guide = read(`website/${lang === 'en' ? '' : `${lang}/`}guide/play.md`);
    for (const anchor of ['weather', 'closeness'])
      assert.match(guide, new RegExp(`\\{#${anchor}\\}`), `${lang}: #${anchor}`);
  }
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.match(landing, /<SceneChips[^>]*:when="sceneWhen\(scene\)"/);
  assert.match(landing, /bond\.level_\$\{level \+ 1\}/);
  assert.ok(landing.indexOf('<YearStory') < landing.indexOf('class="moments-story"'));
});

// The places are what the app's new art shows best: each one in its own picture, under the app's
// own name, with a line about it, light enough to sit in the middle of a long page.
test('the landing shows each place in its own art, by the app’s own name, in every language', async () => {
  const { PREVIEW_PLACES } = await import('../scripts/site-content.mjs');
  const landing = read('website/.vitepress/theme/Landing.vue');
  assert.match(landing, /<div class="places-story" id="places" role="tabpanel"/);
  assert.ok(landing.indexOf('class="play-story"') < landing.indexOf('class="places-story"'));
  assert.ok(landing.indexOf('class="places-story"') < landing.indexOf('<AlbumBooks'));
  assert.match(landing, /<PlaceCards /);
  assert.match(landing, /path\('\/guide\/play#places'\)/);
  assert.match(landing, /path\('\/guide\/background-kit'\)/);
  const cards = read('website/.vitepress/theme/PlaceCards.vue');
  assert.match(cards, /PREVIEW_PLACES/);
  assert.match(cards, /sceneryUrl\(/);
  // Lazy, decoded off the main thread, its box held before it arrives, and the smaller copy
  // wherever it is enough.
  assert.match(cards, /:srcset="sceneSrcset\(/);
  for (const attribute of ['loading="lazy"', 'decoding="async"', 'width="1536"', 'height="1024"', 'sizes="'])
    assert.ok(cards.includes(attribute), attribute);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { worldCopy, sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const { strings } = await import(`../src/core/strings/${lang}.js`);
    // The names are the app's, so renaming a place in the app shows up here.
    assert.deepEqual(
      worldCopy.places,
      PREVIEW_PLACES.map(place => strings[`world.${place.id}`]),
      lang,
    );
    const { placeCards } = sections;
    assert.deepEqual(
      Object.keys(placeCards.about),
      PREVIEW_PLACES.map(place => place.id),
      lang,
    );
    for (const line of Object.values(placeCards.about))
      assert.ok(line.length > 8 && line.length <= (lang === 'en' ? 120 : 60), `${lang}: ${line}`);
    for (const key of ['title', 'lead', 'seasonal', 'indoor', 'link', 'own'])
      assert.ok(placeCards[key]?.length, `${lang}: placeCards.${key}`);
    // The menu the lead sends people to is the app's own.
    assert.ok(placeCards.lead.includes(strings['controls.scene']), `${lang}: names the menu`);
  }
  for (const prefix of ['', 'ko/', 'ja/', 'zh-hans/'])
    assert.match(read(`website/${prefix}guide/play.md`), /^### .+ \{#places\}$/m, prefix || 'en');
  const css = read('website/.vitepress/theme/landing.css');
  assert.match(css, /\.place-cards \{/);
  assert.match(css, /prefers-reduced-motion[\s\S]*\.place-cards/);
});

// The stone courtyard became the wild garden; only the dated release notes keep the old name.
test('no site page outside the dated release notes still names the stone courtyard', () => {
  const skip = /(^|\/)(dev|releases|dist|cache|node_modules|public)(\/|$)/;
  const files = readdirSync('website', { recursive: true })
    // Windows lists folders with backslashes.
    .map(file => String(file).replaceAll('\\', '/'))
    .filter(file => !skip.test(file) && /\.(md|vue|ts|mts|mjs|js|json)$/.test(file));
  assert.ok(files.length > 50);
  for (const file of files)
    assert.doesNotMatch(read(`website/${file}`), /stone courtyard|돌집 안뜰|石造りの中庭|石屋庭院/i, file);
});

// A friend's wish is a daily reason to look around the yard, and granting one is how a friend grows
// closer outside of play: the landing says what a granted wish gives, beside the closeness ladder.
test('the landing says what granting a friend’s wish gives, in every language', async () => {
  const words = {
    en: [/wish/i, /closer/, /gift/],
    ko: [/소원/, /가까워/, /선물/],
    ja: [/おねがい/, /仲良く|なかよく/, /プレゼント/],
    'zh-hans': [/心愿/, /亲近/, /礼物/],
  };
  for (const [lang, marks] of Object.entries(words)) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const { wishTitle, wish, wishLink } = sections.moments;
    assert.ok(wishTitle?.length && wishLink?.length, `${lang}: wishTitle, wishLink`);
    for (const mark of marks) assert.match(wish ?? '', mark, `${lang}: ${mark}`);
    assert.ok(wish.length <= (lang === 'en' ? 240 : 120), `${lang}: ${wish.length}`);
  }
  const landing = read('website/.vitepress/theme/Landing.vue');
  const closeness = landing.slice(landing.indexOf('<div class="closeness">'));
  assert.ok(
    closeness.indexOf('t.moments.wish') > 0 && closeness.indexOf('t.moments.wish') < closeness.indexOf('</div>'),
  );
  assert.match(landing, /path\('\/guide\/play#wishes'\)/);
});

// The landing reads as four chapters. A slim bar under the first screen names them, sticks under
// the site's header, lights the chapter being read (an observer, no scroll handler) and jumps to it.
test('the landing is four chapters under a bar that sticks and lights the one being read, in every language', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  const gallery = read('website/.vitepress/theme/PetGallery.vue');
  const css = read('website/.vitepress/theme/landing.css');
  const CHAPTERS = [
    ['desktop', '/guide/desktop'],
    ['yard', '/guide/play'],
    ['friends', '/guide/chat'],
    ['start', '/guide/install'],
  ];
  assert.doesNotMatch(`${landing}${css}`, /landing-map/);
  assert.deepEqual(
    [...landing.matchAll(/<section class="chapter" id="([a-z]+)">/g)].map(([, id]) => id),
    CHAPTERS.map(([id]) => id),
  );
  assert.ok(landing.indexOf('class="hero"') < landing.indexOf('<nav class="chapter-bar"'));
  assert.ok(landing.indexOf('<nav class="chapter-bar"') < landing.indexOf('id="desktop"'));
  // One h1 on the page and one h2 per chapter; a part inside a chapter is an h3.
  const page = `${landing}${gallery}`;
  assert.equal(page.match(/<h1\b/g).length, 1);
  assert.equal(page.match(/<h2\b/g).length, CHAPTERS.length);
  assert.doesNotMatch(gallery, /<section\b/);
  for (const [id, guide] of CHAPTERS) {
    const start = landing.indexOf(`<section class="chapter" id="${id}">`);
    const chapter = landing.slice(start, landing.indexOf('</section>', start));
    assert.equal(chapter.match(/<h2\b/g)?.length, 1, `${id}: one h2`);
    // It ends with one link to its guide page.
    const more = chapter.lastIndexOf('<p class="chapter-more"><a class="more" ');
    assert.ok(more > 0, `${id}: chapter-more`);
    assert.ok(chapter.slice(more).includes(`:href="path('${guide}')"`), `${id}: ${guide}`);
    assert.equal(chapter.slice(more).match(/<a\b/g).length, 1, `${id}: nothing after it`);
  }
  // Links into the old sections still land: every id the long page had is still on it.
  for (const id of [
    'desktop',
    'agents',
    'play',
    'places',
    'album',
    'seasons',
    'moments',
    'companions',
    'chat',
    'ai',
    'codex-pets',
    'make',
    'privacy',
    'download',
  ])
    assert.match(page, new RegExp(` id="${id}"`), id);
  // The bar: links to the chapters, the current one marked, found by an observer.
  assert.match(landing, /<nav class="chapter-bar" :aria-label="t\.chapters\.label">/);
  assert.match(landing, /<a :href="`#\$\{id\}`" :aria-current="current === id \? 'true' : undefined">/);
  assert.match(landing, /new IntersectionObserver\(/);
  // The band runs from the top of the screen to a third of the way down, and the last chapter in it
  // is lit: the gap between two chapters still has the one above in the band, so nothing flickers off.
  assert.match(landing, /rootMargin: '0px 0px -66% 0px'/);
  assert.match(landing, /current\.value = CHAPTERS\.findLast\(id => crossing\.has\(id\)\) \?\? ''/);
  assert.match(landing, /observer\?\.disconnect\(\)/);
  assert.doesNotMatch(landing, /addEventListener\('scroll'|behavior: 'smooth'/);
  assert.match(css, /\.chapter-bar \{[^}]*position: sticky;[^}]*top: /s);
  assert.match(css, /\.chapter-bar ul \{[^}]*overflow-x: auto;/s);
  assert.match(css, /\.chapter-bar a:focus-visible \{/);
  assert.match(css, /\.chapter-bar a\[aria-current="true"\] \{/);
  // A jump leaves a heading clear of the header and the bar.
  assert.match(css, /\.landing \[id\] \{\s*scroll-margin-top:/);
  const room = text => [...text].reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 2 : 1), 0);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.equal('map' in sections, false, `${lang}: no map`);
    assert.ok(sections.chapters.label.length, lang);
    assert.deepEqual(
      sections.chapters.items.map(([id]) => id),
      CHAPTERS.map(([id]) => id),
      lang,
    );
    for (const [id, label] of sections.chapters.items) assert.ok(label.length && room(label) <= 14, `${lang}: ${id}`);
    for (const key of ['friendsTitle', 'friendsLink', 'installLink'])
      assert.ok(sections[key]?.length, `${lang}: ${key}`);
  }
});

// The yard's five parts are one chapter: one part shows at a time, under tabs a keyboard can move
// through. Every part stays in the page's HTML, and a link to a part's old anchor opens its tab.
test('the yard chapter shows one part at a time behind tabs, and an old anchor opens its tab', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  const css = read('website/.vitepress/theme/landing.css');
  const TABS = ['play', 'places', 'album', 'seasons', 'moments'];
  assert.match(landing, /role="tablist" :aria-label="t\.yardTabs\.label"/);
  assert.match(landing, /role="tab" :aria-selected="tab === id" :aria-controls="id" :tabindex="tab === id \? 0 : -1"/);
  for (const id of TABS)
    assert.match(
      landing,
      new RegExp(`id="${id}" role="tabpanel" aria-labelledby="tab-${id}" :hidden="tab !== '${id}'"`),
      id,
    );
  for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) assert.match(landing, new RegExp(`\\b${key}: `), key);
  assert.match(landing, /addEventListener\('hashchange', openFromHash\)/);
  assert.match(landing, /removeEventListener\('hashchange', openFromHash\)/);
  // A picked tab becomes the address, so a shared or reloaded link opens the part being read; the
  // replace adds no history entry and fires no hashchange.
  const pickTab = landing.slice(landing.indexOf('const pickTab'), landing.indexOf('const moveTab'));
  assert.match(pickTab, /history\.replaceState\(history\.state, '', `#\$\{id\}`\)/);
  assert.match(css, /\.choice-group button\[aria-selected="true"\]/);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.ok(sections.yardTabs.label.length, lang);
    assert.deepEqual(
      sections.yardTabs.items.map(([id]) => id),
      TABS,
      lang,
    );
    for (const [id, label] of sections.yardTabs.items) assert.ok(label.length, `${lang}: ${id}`);
  }
});

// A studio is a tool, not a page to read: the landing says so where it sends people there.
test('the landing opens the studio with a button that says it is a separate tool page', async () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  const creator = landing.slice(landing.indexOf('class="creator-story"'));
  assert.match(
    creator,
    /<a class="world-button studio-open" :href="path\('\/guide\/creator-kit'\)">\{\{ t\.creatorLink \}\} <span aria-hidden="true">→<\/span><\/a><p class="studio-note">\{\{ t\.creatorNote \}\}<\/p>/,
  );
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { worldCopy } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.ok(worldCopy.creatorNote?.length, lang);
  }
  const { worldCopy } = await import('../website/.vitepress/theme/landing-en.ts');
  assert.match(worldCopy.creatorLink, /character studio/i);
});

// A search result shows about 60 letters of a title and 160 of a description; a Chinese, Japanese
// or Korean character takes about two letters' room. Each landing's fit whole.
test('each landing’s title and description fit a search result, in every language', () => {
  const room = text => [...text].reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 2 : 1), 0);
  const config = read('website/.vitepress/config.mts');
  const descriptions = [...config.matchAll(/^ {6}description:\s*'([^']+)'/gm)].map(([, d]) => d);
  for (const [i, lang] of ['en', 'ko', 'ja', 'zh-hans'].entries()) {
    const page = read(`website/${lang === 'en' ? '' : `${lang}/`}index.md`);
    const title = `${page.match(/^title: (.+)$/m)[1]} | ${page.match(/^titleTemplate: (.+)$/m)[1]}`;
    assert.ok(room(title) <= 60, `${lang}: ${title} (${room(title)})`);
    assert.ok(room(descriptions[i]) <= 160, `${lang}: description (${room(descriptions[i])})`);
    assert.ok(room(descriptions[i]) >= 110, `${lang}: description says enough (${room(descriptions[i])})`);
  }
});

// The questions people ask before installing (cost, AI key, systems, privacy) are answered beside
// the last download button, not only in the guide.
test('the download section links the FAQ in every language', () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  const section = landing.slice(landing.indexOf('id="download"'));
  assert.match(section, /<div class="closing-links"><a :href="path\('\/guide\/faq'\)">\{\{ t\.faqLink \}\}<\/a>/);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans'])
    assert.match(read(`website/.vitepress/theme/landing-${lang}.ts`), /^ {2}faqLink: '.+',$/m, lang);
});

// A Japanese or Chinese headline has no spaces to break at: on a phone each half takes its own
// line (rather than splitting a word such as 伙伴), and no space follows the full-width comma.
test('the Japanese and Chinese hero headline keeps its two halves whole on narrow screens', () => {
  const css = read('website/.vitepress/theme/landing.css');
  for (const lang of ['ja', 'zh']) {
    assert.match(
      css,
      new RegExp(`html\\[lang\\^="${lang}"\\] \\.hero h1 span \\+ span::before[^{]*\\{\\s*content: none;`),
      lang,
    );
    assert.match(
      css,
      new RegExp(`html\\[lang\\^="${lang}"\\] \\.hero h1 span(,[^{]*)?\\s*\\{\\s*display: block;`),
      lang,
    );
  }
});

// People look for a calm, cozy app to leave on while they work. Each landing says so in its own
// words where a search result and a person read it, once or twice, and only what the app does.
test('each landing says it is a cozy app to leave on while you work, without stuffing, in every language', async () => {
  const config = read('website/.vitepress/config.mts');
  const descriptions = [...config.matchAll(/^ {6}description:\s*'([^']+)'/gm)].map(([, d]) => d);
  const WORDS = {
    en: { title: /cozy/i, description: /relaxing/i, work: /work/i, phrases: [/cozy/gi, /relaxing/gi] },
    ko: { title: /힐링/, description: /바탕화면 힐링/, work: /회사|업무/, phrases: [/힐링/g] },
    ja: { title: /癒し/, description: /癒し/, work: /仕事/, phrases: [/癒し/g] },
    'zh-hans': { title: /治愈/, description: /治愈/, work: /上班|工作/, phrases: [/治愈/g] },
  };
  const { appStructuredData } = await import('../website/.vitepress/locale-head.mjs');
  for (const [i, lang] of ['en', 'ko', 'ja', 'zh-hans'].entries()) {
    const { copy, worldCopy, sections } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    const page = read(`website/${lang === 'en' ? '' : `${lang}/`}index.md`);
    const template = page.match(/^titleTemplate: (.+)$/m)[1];
    const words = WORDS[lang];
    assert.match(template, words.title, `${lang}: title`);
    assert.match(descriptions[i], words.description, `${lang}: description`);
    assert.match(descriptions[i], words.work, `${lang}: description says at work`);
    assert.match(worldCopy.lead, words.work, `${lang}: hero lead says at work`);
    // Each phrase once or twice in what a result shows, never more.
    for (const phrase of words.phrases)
      for (const [what, text] of [
        ['title', template],
        ['description', descriptions[i]],
        ['hero', [copy.eyebrow, ...worldCopy.title, worldCopy.lead].join(' ')],
      ])
        assert.ok((text.match(phrase) ?? []).length <= 2, `${lang}: ${what} repeats ${phrase}`);
    // The structured data names the kind of app in Steam's tags and the landing's keywords.
    const [[, , json]] = appStructuredData(`${lang === 'en' ? '' : `${lang}/`}index.md`, 'https://example.org/', {
      description: descriptions[i],
      version: '0.0.0',
      genre: copy.steamTags,
      keywords: copy.keywords,
    });
    const data = JSON.parse(json);
    for (const tag of ['Desktop Companion', 'Idler', 'Cozy', 'Relaxing'])
      assert.ok(data.genre.includes(tag), `${lang}: ${tag}`);
    assert.equal(data.keywords, copy.keywords.join(', '), lang);
    // Friends rest while nobody is with them; nothing in the app watches the keyboard.
    assert.doesNotMatch(sections.desk.lead, /type|타자|入力している|打字/, `${lang}: no typing claim`);
  }
  assert.match(config, /keywords: landing\.keywords,/);
});

// "Can I keep it on at work?" has an answer in every FAQ, with the measured number and where it
// was measured, and the desktop guide for the switches.
test('every FAQ answers whether it can stay on all day at work, with a measured number', () => {
  const performance = read('docs/standards/performance.md');
  assert.match(performance, /desktop only \(yard hidden\) 4\.4–5\.1% before, 2\.3–2\.9% after/);
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const faq = read(`website/${lang === 'en' ? '' : `${lang}/`}guide/faq.md`);
    const at = faq.search(/^## .*\{#at-work\}$/m);
    assert.ok(at >= 0, `${lang}: an at-work question`);
    const answer = faq.slice(at).split(/\n## /)[0];
    assert.match(answer, /2\.3–2\.9\s?%/, `${lang}: the measured share of one core`);
    assert.match(answer, /M2 Pro/, `${lang}: where it was measured`);
    assert.match(answer, /\]\(\.\/desktop\.md/, `${lang}: links the desktop guide`);
    assert.match(answer, /<kbd>Shift<\/kbd> <kbd>S<\/kbd>/, `${lang}: the sounds shortcut`);
  }
});

// Copy the page no longer shows is still translated four times over: every key of the landing's
// sections is read somewhere in the site's code.
test('every piece of the landing copy is read by the site', async () => {
  const { sections } = await import('../website/.vitepress/theme/landing-en.ts');
  const code = [];
  const walk = dir => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!['dist', 'cache'].includes(entry.name)) walk(file);
      } else if (/\.(vue|ts|mts|mjs|js)$/.test(entry.name) && !/\/landing-[\w-]+\.ts$/.test(file))
        code.push(read(file));
    }
  };
  walk('website/.vitepress');
  const source = code.join('\n');
  const unread = Object.keys(sections).filter(key => !new RegExp(`\\.\\??${key}\\b`).test(source));
  assert.deepEqual(unread, []);
});
