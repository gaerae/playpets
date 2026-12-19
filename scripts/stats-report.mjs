// What the download history says, and the files it is shown in: the insights worth acting on, the
// chart, the README and summary.json on the `stats` branch. Plain functions over the series from
// stats-lib.mjs (tests/stats.test.mjs); scripts/stats.mjs writes the files.

import { SITE_LANGS } from './site-content.mjs';
import { DAY, dayOf, shiftDate } from './stats-lib.mjs';

// homebrew/cask takes a cask from a repository with at least this many stars.
const HOMEBREW_STARS = 75;
// A language is worth adding once this share of Store installs comes from where it is spoken.
const LANGUAGE_SHARE = 5;
// Below this many acquisitions a market's share is noise: three installs can be 5% of sixty.
const LANGUAGE_MIN = 5;
// A Store average below this asks for a look at the reviews in Partner Center.
const LOW_RATING = 3.5;

// The main language of a Store market (ISO country code), as the site and app name languages.
const MARKET_LANGUAGE = {
  ...Object.fromEntries(['US', 'GB', 'CA', 'AU', 'NZ', 'IE', 'IN', 'PH', 'ZA', 'NG'].map(code => [code, 'en'])),
  KR: 'ko',
  JP: 'ja',
  CN: 'zh-hans',
  SG: 'zh-hans',
  TW: 'zh-hant',
  HK: 'zh-hant',
  MO: 'zh-hant',
  ...Object.fromEntries(['DE', 'AT', 'CH', 'LI'].map(code => [code, 'de'])),
  ...Object.fromEntries(['FR', 'BE', 'LU', 'MC'].map(code => [code, 'fr'])),
  ...Object.fromEntries(['ES', 'MX', 'AR', 'CO', 'CL', 'PE', 'VE', 'EC', 'UY'].map(code => [code, 'es'])),
  BR: 'pt-br',
  PT: 'pt',
  IT: 'it',
  NL: 'nl',
  RU: 'ru',
  UA: 'uk',
  PL: 'pl',
  CZ: 'cs',
  HU: 'hu',
  RO: 'ro',
  TR: 'tr',
  GR: 'el',
  SE: 'sv',
  NO: 'nb',
  DK: 'da',
  FI: 'fi',
  IL: 'he',
  ...Object.fromEntries(['SA', 'AE', 'EG', 'QA', 'KW'].map(code => [code, 'ar'])),
  TH: 'th',
  VN: 'vi',
  ID: 'id',
  MY: 'ms',
};

const round1 = value => Math.round(value * 10) / 10;
const escape = text => String(text).replace(/[<>&"]/g, char => `&#${char.charCodeAt(0)};`);
const cell = value => (value === null || value === undefined ? '—' : String(value));
const signed = value => (value > 0 ? `+${value}` : String(value));

// The newest entry at least `days` older than `date` that has `field`.
function baseline(days, date, field, gap = 7) {
  const cutoff = shiftDate(date, -gap);
  for (let i = days.length - 1; i >= 0; i--)
    if (days[i].date <= cutoff && days[i][field] !== null && days[i][field] !== undefined) return days[i];
  return null;
}
const newest = (days, field) =>
  [...days].reverse().find(day => day[field] !== null && day[field] !== undefined) ?? null;

// Store markets over the share worth a language, in a language the app does not speak yet.
export function languageSignals(markets) {
  const total = markets.reduce((sum, market) => sum + market.count, 0);
  if (!total) return [];
  return markets
    .filter(market => /^[A-Z]{2}$/.test(market.market))
    .map(market => ({
      market: market.market,
      count: market.count,
      share: round1((market.count / total) * 100),
      language: MARKET_LANGUAGE[market.market] ?? null,
    }))
    .filter(
      signal => signal.count >= LANGUAGE_MIN && signal.share >= LANGUAGE_SHARE && !SITE_LANGS.includes(signal.language),
    )
    .sort((a, b) => b.count - a.count || a.market.localeCompare(b.market));
}

// The few numbers worth acting on; each is null until there is enough history to say it.
// Shares of GitHub's installer downloads by system, as counted.
function installerShares(installers) {
  const by = { windows: 0, macos: 0, linux: 0 };
  for (const row of installers) {
    const key = row.system.toLowerCase();
    if (key in by) by[key] += row.downloads;
  }
  const total = by.windows + by.macos + by.linux;
  return total
    ? {
        windows: round1((by.windows / total) * 100),
        macos: round1((by.macos / total) * 100),
        linux: round1((by.linux / total) * 100),
      }
    : null;
}

// A running copy checks 20 seconds after it starts and then every six hours (src-tauri/src/update.rs):
// one open all day checks four or five times, one opened for a while once or twice. Store copies
// ask the Store, so this is the GitHub builds alone, and only those that check.
const copiesOf = checksPerDay =>
  checksPerDay === null ? null : { low: Math.round(checksPerDay / 4), high: Math.round(checksPerDay / 2) };

export function insights({
  days,
  releases = [],
  installers = [],
  traffic = null,
  markets,
  funnel,
  ratings,
  community = [],
}) {
  const last = newest(days, 'total');
  const base = last && baseline(days, last.date, 'total');
  const before = base && baseline(days, base.date, 'total');
  const week = base && {
    last: last.total - base.total,
    before: before ? base.total - before.total : null,
    change:
      before && base.total > before.total
        ? Math.round(((last.total - base.total) / (base.total - before.total) - 1) * 100)
        : null,
  };
  const storeWeek =
    base && last.store !== null && base.store !== null
      ? { last: last.store - base.store, before: before && before.store !== null ? base.store - before.store : null }
      : null;
  const mix =
    last && last.total > 0 && last.store !== null
      ? { github: round1((last.github / last.total) * 100), store: round1((last.store / last.total) * 100) }
      : null;

  const checked = newest(days, 'checks');
  const checkBase = checked && baseline(days, checked.date, 'checks');
  // A week of snapshots says it best; until then, the newest release out for three days or more.
  const checksPerDay = checkBase
    ? Math.round((checked.checks - checkBase.checks) / ((dayOf(checked.date) - dayOf(checkBase.date)) / DAY))
    : (releases.find(release => release.days >= 3 && release.checksPerDay !== null)?.checksPerDay ?? null);

  const latestStars = community.at(-1);
  const starsBase = latestStars && baseline(community, latestStars.date, 'stars');
  const settled = releases.filter(release => release.days >= 3);
  const bestRelease = (settled.length ? settled : releases).reduce(
    (best, release) => (!best || release.perDay > best.perDay ? release : best),
    null,
  );
  return {
    week,
    storeWeek,
    mix,
    checksPerDay,
    // The funnel's acquisitions disagree with the daily report (0 against 53 on the first read), so
    // only its page views, installs and users are kept.
    funnel:
      funnel && funnel.pageViews > 0
        ? { pageViews: funnel.pageViews, installs: funnel.installs, usage: funnel.usage }
        : null,
    rating:
      ratings && ratings.count > 0
        ? { count: ratings.count, average: ratings.average, low: ratings.average < LOW_RATING }
        : null,
    stars: latestStars
      ? {
          stars: latestStars.stars,
          week: starsBase ? latestStars.stars - starsBase.stars : null,
          needed: HOMEBREW_STARS,
          left: Math.max(0, HOMEBREW_STARS - latestStars.stars),
        }
      : null,
    bestRelease,
    copies: copiesOf(checksPerDay),
    installers: installerShares(installers),
    visitors: traffic?.views
      ? { days: 14, uniques: traffic.views.uniques, from: (traffic.referrers ?? []).slice(0, 3).map(r => r.referrer) }
      : null,
    languages: languageSignals(markets ?? []),
  };
}

// The newest total minus the newest one at least `gap` days older, and where it was counted from.
function gained(days, gap) {
  const last = newest(days, 'total');
  if (!last) return { value: null, from: 'no snapshot yet' };
  const base = baseline(days, last.date, 'total', gap);
  if (base) return { value: last.total - base.total, from: base.date };
  const first = days.find(day => day.total !== null);
  return first.date === last.date
    ? { value: null, from: 'no earlier snapshot yet' }
    : { value: last.total - first.total, from: `${first.date}, the first snapshot` };
}

const W = 760;
const H = 560;
const LEFT = 64;
const RIGHT = W - 32;
const TOP = { y: 104, h: 230 };
const BARS = { y: 392, h: 104 };
const COLORS = {
  total: '#4a3b2f',
  macos: '#7b6cbf',
  windows: '#2a9d8f',
  linux: '#e07a5f',
  other: '#9a8f80',
  store: '#6f8fc9',
  github: '#d9a441',
};

// When each source's history starts: GitHub only keeps running totals, so its line begins at the
// first daily snapshot, while the Store gives its whole history.
function since(days) {
  const github = days.find(day => day.github !== null)?.date;
  const store = days.find(day => day.store !== null && day.store > 0)?.date;
  const parts = [github && `GitHub releases from ${github}`, store && `the Microsoft Store from ${store}`].filter(
    Boolean,
  );
  return parts.length ? `${parts.join(', ')}, to ${days.at(-1).date}` : 'No snapshot yet';
}

function niceMax(value) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  for (const factor of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (factor * step >= value) return factor * step;
  return 10 * step;
}

// Running totals above, what each entry added below, the releases as dashed lines across both.
export function renderChart(days, releases = []) {
  const first = days[0]?.date;
  const last = days.at(-1)?.date;
  const span = first ? (dayOf(last) - dayOf(first)) / DAY : 0;
  const x = date => (span ? LEFT + ((dayOf(date) - dayOf(first)) / DAY / span) * (RIGHT - LEFT) : (LEFT + RIGHT) / 2);
  const lines = [
    ['total', 'Total'],
    ['macos', 'macOS'],
    ['windows', 'Windows'],
    ['linux', 'Linux'],
    ['store', 'Microsoft Store'],
    ...(days.some(day => day.other > 0) ? [['other', 'Other']] : []),
  ];
  const top = niceMax(Math.max(1, ...days.flatMap(day => lines.map(([key]) => day[key] ?? 0))));
  const y = value => TOP.y + TOP.h - (value / top) * TOP.h;
  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="-apple-system, Segoe UI, Helvetica, Arial, sans-serif">`,
    `<rect width="${W}" height="${H}" rx="16" fill="#fffdf8"/>`,
    `<text x="32" y="40" font-size="20" font-weight="700" fill="#4a3b2f">PlayPets downloads</text>`,
    `<text x="32" y="62" font-size="13" fill="#7a6a58">${escape(since(days))}</text>`,
  ];
  lines.forEach(([key, name], i) => {
    const lx = 32 + i * 112;
    out.push(
      `<rect x="${lx}" y="76" width="14" height="4" rx="2" fill="${COLORS[key]}"/>`,
      `<text x="${lx + 20}" y="82" font-size="12" fill="#4a3b2f">${name}</text>`,
    );
  });
  for (let i = 0; i <= 4; i++) {
    const value = (top / 4) * i;
    const gy = y(value).toFixed(1);
    out.push(
      `<line x1="${LEFT}" y1="${gy}" x2="${RIGHT}" y2="${gy}" stroke="#eadfce" stroke-width="1"/>`,
      `<text x="${LEFT - 8}" y="${(Number(gy) + 4).toFixed(1)}" font-size="11" fill="#7a6a58" text-anchor="end">${Math.round(value)}</text>`,
    );
  }
  // Releases inside the window, each named unless it would sit on the one before.
  let named = -Infinity;
  for (const release of [...releases].sort((a, b) => a.published.localeCompare(b.published))) {
    if (!first || release.published < first || release.published > last) continue;
    const rx = x(release.published).toFixed(1);
    out.push(
      `<line x1="${rx}" y1="${TOP.y}" x2="${rx}" y2="${BARS.y + BARS.h}" stroke="#c8b8a0" stroke-width="1" stroke-dasharray="3 4"/>`,
    );
    if (Number(rx) - named >= 44) {
      named = Number(rx);
      out.push(
        `<text x="${(Number(rx) + 3).toFixed(1)}" y="${TOP.y + 10}" font-size="10" fill="#9a8a76" stroke="#fffdf8" stroke-width="3" paint-order="stroke">${escape(release.tag.replace(/^v/, ''))}</text>`,
      );
    }
  }
  for (const [key] of lines) {
    const points = days.filter(day => day[key] !== null && day[key] !== undefined);
    if (!points.length) continue;
    const width = key === 'total' ? 3 : 2;
    if (points.length > 1)
      out.push(
        `<polyline fill="none" stroke="${COLORS[key]}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" points="${points.map(day => `${x(day.date).toFixed(1)},${y(day[key]).toFixed(1)}`).join(' ')}"/>`,
      );
    const end = points.at(-1);
    out.push(
      `<circle cx="${x(end.date).toFixed(1)}" cy="${y(end[key]).toFixed(1)}" r="${width + 1}" fill="${COLORS[key]}"/>`,
    );
  }

  // What each entry added: the Store below, GitHub stacked on it.
  const added = days.map(day => ({
    date: day.date,
    store: Math.max(0, day.addedStore ?? 0),
    github: Math.max(0, day.addedGithub ?? 0),
  }));
  const barTop = niceMax(Math.max(1, ...added.map(day => day.store + day.github)));
  const barWidth = Math.max(2, Math.min(14, ((RIGHT - LEFT) / (span + 1)) * 0.7));
  const by = value => (value / barTop) * BARS.h;
  out.push(
    `<text x="32" y="${BARS.y - 16}" font-size="13" font-weight="600" fill="#4a3b2f">Added each day</text>`,
    `<rect x="${RIGHT - 236}" y="${BARS.y - 26}" width="10" height="10" rx="2" fill="${COLORS.github}"/>`,
    `<text x="${RIGHT - 222}" y="${BARS.y - 17}" font-size="12" fill="#4a3b2f">GitHub releases</text>`,
    `<rect x="${RIGHT - 112}" y="${BARS.y - 26}" width="10" height="10" rx="2" fill="${COLORS.store}"/>`,
    `<text x="${RIGHT - 98}" y="${BARS.y - 17}" font-size="12" fill="#4a3b2f">Microsoft Store</text>`,
    `<line x1="${LEFT}" y1="${BARS.y + BARS.h}" x2="${RIGHT}" y2="${BARS.y + BARS.h}" stroke="#d8cab4" stroke-width="1"/>`,
    `<text x="${LEFT - 8}" y="${BARS.y + 4}" font-size="11" fill="#7a6a58" text-anchor="end">${barTop}</text>`,
  );
  for (const day of added) {
    const bx = (x(day.date) - barWidth / 2).toFixed(1);
    const base = BARS.y + BARS.h;
    if (day.store)
      out.push(
        `<rect x="${bx}" y="${(base - by(day.store)).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${by(day.store).toFixed(1)}" fill="${COLORS.store}"/>`,
      );
    if (day.github)
      out.push(
        `<rect x="${bx}" y="${(base - by(day.store) - by(day.github)).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${by(day.github).toFixed(1)}" fill="${COLORS.github}"/>`,
      );
  }
  // The first, middle and last dates.
  const marks = first ? [...new Set([first, days[Math.floor((days.length - 1) / 2)].date, last])] : [];
  marks.forEach((date, i) => {
    const anchor = marks.length === 1 ? 'middle' : i === 0 ? 'start' : i === marks.length - 1 ? 'end' : 'middle';
    out.push(
      `<text x="${x(date).toFixed(1)}" y="${BARS.y + BARS.h + 22}" font-size="11" fill="#7a6a58" text-anchor="${anchor}">${date}</text>`,
    );
  });
  out.push('</svg>');
  return out.join('\n') + '\n';
}

function insightLines(found, data) {
  const lines = [];
  if (found.week) {
    const against =
      found.week.change === null
        ? ''
        : `, ${signed(found.week.change)}% against the week before (${found.week.before})`;
    const store = found.storeWeek
      ? `; the Store brought ${found.storeWeek.last} of them, as far as it has reported`
      : '';
    lines.push(`- **This week:** ${found.week.last} new downloads${against}${store}.`);
  }
  if (found.mix)
    lines.push(
      `- **Where from:** ${found.mix.github}% from GitHub releases, ${found.mix.store}% from the Microsoft Store.`,
    );
  if (found.installers)
    lines.push(
      `- **Installers by system:** Windows ${found.installers.windows}%, macOS ${found.installers.macos}%, Linux ${found.installers.linux}% of GitHub's installer downloads. These are download events, not people: Windows and Linux in-app updates download the installer again, and every Store install is Windows too.`,
    );
  if (found.checksPerDay !== null)
    lines.push(
      `- **In use (estimate):** about ${found.checksPerDay} update checks a day from the GitHub builds, so about ${found.copies.low} to ${found.copies.high} copies open on a day. A copy checks 20 seconds after it starts and every six hours; Store copies and copies with updates off are not in it.`,
    );
  if (found.visitors) {
    const from = found.visitors.from.length ? `, most from ${found.visitors.from.join(', ')}` : '';
    lines.push(
      `- **Visitors:** ${found.visitors.uniques} unique visitors to the repository in the last ${found.visitors.days} days${from}.`,
    );
  }
  if (found.bestRelease)
    lines.push(
      `- **Fastest release:** ${found.bestRelease.tag}, ${found.bestRelease.perDay} installer downloads a day while it was the newest.`,
    );
  if (found.funnel)
    lines.push(
      `- **Store listing:** ${found.funnel.pageViews} Store page views, ${found.funnel.installs} installs and ${found.funnel.usage} people using it, by the Store's funnel report.`,
    );
  if (found.rating) {
    const look = found.rating.low ? ' Low: read the review in Partner Center and answer it there.' : '';
    lines.push(
      `- **Store rating:** ${found.rating.average} from ${found.rating.count} rating${found.rating.count === 1 ? '' : 's'}.${look}`,
    );
  }
  if (found.stars) {
    const week = found.stars.week === null ? '' : ` (${signed(found.stars.week)} this week)`;
    const brew = found.stars.left
      ? `; homebrew/cask takes a cask at ${found.stars.needed}, so ${found.stars.left} more stars`
      : '; enough for homebrew/cask';
    lines.push(`- **Stars:** ${found.stars.stars}${week}${brew}.`);
  }
  for (const signal of found.languages)
    lines.push(
      signal.language
        ? `- **A language to consider:** ${signal.market} has ${signal.share}% of Store acquisitions, and its language, ${signal.language}, is not in the app yet.`
        : `- **A market to look at:** ${signal.market} has ${signal.share}% of Store acquisitions.`,
    );
  if (!lines.length) lines.push('- Nothing yet: most numbers need a week of snapshots.');
  if (data.storeThrough)
    lines.push(`- The Store reports about two days late; its numbers run through ${data.storeThrough}.`);
  return lines;
}

const marketShare = (count, total) => `${Math.round((count / total) * 100)}%`;

export function renderReadme(data) {
  const { days, releases = [], installers = [], traffic = null, markets, clients, funnel, storeThrough, repo } = data;
  const found = insights(data);
  const latest = newest(days, 'github') ?? days.at(-1) ?? {};
  const totals = newest(days, 'total') ?? {};
  const base = `https://github.com/${repo}/blob/main`;
  const week = gained(days, 7);
  const month = gained(days, 30);
  const out = [
    '# PlayPets downloads',
    '',
    `Downloads of PlayPets from its GitHub releases and the Microsoft Store, counted once a day by [\`.github/workflows/stats.yml\`](${base}/.github/workflows/stats.yml) with [\`scripts/stats.mjs\`](${base}/scripts/stats.mjs). This branch holds only the data and shares no history with \`main\`; \`summary.json\` has the same numbers for other tools.`,
    '',
    '![PlayPets downloads over time from GitHub releases and the Microsoft Store](downloads.svg)',
    '',
    `Latest snapshot: ${cell(totals.date)} (UTC).`,
    '',
    '## What the numbers say',
    '',
    ...insightLines(found, data),
    '',
    '| | Downloads | Note |',
    '| --- | ---: | --- |',
    `| Total | ${cell(totals.total)} | GitHub on ${cell(latest.date)}${storeThrough ? `, the Store through ${storeThrough}` : ''} |`,
    `| GitHub releases | ${cell(latest.github)} | on ${cell(latest.date)} |`,
    ...(totals.store !== null && totals.store !== undefined
      ? [`| Microsoft Store | ${totals.store} | through ${cell(storeThrough)} |`]
      : []),
    '',
    '| | Downloads | Counted from |',
    '| --- | ---: | --- |',
    `| Last 7 days | ${cell(week.value)} | ${week.from} |`,
    `| Last 30 days | ${cell(month.value)} | ${month.from} |`,
    '',
    'Each file is its own way of installing, counted as GitHub counts it.',
    '',
    '| Installer | Downloads |',
    '| --- | ---: |',
    ...installers.map(
      row => `| ${row.system}${row.arch === 'universal' ? '' : ` ${row.arch}`} .${row.format} | ${row.downloads} |`,
    ),
    ...(totals.store !== null && totals.store !== undefined ? [`| Microsoft Store (Windows) | ${totals.store} |`] : []),
    `| macOS in-app updates (not in the total) | ${cell(latest.updates)} |`,
    `| Update checks by the GitHub builds (not in the total) | ${cell(latest.checks)} |`,
    '',
    '## Recent days',
    '',
    'A day with no GitHub snapshot shows the one before it.',
    '',
    '| Date | Total | GitHub | Store | GitHub added | Store added |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...days
      .slice(-14)
      .reverse()
      .map(
        day =>
          `| ${day.date} | ${cell(day.total)} | ${cell(day.github)} | ${cell(day.store)} | ${cell(day.addedGithub)} | ${cell(day.addedStore)} |`,
      ),
  ];
  if (releases.length)
    out.push(
      '',
      '## Releases',
      '',
      'Installer downloads of each release, how many a day while it was the newest, and the update checks a day the GitHub builds made meanwhile.',
      '',
      '| Release | Published | Installer downloads | Days as the newest | A day | Update checks a day |',
      '| --- | --- | ---: | ---: | ---: | ---: |',
      ...releases
        .slice(0, 12)
        .map(r => `| ${r.tag} | ${r.published} | ${r.downloads} | ${r.days} | ${r.perDay} | ${cell(r.checksPerDay)} |`),
    );
  if (traffic?.views) {
    const recent = (traffic.days ?? []).slice(-14).reverse();
    out.push(
      '',
      '## Repository traffic',
      '',
      `The repository page on GitHub in the 14 days to ${traffic.through}: ${traffic.views.count} views from ${traffic.views.uniques} unique visitors. GitHub keeps 14 days; \`traffic.csv\` keeps every day read since. Clones follow CI runs and tools (hundreds on a release day), not people.`,
      '',
      '| Came from | Views | Visitors |',
      '| --- | ---: | ---: |',
      ...(traffic.referrers ?? []).map(r => `| ${r.referrer} | ${r.count} | ${r.uniques} |`),
      '',
      '| Date | Views | Visitors | Clones |',
      '| --- | ---: | ---: | ---: |',
      ...recent.map(day => `| ${day.date} | ${day.views} | ${day.visitors} | ${day.clones} |`),
    );
  }
  if (markets?.length) {
    const total = markets.reduce((sum, market) => sum + market.count, 0);
    out.push(
      '',
      '## Microsoft Store markets',
      '',
      `Acquisitions by market since the listing went up. A language reaching ${LANGUAGE_SHARE}% that the app does not speak is listed under What the numbers say.`,
      '',
      '| Market | Acquisitions | Share | Language |',
      '| --- | ---: | ---: | --- |',
      ...markets
        .slice(0, 15)
        .map(m => `| ${m.market} | ${m.count} | ${marketShare(m.count, total)} | ${cell(MARKET_LANGUAGE[m.market])} |`),
    );
  }
  if (clients?.length) {
    const total = clients.reduce((sum, client) => sum + client.count, 0);
    out.push(
      '',
      '## How people got it from the Store',
      '',
      '| Way | Acquisitions | Share |',
      '| --- | ---: | ---: |',
      ...clients.map(c => `| ${c.client} | ${c.count} | ${marketShare(c.count, total)} |`),
    );
  }
  if (funnel)
    out.push(
      '',
      '## Store listing',
      '',
      '| Page views | Installs | Used |',
      '| ---: | ---: | ---: |',
      `| ${funnel.pageViews} | ${funnel.installs} | ${funnel.usage} |`,
    );
  out.push(
    '',
    '## What counts',
    '',
    '- GitHub: the installers, the macOS `.dmg`, the Windows `-setup.exe` and the Linux `.AppImage` and `.deb`. winget and Homebrew install these same files, and Windows and Linux in-app updates download them too, so all of those are in these numbers.',
    '- macOS in-app updates download the `.app.tar.gz`; they are counted apart and left out of the total.',
    '- Update checks: every GitHub build reads `latest.json` 20 seconds after it starts and every six hours. It shows use, not installs, and stays out of the total.',
    '- Microsoft Store: acquisitions per day from Partner Center, read again in full on every run so late corrections land. Store updates are not acquisitions.',
    '- GitHub counts download events, not people: it keeps no address or browser, so a person who downloads twice, a mirror, a scanner and a crawler all count. Old releases show about one download on every file, the mark of something that fetches them all. Nothing is taken off, because nothing tells those apart from people.',
    "- Other fetches this project knows of: the release job reads `SHA256SUMS.txt` once per release, winget checks the Windows installers of each submission, and the Homebrew tap's online audit reads the `.dmg` address. The e2e runs never check for updates.",
    '- Each installer is its own way of installing: Linux has four a release (x64 and arm64, AppImage and `.deb`), Windows two and macOS one, so compare systems by their sums, not by how many rows they have.',
    '- GitHub keeps only running totals, so a day is the difference from the snapshot before; a missed day lands in the next one.',
    '- Not counted: checksums, signatures and source lists.',
    '',
  );
  return out.join('\n');
}

// The same numbers as the README, for a script or a dashboard to read.
export function summarize(data) {
  const {
    days,
    releases = [],
    installers = [],
    traffic = null,
    markets = null,
    clients = null,
    funnel = null,
    ratings = null,
    community = [],
  } = data;
  const found = insights(data);
  const latest = newest(days, 'github') ?? {};
  const totals = newest(days, 'total') ?? days.at(-1) ?? {};
  return {
    date: totals.date ?? null,
    total: totals.total ?? null,
    github: {
      total: latest.github ?? null,
      macos: latest.macos ?? null,
      windows: latest.windows ?? null,
      linux: latest.linux ?? null,
      other: latest.other ?? null,
      macosUpdates: latest.updates ?? null,
    },
    store: { total: totals.store ?? null, through: data.storeThrough ?? null },
    last7: gained(days, 7).value,
    last30: gained(days, 30).value,
    updateChecks: latest.checks ?? null,
    community: community.at(-1) ?? null,
    releases: releases.slice(0, 12),
    installers,
    traffic,
    markets,
    clients,
    funnel,
    ratings,
    insights: found,
  };
}
