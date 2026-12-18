// Microsoft Store numbers from the Partner Center analytics API: the daily acquisitions since the
// listing went up (required), and, when the API answers, the markets, how people got it, the
// listing's funnel and the star ratings. Read-only, with the Store identity in env
// (scripts/store-api.mjs checks it and takes the token). Reviews are left out: they carry names.

import { storeRequest, storeToken } from './store-api.mjs';

const ANALYTICS = 'https://manage.devcenter.microsoft.com/v1.0/my/analytics/';
// Before the Store listing went up, so every acquisition is in the first read.
const SINCE = '2026-10-01';
// The API answered a second read right after the first with HTTP 429, so reads are spaced.
const PAUSE = 4000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const count = value => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
};
// A market or channel name as a short plain label; anything else is not echoed.
const label = value => (typeof value === 'string' && /^[\w .()-]{1,40}$/.test(value) ? value : 'Other');

function grouped(rows, key, field) {
  const totals = new Map();
  for (const row of rows)
    totals.set(label(row[field]), (totals.get(label(row[field])) ?? 0) + count(row.acquisitionQuantity));
  return [...totals]
    .map(([name, total]) => ({ [key]: name, count: total }))
    .sort((a, b) => b.count - a.count || a[key].localeCompare(b[key]));
}

export async function fetchStore(env, { fetcher = fetch, today, wait = sleep, warn = console.warn } = {}) {
  if (!DATE.test(today ?? '')) throw new Error('fetchStore needs today as YYYY-MM-DD');
  const token = await storeToken(env, fetcher);
  const options = { method: 'GET', headers: { Authorization: `Bearer ${token}` } };
  const range = `applicationId=${env.STORE_APP_ID}&startDate=${SINCE}&endDate=${today}`;

  // Every page of one read, waiting out a rate limit a few times before giving up.
  async function read(name, path) {
    const rows = [];
    let url = `${ANALYTICS}${path}`;
    for (let page = 0; url && page < 20; page++) {
      let body;
      for (let attempt = 0; ; attempt++) {
        try {
          body = await storeRequest(fetcher, `Store ${name}`, url, options);
          break;
        } catch (error) {
          if (!/HTTP 429/.test(error.message) || attempt >= 4) throw error;
          await wait(PAUSE * (attempt + 2));
        }
      }
      rows.push(...(Array.isArray(body?.Value) ? body.Value : []));
      const next = body?.['@nextLink'];
      url = typeof next === 'string' && next ? new URL(next, ANALYTICS).href : null;
      if (url) await wait(PAUSE);
    }
    return rows;
  }
  // The rest of the numbers are worth having but not worth losing the day's counts over.
  async function optional(name, run) {
    await wait(PAUSE);
    try {
      return await run();
    } catch (error) {
      warn(`${name}: ${error.message}`);
      return null;
    }
  }

  const byDate = new Map();
  for (const row of await read(
    'acquisitions',
    `appacquisitions?${range}&aggregationLevel=day&groupby=date&top=10000`,
  )) {
    const date = String(row.date ?? '').slice(0, 10);
    if (DATE.test(date)) byDate.set(date, (byDate.get(date) ?? 0) + count(row.acquisitionQuantity));
  }
  const daily = [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, total]) => ({ date, count: total }));

  const markets = await optional('markets', async () =>
    grouped(
      await read('markets', `appacquisitions?${range}&aggregationLevel=month&groupby=market&top=10000`),
      'market',
      'market',
    ),
  );
  const clients = await optional('clients', async () =>
    grouped(
      await read('clients', `appacquisitions?${range}&aggregationLevel=month&groupby=storeClient&top=10000`),
      'client',
      'storeClient',
    ),
  );
  const funnel = await optional('funnel', async () => {
    const metrics = { PageView: 'pageViews', Acquisition: 'acquisitions', Install: 'installs', Usage: 'usage' };
    const found = { pageViews: 0, acquisitions: 0, installs: 0, usage: 0 };
    for (const row of await read('funnel', `funnel?${range}`))
      if (metrics[row.MetricType]) found[metrics[row.MetricType]] += count(row.UserCount);
    return found;
  });
  const ratings = await optional('ratings', async () => {
    const stars = [0, 0, 0, 0, 0];
    const fields = ['oneStar', 'twoStars', 'threeStars', 'fourStars', 'fiveStars'];
    for (const row of await read('ratings', `ratings?${range}&aggregationLevel=month&top=10000`))
      fields.forEach((field, i) => (stars[i] += count(row[field])));
    const total = stars.reduce((sum, n) => sum + n, 0);
    const average = total ? Math.round((stars.reduce((sum, n, i) => sum + n * (i + 1), 0) / total) * 10) / 10 : null;
    return { count: total, average, stars };
  });

  return { through: daily.at(-1)?.date ?? null, daily, markets, clients, funnel, ratings };
}
