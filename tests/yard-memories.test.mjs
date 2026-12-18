// A friend remembers what the sky did on an earlier day the yard was seen, and says so once on a
// later day, without an AI (src/yard/memories.js, remarks.js). It says "last time", never
// "yesterday", so it is right however many days went by, and each memory is said once.
import assert from 'node:assert/strict';
import test from 'node:test';

const { createMemories, MEMORABLE } = await import('../src/yard/memories.js');
const { list } = await import('../src/core/i18n.js');

const day = (d, h = 12) => new Date(2026, 6, d, h).getTime();
function store() {
  const kept = new Map();
  return { kept, get: key => kept.get(key) ?? null, set: (key, value) => kept.set(key, value) };
}

test('nothing is remembered on the day it happens', () => {
  const m = createMemories(store());
  m.saw('rainbow', day(1));
  assert.equal(m.toSay(day(1, 18)), null);
});

test('a later day brings up the most special thing seen last time, once', () => {
  const s = store(),
    m = createMemories(s);
  m.saw('rain', day(1));
  m.saw('rainbow', day(1, 13));
  m.saw('rain', day(1, 14));
  assert.equal(m.toSay(day(4)), 'rainbow', 'three days later it is still "last time"');
  m.said(day(4));
  assert.equal(m.toSay(day(4, 15)), null, 'once');
  assert.equal(m.toSay(day(5)), null, 'and not again the next day');
  assert.equal(createMemories(s).toSay(day(4, 16)), null, 'kept across a restart');
});

test('a day that saw nothing keeps the last memory; a day that saw something replaces it', () => {
  const m = createMemories(store());
  m.saw('snow', day(1));
  assert.equal(m.toSay(day(3)), 'snow');
  m.saw('meteors', day(3, 22));
  assert.equal(m.toSay(day(3, 23)), 'snow', 'today still talks of the snow');
  assert.equal(m.toSay(day(4)), 'meteors');
});

test('a day begins at five, as the yard day does: last night is still today before then', () => {
  const m = createMemories(store());
  m.saw('meteors', day(1, 23));
  assert.equal(m.toSay(new Date(2026, 6, 2, 4).getTime()), null);
  assert.equal(m.toSay(new Date(2026, 6, 2, 6).getTime()), 'meteors');
});

test('only the sky things friends can remember are kept', () => {
  const m = createMemories(store());
  m.saw('clear', day(1));
  m.saw('fog-of-unknown', day(1));
  assert.equal(m.toSay(day(2)), null);
});

test('with no storage of its own, the yard still remembers while it runs', () => {
  const m = createMemories(null);
  m.saw('mist', day(1, 7));
  assert.equal(m.toSay(day(2)), 'mist');
});

test('every memorable thing has casual lines in every language', async () => {
  const strings = Object.fromEntries(
    await Promise.all(
      ['ko', 'en', 'ja', 'zh-hans'].map(async lang => [lang, (await import(`../src/core/strings/${lang}.js`)).strings]),
    ),
  );
  for (const thing of MEMORABLE)
    for (const [lang, table] of Object.entries(strings)) {
      const lines = table[`memory.${thing}`];
      assert.ok(Array.isArray(lines) && lines.length >= 2, `${lang} memory.${thing}`);
      if (lang === 'ko')
        for (const line of lines)
          assert.ok(!/\uC694[.?!]?$/.test(line), `${line}: a friend speaks casually, not politely`);
      if (lang !== 'ko') for (const line of lines) assert.ok(!/[\uAC00-\uD7A3]/.test(line), `${lang}: ${line}`);
    }
  assert.ok(list('memory.rainbow').length >= 2);
});

// Rainbows come often after rain: the same memory twice in a week would sound like a habit.
test('the same memory is not brought up again within a week; another one seen with it may be', () => {
  const m = createMemories(store());
  m.saw('rainbow', day(1));
  assert.equal(m.toSay(day(2)), 'rainbow');
  m.said(day(2));
  m.saw('rainbow', day(2, 14));
  m.saw('rain', day(2, 13));
  assert.equal(m.toSay(day(3)), 'rain', 'the rainbow was just told');
  m.said(day(3));
  m.saw('rainbow', day(8, 14));
  assert.equal(m.toSay(day(9)), 'rainbow', 'a week on, it may be told again');
});

// Storage another build or a hand edit left in another shape is forgotten, not thrown over: the
// minutely repaint that tells what was seen must go on.
test('memories kept in an unknown shape start afresh', async () => {
  const { yardDay } = await import('../src/yard/days.js'),
    today = yardDay(day(1));
  for (const kept of [
    `{"day":${today},"seen":5,"last":5}`,
    `{"day":${today - 1},"seen":{"a":1},"last":5,"told":[3]}`,
    '{"day":1,"seen":"rain","last":5}',
    '[1,2]',
    '{"seen":[1,{}],"told":"x"}',
    'nonsense',
  ]) {
    const s = store();
    s.set('yard-memories', kept);
    const m = createMemories(s);
    assert.doesNotThrow(() => m.saw('rain', day(1)), kept);
    assert.doesNotThrow(() => m.toSay(day(2)), kept);
    assert.equal(m.toSay(day(2)), 'rain', kept);
  }
});
