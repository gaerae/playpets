import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { EXPECTED, NOTES } from './e2e/expected.mjs';

// The e2e takes minutes and runs on a desktop; these checks read its two halves as text, so a check
// line nobody reads or an expectation for a line that never comes shows at once (tests/README.md).
const scenario = await readFile(new URL('./e2e/scenario.js', import.meta.url), 'utf8');
const keys = re => new Set([...scenario.matchAll(re)].map(m => m[1]));
// L('key=…') writes a check line, and must('key', …) a bridge call's line.
const logged = keys(/\bL\(\s*'([A-Za-z][\w-]*)(?:=|')/g);
const called = keys(/\bmust\(\s*'([A-Za-z][\w-]*)'/g);
const expected = new Set(EXPECTED.map(([re]) => re.source.match(/^\^([A-Za-z][\w-]*)(?:=|\$)/)?.[1]));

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
