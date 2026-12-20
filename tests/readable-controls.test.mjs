import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// What a person must see to use a control is measured (tests/contrast.test.mjs measures words on
// their surfaces), not judged by eye (WCAG 2.2 1.4.3, 1.4.11):
// the edge of a field against its fill and the paper around it, and small coloured words.
const css = await readFile(new URL('../src/styles/base.css', import.meta.url), 'utf8');
const dark = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'));
const light = css.slice(0, css.indexOf('@media (prefers-color-scheme: dark)'));
// Every character a regular expression reads as syntax, the backslash included.
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const token = (block, name) => block.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})\\b`, 'i'))?.[1];
const lum = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

for (const [mode, block] of [
  ['light', light],
  ['dark', dark],
])
  test(`a field's edge stands out from its fill and the paper (${mode})`, () => {
    const edge = token(block, 'garden-field-line');
    assert.ok(edge, '--garden-field-line is set');
    for (const ground of ['garden-field', 'garden-paper'])
      assert.ok(
        ratio(edge, token(block, ground)) >= 3,
        `${edge} on --${ground}: ${ratio(edge, token(block, ground)).toFixed(2)}`,
      );
    const plain = token(block, 'field-line');
    assert.ok(ratio(plain, token(block, 'field-surface')) >= 3, `--field-line on --field-surface`);
  });

test('fields, choice cards and the chat box draw their edge with the field line', async () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(flat, /input, select, textarea \{ border: 1px solid var\(--field-line\)/);
  const panel = (await readFile(new URL('../src/styles/panel.css', import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  assert.match(panel, /\.choice-card \{[^}]*border: 1px solid var\(--field-line\)/);
  assert.match(flat, /--field-line: var\(--garden-field-line\)/, 'a sheet or dialog takes the wooden edge');
  const chat = (await readFile(new URL('../src/styles/chat.css', import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  assert.match(chat, /\.composer \{[^}]*border: 1px solid var\(--field-line\)/);
});

// The browser's own grey placeholder is 2.3:1 on the cream field; the muted ink is the app's.
test('a placeholder is in the muted ink in light mode too', () => {
  // Unindented: at the top level, not inside the dark-mode block.
  assert.match(css, /\ninput::placeholder,\ntextarea::placeholder \{\n {2}color: var\(--muted\);/);
});

// Small words in the accent colour (the update pill, New on a catch card, the album's stamp) take
// a deeper ink where the accent itself is under 4.5:1 on cream.
test('small accent words are in the accent ink, readable on the cream', async () => {
  const ink = token(light, 'accent-ink');
  assert.ok(ratio(ink, token(light, 'garden-paper')) >= 4.5);
  assert.ok(ratio(ink, '#f4e3d2') >= 4.5, 'on the pill tint');
  assert.ok(ratio(token(dark, 'accent-ink'), token(dark, 'garden-paper')) >= 4.5);
  const read = async f =>
    (await readFile(new URL(`../src/styles/${f}.css`, import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  assert.match(await read('shell'), /\.yard-dock > \.update-pill \{[^}]*color: var\(--accent-ink\)/);
  assert.match(await read('play'), /\.catch-card \.catch-new \{[^}]*color: var\(--accent-ink\)/);
  assert.match(await read('dialog'), /\.album-stamp \{[^}]*color: var\(--accent-ink\)/);
});

// A menu row with the keyboard on it is outlined, not only tinted: the tint is 1.2:1 on the paper
// and next to the checked row's fill it cannot be told apart.
test('a menu row under the keyboard shows a ring', async () => {
  const shell = (await readFile(new URL('../src/styles/shell.css', import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  assert.match(
    shell,
    new RegExp(
      `${ITEMS.map(i => `${i}:focus-visible`).join(', ')} \\{[^}]*outline: var\\(--focus-ring\\); outline-offset: -3px;`,
    ),
  );
});

// A menu's row is one thing (shell.css) in the yard's menu, a friend's menu and a tree's: the same
// height, padding, weight, hover, ring and chosen fill. They were drawn three ways.
const ITEMS = ['.yard-context-menu > button', '.pop-menu [role="menuitem"]', '.tree-menu [role="menuitemradio"]'].map(
  i => escape(i),
);
test('every menu row is one row', async () => {
  const all = {};
  for (const f of ['shell', 'friend', 'garden'])
    all[f] = (await readFile(new URL(`../src/styles/${f}.css`, import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  const row = all.shell.match(new RegExp(`${ITEMS.join(', ')} \\{([^}]*)\\}`))?.[1] || '';
  for (const part of [
    'min-height: var(--button-md)',
    'padding: 8px 10px',
    'gap: 8px',
    'border-radius: var(--radius-card)',
    'font-size: var(--font-md)',
    'font-weight: 600',
  ])
    assert.ok(row.includes(part), part);
  assert.match(
    all.shell,
    new RegExp(
      // A checked row keeps its fill under the pointer: the fill is how One bloom or Patch says which is on.
      `${ITEMS.map(i => `${i}:hover:not\\(:disabled, \\[aria-checked="true"\\]\\)`).join(', ')} \\{ background: var\\(--garden-hover\\);`,
    ),
  );
  // Only the component draws a row: the menus' own rules keep what is theirs (a danger colour, a rule above Pin).
  for (const [f, item] of [
    ['friend', ITEMS[1]],
    ['garden', ITEMS[2]],
  ])
    for (const [, body] of all[f].matchAll(
      new RegExp(`(?:^|\\} )${item}(?::hover|:focus-visible)? \\{([^}]*)\\}`, 'g'),
    ))
      assert.doesNotMatch(
        body,
        /(?:^|; ?| )(?:padding|min-height|font-size|font-weight|background|border-radius|outline):/,
        `${f}: ${body}`,
      );
});

const flat = async f =>
  (await readFile(new URL(`../src/styles/${f}.css`, import.meta.url), 'utf8')).replace(/\s+/g, ' ');

// A dialog's notes say where a key is kept and where a conversation goes; at 11px they read as
// footnotes. They are the size of Settings' notes.
test("a dialog's notes and the size label are at least the small step", async () => {
  const dialog = await flat('dialog');
  assert.match(dialog, /:where\(dialog, \.ai-editor\) small \{[^}]*font-size: var\(--font-sm\)/);
  assert.match(dialog, /\.size-row output \{[^}]*font-size: var\(--font-sm\)/);
  // The choice groups (relationship, look) title themselves alike, as the fields' labels do.
  assert.match(
    dialog,
    /\.relation-picker legend,\s*\.appearance-picker legend \{[^}]*font-size: var\(--font-sm\);[^}]*font-weight: 650/,
  );
});

// On a touch screen the quiet Close (a notice's, the dig strip's) is the touch size too; the more
// specific quiet rule kept it at 24px.
test('a quiet Close is the touch size on a touch screen', () => {
  assert.match(
    css.replace(/\s+/g, ' '),
    /@media \(pointer: coarse\) \{ \.close-button \{[^}]*\} :is\(\.icon-button, \.close-button\)\.quiet \{[^}]*width: 44px; height: 44px/,
  );
});

// Send away keeps its word where the footer has room for it: a red door alone reads as "leave
// this screen" beside Close and Cancel. Only the narrowest windows keep the icon alone.
test('Send away keeps its word down to the narrowest windows', async () => {
  const dialog = await readFile(new URL('../src/styles/dialog.css', import.meta.url), 'utf8');
  const hide = /\.dialog-form > \.dialog-actions \.push-left > span:not\(\[data-icon\]\) \{\s*display: none;/;
  const at = dialog.search(hide);
  assert.ok(at > 0);
  const media = dialog.slice(0, at).match(/@media[^{]*\{(?![\s\S]*@media)/)?.[0] || '';
  assert.match(media, /@media \(max-width: 400px\)/);
});

// Chosen is one look (docs/standards/page-modules.md, the border table): the selected fill and a
// ring in --chosen-rim, which stands out from that fill and from the paper around it (WCAG 1.4.11).
// The honey --garden-rim it replaced stood at about 2.3:1.
for (const [mode, block] of [
  ['light', light],
  ['dark', dark],
])
  test(`the chosen ring stands out from its fill and the paper (${mode})`, () => {
    const rim = token(block, 'chosen-rim');
    assert.ok(rim, '--chosen-rim is set');
    for (const ground of ['garden-selected', 'garden-paper', 'garden-paper-deep'])
      assert.ok(
        ratio(rim, token(block, ground)) >= 3,
        `${rim} on --${ground}: ${ratio(rim, token(block, ground)).toFixed(2)}`,
      );
  });

test('every chosen thing wears the one chosen ring', async () => {
  const { readdir } = await import('node:fs/promises');
  const dir = new URL('../src/styles/', import.meta.url);
  const all = {};
  for (const file of await readdir(dir))
    if (file.endsWith('.css')) all[file] = (await readFile(new URL(file, dir), 'utf8')).replace(/\s+/g, ' ');
  assert.match(all['base.css'], /--chosen-ring: inset 0 0 0 2px var\(--chosen-rim\);/);
  // One "this one" for everything chosen or on: a game being played, a worn part, an album find out,
  // a chosen ornament and a checked menu row too, with no pink, gold or bolder words of their own.
  const chosen = [
    ['play.css', '.play-action.active'],
    ['tools.css', '.play-action.game.playing'],
    ['garden.css', '.discovery-target [aria-pressed="true"]'],
    ['garden.css', '.dress-toggle[aria-pressed="true"]'],
    ['dialog.css', '.album-to-desktop[aria-pressed="true"]'],
    ['dialog.css', '.ornament-chip[aria-pressed="true"]'],
    ['shell.css', '.tree-menu [role="menuitemradio"][aria-checked="true"]'],
    ['chat.css', '.companion-chips > .detect-chip[aria-pressed="true"]'],
    ['caption.css', '.atmosphere-segments input:checked + span'],
    ['panel.css', '.choice-card:has(input:checked)'],
    ['invite.css', '.kind-filter .chip[aria-pressed="true"]'],
    ['dialog.css', '.decorating-kind[aria-pressed="true"]'],
  ];
  for (const [file, selector] of chosen) {
    const at = all[file].indexOf(`${selector} {`);
    assert.ok(at >= 0, selector);
    const body = all[file].slice(at, all[file].indexOf('}', at));
    assert.match(body, /box-shadow: var\(--chosen-ring\)/, selector);
    // A yard menu sits on garden paper, where the chosen fill is the garden's own (base.css).
    assert.match(body, /background: var\(--(?:control|garden)-selected\)/, selector);
    assert.doesNotMatch(body, /border-color/, `${selector} keeps its own edge`);
    assert.doesNotMatch(
      body,
      /font-weight|color: var\(--pink|rare-gold|amber/,
      `${selector} says it with the ring alone`,
    );
  }
  // A place's picture covers an inset ring, so its ring goes around the outside, in the same colour.
  assert.match(
    all['caption.css'],
    /\.background-card\[aria-pressed="true"\] \{ border-color: var\(--chosen-rim\); box-shadow: 0 0 0 1px var\(--chosen-rim\); \}/,
  );
  assert.match(
    all['caption.css'],
    /\.background-card\[aria-pressed="true"\] span \{ background: var\(--control-selected\); \}/,
  );
  for (const [file, text] of Object.entries(all))
    assert.doesNotMatch(text, /inset 0 0 0 2px var\(--garden-rim\)/, file);
});

// A filter (one kind of pet, one kind of ornament) is chosen one way (page-modules.md, Filter): the
// selected fill and a visible edge. Decorating's turned solid ink, a look nothing else used.
test('every filter chip is chosen alike', async () => {
  const flat = async file =>
    (await readFile(new URL(`../src/styles/${file}`, import.meta.url), 'utf8')).replace(/\s+/g, ' ');
  const body = (text, selector) => {
    const at = text.indexOf(`${selector} {`);
    assert.ok(at >= 0, selector);
    return text.slice(at + selector.length + 2, text.indexOf('}', at)).trim();
  };
  const invite = body(await flat('invite.css'), '.kind-filter .chip[aria-pressed="true"]');
  const decorating = body(await flat('dialog.css'), '.decorating-kind[aria-pressed="true"]');
  assert.equal(decorating, invite);
  assert.match(await flat('dialog.css'), /\.decorating-kind \{[^}]*min-height: var\(--button-xs\);/);
  assert.doesNotMatch(await flat('dialog.css'), /#d9b25e/);
});

// A choice card is one card (panel.css .choice-card): its kinds (an AI, a relationship, a look) set
// only their size and spacing. The AI kind had a thicker edge and a green hover, the relationship
// kind a hover of its own in light and another in dark, and the look kind its own corner.
test('a choice card kind keeps only its size and spacing', async () => {
  const panel = await flat('panel');
  assert.match(panel, /\.choice-card \{[^}]*border-radius: var\(--radius-card\);/);
  assert.match(panel, /\.choice-card:hover \{ border-color: var\(--line-strong\); \}/);
  const kinds = { settings: '.ai-type', dialog: '.relation-card', friend: '.appearance-picker .appearance-card' };
  for (const [file, kind] of Object.entries(kinds)) {
    const text = await flat(file);
    for (const [, body] of text.matchAll(new RegExp(`(?:^|\\} )${escape(kind)}(?::hover)? \\{([^}]*)\\}`, 'g')))
      assert.doesNotMatch(body, /border(?:-width|-color|-radius)?:/, `${kind}: ${body}`);
  }
});

// The Send button under the pointer is filled with ink, so its arrow takes the words on ink; it kept
// the ink colour and all but vanished (about 1.4:1, light and dark).
test('Send under the pointer shows its arrow on the ink', async () => {
  const chat = await flat('chat');
  assert.match(
    chat,
    /\.send-button:hover:not\(:disabled\) \{[^}]*background: var\(--ink-hover\);[^}]*color: var\(--on-ink\)/,
  );
});

// The album's open card is marked as anything chosen is, and a found rare keeps that mark: the rare
// card's own edge, more specific, wiped it out. A picture card's ring goes outside (buttons.md).
test("the album's open card wears the chosen ring, rare or not", async () => {
  const dialog = await flat('dialog');
  assert.match(
    dialog,
    /\.album-card\[aria-current="true"\] \{ border-color: var\(--chosen-rim\); box-shadow: 0 0 0 1px var\(--chosen-rim\); \}/,
  );
  // The rare look is no more specific than the open card's mark.
  assert.match(dialog, /\.album-card:where\(\.rare:not\(\.unknown\)\) \{/);
  assert.doesNotMatch(dialog, /\.album-card\.rare:not\(\.unknown\) \{/);
});

// The connection form edited in place in Settings is the dialog's form: labels above their fields at
// the small step, notes muted, the same weights. Scoped to dialog, they were lost in Settings.
test('the AI form reads the same in Settings as in its dialog', async () => {
  const dialog = await flat('dialog');
  for (const part of ['label', 'small', '\\.tiny'])
    assert.match(dialog, new RegExp(`:where\\(dialog, \\.ai-editor\\) ${part} \\{`), part);
  assert.match(dialog, /:where\(dialog, \.ai-editor\) input, :where\(dialog, \.ai-editor\) select \{/);
  assert.match(dialog, /:is\(#pet-dialog, #import-dialog, #connection-dialog, \.ai-editor\) label:not/);
});

// A group's title and a choice card's note are one size in every dialog (the friend dialog's).
test('the AI kinds title and notes match the friend dialog', async () => {
  const settings = await flat('settings');
  assert.match(settings, /\.ai-types legend \{[^}]*font-size: var\(--font-sm\);[^}]*font-weight: 650/);
  assert.match(settings, /\.ai-type small \{[^}]*font-size: var\(--font-sm\)/);
});

// A small button is the small step wherever it stands: each AI's Edit was a size above Add under it.
test('Edit on an AI row is the same small button as Add', async () => {
  const settings = await flat('settings');
  const at = settings.indexOf('.link-row .button.small {');
  const body = at < 0 ? '' : settings.slice(at, settings.indexOf('}', at));
  assert.doesNotMatch(body, /min-height|font-size/);
});

// Something off fades one way (buttons.md: 0.45).
test('every disabled control fades to the same 0.45', async () => {
  for (const file of ['caption', 'dialog', 'base', 'settings', 'chat', 'shell', 'garden', 'play', 'invite', 'friend'])
    for (const [, body] of (await flat(file)).matchAll(/(?:disabled|aria-disabled="true"\])[^{]*\{([^}]*)\}/g)) {
      const opacity = body.match(/opacity: ([0-9.]+)/)?.[1];
      if (opacity && opacity !== '1') assert.equal(opacity, '0.45', `${file}: ${body}`);
    }
});

// A button whose menu is open is pointed at, not chosen: the ⋯ took the chosen fill, the other menu
// buttons the hover tint.
test('a button with its menu open takes the hover tint', async () => {
  assert.match(
    await flat('friend'),
    /\.menu-anchor > \.icon-button\[aria-expanded="true"\] \{ background: var\(--control-hover\); \}/,
  );
});

// The message box shows the keyboard as every field does, with the focus ring; its faint halo of 8%
// ink was hard to see.
test('the message box shows keyboard focus with the focus ring', async () => {
  const chat = await flat('chat');
  assert.match(chat, /\.composer:has\(textarea:focus-visible\) \{[^}]*outline: var\(--focus-ring\)/);
  assert.doesNotMatch(chat, /box-shadow: 0 0 0 3px var\(--ink-8\)/);
});

// A tool in hand keeps its chosen fill under the pointer; the hover tint replaced it.
test('the tool in hand keeps its fill under the pointer', async () => {
  assert.match(await flat('garden'), /\.discovery-tool:hover:not\(\[aria-pressed="true"\]\)/);
});

// Under the pointer a Second button and a chip take the kind's tint, as every other control on the
// same paper does (buttons.md, Under the pointer); they took the panel's deeper paper.
test('a Second button and a chip under the pointer take the control hover tint', async () => {
  const base = await flat('base');
  assert.match(base, /\.button\.secondary:hover \{ background: var\(--control-hover\); \}/);
  assert.match(base, /\.button\.chip:hover \{ background: var\(--control-hover\); \}/);
});
