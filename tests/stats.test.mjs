// Download counts kept on the `stats` branch: which release files count, one GitHub snapshot a day,
// the Store's daily acquisitions and markets, and the chart, README and summary made from them
// (scripts/stats-lib.mjs; .github/workflows/stats.yml runs scripts/stats.mjs).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  classifyAsset,
  formatCsv,
  mergeSnapshot,
  parseCsv,
  parseTable,
  formatTable,
  releaseTable,
  replaceSource,
  series,
  snapshot,
  storeRows,
  fileSnapshot,
  installerTable,
  mergeByDate,
  mergeFiles,
  trafficRows,
} from '../scripts/stats-lib.mjs';
import { insights, languageSignals, renderChart, renderReadme, summarize } from '../scripts/stats-report.mjs';
import { fetchStore } from '../scripts/stats-store.mjs';

const release = (tag, assets, extra = {}) => ({
  tag_name: tag,
  draft: false,
  published_at: '2026-12-01T10:00:00Z',
  assets: Object.entries(assets).map(([name, download_count]) => ({ name, download_count })),
  ...extra,
});
const github = (date, assets) => snapshot([release('v1', assets)], date);
const isLogin = url => new URL(String(url)).hostname === 'login.microsoftonline.com';

test('the app files count by system, the macOS update apart, and the files around them not at all', () => {
  assert.deepEqual(classifyAsset('PlayPets_1.10.3_macos-universal.dmg'), { platform: 'macos', kind: 'app' });
  assert.deepEqual(classifyAsset('PlayPets_1.10.3_macos-universal.app.tar.gz'), {
    platform: 'macos',
    kind: 'update',
  });
  for (const name of ['PlayPets_1.10.3_windows-x64-setup.exe', 'PlayPets_1.10.3_windows-arm64-setup.exe'])
    assert.deepEqual(classifyAsset(name), { platform: 'windows', kind: 'app' }, name);
  for (const name of ['PlayPets_1.10.3_linux-x64.AppImage', 'PlayPets_1.10.3_linux-arm64.deb'])
    assert.deepEqual(classifyAsset(name), { platform: 'linux', kind: 'app' }, name);
  // The updater reads latest.json on start and every six hours: a sign of use, not a download.
  assert.deepEqual(classifyAsset('latest.json'), { platform: 'all', kind: 'check' });
  // Checksums, signatures and source lists are read, not installed.
  for (const name of [
    'SHA256SUMS.txt',
    'PlayPets_1.10.3_macos-universal.app.tar.gz.sig',
    'PlayPets_1.10.3_linux-x64-SYSTEM-SOURCE-PACKAGES.txt',
  ])
    assert.equal(classifyAsset(name), null, name);
  // A file nobody has named yet is kept, not lost.
  assert.deepEqual(classifyAsset('PlayPets_2.0.0_freebsd.pkg'), { platform: 'other', kind: 'app' });
});

test('a snapshot adds every published release, one row per system and kind, drafts left out', () => {
  const rows = snapshot(
    [
      release('v1.10.3', {
        'PlayPets_1.10.3_macos-universal.dmg': 24,
        'PlayPets_1.10.3_macos-universal.app.tar.gz': 3,
        'PlayPets_1.10.3_windows-x64-setup.exe': 19,
        'latest.json': 105,
      }),
      release('v1.10.2', { 'PlayPets_1.10.2_macos-universal.dmg': 17, 'PlayPets_1.10.2_linux-x64.deb': 5 }),
      release('v1.11.0', { 'PlayPets_1.11.0_macos-universal.dmg': 9 }, { draft: true }),
    ],
    '2026-12-17',
  );
  assert.deepEqual(rows, [
    { date: '2026-12-17', source: 'github', platform: 'all', kind: 'check', total: 105 },
    { date: '2026-12-17', source: 'github', platform: 'linux', kind: 'app', total: 5 },
    { date: '2026-12-17', source: 'github', platform: 'macos', kind: 'app', total: 41 },
    { date: '2026-12-17', source: 'github', platform: 'macos', kind: 'update', total: 3 },
    { date: '2026-12-17', source: 'github', platform: 'windows', kind: 'app', total: 19 },
  ]);
  assert.throws(() => snapshot([], '17/12/2026'), /date/);
});

test('each release shows its app downloads and how long it was the newest', () => {
  const table = releaseTable(
    [
      release(
        'v1.10.2',
        { 'P_macos-universal.dmg': 30, 'P_windows-x64-setup.exe': 20, 'latest.json': 99 },
        {
          published_at: '2026-12-01T09:00:00Z',
        },
      ),
      release(
        'v1.10.3',
        { 'P_macos-universal.dmg': 12, 'P_macos-universal.app.tar.gz': 4 },
        {
          published_at: '2026-12-07T23:31:27Z',
        },
      ),
      release('v1.11.0', { 'P_macos-universal.dmg': 9 }, { draft: true, published_at: null }),
    ],
    '2026-12-17',
  );
  assert.deepEqual(table, [
    {
      tag: 'v1.10.3',
      published: '2026-12-07',
      downloads: 12,
      // No latest.json: a release from before the updater says nothing about use.
      checks: null,
      days: 10,
      perDay: 1.2,
      checksPerDay: null,
    },
    // The updater reads the newest release's latest.json, so its count is the checks made while
    // this release was the newest: 99 over six days.
    {
      tag: 'v1.10.2',
      published: '2026-12-01',
      downloads: 50,
      checks: 99,
      days: 6,
      perDay: 8.3,
      checksPerDay: 16.5,
    },
  ]);
});

// v1.10.2 as GitHub counted it.
const v1102 = () =>
  release('v1.10.2', {
    'PlayPets_1.10.2_linux-arm64.AppImage': 6,
    'PlayPets_1.10.2_linux-arm64.deb': 5,
    'PlayPets_1.10.2_linux-x64.AppImage': 7,
    'PlayPets_1.10.2_linux-x64.deb': 4,
    'PlayPets_1.10.2_macos-universal.app.tar.gz': 8,
    'PlayPets_1.10.2_macos-universal.dmg': 20,
    'PlayPets_1.10.2_windows-arm64-setup.exe': 10,
    'PlayPets_1.10.2_windows-x64-setup.exe': 22,
    'PlayPets_1.10.2_linux-x64-SYSTEM-SOURCE-PACKAGES.txt': 1,
    'latest.json': 55,
  });

test('each installer, by system, machine and package, is counted on its own row and nothing is taken off', () => {
  // Every file is a way of installing with people of its own (a .deb or an AppImage, x64 or
  // arm64), and GitHub's counts are download events, not people: they are shown as counted.
  assert.deepEqual(installerTable([v1102()]), [
    { system: 'macOS', arch: 'universal', format: 'dmg', downloads: 20 },
    { system: 'Windows', arch: 'x64', format: 'exe', downloads: 22 },
    { system: 'Windows', arch: 'arm64', format: 'exe', downloads: 10 },
    { system: 'Linux', arch: 'x64', format: 'AppImage', downloads: 7 },
    { system: 'Linux', arch: 'x64', format: 'deb', downloads: 4 },
    { system: 'Linux', arch: 'arm64', format: 'AppImage', downloads: 6 },
    { system: 'Linux', arch: 'arm64', format: 'deb', downloads: 5 },
  ]);
  assert.deepEqual(installerTable([]), []);
  const [row] = releaseTable([v1102()], '2026-12-07');
  assert.equal(row.downloads, 74);
  assert.equal(row.perDay, 12.3);
  assert.equal(row.checksPerDay, 9.2);
});

test('every file of every release is kept day by day, a row only when its count moved', () => {
  const day = (date, counts) =>
    fileSnapshot([release('v1', counts), release('v0', { 'P_macos-universal.dmg': 9 }, { draft: true })], date);
  assert.deepEqual(day('2026-12-18', { 'P_macos-universal.dmg': 3, 'SHA256SUMS.txt': 1 }), [
    { date: '2026-12-18', release: 'v1', file: 'P_macos-universal.dmg', total: 3 },
    { date: '2026-12-18', release: 'v1', file: 'SHA256SUMS.txt', total: 1 },
  ]);
  let rows = mergeFiles([], day('2026-12-18', { 'P_macos-universal.dmg': 3, 'SHA256SUMS.txt': 1 }));
  rows = mergeFiles(rows, day('2026-12-19', { 'P_macos-universal.dmg': 3, 'SHA256SUMS.txt': 2 }));
  // A second run on one day replaces that day's rows.
  rows = mergeFiles(rows, day('2026-12-19', { 'P_macos-universal.dmg': 3, 'SHA256SUMS.txt': 4 }));
  rows = mergeFiles(rows, day('2026-12-20', { 'P_macos-universal.dmg': 3, 'SHA256SUMS.txt': 4 }));
  assert.deepEqual(
    rows.map(row => `${row.date} ${row.file} ${row.total}`),
    ['2026-12-18 P_macos-universal.dmg 3', '2026-12-18 SHA256SUMS.txt 1', '2026-12-19 SHA256SUMS.txt 4'],
  );
});

test('the repository traffic GitHub keeps for 14 days is kept a day at a time', () => {
  const views = {
    count: 9,
    uniques: 4,
    views: [
      { timestamp: '2026-12-17T00:00:00Z', count: 5, uniques: 3 },
      { timestamp: '2026-12-18T00:00:00Z', count: 4, uniques: 2 },
    ],
  };
  const clones = { count: 7, uniques: 2, clones: [{ timestamp: '2026-12-18T00:00:00Z', count: 7, uniques: 2 }] };
  const rows = trafficRows(views, clones);
  assert.deepEqual(rows, [
    { date: '2026-12-17', views: 5, visitors: 3, clones: 0, cloners: 0 },
    { date: '2026-12-18', views: 4, visitors: 2, clones: 7, cloners: 2 },
  ]);
  // The next read overlaps the last 13 days; a day read again takes the newer numbers.
  const later = mergeByDate(rows, [{ date: '2026-12-18', views: 6, visitors: 3, clones: 7, cloners: 2 }]);
  assert.deepEqual(
    later.map(row => `${row.date} ${row.views}`),
    ['2026-12-17 5', '2026-12-18 6'],
  );
});

test('the CSV reads back what it wrote, and a second run on one day replaces that day', () => {
  const day1 = github('2026-12-17', { 'PlayPets_1_linux-x64.deb': 4 });
  const csv = formatCsv(day1);
  assert.equal(csv, 'date,source,platform,kind,total\n2026-12-17,github,linux,app,4\n');
  assert.deepEqual(parseCsv(csv), day1);
  assert.deepEqual(parseCsv(''), []);
  const rows = mergeSnapshot(
    mergeSnapshot(day1, github('2026-12-17', { 'PlayPets_1_linux-x64.deb': 6 })),
    github('2026-12-18', { 'PlayPets_1_linux-x64.deb': 9 }),
  );
  assert.deepEqual(
    rows.map(row => `${row.date} ${row.total}`),
    ['2026-12-17 6', '2026-12-18 9'],
  );
  assert.throws(() => parseCsv('date,total\n2026-12-17,4\n'), /header/);
});

test('the Store comes in per day and is kept as a running total that replaces the last one', () => {
  const rows = storeRows([
    { date: '2026-11-01', count: 2 },
    { date: '2026-10-30', count: 3 },
    { date: '2026-11-01', count: 1 },
  ]);
  assert.deepEqual(rows, [
    { date: '2026-10-30', source: 'store', platform: 'windows', kind: 'app', total: 3 },
    { date: '2026-11-01', source: 'store', platform: 'windows', kind: 'app', total: 6 },
  ]);
  const kept = [...github('2026-12-18', { 'P_linux-x64.deb': 5 }), ...storeRows([{ date: '2026-10-30', count: 1 }])];
  const next = replaceSource(kept, 'store', rows);
  assert.deepEqual(
    next.map(row => `${row.date} ${row.source} ${row.total}`),
    ['2026-10-30 store 3', '2026-11-01 store 6', '2026-12-18 github 5'],
  );
});

test('the series carries each source forward and adds what each day brought from both', () => {
  const rows = [
    ...storeRows([
      { date: '2026-12-10', count: 2 },
      { date: '2026-12-18', count: 1 },
    ]),
    ...github('2026-12-17', { 'P_macos-universal.dmg': 10, 'P_linux-x64.deb': 5 }),
    ...github('2026-12-18', { 'P_macos-universal.dmg': 12, 'P_linux-x64.deb': 8 }),
    // A missed day: the next run's difference covers both days.
    ...github('2026-12-20', {
      'P_macos-universal.dmg': 15,
      'P_linux-x64.deb': 8,
      'P_macos-universal.app.tar.gz': 2,
    }),
  ];
  const days = series(rows);
  assert.deepEqual(
    days.map(day => [day.date, day.github, day.store, day.total, day.addedGithub, day.addedStore]),
    [
      // Before the first GitHub snapshot only the Store is known.
      ['2026-12-10', null, 2, null, null, 2],
      ['2026-12-17', 15, 2, 17, null, 0],
      ['2026-12-18', 20, 3, 23, 5, 1],
      ['2026-12-20', 23, 3, 26, 3, 0],
    ],
  );
  assert.deepEqual(
    { macos: days[3].macos, windows: days[3].windows, linux: days[3].linux, updates: days[3].updates },
    { macos: 15, windows: 0, linux: 8, updates: 2 },
  );
  // Without Store rows the Store stays unknown, and the total is GitHub's.
  assert.deepEqual(
    series(github('2026-12-17', { 'P_linux-x64.deb': 4 })).map(day => [day.store, day.total]),
    [[null, 4]],
  );
});

test('a Store fetch takes one token, waits between reads and out a rate limit, and echoes no provider text', async () => {
  const env = {
    STORE_APP_ID: '9NSKXQ6R187M',
    STORE_TENANT_ID: '00000000-0000-0000-0000-000000000001',
    STORE_CLIENT_ID: '00000000-0000-0000-0000-000000000002',
    STORE_CLIENT_SECRET: 'not-a-real-secret',
  };
  const seen = [];
  let limited = false;
  const answers = {
    'groupby=date': [
      { date: '2026-10-30', acquisitionQuantity: 3 },
      { date: '2026-11-01T00:00:00', acquisitionQuantity: 2 },
    ],
    'groupby=market': [
      { market: 'US', acquisitionQuantity: 4 },
      { market: 'TW', acquisitionQuantity: 3 },
      { market: 'US', acquisitionQuantity: 2 },
    ],
    'groupby=storeClient': [
      { storeClient: 'Microsoft Store (client)', acquisitionQuantity: 4 },
      { storeClient: 'Microsoft Store (web)', acquisitionQuantity: 1 },
    ],
    '/funnel?': [
      { MetricType: 'PageView', UserCount: 200 },
      { MetricType: 'Acquisition', UserCount: '10' },
      { MetricType: 'Install', UserCount: 8 },
      { MetricType: 'Usage', UserCount: 6 },
    ],
    '/ratings?': [
      { oneStar: 0, twoStars: 0, threeStars: 1, fourStars: 1, fiveStars: 2 },
      { oneStar: 0, twoStars: 0, threeStars: 0, fourStars: 0, fiveStars: 1 },
    ],
  };
  const fetcher = async (url, options) => {
    url = String(url);
    seen.push(url);
    if (isLogin(url)) return Response.json({ access_token: 'token' });
    assert.equal(options.headers.Authorization, 'Bearer token');
    if (url.includes('groupby=market') && !limited) {
      limited = true;
      return Response.json({ message: 'Rate limit is exceeded. Try again in 3 seconds.' }, { status: 429 });
    }
    const key = Object.keys(answers).find(part => url.includes(part));
    return Response.json({ Value: answers[key] });
  };
  const waits = [];
  const store = await fetchStore(env, { fetcher, today: '2026-12-18', wait: async ms => waits.push(ms) });
  assert.deepEqual(store, {
    through: '2026-11-01',
    daily: [
      { date: '2026-10-30', count: 3 },
      { date: '2026-11-01', count: 2 },
    ],
    markets: [
      { market: 'US', count: 6 },
      { market: 'TW', count: 3 },
    ],
    clients: [
      { client: 'Microsoft Store (client)', count: 4 },
      { client: 'Microsoft Store (web)', count: 1 },
    ],
    funnel: { pageViews: 200, acquisitions: 10, installs: 8, usage: 6 },
    ratings: { count: 5, average: 4.4, stars: [0, 0, 1, 1, 3] },
  });
  const daily = seen.find(url => url.includes('groupby=date'));
  assert.match(daily, /\/v1\.0\/my\/analytics\/appacquisitions\?applicationId=9NSKXQ6R187M&/);
  assert.match(daily, /endDate=2026-12-18/);
  assert.match(daily, /aggregationLevel=day/);
  assert.equal(seen.filter(isLogin).length, 1);
  // A pause between reads, and a longer one after the rate limit.
  assert.ok(waits.length >= 5 && waits.every(ms => ms > 0), String(waits));

  // The daily counts are the point: without them the fetch fails, without the rest it carries on.
  const partial = async url =>
    isLogin(url)
      ? Response.json({ access_token: 'token' })
      : String(url).includes('groupby=date')
        ? Response.json({ Value: answers['groupby=date'] })
        : Response.json({ message: env.STORE_CLIENT_SECRET }, { status: 403 });
  const some = await fetchStore(env, { fetcher: partial, today: '2026-12-18', wait: async () => {} });
  assert.equal(some.daily.length, 2);
  assert.deepEqual([some.markets, some.clients, some.funnel, some.ratings], [null, null, null, null]);
  const failing = async url =>
    isLogin(url)
      ? Response.json({ access_token: 'token' })
      : Response.json({ message: env.STORE_CLIENT_SECRET }, { status: 500 });
  await assert.rejects(
    fetchStore(env, { fetcher: failing, today: '2026-12-18', wait: async () => {} }),
    error => /HTTP 500/.test(error.message) && !error.message.includes(env.STORE_CLIENT_SECRET),
  );
  await assert.rejects(
    fetchStore({ ...env, STORE_CLIENT_SECRET: '' }, { fetcher: () => assert.fail('no request'), today: '2026-12-18' }),
    /Missing STORE_CLIENT_SECRET/,
  );
});

test('the repository counts keep one row a day in their own table', () => {
  const header = ['date', 'stars', 'forks', 'watchers'];
  const rows = [{ date: '2026-12-18', stars: 4, forks: 1, watchers: 0 }];
  const text = formatTable(header, rows);
  assert.equal(text, 'date,stars,forks,watchers\n2026-12-18,4,1,0\n');
  assert.deepEqual(parseTable(text, header), rows);
  assert.deepEqual(parseTable('', header), []);
  assert.throws(() => parseTable('date,stars\n', header), /header/);
  // A name with a comma stays one field.
  const named = formatTable(['client', 'count'], [{ client: 'Store, web', count: 2 }]);
  assert.deepEqual(parseTable(named, ['client', 'count']), [{ client: 'Store, web', count: 2 }]);
});

test('markets in a language the app does not speak show up once they reach 5% of Store installs', () => {
  const signals = languageSignals([
    { market: 'US', count: 50 },
    { market: 'TW', count: 9 },
    { market: 'DE', count: 6 },
    { market: 'JP', count: 20 },
    { market: 'BR', count: 2 },
    { market: 'ZZ', count: 13 },
  ]);
  assert.deepEqual(signals, [
    { market: 'ZZ', count: 13, share: 13, language: null },
    { market: 'TW', count: 9, share: 9, language: 'zh-hant' },
    { market: 'DE', count: 6, share: 6, language: 'de' },
  ]);
  assert.deepEqual(languageSignals([]), []);
  // A handful of acquisitions is too few to read a share from.
  assert.deepEqual(
    languageSignals([
      { market: 'US', count: 30 },
      { market: 'FR', count: 4 },
    ]),
    [],
  );
});

const sample = () => {
  const releases = [
    release('v1.10.2', { 'P_windows-x64-setup.exe': 60 }, { published_at: '2026-12-01T09:00:00Z' }),
    release('v1.10.3', { 'P_windows-x64-setup.exe': 90 }, { published_at: '2026-12-07T23:00:00Z' }),
  ];
  const rows = [
    ...storeRows([
      { date: '2026-11-20', count: 5 },
      { date: '2026-12-16', count: 2 },
    ]),
    ...github('2026-12-01', { 'P_windows-x64-setup.exe': 100, 'latest.json': 10 }),
    ...github('2026-12-10', { 'P_windows-x64-setup.exe': 130, 'latest.json': 40 }),
    ...github('2026-12-17', { 'P_windows-x64-setup.exe': 150, 'latest.json': 75 }),
  ];
  return {
    days: series(rows),
    releases: releaseTable(releases, '2026-12-17'),
    installers: installerTable([v1102()]),
    traffic: {
      through: '2026-12-17',
      days: [
        { date: '2026-12-10', views: 20, visitors: 6, clones: 30, cloners: 9 },
        { date: '2026-12-17', views: 10, visitors: 4, clones: 12, cloners: 5 },
      ],
      views: { count: 30, uniques: 9 },
      referrers: [
        { referrer: 'github.com', count: 19, uniques: 6 },
        { referrer: 'Google', count: 5, uniques: 5 },
      ],
    },
    markets: [
      { market: 'US', count: 40 },
      { market: 'TW', count: 20 },
      { market: 'KR', count: 10 },
    ],
    clients: [
      { client: 'Microsoft Store (client)', count: 6 },
      { client: 'Other', count: 1 },
    ],
    funnel: { pageViews: 200, acquisitions: 10, installs: 8, usage: 6 },
    ratings: { count: 5, average: 4.4, stars: [0, 0, 1, 1, 3] },
    community: [
      { date: '2026-12-10', stars: 3, forks: 1, watchers: 0 },
      { date: '2026-12-17', stars: 4, forks: 1, watchers: 0 },
    ],
    storeThrough: '2026-12-16',
    repo: 'gaerae/playpets',
  };
};

test('the insights turn the history into the few numbers worth acting on', () => {
  const found = insights(sample());
  // 157 - 135 this week against 135 - 105 the week before.
  assert.deepEqual(found.week, { last: 22, before: 30, change: -27 });
  assert.deepEqual(found.storeWeek, { last: 2, before: 0 });
  assert.deepEqual(found.mix, { github: 95.5, store: 4.5 });
  // The GitHub builds read latest.json on start and every six hours: (75 - 40) / 7 days.
  assert.equal(found.checksPerDay, 5);
  // Before a week of snapshots, the newest release that has been out three days says it.
  const fresh = insights({
    ...sample(),
    days: sample().days.slice(-1),
    releases: releaseTable([v1102()], '2026-12-07'),
  });
  assert.equal(fresh.checksPerDay, 9.2);
  // A copy checks 20 seconds after it starts and every six hours: one open all day checks four or
  // five times, one opened for a while once or twice. Five checks a day is about one to three copies.
  assert.deepEqual(found.copies, { low: 1, high: 3 });
  assert.deepEqual(fresh.copies, { low: 2, high: 5 });
  // The funnel's own acquisition count disagrees with the daily one (0 against 53 on the first real
  // read), so only its page views, installs and users are used.
  assert.deepEqual(found.funnel, { pageViews: 200, installs: 8, usage: 6 });
  assert.deepEqual(found.rating, { count: 5, average: 4.4, low: false });
  assert.equal(insights({ ...sample(), ratings: { count: 1, average: 1, stars: [1, 0, 0, 0, 0] } }).rating.low, true);
  assert.deepEqual(found.stars, { stars: 4, week: 1, needed: 75, left: 71 });
  assert.equal(found.bestRelease.tag, 'v1.10.2');
  // Installer downloads by system, as counted (74): 32, 20 and 22.
  assert.deepEqual(found.installers, { windows: 43.2, macos: 27, linux: 29.7 });
  assert.equal(insights({ ...sample(), installers: [] }).installers, null);
  assert.deepEqual(found.visitors, { days: 14, uniques: 9, from: ['github.com', 'Google'] });
  assert.equal(insights({ ...sample(), traffic: null }).visitors, null);
  assert.deepEqual(
    found.languages.map(signal => signal.language),
    ['zh-hant'],
  );
  // Too little history leaves a number out rather than guessing it.
  const short = insights({ ...sample(), days: sample().days.slice(-1), community: [], funnel: null, ratings: null });
  assert.equal(short.week, null);
  assert.equal(short.checksPerDay, null);
  assert.equal(short.copies, null);
  assert.equal(short.funnel, null);
  assert.equal(short.rating, null);
  assert.equal(short.stars, null);
});

test('the chart draws both sources over time, marks the releases and stays readable on a dark page', () => {
  const { days, releases } = sample();
  const svg = renderChart(days, releases);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /<rect [^>]*fill="#fff/);
  for (const label of ['Total', 'macOS', 'Windows', 'Linux', 'Microsoft Store', '2026-11-20', '2026-12-17'])
    assert.ok(svg.includes(label), label);
  assert.match(svg, /<polyline /);
  // Each day's gain, GitHub and the Store in their own colours.
  assert.match(svg, /Added each day/);
  assert.match(svg, /<rect [^>]*fill="#d9a441"/);
  assert.match(svg, /<rect [^>]*fill="#6f8fc9"/);
  // A release is a dashed line, and a minor or major one is named.
  assert.match(svg, /stroke-dasharray/);
  // A release's name stays readable over the dashed lines beside it.
  assert.match(svg, /<text [^>]*paint-order="stroke"[^>]*>1\.10\.\d/);
  assert.ok(svg.includes('1.10.2') || svg.includes('1.10.3') || /<line [^>]*stroke-dasharray/.test(svg));
  // One day is a point, not an empty plot.
  assert.match(renderChart(days.slice(-1), []), /<circle /);
  assert.doesNotMatch(svg, /NaN|undefined|null/);
});

test('the README gives the totals, both sources, the last days, releases, markets and what counts', () => {
  const readme = renderReadme(sample());
  assert.match(readme, /^# PlayPets downloads\n/);
  assert.match(readme, /!\[[^\]]+\]\(downloads\.svg\)/);
  assert.match(readme, /\| Total \| 157 \|/);
  assert.match(readme, /\| GitHub releases \| 150 \|/);
  assert.match(readme, /\| Microsoft Store \| 7 \| through 2026-12-16 \|/);
  // The last 7 days start from the newest day at least 7 days older: 2026-12-10 (130 + 5).
  assert.match(readme, /\| Last 7 days \| 22 \| 2026-12-10 \|/);
  assert.match(readme, /## Releases/);
  assert.match(readme, /\| v1\.10\.3 \| 2026-12-07 \| 90 \|/);
  assert.match(readme, /\| Release \|[^\n]*\| Update checks a day \|/);
  assert.match(readme, /## Microsoft Store markets/);
  assert.match(readme, /\| TW \| 20 \| 29% \|/);
  assert.match(readme, /zh-hant/);
  assert.match(readme, /## What the numbers say/);
  assert.match(readme, /-27%/);
  assert.match(readme, /5 update checks a day/);
  assert.match(readme, /71 more stars/);
  assert.match(readme, /200 Store page views, 8 installs and 6 people using it/);
  assert.doesNotMatch(readme, /Store page views, \d+(\.\d+)?%/);
  // The funnel's own acquisitions disagree with the daily report, so its table leaves them out too.
  assert.match(readme, /\| Page views \| Installs \| Used \|\n\| ---: \| ---: \| ---: \|\n\| 200 \| 8 \| 6 \|/);
  const low = renderReadme({ ...sample(), ratings: { count: 1, average: 1, stars: [1, 0, 0, 0, 0] } });
  assert.match(low, /1 from 1 rating\b/);
  assert.match(low, /Partner Center/);
  assert.match(readme, /\| Microsoft Store \(client\) \| 6 \|/);
  assert.match(readme, /scripts\/stats\.mjs/);
  assert.match(readme, /in-app update/i);
  // Each installer on its own row, as GitHub counted it, and said to be download events.
  assert.match(readme, /\| Installer \| Downloads \|/);
  assert.match(readme, /\| Linux arm64 \.deb \| 5 \|/);
  assert.match(readme, /\| macOS \.dmg \| 20 \|/);
  assert.match(readme, /Windows 43\.2%, macOS 27%, Linux 29\.7%/);
  assert.match(readme, /download events, not people/i);
  assert.match(readme, /about 1 to 3 copies/);
  assert.doesNotMatch(readme, /crawler floor|Beyond the floor/i);
  // What else fetches the files, from what this project's own jobs and channels do.
  assert.match(readme, /SHA256SUMS\.txt/);
  assert.match(readme, /winget/);
  assert.match(readme, /## Repository traffic/);
  assert.match(readme, /\| github\.com \| 19 \| 6 \|/);
  assert.match(readme, /9 unique visitors/);
  assert.doesNotMatch(renderReadme({ ...sample(), traffic: null }), /## Repository traffic/);
  assert.doesNotMatch(readme, /undefined|NaN|null/);
});

test('the summary is one small JSON file another tool can read', () => {
  const summary = summarize(sample());
  assert.equal(summary.date, '2026-12-17');
  assert.equal(summary.total, 157);
  assert.deepEqual(summary.github, { total: 150, macos: 0, windows: 150, linux: 0, other: 0, macosUpdates: 0 });
  assert.deepEqual(summary.store, { total: 7, through: '2026-12-16' });
  assert.equal(summary.last7, 22);
  assert.equal(summary.markets[0].market, 'US');
  assert.equal(summary.releases[0].tag, 'v1.10.3');
  assert.deepEqual(summary.installers[4], { system: 'Linux', arch: 'x64', format: 'deb', downloads: 4 });
  assert.equal(summary.traffic.views.uniques, 9);
  assert.deepEqual(summary.insights.week, { last: 22, before: 30, change: -27 });
  assert.equal(JSON.parse(JSON.stringify(summary)).total, 157);
});

test('the stats workflow runs daily, hands the Store secret to one read-only job, and writes only the stats branch', () => {
  const workflow = readFileSync('.github/workflows/stats.yml', 'utf8');
  assert.match(workflow, /schedule:\n\s+- cron: '\d+ \d+ \* \* \*'/);
  assert.match(workflow, /workflow_dispatch:/);
  const [, store, traffic, record] = workflow.split(/\n {2}(?=store:|traffic:|github:)/);
  assert.match(store, /^store:/);
  assert.doesNotMatch(store, /STATS_TOKEN/);
  // The traffic token reads, in its own environment and job, and the job writes nothing.
  assert.match(traffic, /^traffic:/);
  assert.match(traffic, /environment: repository-traffic/);
  assert.match(traffic, /STATS_TOKEN: \$\{\{ secrets\.STATS_TOKEN \}\}/);
  assert.equal(traffic.match(/secrets\./g).length, 1);
  assert.doesNotMatch(traffic, /contents: write/);
  assert.match(traffic, /node scripts\/stats\.mjs traffic /);
  assert.match(traffic, /if-no-files-found: ignore/);
  assert.match(store, /environment: microsoft-store-stats/);
  assert.match(store, /secrets\.STORE_CLIENT_SECRET/);
  assert.doesNotMatch(store, /contents: write/);
  assert.match(store, /node scripts\/stats\.mjs store /);
  assert.match(record, /^github:/);
  assert.match(record, /needs: \[store, traffic\]/);
  assert.match(
    record,
    /node scripts\/stats\.mjs "\$data" "\$RUNNER_TEMP\/store\/store\.json" "\$RUNNER_TEMP\/traffic\/traffic\.json"/,
  );
  // An expired Store secret still lets the GitHub counts be recorded.
  assert.match(record, /if: \$\{\{ !cancelled\(\) \}\}/);
  assert.match(record, /\n {4}permissions:\n {6}contents: write\n/);
  assert.doesNotMatch(record, /secrets\./);
  assert.match(record, /HEAD:refs\/heads\/stats\b/);
  assert.doesNotMatch(workflow, /HEAD:(?:refs\/heads\/)?main\b/);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.scripts.stats, 'node scripts/stats.mjs');
});
