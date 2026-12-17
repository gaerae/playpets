// Download counts kept on the `stats` branch: which release files count, one snapshot a day, and the
// chart and README made from them (scripts/stats-lib.mjs; .github/workflows/stats.yml runs it).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  classifyAsset,
  formatCsv,
  mergeSnapshot,
  parseCsv,
  renderChart,
  renderReadme,
  series,
  snapshot,
} from '../scripts/stats-lib.mjs';

const release = (tag, assets, extra = {}) => ({
  tag_name: tag,
  draft: false,
  assets: Object.entries(assets).map(([name, download_count]) => ({ name, download_count })),
  ...extra,
});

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
  // The updater polls latest.json; checksums, signatures and source lists are read, not installed.
  for (const name of [
    'latest.json',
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
    { date: '2026-12-17', source: 'github', platform: 'linux', kind: 'app', total: 5 },
    { date: '2026-12-17', source: 'github', platform: 'macos', kind: 'app', total: 41 },
    { date: '2026-12-17', source: 'github', platform: 'macos', kind: 'update', total: 3 },
    { date: '2026-12-17', source: 'github', platform: 'windows', kind: 'app', total: 19 },
  ]);
  assert.throws(() => snapshot([], '17/12/2026'), /date/);
});

test('the CSV reads back what it wrote, and a second run on one day replaces that day', () => {
  const day1 = snapshot([release('v1', { 'PlayPets_1_linux-x64.deb': 4 })], '2026-12-17');
  const csv = formatCsv(day1);
  assert.equal(csv, 'date,source,platform,kind,total\n2026-12-17,github,linux,app,4\n');
  assert.deepEqual(parseCsv(csv), day1);
  assert.deepEqual(parseCsv(''), []);
  const again = snapshot([release('v1', { 'PlayPets_1_linux-x64.deb': 6 })], '2026-12-17');
  const next = snapshot([release('v1', { 'PlayPets_1_linux-x64.deb': 9 })], '2026-12-18');
  const rows = mergeSnapshot(mergeSnapshot(day1, again), next);
  assert.deepEqual(
    rows.map(row => `${row.date} ${row.total}`),
    ['2026-12-17 6', '2026-12-18 9'],
  );
  assert.throws(() => parseCsv('date,total\n2026-12-17,4\n'), /header/);
});

test('the series gives each day its totals and what came since the day before, gaps included', () => {
  const rows = [
    ...snapshot([release('v1', { 'P_macos-universal.dmg': 10, 'P_linux-x64.deb': 5 })], '2026-12-17'),
    ...snapshot([release('v1', { 'P_macos-universal.dmg': 12, 'P_linux-x64.deb': 8 })], '2026-12-18'),
    // A missed day: the next run's difference covers both days.
    ...snapshot(
      [release('v1', { 'P_macos-universal.dmg': 15, 'P_linux-x64.deb': 8, 'P_macos-universal.app.tar.gz': 2 })],
      '2026-12-20',
    ),
  ];
  assert.deepEqual(series(rows), [
    { date: '2026-12-17', macos: 10, windows: 0, linux: 5, other: 0, total: 15, updates: 0, added: null },
    { date: '2026-12-18', macos: 12, windows: 0, linux: 8, other: 0, total: 20, updates: 0, added: 5 },
    { date: '2026-12-20', macos: 15, windows: 0, linux: 8, other: 0, total: 23, updates: 2, added: 3 },
  ]);
});

test('the chart draws the totals over time and stays readable on a dark page', () => {
  const days = series([
    ...snapshot([release('v1', { 'P_macos-universal.dmg': 10, 'P_windows-x64-setup.exe': 4 })], '2026-12-17'),
    ...snapshot([release('v1', { 'P_macos-universal.dmg': 14, 'P_windows-x64-setup.exe': 9 })], '2026-12-18'),
  ]);
  const svg = renderChart(days);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /<rect [^>]*fill="#fff/);
  for (const label of ['Total', 'macOS', 'Windows', 'Linux', '2026-12-17', '2026-12-18'])
    assert.ok(svg.includes(label), label);
  assert.match(svg, /<polyline /);
  // Below the totals, a bar for what the second day added (9 + 14 - 4 - 10 = 9).
  assert.match(svg, /Added since the snapshot before/);
  assert.match(svg, /<rect [^>]*fill="#d9a441"/);
  // One day is a point, not an empty plot.
  assert.match(renderChart(days.slice(0, 1)), /<circle /);
  assert.doesNotMatch(svg, /NaN|undefined/);
});

test('the README shows the chart, the latest totals and the last days, and says what counts', () => {
  const rows = [];
  for (const [date, count] of [
    ['2026-12-01', 100],
    ['2026-12-10', 130],
    ['2026-12-17', 150],
  ])
    rows.push(...snapshot([release('v1', { 'P_windows-x64-setup.exe': count })], date));
  const readme = renderReadme(series(rows), 'gaerae/playpets');
  assert.match(readme, /^# PlayPets downloads\n/);
  assert.match(readme, /!\[[^\]]+\]\(downloads\.svg\)/);
  assert.match(readme, /\| Total \| 150 \| the first release \|/);
  // The last 7 days start from the newest snapshot at least 7 days older: 2026-12-10.
  assert.match(readme, /\| Last 7 days \| 20 \| 2026-12-10 \|/);
  // No snapshot is 30 days old yet, so the row says it counts from the first one.
  assert.match(readme, /\| Last 30 days \| 50 \| 2026-12-01, the first snapshot \|/);
  assert.match(readme, /scripts\/stats\.mjs/);
  assert.match(readme, /in-app update/i);
  assert.doesNotMatch(readme, /undefined|NaN/);
});

test('the stats workflow runs daily, writes only the stats branch, and keeps its token off the checkout', () => {
  const workflow = readFileSync('.github/workflows/stats.yml', 'utf8');
  assert.match(workflow, /schedule:\n\s+- cron: '\d+ \d+ \* \* \*'/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /\n {4}permissions:\n {6}contents: write\n/);
  assert.match(workflow, /node scripts\/stats\.mjs/);
  assert.match(workflow, /HEAD:refs\/heads\/stats\b/);
  assert.doesNotMatch(workflow, /HEAD:(?:refs\/heads\/)?main\b/);
  assert.doesNotMatch(workflow, /secrets\./);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.scripts.stats, 'node scripts/stats.mjs');
});
