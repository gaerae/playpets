// Counts the downloads of every published release's files and records today's snapshot in a
// folder: downloads.csv (kept), downloads.svg and README.md (made again from it). In CI the folder
// is the `stats` branch (.github/workflows/stats.yml); by hand, any ignored folder.
//
//   node scripts/stats.mjs <folder>
//
// GH_TOKEN is optional (a public repository answers 60 unauthenticated requests an hour).
// GITHUB_REPOSITORY names the repository (default gaerae/playpets); STATS_DATE overrides today (UTC).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { formatCsv, mergeSnapshot, parseCsv, renderChart, renderReadme, series, snapshot } from './stats-lib.mjs';

const folder = process.argv[2];
if (!folder) {
  console.error('usage: node scripts/stats.mjs <folder>');
  process.exit(2);
}
const repo = process.env.GITHUB_REPOSITORY || 'gaerae/playpets';
const date = process.env.STATS_DATE || new Date().toISOString().slice(0, 10);

async function releases() {
  const headers = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (process.env.GH_TOKEN) headers.authorization = `Bearer ${process.env.GH_TOKEN}`;
  const all = [];
  for (let page = 1; ; page++) {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`, {
      headers,
    });
    if (!response.ok) throw new Error(`GitHub releases: HTTP ${response.status}`);
    const batch = await response.json();
    all.push(...batch);
    if (batch.length < 100) return all;
  }
}

const csvPath = join(folder, 'downloads.csv');
mkdirSync(folder, { recursive: true });
const rows = mergeSnapshot(
  existsSync(csvPath) ? parseCsv(readFileSync(csvPath, 'utf8')) : [],
  snapshot(await releases(), date),
);
const days = series(rows);
writeFileSync(csvPath, formatCsv(rows));
writeFileSync(join(folder, 'downloads.svg'), renderChart(days));
writeFileSync(join(folder, 'README.md'), renderReadme(days, repo));
const latest = days.at(-1);
const change = latest.added === null ? 'the first snapshot' : `${latest.added} since the snapshot before`;
console.log(`${date}: ${latest.total} app downloads, ${change}`);
