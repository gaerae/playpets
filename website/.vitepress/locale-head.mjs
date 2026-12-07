import { CAPTURE_VERSION, localePath, SITE_LANGS, STEAM_TAGS } from '../../scripts/site-content.mjs';

export function alternateLinks(relativePath, site, exists) {
  const page = relativePath.replace(/^(ko|ja|zh-hans)\//, '');
  // Developer documentation has no translated counterpart.
  if (page.startsWith('dev/')) return [];
  const address = path => site + path.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
  const links = SITE_LANGS.map(lang => [lang, localePath(lang, page).slice(1)]).filter(([, path]) => exists(path));
  return [
    ...links.map(([lang, path]) => [
      'link',
      { rel: 'alternate', hreflang: lang === 'zh-hans' ? 'zh-Hans' : lang, href: address(path) },
    ]),
    ...(links.some(([lang]) => lang === 'en')
      ? [['link', { rel: 'alternate', hreflang: 'x-default', href: address(page) }]]
      : []),
  ];
}

// What a search or answer engine reads about the app, on each language's landing only: its name as
// said in that language (`alternateName`) and the kind of app in Steam's tag words, English first,
// then Steam's own names for them in that language (`genre`). "<" is
// written as \u003c so a description can never close the script tag early.
export function appStructuredData(
  relativePath,
  site,
  { description, version, alternateName, genre = [], keywords = [] },
) {
  const lang = relativePath.match(/^(?:(ko|ja|zh-hans)\/)?index\.md$/);
  if (!lang) return [];
  const data = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'PlayPets',
    ...(alternateName && { alternateName }),
    applicationCategory: 'DesktopEnhancementApplication',
    applicationSubCategory: STEAM_TAGS[0],
    genre: [...new Set([...STEAM_TAGS, ...genre])],
    ...(keywords.length && { keywords: keywords.join(', ') }),
    operatingSystem: 'macOS, Windows, Linux',
    inLanguage: lang[1] === 'zh-hans' ? 'zh-Hans' : (lang[1] ?? 'en'),
    url: site + (lang[1] ? `${lang[1]}/` : ''),
    description,
    softwareVersion: version,
    license: 'https://opensource.org/licenses/MIT',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    downloadUrl: 'https://github.com/gaerae/playpets/releases/latest',
    author: { '@type': 'Person', name: 'gaerae', url: 'https://github.com/gaerae' },
    sameAs: ['https://github.com/gaerae/playpets'],
    image: `${site}og${lang[1] ? `-${lang[1]}` : ''}.png`,
    screenshot: `${site}shots/${CAPTURE_VERSION}/${lang[1] ?? 'en'}/yard-talk.webp`,
  };
  return [jsonLd(data)];
}

// The site's own name for a search result, on each language's landing only: PlayPets, as said in
// that language too. Every language names the same home address.
export function siteStructuredData(relativePath, site, alternateName) {
  const lang = relativePath.match(/^(?:(ko|ja|zh-hans)\/)?index\.md$/);
  if (!lang) return [];
  return [
    jsonLd({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'PlayPets',
      ...(alternateName && { alternateName }),
      url: site,
      inLanguage: lang[1] === 'zh-hans' ? 'zh-Hans' : (lang[1] ?? 'en'),
    }),
  ];
}

// The landing's search words, in its language (landing-*.ts keywords); no other page has them.
export const landingKeywords = (relativePath, keywords) =>
  /^(?:(ko|ja|zh-hans)\/)?index\.md$/.test(relativePath)
    ? [['meta', { name: 'keywords', content: keywords.join(', ') }]]
    : [];

const jsonLd = data => ['script', { type: 'application/ld+json' }, JSON.stringify(data).replaceAll('<', '\\u003c')];

// Markdown read as the words a person sees: links keep their text, emphasis and code marks go.
export const plainText = markdown =>
  markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '')
    .replace(/(\*\*|__|\*|`)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// Search results show about 160 letters; a Chinese, Japanese or Korean character takes about two
// letters' room. A longer description is cut at a word (anywhere in CJK).
const DESCRIPTION_ROOM = 160;
const room = char => (char.codePointAt(0) >= 0x2e80 ? 2 : 1);
const textRoom = text => [...text].reduce((n, char) => n + room(char), 0);
function clamp(text) {
  const chars = [...text];
  if (textRoom(text) <= DESCRIPTION_ROOM) return text;
  let used = 1;
  const kept = chars.findIndex(char => (used += room(char)) > DESCRIPTION_ROOM);
  const cut = chars.slice(0, kept).join('');
  const space = cut.lastIndexOf(' ');
  return `${(space > cut.length / 2 ? cut.slice(0, space) : cut).replace(/[\s,.:;、，。]+$/, '')}…`;
}

// A page with no description of its own (the guide's front page, the FAQ, release notes, developer
// docs) is described by its first paragraph, or the first item of a list that comes first, so no
// two pages share the landing's sentence. A page that is all components gives "".
export function leadDescription(markdown) {
  const body = markdown
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, '')
    .replace(/^#.*$/gm, '');
  for (const block of body.split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text || /^(<|:::|\||>|!\[)/.test(text)) continue;
    if (!/^(?:[-*]|\d+\.)\s/.test(text)) return clamp(plainText(text));
    const [item] = text.split(/\n(?=(?:[-*]|\d+\.)\s)/);
    const [lead, ...nested] = item.split(/\n(?=\s+(?:[-*]|\d+\.)\s)/);
    return clamp(plainText([lead, nested.map(plainText).join(', ')].filter(Boolean).join(' ')));
  }
  return '';
}

// Each language's FAQ as questions and answers for search and answer engines: every "## " heading
// is a question, the text under it until the next heading its answer. The ChatGPT pets page keeps
// its questions as "### " headings in its "{#questions}" section.
const FAQ_PAGE = /^(?:(ko|ja|zh-hans)\/)?guide\/faq\.md$/;
const PETS_PAGE = /^(?:(ko|ja|zh-hans)\/)?chatgpt-pets\.md$/;
const inLanguage = lang => (lang === 'zh-hans' ? 'zh-Hans' : (lang ?? 'en'));
const headingText = heading => heading.replace(/\s*\{#[\w-]+\}\s*$/, '').trim();
// The text under a "## … {#id}" heading, up to the next "## ".
const sectionOf = (markdown, id) => {
  const start = markdown.search(new RegExp(`^## .*\\{#${id}\\}\\s*$`, 'm'));
  if (start < 0) return '';
  const rest = markdown.slice(markdown.indexOf('\n', start) + 1);
  const end = rest.search(/^## /m);
  return end < 0 ? rest : rest.slice(0, end);
};
export function faqStructuredData(relativePath, markdown) {
  const lang = relativePath.match(FAQ_PAGE) ?? relativePath.match(PETS_PAGE);
  if (!lang) return [];
  const [text, marker] = FAQ_PAGE.test(relativePath)
    ? [markdown, /^## /m]
    : [sectionOf(markdown, 'questions'), /^### /m];
  const mainEntity = text
    .split(marker)
    .slice(1)
    .map(section => {
      const [name, ...answer] = section.split('\n');
      return {
        '@type': 'Question',
        name: headingText(name),
        acceptedAnswer: { '@type': 'Answer', text: plainText(answer.join('\n').replace(/^#.*$/gm, '')) },
      };
    });
  return [
    jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: inLanguage(lang[1]), mainEntity }),
  ];
}

// The ChatGPT pets page's numbered steps ("{#steps}"), each as a person reads it.
export function howToStructuredData(relativePath, markdown) {
  const lang = relativePath.match(PETS_PAGE);
  if (!lang) return [];
  const steps = sectionOf(markdown, 'steps');
  const name = headingText(markdown.match(/^## (.*\{#steps\})\s*$/m)?.[1] ?? '');
  const step = steps
    .split(/\n(?=\d+\. )/)
    .map(item => item.trim())
    .filter(item => /^\d+\. /.test(item))
    .map(item => ({ '@type': 'HowToStep', text: plainText(item.split(/\n\s*\n/)[0]) }));
  return [jsonLd({ '@context': 'https://schema.org', '@type': 'HowTo', name, inLanguage: inLanguage(lang[1]), step })];
}

// A release page's title: "1.4.0: Gifts from friends" says more in a result than the bare version.
// A headline too long for a result's 60 letters, with " | PlayPets" after it, leaves the title to
// the version and the words for release notes; the page and the release lists still show it.
const TITLE_ROOM = 60;
const RELEASE_NOTES = { en: 'release notes', ko: '변경 사항', ja: 'リリースノート', 'zh-hans': '更新说明' };
export function releaseTitle(frontmatter, lang = 'en') {
  if (!frontmatter.version) return undefined;
  const version = String(frontmatter.version);
  if (!frontmatter.headline) return version;
  const full = `${version}: ${frontmatter.headline}`;
  return textRoom(`${full} | PlayPets`) <= TITLE_ROOM ? full : `${version} ${RELEASE_NOTES[lang]}`;
}
