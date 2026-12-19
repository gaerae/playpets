// Download counts kept as one snapshot a day: which release files count, the tables they are kept
// in, and the day-by-day series the report is drawn from. Plain functions (tests/stats.test.mjs);
// scripts/stats.mjs fetches, stats-store.mjs reads the Store, stats-report.mjs writes the report.

const HEADER = ['date', 'source', 'platform', 'kind', 'total'];
const PLATFORMS = ['macos', 'windows', 'linux', 'other'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const DAY = 86_400_000;

export const dayOf = date => Date.parse(`${date}T00:00:00Z`);
export const shiftDate = (date, days) => new Date(dayOf(date) + days * DAY).toISOString().slice(0, 10);

// What a release file is, or null when nobody installs it. latest.json is what the updater reads
// on start and every six hours, so its count follows use; checksums, signatures and the Linux
// source lists are read, not installed.
export function classifyAsset(name) {
  if (name === 'latest.json') return { platform: 'all', kind: 'check' };
  if (/\.(json|txt|sig)$/i.test(name)) return null;
  if (/macos/i.test(name)) return { platform: 'macos', kind: /\.app\.tar\.gz$/i.test(name) ? 'update' : 'app' };
  if (/windows/i.test(name)) return { platform: 'windows', kind: 'app' };
  if (/linux/i.test(name)) return { platform: 'linux', kind: 'app' };
  // A new kind of file is counted apart rather than lost.
  return { platform: 'other', kind: 'app' };
}

const order = (a, b) =>
  a.date.localeCompare(b.date) ||
  a.source.localeCompare(b.source) ||
  a.platform.localeCompare(b.platform) ||
  a.kind.localeCompare(b.kind);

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
    .map(([key, total]) => {
      const [platform, kind] = key.split('\t');
      return { date, source: 'github', platform, kind, total };
    })
    .sort(order);
}

// Each installer by system, machine and package. Every file is a way of installing with people of
// its own, so each keeps its own row, and GitHub's counts are download events, shown as counted.
const SYSTEM_NAMES = { macos: 'macOS', windows: 'Windows', linux: 'Linux', other: 'Other' };
const ORDER = ['macOS', 'Windows', 'Linux', 'Other'];

function installerOf(name) {
  const found = classifyAsset(name);
  if (found?.kind !== 'app') return null;
  const system = SYSTEM_NAMES[found.platform];
  const arch = found.platform === 'macos' ? 'universal' : /arm64|aarch64/i.test(name) ? 'arm64' : 'x64';
  const format = /\.appimage$/i.test(name) ? 'AppImage' : (name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? 'file');
  return { system, arch, format };
}

export function installerTable(releases) {
  const rows = new Map();
  for (const release of releases) {
    if (release.draft) continue;
    for (const asset of release.assets ?? []) {
      const installer = installerOf(asset.name);
      if (!installer) continue;
      const key = `${installer.system}\t${installer.arch}\t${installer.format}`;
      const row = rows.get(key) ?? { ...installer, downloads: 0 };
      row.downloads += asset.download_count ?? 0;
      rows.set(key, row);
    }
  }
  const arch = { universal: 0, x64: 1, arm64: 2 };
  return [...rows.values()].sort(
    (a, b) =>
      ORDER.indexOf(a.system) - ORDER.indexOf(b.system) ||
      (arch[a.arch] ?? 3) - (arch[b.arch] ?? 3) ||
      a.format.localeCompare(b.format),
  );
}

// Every file of every published release, today: the history the totals cannot show, such as
// something fetching all of a release's files on one day.
export function fileSnapshot(releases, date) {
  if (!DATE.test(date)) throw new Error(`snapshot date must be YYYY-MM-DD, got ${date}`);
  return releases
    .filter(release => !release.draft)
    .flatMap(release =>
      (release.assets ?? []).map(asset => ({
        date,
        release: release.tag_name,
        file: asset.name,
        total: asset.download_count ?? 0,
      })),
    )
    .sort((a, b) => a.release.localeCompare(b.release) || a.file.localeCompare(b.file));
}

// A file gets a row only on a day its count moved, so old releases cost nothing; a run again on
// the same day replaces that day.
export function mergeFiles(rows, next) {
  const dates = new Set(next.map(row => row.date));
  const kept = rows.filter(row => !dates.has(row.date));
  const last = new Map();
  for (const row of kept) last.set(`${row.release}\t${row.file}`, row.total);
  const moved = next.filter(row => last.get(`${row.release}\t${row.file}`) !== row.total);
  return [...kept, ...moved].sort(
    (a, b) => a.date.localeCompare(b.date) || a.release.localeCompare(b.release) || a.file.localeCompare(b.file),
  );
}

// GitHub keeps a repository's views and clones for 14 days, a day at a time.
export function trafficRows(views, clones) {
  const days = new Map();
  const day = date => days.get(date) ?? { date, views: 0, visitors: 0, clones: 0, cloners: 0 };
  for (const entry of views?.views ?? []) {
    const date = entry.timestamp.slice(0, 10);
    days.set(date, { ...day(date), views: entry.count, visitors: entry.uniques });
  }
  for (const entry of clones?.clones ?? []) {
    const date = entry.timestamp.slice(0, 10);
    days.set(date, { ...day(date), clones: entry.count, cloners: entry.uniques });
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

// Rows keyed by date: a date read again takes the newer row.
export function mergeByDate(rows, next) {
  const dates = new Set(next.map(row => row.date));
  return [...rows.filter(row => !dates.has(row.date)), ...next].sort((a, b) => a.date.localeCompare(b.date));
}

// Each published release, newest first: its installer downloads, its update checks, and how many
// days it was the newest.
export function releaseTable(releases, today) {
  const published = releases
    .filter(release => !release.draft && release.published_at)
    .map(release => ({
      tag: release.tag_name,
      published: release.published_at.slice(0, 10),
      downloads: (release.assets ?? []).reduce(
        (sum, asset) => (installerOf(asset.name) ? sum + (asset.download_count ?? 0) : sum),
        0,
      ),
      // The updater reads the newest release's latest.json, so this is the checks made while it
      // was the newest; a release from before the updater has none.
      checks: (release.assets ?? []).find(asset => asset.name === 'latest.json')?.download_count ?? null,
    }))
    .sort((a, b) => b.published.localeCompare(a.published));
  return published.map((release, index) => {
    const until = index === 0 ? today : published[index - 1].published;
    const days = Math.max(1, Math.round((dayOf(until) - dayOf(release.published)) / DAY));
    const perDay = value => Math.round((value / days) * 10) / 10;
    return {
      ...release,
      days,
      perDay: perDay(release.downloads),
      checksPerDay: release.checks === null ? null : perDay(release.checks),
    };
  });
}

// A small CSV: a field with a comma, a quote or a line break is quoted, and numbers read back as numbers.
const quote = value => (/[",\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value));

function fields(line) {
  const out = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') field += line[++i];
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      out.push(field);
      field = '';
    } else field += char;
  }
  out.push(field);
  return out;
}

export function formatTable(header, rows) {
  return [header.join(','), ...rows.map(row => header.map(name => quote(row[name])).join(','))].join('\n') + '\n';
}

export function parseTable(text, header) {
  const lines = text.split('\n').filter(Boolean);
  if (!lines.length) return [];
  if (lines[0] !== header.join(',')) throw new Error(`table header must be ${header.join(',')}`);
  return lines.slice(1).map(line => {
    const values = fields(line);
    return Object.fromEntries(
      header.map((name, i) => [name, /^-?\d+(\.\d+)?$/.test(values[i] ?? '') ? Number(values[i]) : (values[i] ?? '')]),
    );
  });
}

export const formatCsv = rows => formatTable(HEADER, [...rows].sort(order));
export const parseCsv = text => parseTable(text, HEADER);

// A run again on the same day replaces that day's GitHub snapshot.
export function mergeSnapshot(rows, next) {
  const dates = new Set(next.map(row => row.date));
  return [...rows.filter(row => row.source !== 'github' || !dates.has(row.date)), ...next].sort(order);
}

// The Store's whole history comes on every run, so its rows are replaced, not merged.
export function replaceSource(rows, source, next) {
  return [...rows.filter(row => row.source !== source), ...next].sort(order);
}

// The Store gives what each day added; it is kept as a running total like GitHub's.
export function storeRows(daily) {
  const byDate = new Map();
  for (const { date, count } of daily) byDate.set(date, (byDate.get(date) ?? 0) + count);
  let total = 0;
  return [...byDate]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, source: 'store', platform: 'windows', kind: 'app', total: (total += count) }));
}

// One entry for every day either source has, each source carried forward from its last value:
// GitHub by system (null before its first snapshot), the macOS updates, the update checks (null
// on a snapshot taken before they were counted), the
// Store (0 before its first install, null when it was never read), their total, and what each
// added since the entry before. `sampled` marks the days GitHub was actually read.
export function series(rows) {
  const github = new Map();
  const store = new Map();
  for (const row of rows) {
    if (row.source === 'store') store.set(row.date, row.total);
    if (row.source !== 'github') continue;
    const day = github.get(row.date) ?? { macos: 0, windows: 0, linux: 0, other: 0, updates: 0, checks: null };
    if (row.kind === 'update') day.updates += row.total;
    else if (row.kind === 'check') day.checks = (day.checks ?? 0) + row.total;
    else day[PLATFORMS.includes(row.platform) ? row.platform : 'other'] += row.total;
    github.set(row.date, day);
  }
  const dates = [...new Set([...github.keys(), ...store.keys()])].sort();
  let last = null;
  let storeTotal = store.size ? 0 : null;
  let before = null;
  return dates.map(date => {
    if (github.has(date)) last = github.get(date);
    if (store.has(date)) storeTotal = store.get(date);
    const githubTotal = last ? last.macos + last.windows + last.linux + last.other : null;
    const entry = {
      date,
      sampled: github.has(date),
      macos: last?.macos ?? null,
      windows: last?.windows ?? null,
      linux: last?.linux ?? null,
      other: last?.other ?? null,
      updates: last?.updates ?? null,
      checks: last?.checks ?? null,
      github: githubTotal,
      store: storeTotal,
      total: githubTotal === null ? null : githubTotal + (storeTotal ?? 0),
      addedGithub: githubTotal !== null && before?.github != null ? githubTotal - before.github : null,
      addedStore: storeTotal === null ? null : storeTotal - (before?.store ?? 0),
    };
    before = entry;
    return entry;
  });
}
