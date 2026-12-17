// Download counts of the release files, kept as one snapshot a day: which files count, the CSV
// they are kept in, and the chart and README made from them. Plain functions
// (tests/stats.test.mjs); scripts/stats.mjs fetches the releases and writes the files.

const HEADER = ['date', 'source', 'platform', 'kind', 'total'];
const PLATFORMS = ['macos', 'windows', 'linux', 'other'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

// What a release file is, or null when nobody installs it: the updater's latest.json, checksums,
// signatures and the Linux source lists are read, not installed.
export function classifyAsset(name) {
  if (/\.(json|txt|sig)$/i.test(name)) return null;
  if (/macos/i.test(name)) return { platform: 'macos', kind: /\.app\.tar\.gz$/i.test(name) ? 'update' : 'app' };
  if (/windows/i.test(name)) return { platform: 'windows', kind: 'app' };
  if (/linux/i.test(name)) return { platform: 'linux', kind: 'app' };
  // A new kind of file is counted apart rather than lost.
  return { platform: 'other', kind: 'app' };
}

// GitHub keeps only each file's running total, so a day's snapshot is every published release's
// files added up by system and kind.
export function snapshot(releases, date) {
  if (!DATE.test(date)) throw new Error(`snapshot date must be YYYY-MM-DD, got ${date}`);
  const totals = new Map();
  for (const release of releases) {
    if (release.draft) continue;
    for (const asset of release.assets ?? []) {
      const found = classifyAsset(asset.name);
      if (!found) continue;
      const key = `${found.platform}\t${found.kind}`;
      totals.set(key, (totals.get(key) ?? 0) + (asset.download_count ?? 0));
    }
  }
  return [...totals]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, total]) => {
      const [platform, kind] = key.split('\t');
      return { date, source: 'github', platform, kind, total };
    });
}

export function formatCsv(rows) {
  return [HEADER, ...rows.map(row => HEADER.map(field => row[field]))].map(line => line.join(',')).join('\n') + '\n';
}

export function parseCsv(text) {
  const lines = text.split('\n').filter(Boolean);
  if (!lines.length) return [];
  if (lines[0] !== HEADER.join(',')) throw new Error(`downloads.csv header must be ${HEADER.join(',')}`);
  return lines.slice(1).map(line => {
    const [date, source, platform, kind, total] = line.split(',');
    return { date, source, platform, kind, total: Number(total) };
  });
}

// A run again on the same day replaces that day's snapshot; the rows stay in date order.
export function mergeSnapshot(rows, next) {
  const dates = new Set(next.map(row => row.date));
  return [...rows.filter(row => !dates.has(row.date)), ...next].sort((a, b) => a.date.localeCompare(b.date));
}

// One entry a day: each system's app downloads, their total, the macOS in-app updates, and what
// the total gained since the snapshot before (null for the first). A missed day leaves no entry,
// and the next day's gain covers it.
export function series(rows) {
  const days = new Map();
  for (const row of rows) {
    if (row.source !== 'github') continue;
    const day = days.get(row.date) ?? { date: row.date, macos: 0, windows: 0, linux: 0, other: 0, updates: 0 };
    if (row.kind === 'update') day.updates += row.total;
    else day[PLATFORMS.includes(row.platform) ? row.platform : 'other'] += row.total;
    days.set(row.date, day);
  }
  let before = null;
  return [...days.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(day => {
      const total = day.macos + day.windows + day.linux + day.other;
      const entry = { ...day, total, added: before === null ? null : total - before };
      before = total;
      return entry;
    });
}

const LINES = [
  { key: 'total', label: 'Total', color: '#3b2f2f', width: 3 },
  { key: 'macos', label: 'macOS', color: '#d08a1e', width: 2 },
  { key: 'windows', label: 'Windows', color: '#2f7fb8', width: 2 },
  { key: 'linux', label: 'Linux', color: '#4f9a5b', width: 2 },
  { key: 'other', label: 'Other', color: '#8a7f99', width: 2 },
];

// A round number at or above the highest total, so the top line of the grid reads plainly.
function ceiling(value) {
  if (value <= 10) return 10;
  const step = 10 ** Math.floor(Math.log10(value));
  for (const factor of [1, 2, 2.5, 5, 10]) if (factor * step >= value) return factor * step;
  return 10 * step;
}

// Two panels on one white card (it reads the same on GitHub's light and dark pages): the running
// totals, one line per system and one for all, and below them what each snapshot added.
export function renderChart(days) {
  const width = 760;
  const height = 520;
  const left = 64;
  const right = 24;
  const plotWidth = width - left - right;
  const totals = { top: 76, height: 220 };
  const added = { top: 356, height: 110 };
  const lines = LINES.filter(line => line.key !== 'other' || days.some(day => day.other > 0));
  const times = days.map(day => Date.parse(`${day.date}T00:00:00Z`));
  const first = times[0] ?? 0;
  const span = Math.max(DAY, (times.at(-1) ?? 0) - first);
  const x = time => (days.length > 1 ? left + ((time - first) / span) * plotWidth : left + plotWidth / 2);
  const round = value => Math.round(value * 10) / 10;
  const text = (tx, ty, body, anchor = 'start', extra = '') =>
    `<text x="${round(tx)}" y="${round(ty)}" text-anchor="${anchor}"${extra}>${body}</text>`;
  const grid = (panel, max) => {
    const y = value => panel.top + panel.height - (value / max) * panel.height;
    const out = [];
    for (const fraction of [0, 0.5, 1]) {
      const gy = y(max * fraction);
      out.push(
        `<line x1="${left}" y1="${round(gy)}" x2="${width - right}" y2="${round(gy)}" stroke="#eee5d6"/>`,
        text(left - 8, gy + 4, String(Math.round(max * fraction)), 'end', ' fill="#7a6a5a"'),
      );
    }
    return [y, out];
  };

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12" fill="#3b2f2f">`,
    `<rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="#fffdf8" stroke="#e6dccb"/>`,
    text(left, 28, 'PlayPets downloads from GitHub releases', 'start', ' font-size="15" font-weight="600"'),
    text(left, totals.top - 22, 'Running total', 'start', ' font-weight="600"'),
  ];

  const [yTotal, totalGrid] = grid(totals, ceiling(Math.max(0, ...days.map(day => day.total))));
  parts.push(...totalGrid);
  let legend = left + 110;
  for (const line of lines) {
    parts.push(
      `<rect x="${legend}" y="${totals.top - 28}" width="12" height="4" rx="2" fill="${line.color}"/>`,
      text(legend + 16, totals.top - 22, line.label),
    );
    legend += 86;
    const points = days.map((day, index) => `${round(x(times[index]))},${round(yTotal(day[line.key]))}`);
    if (days.length > 1)
      parts.push(
        `<polyline points="${points.join(' ')}" fill="none" stroke="${line.color}" stroke-width="${line.width}" stroke-linejoin="round" stroke-linecap="round"/>`,
      );
    const [lx, ly] = (points.at(-1) ?? `${x(first)},${yTotal(0)}`).split(',');
    parts.push(`<circle cx="${lx}" cy="${ly}" r="${line.width + 1}" fill="${line.color}"/>`);
  }

  // A missed day leaves a gap, and the next bar holds both days.
  parts.push(text(left, added.top - 16, 'Added since the snapshot before', 'start', ' font-weight="600"'));
  const [yAdded, addedGrid] = grid(added, ceiling(Math.max(0, ...days.map(day => day.added ?? 0))));
  parts.push(...addedGrid);
  const bar = Math.max(2, Math.min(18, (plotWidth / (span / DAY + 1)) * 0.7));
  days.forEach((day, index) => {
    if (day.added === null || day.added <= 0) return;
    const top = yAdded(day.added);
    parts.push(
      `<rect x="${round(x(times[index]) - bar / 2)}" y="${round(top)}" width="${round(bar)}" height="${round(added.top + added.height - top)}" rx="1.5" fill="#d9a441"/>`,
    );
  });

  const labelled = days.length > 1 ? [0, Math.floor((days.length - 1) / 2), days.length - 1] : [0];
  for (const index of new Set(labelled)) {
    const anchor = days.length === 1 ? 'middle' : index === 0 ? 'start' : index === days.length - 1 ? 'end' : 'middle';
    parts.push(text(x(times[index]), height - 26, days[index].date, anchor, ' fill="#7a6a5a"'));
  }
  parts.push('</svg>');
  return parts.join('\n') + '\n';
}

// What the total gained over the last `span` days: from the newest snapshot at least that old,
// or from the first snapshot while none is old enough yet.
function gained(days, span) {
  const latest = days.at(-1);
  const cutoff = Date.parse(`${latest.date}T00:00:00Z`) - span * DAY;
  const old = days.filter(day => Date.parse(`${day.date}T00:00:00Z`) <= cutoff).at(-1);
  if (old) return [latest.total - old.total, old.date];
  if (days.length > 1) return [latest.total - days[0].total, `${days[0].date}, the first snapshot`];
  return ['—', 'no earlier snapshot yet'];
}

export function renderReadme(days, repo) {
  const code = path => `[\`${path}\`](https://github.com/${repo}/blob/main/${path})`;
  const lines = [
    '# PlayPets downloads',
    '',
    `Downloads of PlayPets from its GitHub releases, counted once a day by ${code('.github/workflows/stats.yml')} with ${code('scripts/stats.mjs')}. This branch holds only the data and shares no history with \`main\`.`,
    '',
    '![PlayPets downloads from GitHub releases over time](downloads.svg)',
    '',
  ];
  const latest = days.at(-1);
  if (!latest) return [...lines, 'No snapshot yet.', ''].join('\n');
  const [week, weekFrom] = gained(days, 7);
  const [month, monthFrom] = gained(days, 30);
  lines.push(
    `Latest snapshot: ${latest.date} (UTC).`,
    '',
    '| | Downloads | Counted from |',
    '| --- | ---: | --- |',
    `| Total | ${latest.total} | the first release |`,
    `| Last 7 days | ${week} | ${weekFrom} |`,
    `| Last 30 days | ${month} | ${monthFrom} |`,
    '',
    '| System | Downloads |',
    '| --- | ---: |',
    `| macOS | ${latest.macos} |`,
    `| Windows | ${latest.windows} |`,
    `| Linux | ${latest.linux} |`,
    ...(latest.other ? [`| Other files | ${latest.other} |`] : []),
    `| macOS in-app updates (not in the total) | ${latest.updates} |`,
    '',
    '## Recent days',
    '',
    '| Date | Total | Since the snapshot before |',
    '| --- | ---: | ---: |',
    ...days
      .slice(-14)
      .reverse()
      .map(day => `| ${day.date} | ${day.total} | ${day.added === null ? '—' : day.added} |`),
    '',
    '## What counts',
    '',
    '- The installers: the macOS `.dmg`, the Windows `-setup.exe` and the Linux `.AppImage` and `.deb`.',
    '- winget and Homebrew install from these same files, so their installs are in the counts.',
    '- An in-app update on Windows or Linux downloads the same installer, so it is counted too. On macOS the in-app update is its own file (`.app.tar.gz`), shown on its own line.',
    "- Left out: `latest.json` (the updater's check), checksums, signatures and source lists.",
    '- Microsoft Store installs are not here yet.',
    '- GitHub counts every download, repeated and automated ones included.',
    '- `downloads.csv` has one row per day, source, system and kind, with the running total.',
    '',
  );
  return lines.join('\n');
}
