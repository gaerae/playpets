// Download counts, one snapshot a day, kept in a folder: in CI the `stats` branch
// (.github/workflows/stats.yml); by hand, any ignored folder.
//
//   node scripts/stats.mjs store <file>     the Store's numbers to a JSON file (needs STORE_*)
//   node scripts/stats.mjs traffic <file>   the repository's 14 days of views, clones and where
//                                           visitors came from (needs STATS_TOKEN; none, no file)
//   node scripts/stats.mjs <folder> [store file] [traffic file]
//                                           today's GitHub counts and stars, with the Store's
//                                           numbers and the traffic when their files are there
//
// The folder keeps downloads.csv, files.csv, community.csv, traffic.csv, store.json and
// traffic.json, and gets downloads.svg, README.md and summary.json made again from them. GH_TOKEN
// is optional (a public repository answers 60 unauthenticated requests an hour); STATS_TOKEN is a
// fine-grained token with Administration: read on this repository, which the traffic needs;
// GITHUB_REPOSITORY names the repository (default gaerae/playpets); STATS_DATE overrides today (UTC).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import {
  fileSnapshot,
  formatCsv,
  formatTable,
  installerTable,
  mergeByDate,
  mergeFiles,
  mergeSnapshot,
  parseCsv,
  parseTable,
  releaseTable,
  replaceSource,
  series,
  snapshot,
  storeRows,
  trafficRows,
} from './stats-lib.mjs';
import { renderChart, renderReadme, summarize } from './stats-report.mjs';
import { fetchStore } from './stats-store.mjs';

const [target, storeFile, trafficFile] = process.argv.slice(2);
if (!target) {
  console.error(
    'usage: node scripts/stats.mjs store <file> | traffic <file> | node scripts/stats.mjs <folder> [store file] [traffic file]',
  );
  process.exit(2);
}
const repo = process.env.GITHUB_REPOSITORY || 'gaerae/playpets';
const date = process.env.STATS_DATE || new Date().toISOString().slice(0, 10);
const read = path => (existsSync(path) ? readFileSync(path, 'utf8') : '');

if (target === 'store') {
  if (!storeFile) throw new Error('usage: node scripts/stats.mjs store <file>');
  const store = await fetchStore(process.env, { today: date });
  mkdirSync(dirname(storeFile), { recursive: true });
  writeFileSync(storeFile, `${JSON.stringify(store, null, 2)}\n`);
  const total = store.daily.reduce((sum, day) => sum + day.count, 0);
  console.log(`Microsoft Store through ${store.through ?? 'no day yet'}: ${total} acquisitions`);
  process.exit(0);
}

async function github(path, token = process.env.GH_TOKEN) {
  const headers = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`https://api.github.com/repos/${repo}${path}`, { headers });
  if (!response.ok) throw new Error(`GitHub ${path.split('?')[0] || 'repository'}: HTTP ${response.status}`);
  return response.json();
}

if (target === 'traffic') {
  if (!storeFile) throw new Error('usage: node scripts/stats.mjs traffic <file>');
  const token = process.env.STATS_TOKEN;
  if (!token) {
    console.log('No STATS_TOKEN: the repository traffic is left out.');
    process.exit(0);
  }
  const [views, clones, referrers] = await Promise.all(
    ['views', 'clones', 'popular/referrers'].map(path => github(`/traffic/${path}`, token)),
  );
  const traffic = {
    through: date,
    days: trafficRows(views, clones),
    views: { count: views.count, uniques: views.uniques },
    referrers: referrers.map(({ referrer, count, uniques }) => ({ referrer, count, uniques })),
  };
  mkdirSync(dirname(storeFile), { recursive: true });
  writeFileSync(storeFile, `${JSON.stringify(traffic, null, 2)}\n`);
  console.log(`Repository traffic to ${date}: ${traffic.views.uniques} unique visitors in 14 days`);
  process.exit(0);
}

async function releases() {
  const all = [];
  for (let page = 1; ; page++) {
    const batch = await github(`/releases?per_page=100&page=${page}`);
    all.push(...batch);
    if (batch.length < 100) return all;
  }
}

// What the Store job read, checked before it is believed: today's file, or the one kept from the last run.
function storeNumbers() {
  const fresh = storeFile && existsSync(storeFile) ? JSON.parse(readFileSync(storeFile, 'utf8')) : null;
  if (fresh) {
    const ok =
      Array.isArray(fresh.daily) &&
      fresh.daily.every(day => /^\d{4}-\d{2}-\d{2}$/.test(day.date) && Number.isInteger(day.count) && day.count >= 0);
    if (!ok) throw new Error('The Store file has no daily acquisitions');
    return { fresh: true, ...fresh };
  }
  const kept = read(join(target, 'store.json'));
  return kept ? { fresh: false, ...JSON.parse(kept) } : null;
}

// What the traffic job read today, or what was kept from the last run that had it.
function trafficNumbers() {
  const fresh = trafficFile && existsSync(trafficFile) ? JSON.parse(readFileSync(trafficFile, 'utf8')) : null;
  if (fresh && !(Array.isArray(fresh.days) && Array.isArray(fresh.referrers) && fresh.views))
    throw new Error('The traffic file has no days, views or referrers');
  const kept = read(join(target, 'traffic.json'));
  // traffic.json keeps the last 14-day window; its days live in traffic.csv.
  return fresh ?? (kept ? { ...JSON.parse(kept), days: [] } : null);
}

const COMMUNITY = ['date', 'stars', 'forks', 'watchers'];
const FILES = ['date', 'release', 'file', 'total'];
const TRAFFIC = ['date', 'views', 'visitors', 'clones', 'cloners'];
mkdirSync(target, { recursive: true });
const [published, repository] = await Promise.all([releases(), github('')]);

let rows = mergeSnapshot(parseCsv(read(join(target, 'downloads.csv'))), snapshot(published, date));
const store = storeNumbers();
if (store?.fresh) rows = replaceSource(rows, 'store', storeRows(store.daily));
const files = mergeFiles(parseTable(read(join(target, 'files.csv')), FILES), fileSnapshot(published, date));
const traffic = trafficNumbers();
const trafficDays = traffic
  ? mergeByDate(parseTable(read(join(target, 'traffic.csv')), TRAFFIC), traffic.days)
  : parseTable(read(join(target, 'traffic.csv')), TRAFFIC);
const community = [
  ...parseTable(read(join(target, 'community.csv')), COMMUNITY).filter(row => row.date !== date),
  { date, stars: repository.stargazers_count, forks: repository.forks_count, watchers: repository.subscribers_count },
].sort((a, b) => a.date.localeCompare(b.date));

const extras = store
  ? {
      through: store.through ?? null,
      markets: store.markets ?? null,
      clients: store.clients ?? null,
      funnel: store.funnel ?? null,
      ratings: store.ratings ?? null,
    }
  : null;
const days = series(rows);
const data = {
  days,
  releases: releaseTable(published, date),
  installers: installerTable(published),
  traffic: traffic ? { ...traffic, days: trafficDays } : null,
  markets: extras?.markets ?? null,
  clients: extras?.clients ?? null,
  funnel: extras?.funnel ?? null,
  ratings: extras?.ratings ?? null,
  community,
  storeThrough: extras?.through ?? null,
  repo,
};

writeFileSync(join(target, 'downloads.csv'), formatCsv(rows));
writeFileSync(join(target, 'files.csv'), formatTable(FILES, files));
writeFileSync(join(target, 'community.csv'), formatTable(COMMUNITY, community));
if (traffic) {
  writeFileSync(join(target, 'traffic.csv'), formatTable(TRAFFIC, trafficDays));
  const window = { through: traffic.through, views: traffic.views, referrers: traffic.referrers };
  writeFileSync(join(target, 'traffic.json'), `${JSON.stringify(window, null, 2)}\n`);
}
if (extras) writeFileSync(join(target, 'store.json'), `${JSON.stringify(extras, null, 2)}\n`);
writeFileSync(join(target, 'downloads.svg'), renderChart(days, data.releases));
writeFileSync(join(target, 'README.md'), renderReadme(data));
const summary = summarize(data);
writeFileSync(join(target, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

const storeNote = !store
  ? 'no Store numbers yet'
  : store.fresh
    ? `the Store through ${store.through}`
    : 'the Store kept from the last run';
console.log(`${date}: ${summary.total} downloads (GitHub ${summary.github.total}, ${storeNote})`);
