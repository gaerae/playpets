import assert from 'node:assert/strict';
import test from 'node:test';
import { element, installDom, installStorage, keepGlobals } from './support/dom.mjs';

installStorage();
globalThis.requestAnimationFrame = () => {};
const { openPanel, setupTabs } = await import('../src/panel/tabs.js');

// A small window opens one section at a time (compact); a wide one shows the list beside it.
function page(t, { wide = false } = {}) {
  // The app's four sections, in their order (index.html).
  const sections = ['general-title', 'ai-title', 'agent-link-title', 'about-title'];
  const { document, nodes } = installDom(t, {
    ids: [
      'brand',
      'layout',
      'side-panel',
      'panel-invite',
      'panel-pet',
      'panel-settings',
      'panel-title',
      'close-panel',
      'go-invite',
      'step-ai',
      'step-agent',
      'steps-dismiss',
      'settings-content',
      'settings-home',
      'panel-menu',
      'update-dialog',
      'update-pill',
      'update-compact',
      'yard',
      ...sections,
      ...sections.map((_, i) => `settings-tab-${i}`),
      ...sections.map(id => `${id}-body`),
    ],
    props: { hidden: true, scrollTop: 0 },
  });
  for (const [id, node] of nodes) node.dataset.title = id;
  const links = sections.map((id, i) => {
    const link = nodes.get(`settings-tab-${i}`);
    link.dataset.section = id;
    return link;
  });
  const bodies = sections.map(id => {
    const body = nodes.get(`${id}-body`);
    body.dataset.settingsSection = id;
    return body;
  });
  if (!wide) document.body.classList.add('compact');
  keepGlobals(t, 'window');
  globalThis.window = element('window');
  document.activeElement = nodes.get('brand');
  document.querySelector = selector => (selector === '.brand' ? nodes.get('brand') : null);
  document.querySelectorAll = selector =>
    selector.includes('settings-index') ? links : selector.includes('data-settings-section') ? bodies : [];
  setupTabs();
  return { nodes, links, bodies };
}

test('in a small window Settings starts at a task list and returns there before leaving management', t => {
  const { nodes, links, bodies } = page(t);
  openPanel('settings');
  assert.equal(nodes.get('settings-home').hidden, false);
  assert.equal(nodes.get('settings-content').hidden, true);
  links[2].onclick();
  assert.equal(nodes.get('settings-home').hidden, true);
  assert.equal(nodes.get('settings-content').hidden, false);
  assert.deepEqual(
    bodies.map(body => body.hidden),
    [true, true, false, true],
  );
  nodes.get('update-dialog').hidden = false;
  nodes.get('panel-menu').dispatch('click');
  assert.equal(nodes.get('update-dialog').hidden, true, 'a hidden update region must not trap Escape on the task list');
  assert.equal(nodes.get('settings-home').hidden, false);
  assert.equal(nodes.get('settings-content').hidden, true);
});

test('direct agent, AI and About routes bypass the task list', t => {
  const { nodes, bodies } = page(t);
  nodes.get('step-agent').onclick();
  assert.deepEqual(
    bodies.map(body => body.hidden),
    [true, true, false, true],
  );
  openPanel('settings', 'ai');
  assert.deepEqual(
    bodies.map(body => body.hidden),
    [true, false, true, true],
  );
  assert.equal(document.activeElement, nodes.get('panel-title'));
  openPanel('settings', 'about');
  assert.deepEqual(
    bodies.map(body => body.hidden),
    [true, true, true, false],
  );
  assert.equal(document.activeElement, nodes.get('panel-title'));
  openPanel(null);
  openPanel('settings');
  assert.equal(nodes.get('settings-home').hidden, false, 'reopening starts from explicit tasks');
});

test('Escape closes About in one step and clears its update details', async t => {
  const { nodes } = page(t);
  openPanel('settings', 'about');
  nodes.get('update-dialog').hidden = false;
  await document.dispatch('keydown', { key: 'Escape' });
  assert.equal(nodes.get('side-panel').hidden, true);
  assert.equal(nodes.get('update-dialog').hidden, true);
});

test('Back shows only where there is a step to go back to', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { nodes } = page(t);
  openPanel('invite');
  assert.equal(nodes.get('panel-menu').hidden, true, 'a panel opened from a shortcut has no menu behind it');
  openPanel('invite', undefined, { fromMenu: true });
  assert.equal(nodes.get('panel-menu').hidden, false, 'opened from Friends & settings, Back returns there');
  openPanel(null);
  openPanel('settings', 'general-title');
  assert.equal(nodes.get('panel-menu').hidden, false, 'a section in a small window goes back to the list');
  await nodes.get('panel-menu').dispatch('click');
  assert.equal(nodes.get('settings-home').hidden, false);
  assert.equal(nodes.get('panel-menu').hidden, true, 'the list, opened directly, has nothing behind it');
});

test('Settings over a wide window keeps the keyboard inside it and the yard out of reach', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { nodes } = page(t, { wide: true });
  const stage = element('section');
  const query = document.querySelector;
  document.querySelector = selector => (selector === '.stage' ? stage : query(selector));
  openPanel('settings');
  assert.equal(stage.inert, true, 'the yard under the scrim takes no focus or clicks');
  assert.equal(nodes.get('panel-menu').hidden, true, 'opened directly, there is no Back beside the list');
  openPanel('invite');
  assert.equal(stage.inert, false, 'a sheet beside the yard leaves it in reach');
});

test('Back from a section always returns to the list of sections, however it was opened', async t => {
  const { nodes } = page(t);
  openPanel('settings', 'general-title');
  assert.equal(nodes.get('panel-menu').getAttribute('aria-label'), 'Back to settings');
  await nodes.get('panel-menu').dispatch('click');
  assert.equal(nodes.get('settings-home').hidden, false, 'the list of sections, one step up');
});

test('a wide window shows the list of sections beside the open one, as System Settings does', async t => {
  const { nodes, links, bodies } = page(t, { wide: true });
  openPanel('settings');
  assert.equal(nodes.get('settings-home').hidden, false, 'the list stays');
  assert.equal(nodes.get('settings-content').hidden, false, 'with the first section open beside it');
  assert.deepEqual(
    bodies.map(body => body.hidden),
    [false, true, true, true],
  );
  assert.equal(links[0].getAttribute('aria-current'), 'page');
  document.activeElement = links[2];
  links[2].onclick();
  assert.equal(nodes.get('settings-home').hidden, false);
  assert.deepEqual(
    bodies.map(body => body.hidden),
    [true, true, false, true],
  );
  assert.equal(links[2].getAttribute('aria-current'), 'page');
  assert.equal(links[0].getAttribute('aria-current'), null);
  assert.equal(document.activeElement, links[2], 'choosing from the list leaves the focus on it');
  assert.equal(
    nodes.get('panel-menu').getAttribute('aria-label'),
    'Back to friends & settings',
    'beside the list, Back leaves Settings',
  );
  openPanel(null);
  openPanel('settings');
  assert.equal(links[2].getAttribute('aria-current'), 'page', 'it opens again where it was left');
});

test('Settings follows the window between the two layouts without losing its section', async t => {
  const { nodes, links } = page(t);
  openPanel('settings', 'agent-link');
  document.body.classList.remove('compact');
  await window.dispatch('resize');
  assert.equal(nodes.get('settings-home').hidden, false, 'widened: the list joins the open section');
  assert.equal(links[2].getAttribute('aria-current'), 'page');
  document.body.classList.add('compact');
  await window.dispatch('resize');
  assert.equal(nodes.get('settings-home').hidden, true, 'narrowed: the open section alone');
  assert.equal(nodes.get('agent-link-title-body').hidden, false);
});

test('a section that reads outside files reads them when it opens, not on every resize', async t => {
  const { bodies } = page(t);
  let reads = 0;
  bodies[2].addEventListener('settings-shown', () => reads++);
  openPanel('settings', 'agent-link');
  assert.equal(reads, 1);
  await window.dispatch('resize');
  await window.dispatch('resize');
  assert.equal(reads, 1, 'resizing the window reads nothing again');
  openPanel(null);
  openPanel('settings', 'agent-link');
  assert.equal(reads, 2, 'opening it again reads again');
});

// With the list beside the open section, the chosen row already names it: the sheet's title says
// Settings instead of saying the section's name a second time. A small window shows one section at
// a time, so there its title is the section's.
test('a wide window titles the sheet Settings; a small one titles it by its section', async t => {
  const { t: tr } = await import('../src/core/i18n.js');
  const wide = page(t, { wide: true });
  for (const link of wide.links) link.querySelector = () => ({ dataset: { i18n: 'settings.about_tab' } });
  openPanel('settings', 'about');
  assert.equal(wide.nodes.get('panel-title').textContent, tr('tabs.settings'));
  wide.links[1].onclick();
  assert.equal(wide.nodes.get('panel-title').textContent, tr('tabs.settings'));
});
