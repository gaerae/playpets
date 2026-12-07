import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { llmsText } from '../website/.vitepress/llms.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
test('Japanese landing uses Japanese fonts and keeps phrases whole when it breaks lines', () => {
  const css = read('website/.vitepress/theme/style.css') + read('website/.vitepress/theme/landing.css');
  assert.match(css, /html\[lang\^="ja"\]\s*\{[^}]*--vp-font-family-base:[^}]*"Hiragino Sans"/s);
  // Browsers without phrase breaking fall back to normal CJK breaks, never keep-all.
  assert.match(css, /html\[lang\^="ja"\] \.landing\s*\{\s*word-break: normal;/);
  assert.match(
    css,
    /@supports \(word-break: auto-phrase\) \{\s*html\[lang\^="ja"\] \.landing\s*\{\s*word-break: auto-phrase;/,
  );
});
test('Japanese guides cover every English guide with localized prose and components', () => {
  for (const page of readdirSync(new URL('../website/guide/', import.meta.url))) {
    const text = read(`website/ja/guide/${page}`);
    assert.match(text, /[ぁ-んァ-ヶ]/u, page);
    assert.doesNotMatch(text, /lang="en"|\/ko\/|\/zh-hans\//u, page);
    for (const shot of read(`website/guide/${page}`).matchAll(/<Shot name="([^"]+)"/g)) {
      assert.ok(text.includes(`name="${shot[1]}"`), `${page}: ${shot[1]}`);
    }
  }
});
test('Japanese site includes release history and every shared interactive copy table', () => {
  for (const page of ['index.md', 'releases/index.md', 'releases/0.1.0.md'])
    assert.match(read(`website/ja/${page}`), /[ぁ-んァ-ヶ]/u);
  for (const component of ['words.ts', 'creation-copy.js'])
    assert.match(read(`website/.vitepress/theme/${component}`), /\bja: \{/);
  assert.match(read('website/.vitepress/config.mts'), /lang: 'ja-JP'/);
  assert.match(read('website/.vitepress/theme/index.ts'), /ko\|ja\|zh-hans/);
});

test('locale SEO lists reciprocal existing pages and leaves developer docs in English', async () => {
  const { alternateLinks } = await import('../website/.vitepress/locale-head.mjs');
  const site = 'https://example.test/playpets/';
  const pages = new Set(['guide/chat.md', 'ko/guide/chat.md', 'ja/guide/chat.md', 'zh-hans/guide/chat.md']);
  const expected = ['en', 'ko', 'ja', 'zh-Hans', 'x-default'];
  for (const page of pages) {
    const links = alternateLinks(page, site, path => pages.has(path));
    assert.deepEqual(
      links.map(([, attrs]) => attrs.hreflang),
      expected,
    );
    assert.ok(links.some(([, attrs]) => attrs.href === `${site}ja/guide/chat`));
    assert.deepEqual(
      links,
      alternateLinks('guide/chat.md', site, path => pages.has(path)),
    );
  }
  assert.deepEqual(
    alternateLinks('dev/architecture.md', site, () => true),
    [],
  );
  assert.deepEqual(
    alternateLinks('guide/chat.md', site, path => path === 'guide/chat.md').map(([, attrs]) => attrs.hreflang),
    ['en', 'x-default'],
  );
  assert.ok(alternateLinks('ja/index.md', site, () => true).some(([, attrs]) => attrs.href === `${site}ja/`));
});

test('each landing describes the app to search and answer engines, and only the landing does', async () => {
  const { appStructuredData } = await import('../website/.vitepress/locale-head.mjs');
  const site = 'https://example.test/playpets/';
  for (const [page, lang] of [
    ['index.md', 'en'],
    ['ko/index.md', 'ko'],
    ['ja/index.md', 'ja'],
    ['zh-hans/index.md', 'zh-Hans'],
  ]) {
    const [[tag, attrs, json]] = appStructuredData(page, site, {
      description: 'About',
      version: '1.2.0',
      alternateName: lang === 'en' ? undefined : `Name-${lang}`,
      genre: ['Desktop Companion', `Tag-${lang}`],
    });
    assert.equal(tag, 'script');
    assert.equal(attrs.type, 'application/ld+json');
    const data = JSON.parse(json);
    assert.equal(data['@type'], 'SoftwareApplication');
    assert.equal(data.inLanguage, lang);
    assert.equal(data.description, 'About');
    assert.equal(data.softwareVersion, '1.2.0');
    assert.equal(data.offers.price, '0');
    // The name as said in the page's language, and the kind of app in Steam's own tag words.
    assert.equal(data.alternateName, lang === 'en' ? undefined : `Name-${lang}`);
    assert.equal(data.applicationSubCategory, 'Desktop Companion');
    assert.deepEqual(data.genre.slice(0, 2), ['Desktop Companion', 'Idler']);
    assert.ok(data.genre.includes(`Tag-${lang}`), data.genre);
    assert.equal(data.genre.filter(tag => tag === 'Desktop Companion').length, 1, 'said once');
    assert.match(data.operatingSystem, /macOS.*Windows.*Linux/);
    assert.ok(data.url.startsWith(site));
    // A real screen of the app in the page's language, from the published captures.
    const dir = lang === 'zh-Hans' ? 'zh-hans' : lang;
    assert.ok(data.screenshot.startsWith(`${site}shots/`), data.screenshot);
    assert.ok(data.screenshot.endsWith(`/${dir}/yard-talk.webp`), data.screenshot);
    assert.ok(
      existsSync(new URL(`../website/public/${data.screenshot.slice(site.length)}`, import.meta.url)),
      data.screenshot,
    );
  }
  for (const page of ['guide/faq.md', 'ko/guide/chat.md', 'dev/index.md'])
    assert.deepEqual(appStructuredData(page, site, { description: 'x', version: '1' }), []);
  // A description is not code: a closing script tag in it cannot end the block early.
  const [[, , json]] = appStructuredData('index.md', site, { description: '</script><b>', version: '1' });
  assert.doesNotMatch(json, /<\/script/i);
  assert.equal(JSON.parse(json).description, '</script><b>');
});

test('each landing gives search engines its keywords, and only the landing does', async () => {
  const { landingKeywords } = await import('../website/.vitepress/locale-head.mjs');
  assert.deepEqual(landingKeywords('ja/index.md', ['a', 'b']), [['meta', { name: 'keywords', content: 'a, b' }]]);
  for (const page of ['guide/faq.md', 'ko/guide/chat.md']) assert.deepEqual(landingKeywords(page, ['a']), []);
});

test('a page without its own description is described by its first paragraph', async () => {
  const { leadDescription } = await import('../website/.vitepress/locale-head.mjs');
  // The FAQ's first answer, not its headings, with links and emphasis read as plain words.
  assert.equal(
    leadDescription(
      '# FAQ\n\n## What is PlayPets?\n\n- PlayPets is a **free**, [open-source](https://x.test) `app`.\n- More.\n',
    ),
    'PlayPets is a free, open-source app.',
  );
  // A release page: the frontmatter and the components before the prose are skipped.
  assert.equal(
    leadDescription(
      '---\nversion: 1.4.0\n---\n\n# 1.4.0\n\n<ReleaseMeta />\n\nGifts now come\nfrom friends.\n\n<Downloads />\n',
    ),
    'Gifts now come from friends.',
  );
  // A heading right above its text, and code (even with blank lines in it) are not the description.
  assert.equal(
    leadDescription('# Decision\n\n## Context\nVersion lived in three places.\n'),
    'Version lived in three places.',
  );
  assert.equal(
    leadDescription('# Map\n\n```mermaid\nflowchart\n\n  a --> b\n```\n\nThe app has three parts.\n'),
    'The app has three parts.',
  );
  // Items nested under the first one read as a list, not run together.
  assert.equal(
    leadDescription('# Scope\n\n- One install:\n  - the yard\n  - the backend\n- Elsewhere\n'),
    'One install: the yard, the backend',
  );
  // The landing is all component: it keeps the description its language sets.
  assert.equal(leadDescription('---\nlayout: page\n---\n\n<Landing />\n'), '');
  const long = leadDescription(`# Long\n\n${'word '.repeat(60)}`);
  // Cut at a word, never in the middle of one.
  assert.ok(long.length <= 160 && long.endsWith('word…'), long);
  const wide = leadDescription(`# 长\n\n${'伙伴们在院子里一起玩。'.repeat(30)}`);
  // A Chinese, Japanese or Korean character takes about two Latin letters' room in a result.
  assert.ok(wide.length <= 80 && wide.endsWith('…'), wide);
});

test('every FAQ is also read as questions and answers, and only the FAQ', async () => {
  const { faqStructuredData } = await import('../website/.vitepress/locale-head.mjs');
  for (const dir of ['', 'ko/', 'ja/', 'zh-hans/']) {
    const page = `${dir}guide/faq.md`;
    const markdown = read(`website/${page}`);
    const [[tag, attrs, json]] = faqStructuredData(page, markdown);
    assert.equal(tag, 'script');
    assert.equal(attrs.type, 'application/ld+json');
    const data = JSON.parse(json);
    assert.equal(data['@type'], 'FAQPage');
    // A heading's own id ({#at-work}) is for links, not part of the question.
    const questions = [...markdown.matchAll(/^## (.+)$/gm)].map(([, title]) => title.replace(/\s*\{#[\w-]+\}$/, ''));
    assert.ok(
      data.mainEntity.every(entry => !entry.name.includes('{#')),
      dir || 'en',
    );
    assert.deepEqual(
      data.mainEntity.map(entry => entry.name),
      questions,
      dir || 'en',
    );
    for (const entry of data.mainEntity) {
      assert.equal(entry['@type'], 'Question');
      assert.equal(entry.acceptedAnswer['@type'], 'Answer');
      assert.ok(entry.acceptedAnswer.text.length > 20, entry.name);
      assert.doesNotMatch(entry.acceptedAnswer.text, /\]\(|\*\*|^- /m, entry.name);
    }
  }
  for (const page of ['index.md', 'guide/chat.md', 'dev/index.md'])
    assert.deepEqual(faqStructuredData(page, '## Q\n\nA.'), []);
  const [[, , json]] = faqStructuredData('guide/faq.md', '## Why </script>?\n\n- Because <b>.\n');
  assert.doesNotMatch(json, /<\/script/i);
});

test('a release page is titled with its version and headline', async () => {
  const { releaseTitle } = await import('../website/.vitepress/locale-head.mjs');
  assert.equal(releaseTitle({ version: '1.4.0', headline: 'Gifts from friends' }), '1.4.0: Gifts from friends');
  assert.equal(releaseTitle({ version: '1.4.0' }), '1.4.0');
  assert.equal(releaseTitle({ title: 'Guide' }), undefined);
  // A headline too long for a search result leaves the title to the version and the words for
  // release notes in the page's language, taken from that language's landing copy (the same words
  // its "Version and release notes" link uses); the page and the release lists still show the headline.
  const long = {
    en: 'Flowers in patches, and things that answer a click',
    ko: '첫 공개 버전: 놀이터, 바탕화면 모드, AI 대화',
    ja: '初めての公開版：庭、デスクトップ、AI会話、連携',
    'zh-hans': '首个公开版本：乐园、桌面模式、AI 对话、编码代理联动',
  };
  const expected = { en: 'release notes', ko: '변경 사항', ja: 'リリースノート', 'zh-hans': '更新说明' };
  for (const [lang, headline] of Object.entries(long)) {
    const { copy } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.equal(copy.releaseNotes, expected[lang], lang);
    assert.ok(
      copy.releaseLabel.toLowerCase().includes(copy.releaseNotes),
      `${lang}: releaseLabel says ${copy.releaseNotes}`,
    );
    assert.equal(releaseTitle({ version: '0.1.0', headline }, copy.releaseNotes), `0.1.0 ${copy.releaseNotes}`, lang);
  }
  assert.equal(releaseTitle({ version: '1.10.1', headline: long.en }), '1.10.1 release notes');
  // The head's logic holds no language's words: they all come from the landing copies.
  assert.doesNotMatch(
    readFileSync(new URL('../website/.vitepress/locale-head.mjs', import.meta.url), 'utf8'),
    /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/u,
  );
});

// A search result shows about 60 letters of a title; a Chinese, Japanese or Korean character takes
// about two letters' room. Every release page's title fits, with the site's name after it.
test('every release page’s title fits a search result, in every language', async () => {
  const { releaseTitle } = await import('../website/.vitepress/locale-head.mjs');
  const room = text => [...text].reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 2 : 1), 0);
  for (const [dir, lang] of [
    ['', 'en'],
    ['ko/', 'ko'],
    ['ja/', 'ja'],
    ['zh-hans/', 'zh-hans'],
  ]) {
    const folder = `website/${dir}releases`;
    for (const name of readdirSync(new URL(`../${folder}`, import.meta.url)).filter(f => /^\d.*\.md$/.test(f))) {
      const front = read(`${folder}/${name}`).match(/^---\n([\s\S]*?)\n---/)[1];
      const field = key => front.match(new RegExp(`^${key}: "?(.*?)"?$`, 'm'))?.[1];
      const title = `${field('title') ?? releaseTitle({ version: field('version'), headline: field('headline') }, lang)} | PlayPets`;
      assert.ok(room(title) <= 60, `${dir}${name}: ${title} (${room(title)})`);
    }
  }
});

// The front matter's own description is what a search result shows: each fits whole, in every language.
test('every guide page’s own description fits a search result, in every language', () => {
  const room = text => [...text].reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 2 : 1), 0);
  for (const dir of ['', 'ko/', 'ja/', 'zh-hans/'])
    for (const name of readdirSync(new URL(`../website/${dir}guide`, import.meta.url)).filter(f => f.endsWith('.md'))) {
      const description = read(`website/${dir}guide/${name}`).match(/^description: "?(.*?)"?$/m)?.[1];
      if (description) assert.ok(room(description) <= 160, `${dir}guide/${name} (${room(description)})`);
    }
});

test('crawlers find the sitemap, and answer engines get a summary made from the site’s own pages', () => {
  const site = JSON.parse(read('package.json')).homepage;
  assert.match(read('website/public/robots.txt'), new RegExp(`^Sitemap: ${site}sitemap\\.xml$`, 'm'));
  // Built at the end of the site build from the FAQ and the guide, so it never drifts from them.
  assert.ok(!existsSync(new URL('../website/public/llms.txt', import.meta.url)), 'no hand-written llms.txt');
  assert.match(read('website/.vitepress/config.mts'), /writeFileSync\(\s*`\$\{outDir\}\/llms\.txt`,\s*llmsText\(/);
  assert.match(
    read('website/.vitepress/config.mts'),
    /rel: 'alternate', type: 'text\/plain', title: 'llms\.txt', href: `\$\{site\}llms\.txt`/,
  );
  const names = ['ko', 'ja'].map(
    lang => read(`website/.vitepress/theme/landing-${lang}.ts`).match(/nativeName: '(.+?)'/)[1],
  );
  const llms = llmsText(new URL('../website/', import.meta.url), site, names);
  assert.match(llms, /^# PlayPets\n\n> PlayPets is a free, open-source desktop pet app/);
  for (const fact of [
    'Codex pet',
    'Claude Code',
    'Gemini CLI',
    'Cursor',
    'MIT',
    'not affiliated with OpenAI',
    ...names,
  ])
    assert.ok(llms.includes(fact), fact);
  for (const [, question] of read('website/guide/faq.md').matchAll(/^## (.+?)(?: \{#.*\})?$/gm))
    assert.ok(llms.includes(`### ${question}`), question);
  for (const page of readdirSync(new URL('../website/guide', import.meta.url)).filter(
    f => f.endsWith('.md') && f !== 'index.md',
  ))
    assert.ok(llms.includes(`](${site}guide/${page.replace(/\.md$/, '')})`), page);
  for (const lang of ['ko/', 'ja/', 'zh-hans/']) assert.ok(llms.includes(`${site}${lang}`), lang);
  assert.doesNotMatch(llms, /\]\(\.\/|<Since|\{#|\*\*/, 'links are whole addresses and the text is plain');
});

// Answer engines quote the first sentence under a question, so the questions people ask before
// downloading each open with a plain answer, in every language.
test('every FAQ answers whether an AI key is needed and which computers it runs on', () => {
  for (const [dir, key, systems] of [
    ['', /^## Do I need an AI account or API key\?\n\n- No\./m, /^## Which computers does it run on\?\n\n- macOS/m],
    ['ko/', /^## AI 계정이나 API 키가 필요한가요\?\n\n- 아니요\./m, /^## 어떤 컴퓨터에서 쓸 수 있나요\?\n\n- macOS/m],
    ['ja/', /^## AIのアカウントやAPIキーは必要ですか？\n\n- いいえ。/m, /^## どのパソコンで使えますか？\n\n- macOS/m],
    ['zh-hans/', /^## 需要 AI 账号或 API 密钥吗？\n\n- 不需要。/m, /^## 能在哪些电脑上用？\n\n- macOS/m],
  ]) {
    const faq = read(`website/${dir}guide/faq.md`);
    assert.match(faq, key, dir || 'en');
    assert.match(faq, systems, dir || 'en');
  }
});

test('Bing reads each page’s language from a content-language tag as well as html lang', () => {
  assert.match(read('website/.vitepress/config.mts'), /\['meta', \{ 'http-equiv': 'content-language', content: /);
});

test('every FAQ opens with what PlayPets is and how it relates to Codex pets', () => {
  for (const [dir, what, codex] of [
    ['', 'What is PlayPets?', 'Does it work with Codex pets?'],
    ['ko/', 'PlayPets는 어떤 앱인가요?', 'Codex 펫도 쓸 수 있나요?'],
    ['ja/', 'PlayPetsはどんなアプリですか？', 'Codexのペットも使えますか？'],
    ['zh-hans/', 'PlayPets 是什么？', '能用 Codex 宠物吗？'],
  ]) {
    const headings = [...read(`website/${dir}guide/faq.md`).matchAll(/^## (.+)$/gm)].map(([, title]) => title);
    assert.deepEqual(headings.slice(0, 2), [what, codex], dir || 'en');
  }
});

// A search result can show the site's own name over the address: the landing says it once, in a
// WebSite block, with the name as said in its language.
test('each landing names the site for search results, and only the landing does', async () => {
  const { siteStructuredData } = await import('../website/.vitepress/locale-head.mjs');
  const site = 'https://example.test/playpets/';
  const [[tag, attrs, json]] = siteStructuredData('ko/index.md', site, '플레이펫츠');
  assert.equal(tag, 'script');
  assert.equal(attrs.type, 'application/ld+json');
  assert.deepEqual(JSON.parse(json), {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'PlayPets',
    alternateName: '플레이펫츠',
    url: site,
    inLanguage: 'ko',
  });
  // The site's name belongs to its home address, in every language.
  assert.equal(JSON.parse(siteStructuredData('zh-hans/index.md', site, '')[0][2]).url, site);
  assert.equal(JSON.parse(siteStructuredData('index.md', site, '')[0][2]).alternateName, undefined);
  for (const page of ['guide/index.md', 'ko/guide/faq.md', '404.md'])
    assert.deepEqual(siteStructuredData(page, site, ''), []);
});

// The not-found page is served for any wrong address: it is never indexed or named as canonical.
test('the not-found page asks not to be indexed and names no canonical or other languages', () => {
  const config = readFileSync(new URL('../website/.vitepress/config.mts', import.meta.url), 'utf8');
  assert.match(
    config,
    /if \(pageData\.relativePath === '404\.md'\) return \[\['meta', \{ name: 'robots', content: 'noindex' \}\]\];/,
  );
});
