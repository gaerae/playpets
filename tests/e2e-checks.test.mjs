import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { EXPECTED, NOTES } from './e2e/expected.mjs';

// The e2e takes minutes and runs on a desktop; these checks read its two halves as text, so a check
// line nobody reads or an expectation for a line that never comes shows at once (tests/README.md).
const scenario = await readFile(new URL('./e2e/scenario.js', import.meta.url), 'utf8');
const keys = (re, text) => new Set([...text.matchAll(re)].map(m => m[1]));
// L('key=…') writes a check line, and must('key', …) a bridge call's line, in any of the three quotes.
const linesIn = text => keys(/\bL\(\s*['"`]([A-Za-z][\w-]*)(?:=|['"`])/g, text);
const callsIn = text => keys(/\bmust\(\s*['"`]([A-Za-z][\w-]*)['"`]/g, text);
const logged = linesIn(scenario);
const called = callsIn(scenario);
const expected = new Set(EXPECTED.map(([re]) => re.source.match(/^\^([A-Za-z][\w-]*)(?:=|\$)/)?.[1]));

// A check line in double quotes or a template escaped both tests below when only ' was read.
test('a check line or a bridge call is read in any quote', () => {
  const sample = 'L(\'a=\' + x); L("b=" + y); L(`c=` + z); L(\'d\'); must("e", r); must(`f`, r);';
  assert.deepEqual([...linesIn(sample)], ['a', 'b', 'c', 'd']);
  assert.deepEqual([...callsIn(sample)], ['e', 'f']);
});

test('every expectation names the line it reads', () => {
  assert.equal(expected.has(undefined), false, 'a pattern that does not start with ^key= or ^KEY$');
  assert.equal(expected.size, EXPECTED.length, 'two expectations for one line');
});

test('every check line the scenario writes is expected, or is a note', () => {
  const unread = [...logged].filter(key => !expected.has(key) && !NOTES.includes(key));
  assert.deepEqual(unread, []);
});

test('every expectation and note waits for a line the scenario writes', () => {
  const never = [...expected, ...NOTES].filter(key => !logged.has(key) && !called.has(key));
  assert.deepEqual(never, []);
});

test('a bridge call that fails fails the run, even where no expectation reads its line', () => {
  assert.match(scenario, /if \(r\?\.ok === false\) failedCalls\.push\(label\)/);
  assert.match(scenario, /L\('calls=' \+/);
  assert.ok(expected.has('calls'));
});

// In Santa's sack days (12-15 to 12-25) the page asks for the sack once a day, the first minute the
// yard is seen (santa-sack.js). On a slow runner that minute fell inside the gift checks, after they
// cleared the garden, and took every lights gift: the Christmas tree check got a lantern. The
// scenario settles the day's sack before it clears the garden, so the checks never depend on the date.
test("the day's sack is settled before the gift checks clear the garden", () => {
  const settle = scenario.search(/await askSack\(\)/),
    firstClear = scenario.search(/name: 'e2eFreshGifts'/);
  assert.ok(settle > 0, 'the scenario never asks for the sack itself');
  assert.ok(settle < firstClear, 'the sack is asked for after the garden is cleared');
});
