// An upgrade from a version that kept imported backgrounds and the place picked in the webview's
// own storage: both move into the data folder, and the old copies go only once it holds them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { installStorage, keepGlobals } from './support/dom.mjs';

globalThis.playPets = {};
const { sceneValue, setData } = await import('../src/core/state.js');
const { restoreBackgrounds, removeBackground } = await import('../src/yard/background-store.js');
const { keepScene, moveOldScene, savedScene } = await import('../src/yard/sky.js');
const { worlds } = await import('../src/yard/worlds.js');

const header = Buffer.alloc(33);
Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(header);
header.writeUInt32BE(13, 8);
header.write('IHDR', 12);
header.writeUInt32BE(1536, 16);
header.writeUInt32BE(1024, 20);
header[24] = 8;
header[25] = 6;
const pack = name => ({
  format: 'playpets-background',
  version: 1,
  name,
  images: { base: `data:image/png;base64,${header.toString('base64')}` },
  floor: 0.66,
  sky: true,
  weather: true,
  ambient: false,
});
const LAKE = 'custom-0b6f2c1e-8d4a-4f1b-9c3e-2a7d5e6f8a90',
  ATTIC = 'custom-f1e2d3c4-b5a6-4978-8a9b-0c1d2e3f4a5b',
  KEPT = 'custom-11111111-2222-4333-8444-555555555555';

// IndexedDB as the page uses it: one store, getAll and delete, each in a transaction. Opening a
// database that is not there creates it unless the upgrade is aborted, as the real one does.
function fakeIndexedDB(rows, { exists = true } = {}) {
  const store = new Map(rows.map(row => [row.id, row]));
  const db = {
    close() {},
    transaction() {
      const tx = {};
      const request = value => ({ result: value });
      tx.objectStore = () => ({
        getAll: () => request([...store.values()]),
        delete: id => request(store.delete(id) && undefined),
      });
      queueMicrotask(() => tx.oncomplete?.());
      return tx;
    },
    createObjectStore() {},
  };
  const fake = {
    store,
    exists,
    open() {
      const opening = {};
      queueMicrotask(() => {
        if (!fake.exists) {
          let aborted = false;
          opening.result = db;
          opening.transaction = { abort: () => (aborted = true) };
          opening.onupgradeneeded?.();
          if (aborted) {
            opening.error = new Error('AbortError');
            return opening.onerror?.();
          }
          fake.exists = true;
        }
        opening.result = db;
        opening.onsuccess?.();
      });
      return opening;
    },
    deleteDatabase() {
      const deleting = {};
      queueMicrotask(() => {
        fake.exists = false;
        store.clear();
        deleting.onsuccess?.();
      });
      return deleting;
    },
  };
  return fake;
}
function backend({ saved = [], refuse = () => false } = {}) {
  const files = new Map(saved.map(row => [row.id, row]));
  const scene = {};
  Object.assign(globalThis.playPets, {
    listBackgrounds: async () => ({ ok: true, data: [...files.values()] }),
    saveBackground: async (id, p) => {
      if (refuse(id)) return { ok: false, error: 'disk full' };
      files.set(id, { id, pack: p });
      return { ok: true, data: null };
    },
    removeBackground: async id => {
      files.delete(id);
      return { ok: true, data: null };
    },
    setScene: async (key, value) => {
      if (refuse(key)) return { ok: false, error: 'disk full' };
      scene[key] = value;
      return { ok: true, data: null };
    },
  });
  return { files, scene };
}
function freshWorlds(t) {
  const before = worlds.splice(0);
  t.after(() => worlds.splice(0, worlds.length, ...before));
}

test("an older version's backgrounds move into the data folder and leave the webview after", async t => {
  keepGlobals(t, 'indexedDB');
  freshWorlds(t);
  const old = fakeIndexedDB([
    { id: LAKE, pack: pack('Lake') },
    { id: ATTIC, pack: pack('Attic') },
    { id: KEPT, pack: pack('Kept') },
  ]);
  globalThis.indexedDB = old;
  // Kept was moved at an earlier start whose clean-up did not finish; Attic cannot be written now.
  const { files } = backend({ saved: [{ id: KEPT, pack: pack('Kept') }], refuse: id => id === ATTIC });
  await restoreBackgrounds();
  assert.deepEqual([...files.keys()].sort(), [KEPT, LAKE].sort());
  assert.deepEqual([...old.store.keys()], [ATTIC], 'only what the data folder holds leaves the webview');
  assert.ok(old.exists, 'the old storage stays while a copy has not moved');
  assert.deepEqual(
    worlds.map(w => w.name).sort(),
    ['Attic', 'Kept', 'Lake'],
    'one that could not move is still shown from where it was',
  );
  // Removed, it goes from both places, so the old copy cannot bring it back.
  await removeBackground(ATTIC);
  assert.equal(old.store.size, 0);
  assert.ok(!worlds.some(w => w.id === ATTIC));
});

test("once every old copy has moved, the webview's old storage is deleted", async t => {
  keepGlobals(t, 'indexedDB');
  freshWorlds(t);
  const old = fakeIndexedDB([{ id: LAKE, pack: pack('Lake') }]);
  globalThis.indexedDB = old;
  const { files } = backend();
  await restoreBackgrounds();
  assert.deepEqual([...files.keys()], [LAKE]);
  assert.equal(old.exists, false);
});

test('a start with no old storage leaves none behind', async t => {
  keepGlobals(t, 'indexedDB');
  freshWorlds(t);
  const old = fakeIndexedDB([], { exists: false });
  globalThis.indexedDB = old;
  backend({ saved: [{ id: LAKE, pack: pack('Lake') }] });
  await restoreBackgrounds();
  assert.equal(old.exists, false, 'looking for the old copies does not create their storage');
  assert.deepEqual(
    worlds.map(w => w.id),
    [LAKE],
  );
});

test("with the data folder unreadable, the webview's old copies are still shown", async t => {
  keepGlobals(t, 'indexedDB');
  freshWorlds(t);
  globalThis.indexedDB = fakeIndexedDB([{ id: LAKE, pack: pack('Lake') }]);
  backend();
  globalThis.playPets.listBackgrounds = async () => ({ ok: false, error: 'unreadable' });
  await restoreBackgrounds();
  assert.deepEqual(
    worlds.map(w => w.name),
    ['Lake'],
  );
});

test('a removed background leaves the webview before the data folder, so a stop between cannot bring it back', async t => {
  keepGlobals(t, 'indexedDB');
  freshWorlds(t);
  const old = fakeIndexedDB([{ id: LAKE, pack: pack('Lake') }]);
  globalThis.indexedDB = old;
  const { files } = backend({ saved: [{ id: LAKE, pack: pack('Lake') }], refuse: id => id === LAKE });
  await restoreBackgrounds();
  let oldLeft;
  globalThis.playPets.removeBackground = async id => {
    oldLeft = old.store.has(id);
    files.delete(id);
    return { ok: true, data: null };
  };
  // A copy still in the old storage, as one whose clean-up failed at this start would be.
  old.exists = true;
  old.store.set(LAKE, { id: LAKE, pack: pack('Lake') });
  await removeBackground(LAKE);
  assert.equal(oldLeft, false);
});

test("another data folder sharing the webview copies the installed app's old copies and leaves them", async t => {
  keepGlobals(t, 'indexedDB');
  freshWorlds(t);
  const old = fakeIndexedDB([{ id: LAKE, pack: pack('Lake') }]);
  globalThis.indexedDB = old;
  const storage = installStorage(t);
  storage.setItem('world', 'courtyard');
  storage.setItem('season', 'winter');
  setData({ ownsWebviewStorage: false, scene: { world: 'woodland' } });
  t.after(() => setData({ pets: [], assets: [], providers: [], statuses: {}, busy: [] }));
  const { files, scene } = backend({ refuse: key => key === 'weather' });
  await restoreBackgrounds();
  await moveOldScene();
  assert.deepEqual([...files.keys()], [LAKE], 'copied into this folder');
  assert.equal(old.store.size, 1, 'still there for the data folder it belongs to');
  assert.deepEqual(
    worlds.map(w => w.name),
    ['Lake'],
  );
  assert.deepEqual(scene, { season: 'winter' }, 'only what this folder has none of is copied');
  assert.equal(storage.getItem('world'), 'courtyard');
  assert.equal(storage.getItem('season'), 'winter');
  assert.equal(savedScene().world, 'woodland', "this folder's own choice is the one shown");
  await keepScene('weather', 'rain');
  assert.equal(storage.getItem('weather'), null, 'nor does it leave a choice it could not save there');
  await removeBackground(LAKE);
  assert.equal(old.store.size, 1, "removing it here leaves the installed app's copy");
  assert.ok(old.exists);
  // The next start: this folder has kept backgrounds before, so the one removed stays removed.
  worlds.splice(0);
  setData({ ownsWebviewStorage: false, hasBackgroundsFolder: true, scene: { world: 'woodland' } });
  await restoreBackgrounds();
  assert.deepEqual([...files.keys()], [], 'not copied again');
  assert.deepEqual(worlds, []);
});

test("a kept background is shown from the data folder's addresses for its pictures", async t => {
  keepGlobals(t, 'indexedDB');
  freshWorlds(t);
  delete globalThis.indexedDB;
  const address = key => `pet-asset://background/${LAKE}/${key}`;
  backend({
    saved: [{ id: LAKE, pack: { ...pack('Lake'), images: { base: address('base'), winter: address('winter') } } }],
  });
  await restoreBackgrounds();
  assert.deepEqual(
    worlds.map(w => w.imageSources),
    [{ base: address('base'), winter: address('winter') }],
  );
});

test('with no old storage the backgrounds come from the data folder alone', async t => {
  keepGlobals(t, 'indexedDB');
  freshWorlds(t);
  delete globalThis.indexedDB;
  backend({
    saved: [
      { id: LAKE, pack: pack('Lake') },
      { id: 'woodland', pack: pack('Not ours') },
    ],
  });
  await restoreBackgrounds();
  assert.deepEqual(
    worlds.map(w => w.id),
    [LAKE],
  );
});

test("an older version's place and weather move into the app's state and leave the webview after", async t => {
  const storage = installStorage(t);
  storage.setItem('world', 'courtyard');
  storage.setItem('season', 'winter');
  storage.setItem('weather', 'snow');
  setData({ scene: { weather: 'rain' } });
  t.after(() => setData({ pets: [], assets: [], providers: [], statuses: {}, busy: [] }));
  const { scene } = backend({ refuse: key => key === 'season' });
  // What the webview still holds is newer than the app's: an older version wrote it, or the app
  // could not save it. It wins, and the app's own choice fills in the rest.
  assert.deepEqual(savedScene(), { world: 'courtyard', weather: 'snow', period: undefined, season: 'winter' });
  await moveOldScene();
  assert.deepEqual(scene, { world: 'courtyard', weather: 'snow' });
  assert.equal(storage.getItem('world'), null);
  assert.equal(storage.getItem('weather'), null);
  assert.equal(storage.getItem('season'), 'winter', 'not saved by the app, it stays where it was');
  setData({ scene: { ...scene } });
  assert.equal(savedScene().season, 'winter', 'and is still the one shown at the next start');
  // A new choice the app cannot save is still kept in the webview for the next start.
  await keepScene('season', 'spring');
  assert.equal(storage.getItem('season'), 'spring');
  await keepScene('period', 'night');
  assert.equal(scene.period, 'night');
  assert.equal(storage.getItem('period'), null);
});

// The desktop window reads the season as the yard does (overlay.js), from its own copy of the state.
test("another data folder prefers its own scene to the installed app's webview copy", t => {
  const storage = installStorage(t);
  storage.setItem('season', 'winter');
  const own = { scene: { season: 'summer' } },
    other = { ...own, ownsWebviewStorage: false };
  assert.equal(sceneValue('season', own), 'winter');
  assert.equal(sceneValue('season', other), 'summer');
  assert.equal(sceneValue('season', { ownsWebviewStorage: false }), 'winter', 'or copies one it has none of');
});
