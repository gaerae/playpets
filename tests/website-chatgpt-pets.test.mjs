import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { sitemapSources } from '../scripts/site-lib.mjs';
import { llmsText } from '../website/.vitepress/llms.mjs';
import { faqStructuredData, howToStructuredData } from '../website/.vitepress/locale-head.mjs';

const read = file => readFileSync(file, 'utf8');
const LANGS = ['en', 'ko', 'ja', 'zh-hans'];
const page = lang => `website/${lang === 'en' ? '' : `${lang}/`}chatgpt-pets.md`;
const room = text => [...text].reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 2 : 1), 0);
const front = (markdown, key) => markdown.match(new RegExp(`^${key}: (.+)$`, 'm'))?.[1];
const section = (markdown, id) => {
  const start = markdown.search(new RegExp(`^## .*\\{#${id}\\}$`, 'm'));
  assert.ok(start >= 0, `section #${id}`);
  const rest = markdown.slice(start + 3);
  const end = rest.search(/^## /m);
  return end < 0 ? rest : rest.slice(0, end);
};
// The words people type for this, in each language: they are said where a person would say them.
const SEARCHED = {
  en: [/ChatGPT pet/, /GPT pet/, /Codex pet/],
  ko: [/챗GPT 펫/, /GPT 펫/, /Codex 펫/],
  ja: [/ChatGPT(の)?ペット/, /Codex(の)?ペット/],
  'zh-hans': [/ChatGPT 宠物/, /Codex 宠物/],
};

// People with a pet from the ChatGPT app or Codex search for it by those names: one page in each
// language answers them, and every fact on it is one the app's code keeps.
test('a page for people with a ChatGPT or Codex pet, in every language, true to the app', async () => {
  const load = read('src-tauri/src/app/load.rs');
  assert.match(load, /env::var\("CODEX_HOME"\)/);
  assert.match(load, /home_dir\(\)\.map\(\|h\| h\.join\("\.codex"\)\)/);
  assert.match(load, /\.join\("pets"\)/);
  assert.match(read('src-tauri/src/pets/model.rs'), /pub const LIMIT: usize = 12;/);
  for (const lang of LANGS) {
    assert.ok(existsSync(page(lang)), lang);
    const markdown = read(page(lang));
    const title = front(markdown, 'title');
    const description = front(markdown, 'description');
    assert.ok(room(`${title} | PlayPets`) <= 60, `${lang}: title (${room(`${title} | PlayPets`)})`);
    assert.ok(room(description) <= 160 && room(description) >= 110, `${lang}: description (${room(description)})`);
    for (const text of [title, description]) assert.match(text, /ChatGPT/, lang);
    assert.equal(markdown.match(/^# /gm).length, 1, `${lang}: one h1`);
    // The first paragraph says what it is, before any heading.
    const lead = markdown
      .split(/^# .*$/m)[1]
      .trim()
      .split(/\n\s*\n/)[0];
    assert.match(lead, /PlayPets/, lang);
    for (const word of SEARCHED[lang]) assert.match(markdown, word, `${lang}: ${word}`);
    for (const id of ['what', 'folders', 'steps', 'compare', 'questions']) section(markdown, id);
    const folders = section(markdown, 'folders');
    for (const path of ['`~/.codex/pets`', '`%USERPROFILE%\\.codex\\pets`', '`CODEX_HOME`', '`pet.json`'])
      assert.ok(folders.includes(path), `${lang}: ${path}`);
    assert.match(section(markdown, 'compare'), /12/, `${lang}: up to 12`);
    // The folder is read when the app starts, so the steps say to reopen it.
    assert.ok(section(markdown, 'steps').match(/^\d+\. /gm).length >= 4, `${lang}: steps`);
    // Not OpenAI's: the landing's own notice, word for word.
    const { copy } = await import(`../website/.vitepress/theme/landing-${lang}.ts`);
    assert.ok(markdown.includes(copy.diffNote), `${lang}: trademark notice`);
    for (const link of ['./guide/import.md', './guide/install.md', './index.md#codex-pets', './guide/creator-kit.md'])
      assert.ok(markdown.includes(`](${link}`), `${lang}: links ${link}`);
  }
});

// The steps and the questions are also written for search and answer engines, from the page itself.
test('the ChatGPT pets page gives its steps as a HowTo and its questions as an FAQ', () => {
  const head = read('website/.vitepress/config.mts');
  assert.match(head, /\.\.\.howToStructuredData\(pageData\.relativePath, source\(pageData\.relativePath\)\)/);
  for (const lang of LANGS) {
    const relative = page(lang).replace(/^website\//, '');
    const markdown = read(page(lang));
    const [[, , howToJson]] = howToStructuredData(relative, markdown);
    const howTo = JSON.parse(howToJson);
    assert.equal(howTo['@type'], 'HowTo');
    assert.equal(howTo.inLanguage, lang === 'zh-hans' ? 'zh-Hans' : lang);
    const steps = section(markdown, 'steps').match(/^\d+\. .+$/gm);
    assert.equal(howTo.step.length, steps.length, lang);
    for (const step of howTo.step) {
      assert.equal(step['@type'], 'HowToStep');
      assert.ok(step.text.length > 10 && !/\]\(|\*\*/.test(step.text), `${lang}: plain step`);
    }
    const [[, , faqJson]] = faqStructuredData(relative, markdown);
    const faq = JSON.parse(faqJson);
    const questions = section(markdown, 'questions').match(/^### .+$/gm);
    assert.ok(questions.length >= 3, lang);
    assert.deepEqual(
      faq.mainEntity.map(q => q.name),
      questions.map(q => q.slice(4).trim()),
    );
    for (const q of faq.mainEntity) assert.ok(q.acceptedAnswer.text.length > 20, `${lang}: ${q.name}`);
  }
  // Other pages carry neither.
  assert.deepEqual(howToStructuredData('guide/import.md', read('website/guide/import.md')), []);
  assert.deepEqual(faqStructuredData('guide/import.md', read('website/guide/import.md')), []);
});

// No page is an island: the landing's friends chapter, the FAQ, the import guide, the sitemap and
// llms.txt all lead to it.
test('the landing, the FAQ, the import guide, the sitemap and llms.txt lead to the ChatGPT pets page', () => {
  const landing = read('website/.vitepress/theme/Landing.vue');
  const friends = landing.slice(landing.indexOf('id="friends"'), landing.indexOf('id="start"'));
  assert.match(friends, /class="codex-note">\{\{ t\.diffNote \}\} <a :href="path\('\/chatgpt-pets'\)">/);
  for (const lang of LANGS) {
    const prefix = lang === 'en' ? '' : `${lang}/`;
    assert.match(read(`website/${prefix}guide/faq.md`), /\]\(\.\.\/chatgpt-pets\.md\)/, `${lang}: FAQ`);
    assert.match(read(`website/${prefix}guide/import.md`), /\]\(\.\.\/chatgpt-pets\.md\)/, `${lang}: import guide`);
  }
  assert.deepEqual(sitemapSources('chatgpt-pets'), ['website/chatgpt-pets.md']);
  assert.deepEqual(sitemapSources('ja/chatgpt-pets'), ['website/ja/chatgpt-pets.md']);
  const site = 'https://example.org/';
  const llms = llmsText(new URL('../website/', import.meta.url), site, ['플레이펫츠', 'プレイペッツ']);
  const title = front(read('website/chatgpt-pets.md'), 'title');
  assert.ok(llms.includes(`- [${title}](${site}chatgpt-pets): `), 'llms.txt lists the page');
});
