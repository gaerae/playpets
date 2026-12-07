// The README and the play guide in every language say how many entries the album has. The number
// grows with each book's new kinds, so it is read from the catalogue here.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import './support/content.mjs';

const { ALBUM_BOOKS, LISTS } = await import('../src/yard/catalog.js');
const total = ALBUM_BOOKS.reduce((sum, book) => sum + LISTS[book].length, 0);

const PAGES = {
  'README.md': /(\d+)-entry album/,
  'website/guide/play.md': /The album has (\d+) entries/,
  'website/ko/guide/play.md': /합쳐 (\d+)종이 있어요/,
  'website/ja/guide/play.md': /合わせて(\d+)種類あります/,
  'website/zh-hans/guide/play.md': /图鉴一共有 (\d+) 种/,
};

test('every page that counts the album gives its real size', async () => {
  assert.ok(total > 0);
  for (const [page, says] of Object.entries(PAGES)) {
    const found = (await readFile(page, 'utf8')).match(says);
    assert.ok(found, `${page} no longer says how many entries the album has as this test reads it`);
    assert.equal(Number(found[1]), total, page);
  }
});
