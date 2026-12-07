// The album's numbers that people read in prose (the README, the guide in every language, what a
// friend knows about the app) are the catalogue's, so adding a kind fails here until the words
// say so too. The landing and the site's album count from the catalogue themselves.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { albumEntries, catalog } from './support/content.mjs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const gifts = catalog.gifts.length;
// Ordinary gifts come on ordinary days: not an event's, and not the snowman, which is built.
const ordinary = catalog.gifts.filter(gift => !gift.event && !gift.built).length;
const keepsakes = catalog.treasures.length;

// Each file and the numbers it writes: a pattern whose first group is the number, and what it is.
const COPY = {
  'README.md': [[/an? (\d+)-entry album/g, albumEntries]],
  'src-tauri/src/chat/guide.rs': [[/\), (\d+) entries\./g, albumEntries]],
  'website/guide/play.md': [
    [/album has (\d+) entries/g, albumEntries],
    [/album has (\d+) gifts/g, gifts],
    [/one of the (\d+)/g, gifts],
    [/one of (\d+) keepsakes/g, keepsakes],
    [/The (\d+) ordinary gifts/g, ordinary],
  ],
  'website/ko/guide/play.md': [
    [/합쳐 (\d+)종/g, albumEntries],
    [/선물은 모두 (\d+)종/g, gifts],
    [/도 (\d+)종 가운데/g, gifts],
    [/작은 발견 (\d+)종/g, keepsakes],
    [/일반 선물 (\d+)종/g, ordinary],
  ],
  'website/ja/guide/play.md': [
    [/合わせて(\d+)種類/g, albumEntries],
    [/全(\d+)種類は/g, albumEntries],
    [/プレゼントは全部で(\d+)種類/g, gifts],
    [/この(\d+)種類の/g, gifts],
    [/(\d+)種類の小さな発見/g, keepsakes],
    [/通常のプレゼント(\d+)種類/g, ordinary],
  ],
  'website/zh-hans/guide/play.md': [
    [/一共有 (\d+) 种/g, albumEntries],
    [/共 (\d+) 种礼物/g, gifts],
    [/这 (\d+) 种/g, gifts],
    [/(\d+) 种小小发现/g, keepsakes],
    [/(\d+) 种普通礼物/g, ordinary],
  ],
};

test("the album's numbers in the README, the guide and a friend's facts are the catalogue's", () => {
  for (const [file, rows] of Object.entries(COPY)) {
    const text = read(file);
    for (const [pattern, count] of rows) {
      const found = [...text.matchAll(pattern)].map(([, n]) => Number(n));
      assert.ok(found.length, `${file}: ${pattern} is not there`);
      for (const n of found) assert.equal(n, count, `${file}: ${pattern}`);
    }
  }
});

// The album button's title counts the books rather than naming a few of them, so it stays true
// as books are added.
test("the album button's title counts every book in every language", async () => {
  const { NAME_KEYS } = await import('../src/yard/catalog.js');
  const books = Object.keys(NAME_KEYS).length;
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { strings } = await import(`../src/core/strings/${lang}.js`);
    assert.match(strings['catch.album_title'], new RegExp(`(^|\\D)${books}(\\D|$)`), lang);
  }
});

// The gift box above the Gifts book is gone (1.10.0): a gift waiting for room waits on its own
// card. What a person reads says so; the stack of gift boxes is a decoration, and the release
// pages of earlier versions keep what those versions did.
const GIFT_BOX = /gift box(?!es)|\uC120\uBB3C \uC0C1\uC790(?! \uB354\uBBF8)|プレゼント箱|礼物盒(?!堆)/;
const guides = ['', 'ko/', 'ja/', 'zh-hans/'].flatMap(lang =>
  readdirSync(new URL(`../website/${lang}guide/`, import.meta.url))
    .filter(name => name.endsWith('.md'))
    .map(name => `website/${lang}guide/${name}`),
);
const READ = [
  'README.md',
  'website/.vitepress/theme/DiscoveryGuide.vue',
  'src-tauri/src/chat/guide.rs',
  ...guides,
  ...['en', 'ko', 'ja', 'zh-hans'].map(lang => `src/core/strings/${lang}.js`),
];

test('nothing a person reads sends a waiting gift to a gift box', () => {
  assert.ok(guides.length >= 40, 'every guide page in every language');
  for (const file of READ) {
    const line = read(file)
      .split('\n')
      .find(l => GIFT_BOX.test(l));
    assert.equal(line, undefined, `${file} still has the gift box`);
  }
});

// Japanese runs its words together and the album keeps a phrase whole (dialog.css keep-all), so a
// long name with nowhere to break broke between any two letters on a narrow card
// ("ウエディングシュー/ズ"). A name of ten letters or more marks where it may break (U+200B), and
// never before a long-vowel mark or a small kana, which may not start a line.
test('a long Japanese name in the album says where it may break', async () => {
  const { strings: ja } = await import('../src/core/strings/ja.js');
  const { NAME_KEYS } = await import('../src/yard/catalog.js');
  const unbroken = [];
  for (const [list, prefix] of Object.entries(NAME_KEYS))
    for (const kind of catalog[list]) {
      const name = ja[prefix + kind.id];
      if (typeof name !== 'string') continue;
      assert.doesNotMatch(name, /\u200b[ーァィゥェォッャュョヮぁぃぅぇぉっゃゅょ]/, name);
      if ([...name.replaceAll('\u200b', '')].length >= 10 && !name.includes('\u200b')) unbroken.push(name);
    }
  assert.deepEqual(unbroken, []);
});

// Two cards in one book under one name read as the same find twice ("Pale chub" for the minnow and
// for the rainy season's pale chub in breeding colours).
test('no two kinds in a book share a name, in any language', async () => {
  const { NAME_KEYS } = await import('../src/yard/catalog.js');
  const same = [];
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const { strings } = await import(`../src/core/strings/${lang}.js`);
    for (const [list, prefix] of Object.entries(NAME_KEYS)) {
      const seen = new Map();
      for (const kind of catalog[list]) {
        const name = strings[prefix + kind.id];
        if (typeof name !== 'string') continue;
        if (seen.has(name)) same.push(`${lang} ${list}: ${seen.get(name)} and ${kind.id} are both ${name}`);
        seen.set(name, kind.id);
      }
    }
  }
  assert.deepEqual(same, []);
});
