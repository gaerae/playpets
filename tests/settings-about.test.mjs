import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { projectLinks } from '../src/core/project.js';
import { installDom } from './support/dom.mjs';

const opened = [],
  folders = [];
globalThis.playPets = {
  openExternal: async url => {
    opened.push(url);
    return { ok: true };
  },
  openFolder: async which => {
    folders.push(which);
    return { ok: true };
  },
};
const { setupSettings } = await import('../src/panel/settings.js');
const { setupUpdates } = await import('../src/panel/update.js');
const { setData } = await import('../src/core/state.js');
const { setLanguageForTests } = await import('../src/core/i18n.js');

test('every About button sends its localized project destination through the guarded opener', async t => {
  const buttons = ['site', 'guide', 'releases', 'github', 'report', 'aiReport', 'license', 'privacy'].map(link => ({
    dataset: { link },
  }));
  globalThis.Option = class {};
  const { document } = installDom(t, { anyId: true });
  document.querySelectorAll = selector => (selector === 'button[data-link]' ? buttons : []);
  const project = { site: 'https://playpets.gaerae.com/', repository: 'https://github.com/gaerae/playpets' };
  setData({ project });
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    setLanguageForTests(lang);
    setupSettings();
    for (const button of buttons) {
      await button.onclick();
      assert.equal(opened.at(-1), projectLinks(project, lang)[button.dataset.link]);
    }
  }
});

test('Settings explains external publication', async () => {
  const html = await readFile('src/index.html', 'utf8');
  assert.match(html, /data-i18n="about.publication_note"/);
  assert.match(html, /data-link="aiReport"><span data-i18n="about.ai_report">/);
});

test('About opens the data folder, and App updates opens the notes of the version in use', async t => {
  globalThis.Option = class {};
  const { document, nodes } = installDom(t, { anyId: true });
  document.querySelectorAll = () => [];
  const project = { site: 'https://playpets.gaerae.com/', repository: 'https://github.com/gaerae/playpets' };
  setData({ project, version: '1.2.0' });
  setLanguageForTests('ko');
  setupSettings();
  setupUpdates();
  await nodes.get('open-data').onclick();
  assert.equal(folders.at(-1), 'data');
  await nodes.get('update-this-version').onclick();
  assert.equal(opened.at(-1), projectLinks(project, 'ko').notes('1.2.0'));
});

test('About groups its pages and keeps the license note last', async () => {
  const html = await readFile('src/index.html', 'utf8');
  // About holds the update details' own section, so it ends at its last note, not its first </section>.
  const about = html.slice(html.indexOf('id="settings-about"'), html.indexOf('about.lead') + 20);
  const order = [
    'data-i18n="settings.update"',
    'id="update-button"',
    'about.help',
    'data-link="guide"',
    // Reporting a problem and copying its record, which the report asks for, sit together.
    'data-link="report"',
    'id="copy-problems"',
    'data-link="aiReport"',
    'id="open-data"',
    'class="about-links"',
    'data-link="site"',
    'data-link="releases"',
    'data-link="github"',
    'data-link="privacy"',
    'data-link="license"',
    'about.lead',
  ].map(s => about.indexOf(s));
  // Two groups, the app's updates and help; the project's pages are one row of small links at the
  // foot, so the section fits a usual window without scrolling. The version is said once, on the
  // updates' row, not again beside the name.
  assert.equal(about.match(/class="settings-group"/g).length, 2);
  const links = about.slice(
    about.indexOf('class="about-links"'),
    about.indexOf('</nav>', about.indexOf('class="about-links"')),
  );
  assert.match(links, /^class="about-links" data-i18n-aria-label="about\.project"/);
  assert.equal(links.match(/class="text-link"/g)?.length, 5, 'the five project pages are plain links');
  assert.ok(!about.includes('about.policies'));
  const head = about.slice(about.indexOf('class="about-head"'), about.indexOf('settings.update'));
  assert.ok(head.includes('class="brand"') && !head.includes('class="version"'), 'the version is said once');
  assert.ok(
    order.every(at => at > 0),
    JSON.stringify(order),
  );
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    order,
  );
});
