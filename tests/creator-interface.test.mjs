import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('both studios share the primary destination without selecting the guide menu', async () => {
  const config = await readFile('website/.vitepress/config.mts', 'utf8');
  const { creationCopy } = await import('../website/.vitepress/theme/creation-copy.js');
  const entries = [...config.matchAll(/text:\s*'([^']+)',\s*link:\s*'([^']+)',\s*activeMatch:\s*'([^']+)'/g)];
  for (const prefix of ['', 'ko/', 'ja/', 'zh-hans/']) {
    const studio = entries.find(row => row[2] === `/${prefix}guide/creator-kit`);
    const guideMenu = entries.find(row => row[2] === `/${prefix}guide/`);
    assert.equal(studio[1], creationCopy[prefix.slice(0, -1) || 'en'].studioTitle);
    for (const tool of ['creator-kit', 'background-kit']) {
      assert.ok(new RegExp(studio[3]).test(`/${prefix}guide/${tool}`));
      assert.ok(!new RegExp(guideMenu[3]).test(`/${prefix}guide/${tool}`));
      const guide = await readFile(`website/${prefix}guide/${tool}.md`, 'utf8');
      assert.match(guide, /sidebar: false/);
      assert.match(guide, /outline: false/);
      assert.match(guide, /aside: false/);
    }
    assert.ok(!new RegExp(studio[3]).test(`/${prefix}guide/import`));
  }
});

// The guide's front page sends people to the studios as tools: a button that says what opens and
// what you do there, apart from the list of guide pages. The studios lead back to the guide and home.
test('the guide opens each studio with a button that says it is a tool page, and each studio leads back', async () => {
  const { creationCopy } = await import('../website/.vitepress/theme/creation-copy.js');
  for (const prefix of ['', 'ko/', 'ja/', 'zh-hans/']) {
    const lang = prefix.slice(0, -1) || 'en';
    const guide = await readFile(`website/${prefix}guide/index.md`, 'utf8');
    assert.match(guide, new RegExp(`<StudioLinks lang="${lang}" />`), lang);
    // No row of a guide-page table jumps into a studio unannounced.
    assert.doesNotMatch(guide, /^\|.*\]\(\.\/(creator|background)-kit\.md\)/m, lang);
    const t = creationCopy[lang];
    for (const key of [
      'openPetStudio',
      'openBackgroundStudio',
      'petStudioDoes',
      'backgroundStudioDoes',
      'opensTool',
      'backToGuide',
      'backHome',
    ])
      assert.ok(t[key]?.length, `${lang}: ${key}`);
    assert.match(t.openPetStudio, new RegExp(t.petStudio), lang);
    assert.match(t.openBackgroundStudio, new RegExp(t.backgroundStudio), lang);
  }
  const links = await readFile('website/.vitepress/theme/StudioLinks.vue', 'utf8');
  assert.match(links, /page: 'creator-kit', open: t\.value\.openPetStudio/);
  assert.match(links, /page: 'background-kit', open: t\.value\.openBackgroundStudio/);
  assert.match(links, /withBase\(`\/\$\{prefix\}guide\/\$\{studio\.page\}`\)/);
  assert.match(links, /t\.opensTool/);
  assert.match(
    await readFile('website/.vitepress/theme/index.ts', 'utf8'),
    /app\.component\('StudioLinks', StudioLinks\)/,
  );
  const nav = await readFile('website/.vitepress/theme/StudioNav.vue', 'utf8');
  assert.match(nav, /<nav class="studio-back"/);
  assert.match(nav, /withBase\(`\/\$\{prefix\}guide\/`\)">← \{\{ t\.backToGuide \}\}/);
  assert.match(nav, /withBase\(`\/\$\{prefix\}`\)">\{\{ t\.backHome \}\}/);
});
