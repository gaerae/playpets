// Every event the backend pushes to the yard by name has something there that does it: a choice in
// the desktop's menu that the page never heard would open the window and do nothing.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

async function rust(dir = 'src-tauri/src') {
  let all = '';
  for (const entry of await readdir(dir, { withFileTypes: true }))
    if (entry.isDirectory()) all += await rust(`${dir}/${entry.name}`);
    else if (entry.name.endsWith('.rs')) all += await readFile(`${dir}/${entry.name}`, 'utf8');
  return all;
}

async function js(dir = 'src') {
  let all = '';
  for (const entry of await readdir(dir, { withFileTypes: true }))
    if (entry.isDirectory()) all += await js(`${dir}/${entry.name}`);
    else if (entry.name.endsWith('.js')) all += await readFile(`${dir}/${entry.name}`, 'utf8');
  return all;
}

test("a snowman's Dress up from the desktop opens its tray in the yard", async () => {
  const app = await readFile('src/app.js', 'utf8');
  assert.match(app, /^ {2}dress: e => openDress\(e\.id\),$/m);
  assert.match(await rust(), /push_event\(app, &json!\(\{"type": "dress", "id": item\}\)\)/);
});

test('every event the backend pushes by name is heard by the page', async () => {
  const pushed = new Set([...(await rust()).matchAll(/push_event\([^;]*?"type": *"([a-z-]+)"/g)].map(m => m[1]));
  const page = await js();
  // The yard's table (app.js ON_EVENT), the chat panel or the desktop window names each one.
  const missing = [...pushed].filter(
    name => !page.includes(`'${name}'`) && !new RegExp(`^ {2}${name}:`, 'm').test(page),
  );
  assert.deepEqual(missing, []);
});
