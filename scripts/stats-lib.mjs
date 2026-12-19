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

// Something fetches every file of a release alike (old releases show about one download on each),
// and Linux has four files a release against macOS's one. The smallest count among a release's
// app files is taken as that floor; with fewer than three files there is nothing to read it from.
const FLOOR_FILES = 3;
const SYSTEMS = ['macOS', 'Windows x64', 'Windows arm64', 'Linux x64', 'Linux arm64', 'Other'];
const SYSTEM_NAMES = { macos: 'macOS', windows: 'Windows', linux: 'Linux', other: 'Other' };

function appFiles(release) {
  const files = (release.assets ?? [])
    .map(asset => ({ name: asset.name, count: asset.download_count ?? 0, found: classifyAsset(asset.name) }))
    .filter(file => file.found?.kind === 'app');
  const floor = files.length >= FLOOR_FILES ? Math.min(...files.map(file => file.count)) : 0;
  return { files, floor };
}

const systemOf = ({ name, found }) =>
  found.platform === 'windows' || found.platform === 'linux'
    ? `${SYSTEM_NAMES[found.platform]} ${/arm64|aarch64/i.test(name) ? 'arm64' : 'x64'}`
    : SYSTEM_NAMES[found.platform];

// App downloads of every published release by system and kind of machine, raw and beyond each
// release's floor.
export function systemTable(releases) {
  const totals = new Map();
  for (const release of releases) {
    if (release.draft) continue;
    const { files, floor } = appFiles(release);
    for (const file of files) {
      const row = totals.get(systemOf(file)) ?? { downloads: 0, beyondFloor: 0 };
      row.downloads += file.count;
      row.beyondFloor += Math.max(0, file.count - floor);
      totals.set(systemOf(file), row);
    }
  }
  return SYSTEMS.filter(system => totals.has(system)).map(system => ({ system, ...totals.get(system) }));
}

// Each published release, newest first: its app downloads, the floor taken off each of its files,
// and how many days it was the newest.
export function releaseTable(releases, today) {
  const published = releases
    .filter(release => !release.draft && release.published_at)
    .map(release => {
      const { files, floor } = appFiles(release);
      const downloads = files.reduce((sum, file) => sum + file.count, 0);
      return {
        tag: release.tag_name,
        published: release.published_at.slice(0, 10),
        downloads,
        floor,
        beyondFloor: files.reduce((sum, file) => sum + Math.max(0, file.count - floor), 0),
        // The updater reads the newest release's latest.json, so this is the checks made while it
        // was the newest; a release from before the updater has none.
        checks: (release.assets ?? []).find(asset => asset.name === 'latest.json')?.download_count ?? null,
      };
    })
    .sort((a, b) => b.published.localeCompare(a.published));
  return published.map((release, index) => {
    const until = index === 0 ? today : published[index - 1].published;
    const days = Math.max(1, Math.round((dayOf(until) - dayOf(release.published)) / DAY));
    const perDay = value => Math.round((value / days) * 10) / 10;
    return {
      ...release,
      days,
      perDay: perDay(release.beyondFloor),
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
