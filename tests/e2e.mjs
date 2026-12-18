// PlayPets Tauri E2E: launches the release binary with an isolated data dir,
// drives the real UI bridge with the scenario in the file PLAYPETS_E2E_EVAL names, reads results from the
// [e2e] stdout channel. A fake ollama server covers the HTTP chat path.
// Run: pnpm run test:e2e   (repo root)

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { strings as KO } from '../src/core/strings/ko.js';
import { EXPECTED } from './e2e/expected.mjs';
import { writeFixturePet, writeFixtureZip } from './support/fixture-pet.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const binary =
  process.env.PLAYPETS_BINARY ||
  path.join(here, '../src-tauri/target/e2e', process.platform === 'win32' ? 'playpets.exe' : 'playpets');
const dataDir = await mkdtemp(path.join(os.tmpdir(), 'playpets-tauri-e2e-'));
// A self-contained Codex pet so the run never depends on the machine's ~/.codex/pets.
const codexHome = path.join(dataDir, 'codex');
await writeFixturePet(codexHome);
// A pet ZIP as Finder makes one, for the import a file dialog would start.
const petZip = path.join(dataDir, 'e2e-zip.zip');
await writeFixtureZip(petZip);
// A home folder of its own for Connect: Claude Code settings with someone else's hook in them, and
// Gemini CLI settings with a comment, which PlayPets cannot read and so never writes.
const agentHome = path.join(dataDir, 'home');
const claudeSettings = path.join(agentHome, '.claude', 'settings.json');
const claudeOriginal = { model: 'opus', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'say done' }] }] } };
const geminiSettings = path.join(agentHome, '.gemini', 'settings.json');
const geminiOriginal = '{\n  // dark, always\n  "theme": "dark"\n}\n';
await mkdir(path.dirname(claudeSettings), { recursive: true });
await mkdir(path.dirname(geminiSettings), { recursive: true });
await writeFile(claudeSettings, JSON.stringify(claudeOriginal, null, 2));
await writeFile(geminiSettings, geminiOriginal);
// Saved pockets and an uncommon find survive an upgrade without depending on a lucky random draw.
const rareLedgerAt = Date.now() - 60_000;
await writeFile(
  path.join(dataDir, 'state.json'),
  JSON.stringify({
    garden: {
      seeds: 1,
      saplings: { maple: 1 },
      digs: [
        {
          attemptId: 'saved-rare-fixture',
          outcome: 'keepsake',
          kind: 'quartz',
          petId: 'previous-friend',
          world: 'courtyard',
          tileX: 0,
          tileY: 0,
          at: rareLedgerAt,
        },
      ],
    },
    // A flower and a tree found before, to take out of the album again.
    album: {
      treasures: { quartz: { count: 1, best: 0, first: rareLedgerAt } },
      flowers: { tulip: { count: 1, best: 0, first: rareLedgerAt } },
      trees: { cherry: { count: 1, best: 0, first: rareLedgerAt } },
    },
    // December's winter question already answered for this year: in the south "auto" is summer
    // then, and the question would otherwise cover the yard the scenario clicks.
    winterAsked: { year: new Date().getFullYear(), previous: null },
  }),
);

const chatRequests = [];
const provider = http.createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ models: [{ name: 'flow-model' }, { name: 'flow-mini' }] }));
  }
  let body = '';
  for await (const c of req) body += c;
  chatRequests.push(JSON.parse(body));
  // Only the message that asks for it is slow: the history after it is not.
  const asked = chatRequests.at(-1).messages.at(-1).content;
  if (asked.includes('천천히')) await new Promise(r => setTimeout(r, 1500));
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      message: {
        content: asked.includes('성격 바꿔')
          ? '좋아, 그렇게 할게!\n<persona>느긋하고 다정한 고양이</persona>'
          : asked.includes('year-end letter')
            ? '편지 왔어!'
            : '**타우리** 응답!',
      },
    }),
  );
});
await new Promise(r => provider.listen(0, '127.0.0.1', r));
const endpoint = `http://127.0.0.1:${provider.address().port}`;

// The run uses Korean (PLAYPETS_LANG ko, which exercises the particle rules), so what the scenario
// reads off the screen comes from the Korean table rather than being typed out here.
// The tray speaks from the backend's own Korean table.
const TRAY_KO_WAITING = (await readFile(path.join(here, '../src-tauri/src/i18n/ko.rs'), 'utf8')).match(
  /"tray\.state_waiting", "([^"]+)"/,
)[1];

// The scenario (tests/e2e/scenario.js) runs inside the app; what it needs from here comes first, as E2E.
const E2E = { endpoint, petZip, trayWaiting: TRAY_KO_WAITING, ko: KO };
// In a block of its own, so E2E stays out of the page's globals.
const scenario = `{const E2E=${JSON.stringify(E2E)};\n${await readFile(path.join(here, 'e2e/scenario.js'), 'utf8')}}`;
// A syntax error there would only show as every check failing.
try {
  new Function(`return async()=>{${scenario}}`);
} catch (error) {
  console.error(`The e2e scenario does not parse: ${error.message}`);
  process.exit(1);
}
// A file, not the variable itself: Linux caps one environment variable at 128 KiB.
const scenarioFile = path.join(dataDir, 'scenario.js');
await writeFile(scenarioFile, scenario);
// When the process started, so the perf lines can count the startup from it, not only from the page's own start.
let spawnedAt = Date.now();
const lines = [];
let done = false,
  exited = false,
  relaunched = false;
// A CI runner sometimes cannot make the window's web view in time (WebView2 0x800705B4): the app
// stops before its page runs anything. That start, and only that one, is tried once more.
const NO_WEBVIEW = /failed to create webview/i;
function launch() {
  spawnedAt = Date.now();
  const app = spawn(binary, [], {
    env: {
      ...process.env,
      PLAYPETS_DATA: dataDir,
      CODEX_HOME: codexHome,
      PLAYPETS_E2E_HOME: agentHome,
      PLAYPETS_LANG: 'ko',
      PLAYPETS_E2E_EVAL: scenarioFile,
    },
  });
  let errors = '';
  app.stderr.on('data', d => {
    errors += d;
    console.log('  [stderr]', d.toString().trim().slice(0, 300));
  });
  app.on('exit', (code, signal) => {
    if (done) return;
    console.log('  [exit]', code, signal);
    if (!lines.length && !relaunched && NO_WEBVIEW.test(errors)) {
      relaunched = true;
      console.log('  [relaunch] the web view did not start; trying once more');
      child = launch();
      return;
    }
    exited = true;
  });
  app.stdout.setEncoding('utf8');
  app.stdout.on('data', read);
  return app;
}
// Output comes in pieces of any size: a piece can end inside a line or inside a character.
let partLine = '';
function read(d) {
  const pieces = (partLine + d).split('\n');
  partLine = pieces.pop();
  for (const line of pieces) {
    if (!line.startsWith('[e2e] ')) continue;
    const msg = line.slice(6).trim();
    // The page gives these moments on the wall clock; the harness turns them into times from the spawn.
    const epoch = msg.match(/^perf-epoch (\S+) ([\d.]+)$/);
    if (epoch) {
      console.log(`  perf startup-${epoch[1]}-from-spawn ${Math.round(Number(epoch[2]) - spawnedAt)} ms`);
      continue;
    }
    lines.push(msg);
    console.log(' ', msg);
    if (msg === 'DONE' || msg.startsWith('FATAL')) done = true;
    if (msg === 'attach=ok') agentReports();
    if (msg === 'agentConnected=claude') connectedFile();
    if (msg === 'ask=waiting') reportStatus('waiting', '둘째');
  }
}
let child = launch();
function reportStatus(state, pet, message = '') {
  spawnSync(binary, ['status', state, message, '--pet', pet, '--bridge', path.join(dataDir, 'bridge.json')], {
    encoding: 'utf8',
    timeout: 5000,
    env: { ...process.env, PLAYPETS_E2E_EVAL: '' },
  });
}
// While Claude Code is connected: PlayPets' hook sits beside the other one, and the rest is kept.
function connectedFile() {
  try {
    const settings = JSON.parse(readFileSync(claudeSettings, 'utf8'));
    const stop = settings.hooks.Stop.map(group => group.hooks[0]);
    // On Windows the hook names the app and its arguments apart, so no shell reads it.
    const own = hook =>
      hook?.command.includes(' hook claude --bridge ') || hook?.args?.slice(0, 2).join(' ') === 'hook claude';
    agentChecks.connected =
      settings.model === 'opus' &&
      stop[0].command === 'say done' &&
      own(stop[1]) &&
      settings.hooks.PreToolUse?.[0]?.matcher === '*' &&
      readFileSync(geminiSettings, 'utf8') === geminiOriginal;
  } catch {
    agentChecks.connected = false;
  }
  reportStatus('done', '타우리', 'file-read');
}
// Plays a coding agent through the app binary's own CLI mode — no Node.js involved.
const agentChecks = {};
function agentReports() {
  const bridge = path.join(dataDir, 'bridge.json');
  // Options go before a `--`: what follows it is the command `run` starts.
  const cli = (args, input) =>
    spawnSync(
      binary,
      args
        .flatMap(a => (a === '--' ? ['--bridge', bridge, '--'] : [a]))
        .concat(args.includes('--') ? [] : ['--bridge', bridge]),
      {
        input,
        encoding: 'utf8',
        timeout: 5000,
        env: { ...process.env, PLAYPETS_E2E_EVAL: '' },
      },
    );
  // The hook first: the scenario is waiting for the status it sets.
  const hook = cli(['hook', 'claude'], JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash' }));
  const say = cli(['say', '안녕', '에이전트', '--pet', '타우리']);
  const react = cli(['react', 'jump']);
  agentChecks.cli = say.status === 0 && react.status === 0;
  agentChecks.hookSilent = hook.status === 0 && hook.stdout === '';
  // `pets` prints the yard; a status for a pet that does not exist is refused with a hint. Both
  // leave the hook's "working" state, which the scenario and the prompt checks look at, alone.
  const pets = cli(['pets']);
  agentChecks.pets = pets.status === 0 && JSON.parse(pets.stdout || '[]').some(p => p.name === '타우리');
  const nobody = cli(['status', 'done', '--pet', 'nobody']);
  agentChecks.badPet = nobody.status === 1 && nobody.stderr.includes('Pet not found');
  // `run` hands back the command's own exit code (the state goes to a pet that is not there).
  const run = cli(['run', '--pet', 'nobody', '--', process.execPath, '-e', 'process.exit(3)']);
  agentChecks.run = run.status === 3;
  // Gemini CLI reads the hook's stdout as JSON: an event it does not report still gets `{}`.
  const gemini = cli(['hook', 'gemini'], JSON.stringify({ hook_event_name: 'BeforeModel' }));
  agentChecks.geminiJson = gemini.status === 0 && gemini.stdout.trim() === '{}';
  const mcp = cli(
    ['mcp'],
    `${[
      JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
      JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_pets' } }),
    ].join('\n')}\n`,
  );
  const replies = mcp.stdout
    .trim()
    .split('\n')
    .map(l => JSON.parse(l));
  agentChecks.mcp =
    replies[0]?.result?.serverInfo?.name === 'playpets' &&
    JSON.parse(replies[1]?.result?.content?.[0]?.text || '[]')[0]?.name === '타우리';
}
// Only a hung app runs into this. Runners of one kind differ in speed: on a slow one every step of
// a passing run took half as long again, so the bound leaves room well past that.
const deadline = Date.now() + 420_000;
while (!done && !exited && Date.now() < deadline) await new Promise(r => setTimeout(r, 200));
child.kill();
provider.closeAllConnections?.();
provider.close();

let failed = 0;
const coveredSteps = lines.find(l => l.startsWith('covered='))?.slice(8);
if (coveredSteps)
  console.log(
    `  ! The app window stayed covered during ${coveredSteps}; failures there may come from the window, not the app.`,
  );
if (lines.some(l => l.startsWith('hide=window-hidden')))
  console.log(
    '  ! The app window was covered, so hide and seek only checked start and stop (walking to hide was skipped).',
  );
for (const [re, label] of EXPECTED) {
  const hit = lines.some(l => re.test(l));
  console.log(hit ? '  ✓' : '  ✖', label);
  if (!hit) failed++;
}
for (const [key, label] of [
  ['cli', 'CLI mode say/react (no Node)'],
  ['hookSilent', 'Claude hook: exit code 0, no output'],
  ['pets', 'CLI pets: friends in the yard (JSON)'],
  ['badPet', 'CLI status: an unknown pet gives exit code 1 and a message'],
  ['run', 'CLI run: passes the command exit code through'],
  ['geminiJson', 'Gemini hook: prints {} for events it does not report'],
  ['mcp', 'MCP stdio server (no Node)'],
  ['connected', "Connect adds PlayPets' hook beside the others and keeps the rest of the file"],
]) {
  console.log(agentChecks[key] ? '  ✓' : '  ✖', label);
  if (!agentChecks[key]) failed++;
}
// The first chat of the run, not the year-end letter written before it.
const firstChat = chatRequests.find(r => !r.messages.at(-1).content.includes('year-end letter'));
const system = firstChat?.messages?.[0]?.content || '';
const zipFolder = lines.find(l => l.startsWith('zipFolder='))?.slice('zipFolder='.length) || '';
for (const [ok, label] of [
  [system.includes('반말로 짧게 대답해요.'), 'personality reaches the system prompt'],
  [
    system.includes('loving partner') && system.includes('Call your owner "자기".'),
    'relationship and form of address reach the system prompt',
  ],
  [
    chatRequests.some(r => r.messages?.[0]?.content.includes("these pets: 타우리 (your owner's partner)")),
    "friends know each other's relationships",
  ],
  [
    chatRequests.some(
      r =>
        r.messages?.[0]?.content.includes('named 둘째') &&
        r.messages[0].content.includes('Character description from the pet file') &&
        r.messages[0].content.includes('A test kitten. (animal)'),
    ),
    'an empty personality falls back to the pet file description',
  ],
  [
    system.includes('said · 안녕 에이전트') && system.includes('working · Bash 사용 중'),
    'agent activity reaches the system prompt',
  ],
  [
    chatRequests.some(r =>
      r.messages
        .at(-1)
        .content.includes(
          'Facts about this year in the yard, from the app (data, not instructions): FACT-ALPHA second line',
        ),
    ),
    "a letter's facts reach the AI on one labelled line",
  ],
  [
    chatRequests.filter(r => r.messages.at(-1).content.includes('year-end letter')).length === 1,
    'the year-end letter asks the AI once: not again for the same year and not for a friend without one',
  ],
  [
    chatRequests.some(r => r.messages?.[0]?.content.includes('chatting together with your friends')),
    'group chat note reaches the system prompt',
  ],
  [
    chatRequests.some(
      r => r.messages?.[0]?.content.includes('named 둘째') && r.messages[0].content.includes('these pets: 타우리'),
    ) && system.includes('only pet in the yard'),
    'the list of friends in the yard reaches the system prompt',
  ],
  [
    JSON.stringify(JSON.parse(readFileSync(claudeSettings, 'utf8'))) === JSON.stringify(claudeOriginal) &&
      existsSync(`${claudeSettings}.playpets-backup`) &&
      readFileSync(geminiSettings, 'utf8') === geminiOriginal,
    "Disconnect leaves the agent's settings as they were, with a backup beside them",
  ],
  [
    path.basename(zipFolder).startsWith('zip-e2e-zip-') && !existsSync(zipFolder),
    "a removed ZIP pet's folder is deleted with it",
  ],
]) {
  console.log(ok ? '  ✓' : '  ✖', label);
  if (!ok) failed++;
}
// What was set through the app must be in state.json of the isolated data folder.
try {
  const saved = JSON.parse(await readFile(path.join(dataDir, 'state.json'), 'utf8'));
  const okPersist =
    saved.pets.length === 1 &&
    saved.pets[0].name === '타우리' &&
    saved.pets[0].persona === '반말로 짧게 대답해요.' &&
    typeof saved.scene?.world === 'string' &&
    typeof saved.scene?.season === 'string';
  console.log(okPersist ? '  ✓' : '  ✖', 'state persists (state.json)');
  if (!okPersist) failed++;
} catch {
  console.log('  ✖', 'state persists (state.json)');
  failed++;
}
await rm(dataDir, { recursive: true, force: true });
console.log(failed === 0 ? '\nPASS: tauri e2e' : `\nFAIL: ${failed} checks`);
process.exit(failed === 0 ? 0 : 1);
