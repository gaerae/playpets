// The e2e scenario, run inside the app's page. tests/e2e.mjs writes it, after a line that sets E2E
// (the fake AI's address, the pet ZIP, the Korean string table), to the file PLAYPETS_E2E_EVAL names.
// Each check reports one `key=value` line through e2eLog; tests/e2e/expected.mjs says what each must be.
(async () => {
  const L = m => window.__TAURI__.core.invoke('call', { name: 'e2eLog', args: [m] });
  // A bridge call the scenario needs to work: its line says ok or the error, and one that failed is
  // named at the end (calls=), so a failed step fails the run even where no later check looks at it.
  const failedCalls = [];
  const must = async (label, p) => {
    const r = await p;
    if (r?.ok === false) failedCalls.push(label);
    await L(
      label + '=' + (r && r.ok !== undefined ? (r.ok ? 'ok' : 'err:' + r.error) : JSON.stringify(r).slice(0, 60)),
    );
    return r;
  };
  // Polls until f() is truthy (or ms pass) and returns that value, so no check sleeps for a fixed time.
  // What ran out of time is named at the end: a wait returns quietly, and the check that fails can be far from it.
  const lateWaits = [];
  const until = async (f, ms = 5000) => {
    const end = Date.now() + ms;
    let v = await f();
    while (!v && Date.now() < end) {
      await new Promise(r => setTimeout(r, 50));
      v = await f();
    }
    if (!v) lateWaits.push(String(f).replace(/\s+/g, ' ').slice(0, 120));
    return v;
  };
  // A covered window counts as hidden: the yard stops drawing and a resize may not lay out. The run
  // brings the window back whenever it is covered, except while a step hides it on purpose; a step
  // that watches friends move checks again first, and one it still could not show is named at the end.
  const covered = [];
  let mayHide = false;
  const front = () => window.__TAURI__.core.invoke('call', { name: 'e2eFront', args: [] });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !mayHide) front();
  });
  if (document.hidden) front();
  const inView = async step => {
    if (!document.hidden) return;
    await front();
    const end = Date.now() + 3000;
    while (document.hidden && Date.now() < end) await new Promise(r => setTimeout(r, 50));
    if (document.hidden) covered.push(step);
  };
  // "ResizeObserver loop completed with undelivered notifications" is the browser deferring a
  // resize to the next frame, not a fault in the page, so it is not counted.
  let pageError = '';
  window.addEventListener('error', e => {
    if (!pageError && !String(e.message).startsWith('ResizeObserver loop'))
      pageError = e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno;
  });
  try {
    // The scenario is run a fixed time after the page starts loading, which on a slow machine can be
    // before the page's modules have finished (the string tables load first): a module imported from
    // here then meets one still waiting. The page's windowReady, sent once everything is set up, is the
    // start. The window shown by the page and not by the wait is checked below.
    const startWindow = await until(async () => {
      const w = (await window.__TAURI__.core.invoke('call', { name: 'e2eWindow', args: ['main'] })).data;
      return w?.visible && w.firstShow ? w : null;
    }, 20000);
    const boot = await playPets.bootstrap();
    // The run stays quiet: the yard sounds are on by default (a unit test checks that), so they go off first.
    const soundDefault = boot.data.sound;
    await playPets.setSound(false, null);
    // Today counts as viewed from the start, so a clear April day can never gather friends mid-run.
    const todayLocal = () => {
      const d = new Date();
      return (
        d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
      );
    };
    await playPets.markViewed(todayLocal());
    // No spring shoots come up mid-run to catch a click meant for the yard: the morning's one is spent
    // and the last rain is now, so the sky clearing after rain brings none, and any already out go.
    localStorage.setItem('shoots', JSON.stringify({ morning: todayLocal(), rainAt: Date.now(), out: [] }));
    {
      const shoots = await import('./yard/shoots.js');
      shoots.setupShoots();
      shoots.renderShoots();
    }
    await L('assets=' + boot.data.assets.length);
    await L('communities=' + boot.data.communities.length);
    // The window, made hidden while its page loads, is shown by the page's windowReady, not by the
    // wait (longer in an e2e run than any start takes), nor by front() above; the page starts as seen.
    await L(
      'windowStart=' +
        (startWindow?.firstShow === 'page' && boot.data.windowShown === true
          ? 'page'
          : 'err:' + startWindow?.firstShow + '/' + boot.data.windowShown),
    );
    // The shelf says where each pet file lives: the fixture sits in Codex's pet folder.
    const fx = boot.data.assets.find(x => x.displayName === 'Fixture');
    await L('builtin=' + boot.data.assets.filter(x => x.place === 'builtin').length);
    const adults = boot.data.assets.filter(x =>
      ['playpets-daisy', 'playpets-clover', 'playpets-pip', 'playpets-miso'].includes(x.sourceId),
    );
    await L(
      'defaultCompanions=' + adults.length + '/' + (adults.every(x => x.place === 'builtin') ? 'official-cast' : 'err'),
    );
    await L('place=' + fx.place + '/' + (boot.data.petFolders.codex.endsWith('pets') ? 'folder-known' : 'err'));
    // An empty yard asks who to play with: the starter pets, moving, with no toolbar.
    // The ephemeral test webview starts with its panel closed.
    await until(() => document.querySelectorAll('#starter-picks .starter').length === 4);
    const $$ = id => document.getElementById(id),
      painted = c => {
        const d = c.getContext('2d').getImageData(0, 0, 192, 208).data;
        for (let i = 3; i < d.length; i += 40) if (d[i]) return true;
        return false;
      };
    await until(() => [...document.querySelectorAll('#starter-picks canvas')].every(painted));
    const wardrobes = boot.data.assets.filter(x => Object.keys(x.seasonalSpriteUrls || {}).length === 2);
    const wardrobeImages = await Promise.all(
      wardrobes
        .flatMap(x => Object.values(x.seasonalSpriteUrls))
        .map(async url => {
          const image = new Image();
          image.src = url;
          await image.decode();
          return image.naturalWidth === 1536 && image.naturalHeight === 2288;
        }),
    );
    const sprites = await import('./core/sprites.js'),
      wardrobe = wardrobes.find(x => x.sourceId === 'playpets-daisy'),
      wardrobeCanvas = sprites.canvas();
    const wardrobePaints = [];
    const fingerprint = c =>
      c
        .getContext('2d')
        .getImageData(0, 0, 192, 208)
        .data.reduce((sum, value, i) => (sum + value * ((i % 29) + 1)) % 2147483647, 0);
    for (const season of ['spring', 'summer', 'winter']) {
      const expectedImage = new Image();
      expectedImage.crossOrigin = 'anonymous';
      expectedImage.src = wardrobe.seasonalSpriteUrls[season] || wardrobe.spriteUrl;
      await expectedImage.decode();
      const expectedCanvas = sprites.canvas();
      expectedCanvas.getContext('2d').drawImage(expectedImage, 0, 0, 192, 208, 0, 0, 192, 208);
      const expected = fingerprint(expectedCanvas);
      sprites.setSpriteSeason(season);
      // The old outfit deliberately stays visible while the new sheet decodes.
      await until(() => {
        sprites.drawSprite(wardrobeCanvas, wardrobe);
        return fingerprint(wardrobeCanvas) === expected;
      });
      wardrobePaints.push(fingerprint(wardrobeCanvas));
    }
    const world = await import('./yard/world.js');
    sprites.setSpriteSeason(world.scene.season);
    await L(
      'wardrobes=' +
        wardrobes.length +
        '/' +
        wardrobeImages.length +
        '/' +
        (wardrobeImages.every(Boolean) && new Set(wardrobePaints).size === 3 ? 'decoded-and-change' : 'err'),
    );
    const illustratedImages = await Promise.all(
      adults
        .flatMap(x => [x.spriteUrl, ...Object.values(x.seasonalSpriteUrls || {})])
        .map(async url => {
          const image = new Image();
          image.src = url;
          await image.decode();
          return image.naturalWidth === 1536 && image.naturalHeight === 2288;
        }),
    );
    await L(
      'illustratedAssets=' +
        illustratedImages.length +
        '/' +
        (illustratedImages.every(Boolean) &&
        adults.every(x => !x.portraitUrl) &&
        !boot.data.assets.some(x => ['playpets-aria-full', 'playpets-noah-full'].includes(x.sourceId))
          ? 'decoded'
          : 'err'),
    );

    const trayAt = async () =>
      (await window.__TAURI__.core.invoke('call', { name: 'e2eTray', args: [] })).data || { items: [], tooltip: '' };
    const tray0 = await until(async () => (await trayAt()).items.length && (await trayAt()));
    await L(
      'trayEmpty=' +
        (!tray0.items.some(i => /^(mini|desktop|wander)/.test(i)) &&
        tray0.items.includes('alwaysOnTop:off') &&
        tray0.items.some(i => i.startsWith('sound:')) &&
        !['friends', 'invite', 'play', 'scene', 'about'].some(i => tray0.items.includes(i)) &&
        tray0.items.includes('settings') &&
        !tray0.items.some((x, i) => x === '-' && tray0.items[i + 1] === '-') &&
        tray0.items[0] === 'open' &&
        tray0.items.at(-1) === 'quit'
          ? 'no-switches'
          : 'err:' + tray0.items.join(',')),
    );
    const starterButtons = [...document.querySelectorAll('#starter-picks .starter')];
    const starterBounds = starterButtons.map(button => button.getBoundingClientRect());
    const visibleStarters =
      starterButtons.length === adults.length &&
      starterBounds.every(
        rect => rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
      );
    await L(
      'welcome=' +
        (!$$('empty-yard').hidden &&
        !$$('welcome').hidden &&
        $$('next-steps').hidden &&
        visibleStarters &&
        [...document.querySelectorAll('#starter-picks canvas')].every(painted)
          ? 'starters'
          : 'err') +
        '/' +
        (!document.querySelector('.play-toolbar') && $$('play-panel').hidden ? 'no-toolbar' : 'toolbar'),
    );
    // Pets are drawn from the app's own sprite address, which the page's CSP must let in on every system.
    const img = new Image();
    img.src = fx.spriteUrl;
    await L(
      'spriteLoads=' +
        (await img.decode().then(
          () => img.naturalWidth,
          e => 'err:' + e.message,
        )),
    );
    const a = fx.id;
    const p1 = await must('addPet', playPets.addPet(a));
    await L('intro=' + p1.data.persona);
    await must(
      'rename',
      playPets.updatePet(p1.data.id, { name: '타우리', size: 160, persona: '반말로 짧게 대답해요.' }),
    );
    // The year-end letter: both years follow the backend's rule (the latest date on Earth, UTC+14, or the year before),
    // not the page's calendar alone. The page's own check (December 15 to 31) writes only its local year, and from
    // the lines. The friend has no connection yet, so whichever of the scenario and the page writes that year first
    // sends nothing and takes the year; the checks accept the page's lines as well as this call's.
    const earthYear = new Date(Date.now() + 14 * 3600e3).getUTCFullYear(),
      pageYear = new Date().getFullYear(),
      otherYear = pageYear === earthYear ? pageYear - 1 : pageYear + 1;
    const bareFriend = (await playPets.bootstrap()).data.pets.find(q => q.id === p1.data.id);
    const lineLetter = await playPets.writeLetter(pageYear, p1.data.id, ['x'], 'FALLBACK');
    await L(
      'letterLines=' +
        (!bareFriend?.providerId &&
        lineLetter.ok &&
        lineLetter.data.text.length > 0 &&
        lineLetter.data.text !== '편지 왔어!'
          ? 'page-lines'
          : 'err:' + JSON.stringify([bareFriend?.providerId, lineLetter]).slice(0, 90)),
    );
    const answered = await playPets.answerLetter(pageYear, '캠핑 더 자주');
    const keptAnswer = (await playPets.bootstrap()).data.letters.find(l => l.year === pageYear);
    await L(
      'letterAnswer=' +
        (answered.ok && keptAnswer?.answer === '캠핑 더 자주'
          ? 'kept'
          : 'err:' + JSON.stringify(answered).slice(0, 90)),
    );
    // The letter is part of its writer's conversation: clearing it clears the letter and its answer, and the year
    // stays so it is not written again.
    const cleared = await playPets.clearChat(keptAnswer?.friend || p1.data.id);
    const clearedLetter = (await playPets.bootstrap()).data.letters.find(l => l.year === pageYear);
    await L(
      'letterClear=' +
        (cleared.ok && clearedLetter && clearedLetter.text === '' && clearedLetter.answer === null
          ? 'year-only'
          : 'err:' + JSON.stringify([cleared, clearedLetter]).slice(0, 90)),
    );
    const save = await must(
      'saveProvider',
      playPets.saveProvider({ type: 'ollama', model: 'flow-model', endpoint: E2E.endpoint }),
    );
    await must('attach', playPets.updatePet(p1.data.id, { providerId: save.data.id }));
    await must('bond', playPets.updatePet(p1.data.id, { relation: 'partner', callMe: '자기' }));
    // The AI letter is for the year the page never writes (the page writes only its local year, and never one that is taken).
    const letterWrites = await playPets.writeLetter(otherYear, p1.data.id, ['FACT-ALPHA\nsecond line'], 'FALLBACK');
    await L(
      'letterAi=' +
        (letterWrites.ok && letterWrites.data.text === '편지 왔어!'
          ? 'ai-wrote'
          : 'err:' + JSON.stringify(letterWrites).slice(0, 90)),
    );
    const letterAgain = await playPets.writeLetter(otherYear, p1.data.id, ['FACT-ALPHA\nsecond line'], 'FALLBACK');
    await L(
      'letterOnce=' +
        (letterAgain.ok &&
        letterWrites.ok &&
        letterAgain.data.text === '편지 왔어!' &&
        letterAgain.data.at > 0 &&
        letterAgain.data.at === letterWrites.data.at
          ? 'same-letter'
          : 'err:' + JSON.stringify(letterAgain).slice(0, 90)),
    );
    // Cleared with the conversation, so no envelope on the name tag or the mailbox outlasts the check.
    await playPets.clearChat(p1.data.id);
    const agentState =
      (await until(
        async () => (await playPets.bootstrap()).data.statuses[p1.data.id]?.state === 'working' && 'working',
        10000,
      )) || 'none';
    await L('agentStatus=' + agentState);
    const models = await playPets.listModels({ type: 'ollama', endpoint: E2E.endpoint, model: '' });
    await L('models=' + (models.ok ? models.data.length : 'err'));
    const chat = await playPets.chat(p1.data.id, '안녕!');
    await L('chat=' + (chat.ok ? chat.data : 'err:' + chat.error));
    const asked = await playPets.chat(p1.data.id, '성격 바꿔 줘: 느긋하게');
    const learned = (await playPets.bootstrap()).data.pets.find(p => p.id === p1.data.id).persona;
    await L('personaByChat=' + (asked.ok ? asked.data : 'err') + '|' + learned);
    await playPets.updatePet(p1.data.id, { persona: '반말로 짧게 대답해요.' });
    await playPets.clearChat(p1.data.id);
    await playPets.chat(p1.data.id, '안녕!');
    const hist = await playPets.getChat(p1.data.id);
    await L('history=' + (hist.ok ? hist.data.length : 'err'));
    const p2 = await must('addPet2', playPets.addPet(a));
    await must('attach2', playPets.updatePet(p2.data.id, { name: '둘째', providerId: save.data.id, persona: '' }));
    const group = await playPets.chatWith([p1.data.id, p2.data.id], '둘 다 안녕');
    await L('group=' + (group.ok ? group.data.map(r => r.name).join('+') : 'err:' + group.error));
    const h1 = await playPets.getChat(p1.data.id);
    await L(
      'groupHistory=' +
        (h1.ok && h1.data.some(m => m.name === '둘째' && m.content.startsWith('[둘째] ')) ? 'peer-tagged' : 'err'),
    );
    // The yard's chatter button: friends with an AI talk among themselves, shown as bubbles.
    const chatterButton = document.getElementById('chatter'),
      chatterOn = chatterButton.getAttribute('aria-disabled') !== 'true';
    chatterButton.click();
    const bubbles = () => document.querySelectorAll('.yard-bubble:not([hidden])').length;
    await until(() => bubbles() >= 2, 6000);
    const said = bubbles();
    await L('chatter=' + (chatterOn ? said : 'disabled'));
    await new Promise(r => setTimeout(r, 1500));
    // Answers are Markdown: the chat shows the emphasis, and no mark is left to read.
    for (const id of [p2.data.id, p1.data.id]) {
      document.getElementById('friend-select').value = id;
      document.getElementById('friend-select').dispatchEvent(new Event('change'));
      await new Promise(r => setTimeout(r, 400));
    }
    const shownLog = document.getElementById('chat-log');
    await L(
      'markdown=' +
        (shownLog.querySelector('.message.assistant strong')?.textContent === '타우리' &&
        !shownLog.textContent.includes('**')
          ? 'styled'
          : 'err:' + shownLog.textContent.slice(0, 60)),
    );
    // While an answer is on its way the conversation says so, and stops saying so when it arrives.
    // The turn says so in busy events alone: no whole state is pushed for it.
    // Earlier steps' saves (a friend added, chatter, a letter) may still be arriving on a slow
    // runner: the turn is watched once the yard has been quiet for a moment. A whole state that
    // comes all the same names the parts that differ, so a failure says where it came from.
    // The page's minute (core/ticker.js, just after each whole minute) can save the garden on its
    // own: Santa's sack on its days, trees growing. The watch starts 2 to 45 s into a minute, so the
    // quiet wait (8 s at most) and the turn (about 3 s) end before the next one.
    const intoMinute = () => (Date.now() % 60_000) / 1000;
    if (intoMinute() < 2 || intoMinute() > 45)
      await new Promise(r => setTimeout(r, ((62 - intoMinute()) % 60) * 1000 + 50));
    let lastChange = performance.now();
    const stopQuiet = playPets.onChange(() => (lastChange = performance.now()));
    await until(() => performance.now() - lastChange > 1000, 8000);
    stopQuiet();
    const quietState = (await playPets.bootstrap()).data;
    // windowShown is the starting state's alone (commands.rs bootstrap); within the garden, the
    // list and the ids that changed.
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
      differs = next =>
        Object.keys({ ...quietState, ...next })
          .filter(key => key !== 'windowShown' && !same(quietState[key], next[key]))
          .map(key =>
            key !== 'garden'
              ? key
              : 'garden:' +
                Object.keys({ ...quietState.garden, ...next.garden })
                  .filter(list => !same(quietState.garden?.[list], next.garden?.[list]))
                  .map(list => {
                    const was = new Map((quietState.garden?.[list] || []).map(i => [i?.id, i]));
                    const ids = (next.garden?.[list] || []).filter(i => !same(was.get(i?.id), i)).map(i => i?.id);
                    return `${list}[${ids.join('/')}]`;
                  })
                  .join(','),
          )
          .join('+');
    const pushes = [],
      stopChanges = playPets.onChange(next => pushes.push('change(' + differs(next) + ')')),
      stopBusy = playPets.onEvent(e => {
        if (e.type === 'busy') pushes.push('busy:' + e.busy.join('+'));
      });
    const slow = playPets.chat(p1.data.id, '천천히 대답해 줘');
    await new Promise(r => setTimeout(r, 700));
    const waitingShown = !!shownLog.querySelector('.waiting') && document.querySelector('.yard-pet.thinking') !== null;
    await slow;
    await new Promise(r => setTimeout(r, 500));
    stopChanges();
    stopBusy();
    await L(
      'waiting=' +
        (waitingShown && !shownLog.querySelector('.waiting') && !document.querySelector('.yard-pet.thinking')
          ? 'shown-then-gone'
          : 'err:' + waitingShown),
    );
    await L(
      'chatPushes=' + (pushes.join() === ['busy:' + p1.data.id, 'busy:'].join() ? 'busy-only' : 'err:' + pushes.join()),
    );
    // Timings, one "perf <name> <value> <unit>" line each, the same on every system CI runs on, so a
    // step slow on one system only stands out beside the others. Nothing is asserted: runners differ
    // in speed, and a bound would fail on a slow one.
    {
      const P = (name, v, unit = 'ms') =>
        L(
          'perf ' +
            name +
            ' ' +
            (typeof v !== 'number' || !isFinite(v) ? 'none' : Math.round(v * 10) / 10) +
            ' ' +
            unit,
        );
      const $ = id => document.getElementById(id),
        layout = () => document.body.getBoundingClientRect().height;
      const median = list => {
        const s = list.filter(n => typeof n === 'number').sort((a, b) => a - b);
        return s.length ? s[s.length >> 1] : null;
      };
      // WebKit's clock counts whole milliseconds: a step shorter than one is timed as a mean of many.
      const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
      const pause = ms => new Promise(r => setTimeout(r, ms));
      // What a click or a call costs the page: its script, then the style and layout it leaves (read
      // here, so the cost is counted now rather than in whichever frame comes next).
      const timed = async (name, act) => {
        const t0 = performance.now();
        await act();
        const t1 = performance.now();
        layout();
        const t2 = performance.now();
        await P(name, t2 - t0);
        await P(name + '-layout', t2 - t1);
      };
      await inView('perf');
      // Startup, on the page's clock from its navigation; the harness adds the time from the process start.
      const nav = performance.getEntriesByType('navigation')[0],
        first = performance.getEntriesByName('first-friend')[0];
      await P('startup-dom-ready', nav?.domContentLoadedEventEnd);
      await P('startup-first-friend', first?.startTime);
      await L('perf-epoch navigation ' + performance.timeOrigin);
      if (first) await L('perf-epoch first-friend ' + (performance.timeOrigin + first.startTime));
      // The files the page asked for before its first friend showed, by kind, and how long each took.
      const beforeFirst = first?.startTime ?? Infinity,
        loads = performance.getEntriesByType('resource').filter(r => r.startTime < beforeFirst);
      const kindOf = r =>
        /ipc[:.]/.test(r.name)
          ? 'ipc'
          : /pet-asset/.test(r.name)
            ? 'sheet'
            : (r.name.split('?')[0].match(/\.(\w+)$/) || [null, 'other'])[1];
      const kinds = {};
      for (const r of loads) kinds[kindOf(r)] = (kinds[kindOf(r)] || 0) + 1;
      await P('resource-entries', performance.getEntriesByType('resource').length, 'count');
      await P('startup-requests', loads.length, 'count');
      for (const k of ['js', 'css', 'svg', 'json', 'webp', 'sheet', 'ipc'])
        await P('startup-requests-' + k, kinds[k] || 0, 'count');
      const own = loads.filter(r => !['ipc', 'sheet'].includes(kindOf(r)));
      await P('startup-request-median', median(own.map(r => r.duration)));
      await P('startup-requests-done', own.length ? Math.max(...own.map(r => r.responseEnd)) : null);
      // Sprite sheets, megabytes each, through the app's own address: one at a time, then up to six at once.
      {
        const loaded = new Set(performance.getEntriesByType('resource').map(r => r.name)),
          fresh = [...new Set(boot.data.assets.map(a => a.spriteUrl))].filter(
            u => u && !loaded.has(new URL(u, location.href).href),
          );
        const load = url =>
          new Promise(done => {
            const image = new Image(),
              t0 = performance.now();
            image.onload = () => {
              const t1 = performance.now();
              image.decode().then(
                () => done([t1 - t0, performance.now() - t1]),
                () => done([t1 - t0, null]),
              );
            };
            image.onerror = () => done([null, null]);
            image.src = url;
          });
        const alone = [];
        for (const url of fresh.slice(0, 4)) alone.push(await load(url));
        await P('sheet-load', median(alone.map(a => a[0])));
        await P('sheet-decode', median(alone.map(a => a[1])));
        const together = fresh.slice(4, 10),
          t0 = performance.now();
        await Promise.all(together.map(load));
        await P('sheets-at-once', together.length ? performance.now() - t0 : null);
        await P('sheets-at-once-count', together.length, 'count');
      }
      // One trip through the bridge: a command that does nothing, one that asks the window (the main
      // thread), and timers, whose granularity differs between systems.
      const trips = async (name, args = []) => {
        const t = [];
        for (let i = 0; i < 20; i++) {
          const t0 = performance.now();
          await window.__TAURI__.core.invoke('call', { name, args });
          t.push(performance.now() - t0);
        }
        return mean(t);
      };
      await P('ipc-ping', await trips('e2ePing'));
      await P('ipc-main-thread', await trips('windowIsFullscreen'));
      const lateBy = async ms => {
        const t = [];
        for (let i = 0; i < 10; i++) {
          const t0 = performance.now();
          await pause(ms);
          t.push(performance.now() - t0);
        }
        return mean(t);
      };
      await P('timer-0', await lateBy(0));
      await P('timer-50', await lateBy(50));
      // A whole render with nothing changed, and a push of the same state as the backend sends one.
      const renderer = await import('./render.js'),
        rendered = [];
      for (let i = 0; i < 5; i++) {
        const t0 = performance.now();
        renderer.render();
        layout();
        rendered.push(performance.now() - t0);
      }
      await P('render-unchanged', mean(rendered));
      // The same, from a copy of the state, as a push hands it over: what is compared by value, not by identity.
      {
        const state = await import('./core/state.js'),
          copied = [];
        for (let i = 0; i < 5; i++) {
          const copy = structuredClone(state.data),
            t0 = performance.now();
          state.setData(copy);
          renderer.render();
          layout();
          copied.push(performance.now() - t0);
        }
        await P('render-copied-state', mean(copied));
      }
      // A friend's sprite drawn on a new canvas, so no cell is skipped as already shown.
      {
        const sprites = await import('./core/sprites.js'),
          asset = boot.data.assets.find(a => a.sourceId === 'playpets-daisy'),
          drawn = [];
        for (let i = 0; i < 10; i++) {
          const c = sprites.canvas(),
            t0 = performance.now();
          sprites.drawSprite(c, asset, 'idle', i * 130);
          c.getContext('2d').getImageData(0, 0, 1, 1);
          drawn.push(performance.now() - t0);
        }
        await P('sprite-draw', mean(drawn));
      }
      // The bridge again while the yard rests, as when its window is hidden: what the yard's frames cost the bridge.
      // Which of the two: the frame loop resting with the CSS loops (clouds, breeze) running, then the other way round.
      const root = document.documentElement;
      window.__pp('event', { type: 'window', shown: false });
      await pause(300);
      await P('ipc-ping-yard-resting', await trips('e2ePing'));
      root.toggleAttribute('data-unseen', false);
      await pause(300);
      await P('ipc-ping-only-css-loops', await trips('e2ePing'));
      window.__pp('event', { type: 'window', shown: true });
      root.toggleAttribute('data-unseen', true);
      await pause(300);
      await P('ipc-ping-only-frame-loop', await trips('e2ePing'));
      root.toggleAttribute('data-unseen', false);
      await pause(300);
      const same = (await playPets.bootstrap()).data,
        pushedAt = [];
      for (let i = 0; i < 5; i++) {
        const copy = structuredClone(same),
          t0 = performance.now();
        window.__pp('change', copy);
        await pause(0);
        layout();
        pushedAt.push(performance.now() - t0);
      }
      await P('push-unchanged', mean(pushedAt));
      // A change from the backend: setSound to what it is goes through commit, shown to every page and
      // written to disk before it answers; setScene to what it is is shown at once and written later.
      {
        const arrived = [],
          stop = playPets.onChange(s =>
            arrived.push([performance.now(), new TextEncoder().encode(JSON.stringify(s)).length]),
          );
        const evals = [],
          saved = [],
          soon = [];
        let bytes = null;
        for (let i = 0; i < 5; i++) {
          arrived.length = 0;
          const t0 = performance.now();
          await playPets.setSound(false, null);
          saved.push(performance.now() - t0);
          await until(() => arrived.length, 2000);
          if (arrived.length) {
            evals.push(arrived[0][0] - t0);
            bytes = arrived[0][1];
          }
          await pause(20);
        }
        for (let i = 0; i < 5; i++) {
          const t0 = performance.now();
          await playPets.setScene('weather', $('weather').value);
          soon.push(performance.now() - t0);
          await pause(20);
        }
        stop();
        await P('change-size', bytes, 'bytes');
        await P('change-arrives', mean(evals));
        await P('commit-saved', median(saved));
        await P('commit-soon', mean(soon));
      }
      // An agent's status as the backend sends it: the friend, the summary and the panel are drawn.
      {
        const now = (await import('./core/state.js')).data.statuses[p1.data.id];
        if (now) {
          const t0 = performance.now();
          window.__pp('event', { type: 'status', petId: p1.data.id, ...now });
          layout();
          await P('status-event', performance.now() - t0);
        } else await P('status-event', null);
      }
      // A pat: the command, and the play event it sends back to every page.
      {
        const got = [],
          stop = playPets.onEvent(e => {
            if (e.type === 'play') got.push(performance.now());
          }),
          events = [],
          replies = [];
        for (let i = 0; i < 5; i++) {
          got.length = 0;
          const t0 = performance.now();
          await playPets.play('pet', p1.data.id);
          replies.push(performance.now() - t0);
          await until(() => got.length, 2000);
          if (got.length) events.push(got[0] - t0);
          await pause(100);
        }
        stop();
        await P('pat-reply', mean(replies));
        await P('pat-event', mean(events));
      }
      // A chat turn with the fake AI, which answers at once: when the page hears the wait begin, the
      // answer, and the command's own reply.
      {
        const at = {},
          stop = playPets.onEvent(e => {
            if (e.type === 'busy' && e.busy.length && !at.busy) at.busy = performance.now();
            if (e.type === 'chat-message' && !at.message) at.message = performance.now();
          });
        const t0 = performance.now();
        await playPets.chat(p1.data.id, '안녕!');
        const t1 = performance.now();
        await until(() => at.message, 2000);
        stop();
        await P('chat-busy', at.busy - t0);
        await P('chat-message', at.message - t0);
        await P('chat-reply', t1 - t0);
      }
      // Each panel, the first time it opens and the second.
      const tabs = await import('./panel/tabs.js');
      for (const [name, button, panel] of [
        ['scene', 'scene-button', 'scene-menu'],
        ['play', 'play-button', 'play-panel'],
        ['menu', 'yard-controls-toggle', 'yard-controls-panel'],
      ])
        for (const round of ['first', 'second']) {
          await timed('dock-' + name + '-' + round, () => $(button).click());
          if (!$(panel).hidden) $(button).click();
          await pause(50);
        }
      for (const kind of ['pet', 'invite', 'settings'])
        for (const round of ['first', 'second']) {
          await timed('panel-' + kind + '-' + round, () => tabs.openPanel(kind));
          tabs.openPanel(null);
          await pause(50);
        }
      // The album, and a book in it, each the first time and the second.
      for (const round of ['first', 'second']) {
        await timed('album-' + round, () => $('album-button').click());
        $('close-album').click();
        await pause(50);
      }
      $('album-button').click();
      {
        const books = [...document.querySelectorAll('.album-tabs [data-book]')];
        if (books.length > 1) {
          await timed('album-book-first', () => books[1].click());
          books[0].click();
          await timed('album-book-second', () => books[1].click());
          books[0].click();
        }
      }
      $('close-album').click();
      // Text in a script the page's fonts may lack, laid out for the first time: after the panels, so
      // Settings' first opening (which names each language in its own) is timed with nothing loaded before.
      for (const [name, text, font] of [
        ['han-simplified-named', '简体 设定', '"Microsoft YaHei UI", "PingFang SC", "Noto Sans CJK SC"'],
        ['han-simplified', '简体中文 设置', ''],
        ['kana', 'ひらがな カタカナ', ''],
        ['hangul-mono', '설정 복사', 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'],
        ['emoji', '🐾✨🌸', ''],
      ]) {
        const probe = document.createElement('span');
        probe.textContent = text;
        probe.style.cssText = 'position:absolute;left:-9999px;top:0' + (font ? ';font-family:' + font : '');
        const t0 = performance.now();
        document.body.append(probe);
        probe.getBoundingClientRect();
        await P('text-first-' + name, performance.now() - t0);
        probe.remove();
      }
      // Each place and a season: the switch itself, and until the new land is hung on the wall.
      const land = document.querySelector('#yard .paint-land');
      const hung = () =>
        new Promise(done => {
          const watch = new MutationObserver(() => {
            watch.disconnect();
            done(performance.now());
          });
          watch.observe(land, { childList: true });
          setTimeout(() => {
            watch.disconnect();
            done(null);
          }, 8000);
        });
      const scenePaint = async (name, act) => {
        await inView('perf ' + name);
        const painted = hung(),
          t0 = performance.now();
        act();
        layout();
        await P(name, performance.now() - t0);
        const at = await painted;
        await P(name + '-painted', at && at - t0);
        await pause(300);
      };
      const fromWorld = $('world').value,
        pick = (id, value) => {
          $(id).value = value;
          $(id).dispatchEvent(new Event('change'));
        };
      for (const world of ['woodland', 'workshop', 'courtyard', 'lakeside']
        .filter(w => w !== fromWorld)
        .concat(fromWorld))
        await scenePaint('place-' + world, () => pick('world', world));
      const fromSeason = $('scene-season').value,
        shownSeason = (await import('./yard/world.js')).scene.season;
      await scenePaint('season', () => pick('scene-season', shownSeason === 'autumn' ? 'spring' : 'autumn'));
      pick('scene-season', fromSeason);
      await pause(300);
      await L('perf=measured');
    }
    // The yard itself: scenery-first layout, games.
    const playing = () => document.querySelector('[data-game].playing'),
      gameLabel = () => playing()?.textContent || 'none';
    const $ = id => document.getElementById(id),
      wait = ms => new Promise(r => setTimeout(r, ms)),
      press = el => el.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    // What a failed yard check records: the window, the field and each friend, with where its place
    // puts its feet (feet) beside where it is drawn (bottom), so a friend left behind shows. Read in
    // one go, so the numbers belong to the same moment as the check.
    const yardState = await import('./core/state.js'),
      yardField = await import('./yard/field.js'),
      hundredths = n => Math.round(n * 100) / 100;
    const yardNow = () => {
      const yard = $('yard').getBoundingClientRect();
      return {
        window: [innerWidth, innerHeight],
        yard: [yard.width, yard.height],
        compact: document.body.classList.contains('compact'),
        hidden: document.hidden,
        world: $('yard').dataset.world,
        environment: $('yard').dataset.environment,
        field: yardField.field(),
        friends: [...yardState.views.values()].map(v => {
          const g = yardField.geometry(v.pet, v.x);
          return {
            id: v.pet.id,
            y: hundredths(v.y),
            z: v.z,
            bottom: hundredths(v.button.getBoundingClientRect().bottom - yard.top),
            feet: hundredths(g.top + v.y * g.h + yardField.petHeight(v.pet)),
            target: v.target,
            trip: !!v.trip,
            doing: !!v.doing,
            away: !!v.away,
            drag: !!v.drag,
          };
        }),
      };
    };
    // How many frames the page draws in this long, which tells a stalled page from a stuck friend.
    const framesIn = ms =>
      new Promise(done => {
        let frames = 0,
          on = true;
        const tick = () => {
          if (on) {
            frames++;
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
        setTimeout(() => {
          on = false;
          done(frames);
        }, ms);
      });
    const panelTasks = await import('./panel/tabs.js');
    // The menu is one page; Settings opens on its list of sections, and a section is one more click.
    const openMenu = () => {
      if ($('yard-controls-panel').hidden) $('yard-controls-toggle').click();
    };
    const openSettings = section => {
      openMenu();
      $('menu-settings').click();
      if (section) document.querySelector('.settings-index [data-section="' + section + '-title"]').click();
    };
    // Every tab must actually show its own content, and only its own.
    // Every platform uses a frameless yard; a narrow transparent target still moves the full window.
    const noChrome = !document.querySelector('.win-controls,.topbar') && !!$('window-drag') && !!$('hide-window');
    await L('chrome=' + (noChrome ? 'frameless' : 'err'));
    const selectable = el => {
      const css = getComputedStyle(el);
      return css.userSelect || css.webkitUserSelect;
    };
    const message = shownLog.querySelector('.message');
    await L(
      'selection=' +
        (selectable($('yard')) === 'none' && message && selectable(message) !== 'none' ? 'scenery-only' : 'err'),
    );
    // A creature on the friend's body takes the press in the browser's own event order: the friend
    // hears neither the press nor the click that ends it. The yard's creatures are stood in for.
    {
      const sc = (await import('./yard/world.js')).scenery,
        keep = { near: sc.near, catchAt: sc.catchAt },
        v = [...yardState.views.values()].find(f => !f.drag && !f.away);
      let taken = 0,
        heard = 0;
      const hear = () => heard++;
      sc.near = () => true;
      sc.catchAt = (x, y) => {
        taken++;
        return { kind: 'butterfly', species: '', x, y };
      };
      v.button.addEventListener('pointerdown', hear);
      v.button.addEventListener('click', hear);
      const r = v.button.getBoundingClientRect(),
        at = {
          button: 0,
          bubbles: true,
          cancelable: true,
          clientX: r.left + r.width / 2,
          clientY: r.top + r.height / 2,
        };
      try {
        v.button.dispatchEvent(new PointerEvent('pointerdown', at));
        v.button.dispatchEvent(new PointerEvent('pointerup', at));
        v.button.dispatchEvent(new MouseEvent('click', { ...at, detail: 1 }));
      } finally {
        Object.assign(sc, keep);
        v.button.removeEventListener('pointerdown', hear);
        v.button.removeEventListener('click', hear);
      }
      await L(
        'frontCatch=' +
          (taken === 1 && heard === 0 && !v.drag ? 'creature' : 'err:' + taken + ':' + heard + ':' + !!v.drag),
      );
    }
    if (!$('side-panel').hidden) $('close-panel').click();
    // Startup explanations float above the scene and stay dismissed across ordinary renders.
    const startupNotices = await import('./core/notices.js');
    const startupMessages = (await playPets.bootstrap()).data.warnings || [];
    const startupFrame = document.querySelector('.yard-frame'),
      startupHeight = startupFrame.getBoundingClientRect().height;
    startupNotices.renderNotices([E2E.ko['notices.label']]);
    const startupCollapsed = !$('warnings').hidden && !$('warning-details').open;
    document.querySelector('#warning-details summary').click();
    const startupExpanded = $('warning-details').open && startupFrame.getBoundingClientRect().height === startupHeight;
    $('dismiss-warnings').click();
    startupNotices.renderNotices([E2E.ko['notices.label']]);
    const startupDismissed = $('warnings').hidden;
    startupNotices.renderNotices(startupMessages);
    await L(
      'startupNotices=' +
        (startupCollapsed && startupExpanded && startupDismissed ? 'floating-details-and-dismissal' : 'err'),
    );
    const quietStart = $('yard-controls-panel').hidden && !document.querySelector('#clock-time');
    $('yard-controls-toggle').click();
    const controlsOpen =
      !$('yard-controls-panel').hidden && $('yard-controls-toggle').getAttribute('aria-expanded') === 'true';
    $('scene-button').click();
    openSettings('general');
    const controlsClosed = $('yard-controls-panel').hidden && !$('panel-settings').hidden;
    $('close-panel').click();
    await L(
      'quietControls=' +
        (quietStart && controlsOpen && controlsClosed && document.activeElement === $('yard-controls-toggle')
          ? 'disclosed-and-restored'
          : 'err'),
    );
    // Blank-yard context controls offer short actions, fit the viewport and leave the full menu untouched.
    const contextAt = () => {
      $('yard').dispatchEvent(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: innerWidth - 2,
          clientY: innerHeight - 2,
        }),
      );
    };
    const contextFits = () => {
      const r = $('yard-context-menu').getBoundingClientRect();
      return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    };
    contextAt();
    await wait(30);
    const menuRect = $('yard-context-menu').getBoundingClientRect(),
      dockRect = document.querySelector('.yard-dock').getBoundingClientRect();
    const overlapX = (Math.max(menuRect.left, dockRect.left) + Math.min(menuRect.right, dockRect.right)) / 2,
      overlapY = (Math.max(menuRect.top, dockRect.top) + Math.min(menuRect.bottom, dockRect.bottom)) / 2;
    const contextOnTop =
      menuRect.right <= dockRect.left ||
      menuRect.bottom <= dockRect.top ||
      $('yard-context-menu').contains(document.elementFromPoint(overlapX, overlapY));
    const fullContext =
      !$('yard-context-menu').hidden && $('yard-controls-panel').hidden && contextFits() && contextOnTop;
    $('yard-context-menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const contextEsc = $('yard-context-menu').hidden && document.activeElement === $('yard-controls-toggle');
    $('yard-controls-toggle').click();
    const normalAnchor = !$('yard-controls-panel').style.left && $('yard-context-menu').hidden;
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await L(
      'contextFull=' +
        (fullContext && contextEsc && normalAnchor && $('yard-controls-panel').hidden
          ? 'clamped-escaped-and-reset'
          : 'err'),
    );
    openMenu();
    $('menu-invite').click();
    const welcomeCovered = getComputedStyle($('empty-yard')).display === 'none';
    $('yard-controls-toggle').click();
    await L(
      'controlsOverlap=' +
        ($('side-panel').hidden && !$('yard-controls-panel').hidden && welcomeCovered ? 'exclusive' : 'err'),
    );
    $('yard-controls-toggle').click();
    const shown = [];
    for (const k of ['pet', 'invite', 'settings']) {
      document.querySelector('.panel-tab[data-panel=' + k + ']').click();
      await until(() => !$('panel-' + k).hidden);
      shown.push(
        ['pet', 'invite', 'settings'].filter(o => $('panel-' + o).getBoundingClientRect().height > 40).join(','),
      );
    }
    // Settings wiring runs after Invite; its copy buttons must not replace Invite filters.
    openMenu();
    $('menu-invite').click();
    await until(() => !$('panel-invite').hidden);
    const allChip = document.querySelector('#kind-filter [data-kind=""]'),
      peopleChip = document.querySelector('#kind-filter [data-kind=person]');
    allChip.click();
    await until(() => allChip.getAttribute('aria-pressed') === 'true');
    const allCount = document.querySelectorAll('#shelf .asset-card').length;
    peopleChip.click();
    await until(() => peopleChip.getAttribute('aria-pressed') === 'true');
    const peopleIds = [...document.querySelectorAll('#shelf .asset-card')].map(el => el.dataset.assetId);
    const wantedPeople = boot.data.assets
      .filter(a =>
        ['person', 'human', 'humanoid'].includes(
          String(a.kind || '')
            .trim()
            .toLowerCase(),
        ),
      )
      .map(a => a.id);
    const filtered =
      peopleChip.getAttribute('aria-pressed') === 'true' &&
      peopleIds.length === wantedPeople.length &&
      peopleIds.every(id => wantedPeople.includes(id)) &&
      allCount > peopleIds.length;
    allChip.click();
    await until(() => allChip.getAttribute('aria-pressed') === 'true');
    await L(
      'inviteFilters=' +
        (filtered &&
        allChip.getAttribute('aria-pressed') === 'true' &&
        document.querySelectorAll('#shelf .asset-card').length === allCount
          ? 'all-person-restore'
          : 'err:' + allCount + '/' + peopleIds.join(',')),
    );
    // Each named baseline has its own catalog asset and independent invitations.
    const realisticInviteAsset = adults[0],
      miniInviteAsset = boot.data.assets.find(a => a.sourceId === 'playpets-clover'),
      ordinaryInviteAsset = boot.data.assets.find(a => a.kind === 'animal');
    const inviteBefore = (await playPets.bootstrap()).data.pets,
      inviteBeforeIds = new Set(inviteBefore.map(p => p.id));
    const appearanceCard = (mini = false) =>
      [...document.querySelectorAll('#shelf .asset-card')].find(
        c => c.dataset.assetId === (mini ? miniInviteAsset : realisticInviteAsset)?.id,
      );
    const separateEntries =
      !!appearanceCard() &&
      !!appearanceCard(true) &&
      appearanceCard().dataset.assetId !== appearanceCard(true).dataset.assetId &&
      !document.querySelector('#shelf .asset-style');
    appearanceCard()?.click();
    const invitedReal = await until(async () =>
      (await playPets.bootstrap()).data.pets.find(
        p => p.assetId === realisticInviteAsset?.id && !inviteBeforeIds.has(p.id),
      ),
    );
    await until(() => appearanceCard() && !appearanceCard().disabled);
    appearanceCard()?.click();
    const invitedTwin = await until(async () =>
      (await playPets.bootstrap()).data.pets.find(
        p => p.assetId === realisticInviteAsset?.id && !inviteBeforeIds.has(p.id) && p.id !== invitedReal?.id,
      ),
    );
    const initialTwins = inviteBefore.filter(p => p.assetId === realisticInviteAsset?.id).length;
    appearanceCard(true)?.click();
    const invitedMini = await until(async () =>
      (await playPets.bootstrap()).data.pets.find(p => p.assetId === miniInviteAsset?.id && !inviteBeforeIds.has(p.id)),
    );
    const initialMinis = inviteBefore.filter(p => p.assetId === miniInviteAsset?.id).length;
    const miniName = initialMinis ? miniInviteAsset.displayName + ' ' + (initialMinis + 1) : '';
    await L(
      'inviteAppearance=' +
        (separateEntries &&
        invitedReal?.visualStyle === 'illustrated' &&
        invitedTwin?.name === realisticInviteAsset?.displayName + ' ' + (initialTwins + 2) &&
        invitedMini?.name === miniName &&
        invitedMini.assetId !== invitedReal.assetId
          ? 'separate-saved-duplicate'
          : 'err'),
    );
    const rejectionCount = (await playPets.bootstrap()).data.pets.length;
    const invalidInvite = await playPets.addPet(realisticInviteAsset?.id, { visualStyle: 'unknown' }),
      forbiddenInvite = await playPets.addPet(realisticInviteAsset?.id, { providerId: 'unchecked' }),
      unsupportedInvite = await playPets.addPet(ordinaryInviteAsset?.id, { visualStyle: 'realistic' });
    await L(
      'inviteAtomic=' +
        (invalidInvite.ok === false &&
        forbiddenInvite.ok === false &&
        unsupportedInvite.ok === false &&
        (await playPets.bootstrap()).data.pets.length === rejectionCount
          ? 'rejected-no-orphans'
          : 'err'),
    );
    const legacyInvite = await playPets.addPet(ordinaryInviteAsset?.id);
    await L(
      'inviteLegacy=' +
        (legacyInvite.ok && legacyInvite.data.visualStyle === 'illustrated' ? 'default-illustrated' : 'err'),
    );
    for (const added of [invitedReal, invitedTwin, invitedMini, legacyInvite.data])
      if (added?.id) await playPets.removePet(added.id);
    await until(
      async () =>
        (await playPets.bootstrap()).data.pets.length === inviteBefore.length &&
        document.querySelectorAll('.yard-pet').length === inviteBefore.length,
    );
    await playPets.openChat(p1.data.id);
    openMenu();
    $('menu-invite').click();
    await until(() => !$('panel-invite').hidden);
    $('import').click();
    await until(() => $('import-dialog').open);
    const discovery = $('community-discovery'),
      discoveryClosed = !discovery.open;
    discovery.querySelector('summary').click();
    await until(() => discovery.open);
    await L(
      'inviteDiscovery=' +
        (discoveryClosed &&
        discovery.open &&
        document.querySelectorAll('#community-links [data-community-id]').length === boot.data.communities.length
          ? 'collapsed-expandable'
          : 'err'),
    );
    // The ZIP import past its file dialog: copied into the data folder once, then taken off the
    // shelf only when no friend uses it, its folder deleted (the harness checks the disk).
    const zipFirst = await window.__TAURI__.core.invoke('call', { name: 'e2eImportZip', args: [E2E.petZip] }),
      zipAgain = await window.__TAURI__.core.invoke('call', { name: 'e2eImportZip', args: [E2E.petZip] });
    const zipAsset = (await playPets.bootstrap()).data.assets.find(a => a.id === zipFirst.data),
      zipFriend = await playPets.addPet(zipFirst.data),
      zipInUse = await playPets.removeAsset(zipFirst.data);
    if (zipFriend.data?.id) await playPets.removePet(zipFriend.data.id);
    const zipStarter = await playPets.removeAsset(boot.data.assets.find(a => a.place === 'builtin')?.id),
      zipGone = await playPets.removeAsset(zipFirst.data),
      zipLeft = (await playPets.bootstrap()).data.assets.some(a => a.id === zipFirst.data);
    await until(async () => (await playPets.bootstrap()).data.pets.length === inviteBefore.length);
    await L(
      'zipImport=' +
        (zipFirst.ok &&
        zipAgain.data === zipFirst.data &&
        zipAsset?.place === 'downloaded' &&
        zipAsset?.displayName === 'Zipped'
          ? 'copied-once'
          : 'err:' + JSON.stringify({ zipFirst, zipAgain, place: zipAsset?.place })),
    );
    await L(
      'zipRemove=' +
        (zipFriend.ok && zipInUse.ok === false && zipStarter.ok === false && zipGone.ok && !zipLeft
          ? 'guarded-removed'
          : 'err:' + JSON.stringify({ zipInUse, zipStarter, zipGone, zipLeft })),
    );
    await L('zipFolder=' + zipAsset?.folderPath);
    $('cancel-import').click();
    panelTasks.openPanel('settings');
    await until(() => !$('panel-settings').hidden);
    const opened = !$('side-panel').hidden,
      indexed = !$('settings-home').hidden ? 'tasks' : 'err';
    const settingsWindow = (await window.__TAURI__.core.invoke('call', { name: 'e2eWindow', args: ['main'] })).data;
    await window.__TAURI__.core.invoke('call', {
      name: 'e2eWindow',
      args: ['main', { ...settingsWindow, width: 840, height: 420 }],
    });
    await until(() => Math.abs(innerWidth - 840) < 2);
    await wait(100);
    const settingsNav = document.querySelector('.settings-index'),
      settingsHead = $('panel-title'),
      settingsBody = $('settings-content');
    document.querySelector('.settings-index [data-section=agent-link-title]').click();
    await wait(150);
    // The other coding tools, open, make the section taller than the window whatever fits beside a name.
    $('agents-more').open = true;
    await wait(50);
    const navTop = settingsNav.getBoundingClientRect().top,
      headTop = settingsHead.getBoundingClientRect().top;
    settingsBody.scrollTop = settingsBody.scrollHeight;
    await wait(150);
    const settingsMetrics = {
      scrollTop: settingsBody.scrollTop,
      scrollHeight: settingsBody.scrollHeight,
      clientHeight: settingsBody.clientHeight,
      visible: [...document.querySelectorAll('.settings-section[data-settings-section]')].filter(el => !el.hidden)
        .length,
      navShift: settingsNav.getBoundingClientRect().top - navTop,
      headShift: settingsHead.getBoundingClientRect().top - headTop,
      outerScroll: $('side-panel').scrollTop,
    };
    const bodyOnly =
      $('settings-home').hidden &&
      settingsBody.scrollTop > 0 &&
      [...document.querySelectorAll('.settings-section[data-settings-section]')].filter(el => !el.hidden).length ===
        1 &&
      Math.abs(settingsNav.getBoundingClientRect().top - navTop) < 1 &&
      Math.abs(settingsHead.getBoundingClientRect().top - headTop) < 1 &&
      $('side-panel').scrollTop === 0;
    $('agents-more').open = false;
    $('panel-menu').click();
    document.querySelector('.settings-index [data-section=general-title]').click();
    await wait(150);
    await L(
      'settingsScroll=' +
        (bodyOnly && settingsBody.scrollTop === 0 && !$('settings-general').hidden
          ? 'fixed-navigation-single-body'
          : 'err:' +
            JSON.stringify({
              ...settingsMetrics,
              resetTop: settingsBody.scrollTop,
              generalHidden: $('settings-general').hidden,
            })),
    );
    $('close-panel').click();
    await window.__TAURI__.core.invoke('call', { name: 'e2eWindow', args: ['main', settingsWindow] });
    await until(() => Math.abs(innerWidth - settingsWindow.width) < 2);
    await wait(100);
    await L(
      'panel=' +
        (opened && $('side-panel').hidden && shown.join('|') === 'pet|invite|settings'
          ? 'toggles'
          : 'err:' + shown.join('|')) +
        '/' +
        indexed,
    );
    // Let them dig (Settings → Friends & AI) is kept by the backend and comes back with the state.
    panelTasks.openPanel('settings', 'ai-title');
    await until(() => !$('settings-ai').hidden);
    const autoBefore = !!(await playPets.bootstrap()).data.autoPlay;
    $('auto-play').click();
    // The switch stays disabled until its save returns; a press before then is ignored, as for a person.
    const autoOn = await until(
      async () => !!(await playPets.bootstrap()).data.autoPlay !== autoBefore && !$('auto-play').disabled,
    );
    // The first save's state can reach the page after the second press and show it a moment; the
    // second save's state follows it, so the switch settles on what was saved (seen on Linux CI).
    $('auto-play').click();
    const autoBack = await until(
      async () =>
        !!(await playPets.bootstrap()).data.autoPlay === autoBefore &&
        !$('auto-play').disabled &&
        $('auto-play').checked === autoBefore,
    );
    $('close-panel').click();
    await L(
      'autoPlay=' +
        (autoOn && autoBack && $('auto-play').checked === autoBefore
          ? 'saved-both-ways'
          : 'err:' + JSON.stringify({ autoBefore, autoOn: !!autoOn, autoBack: !!autoBack })),
    );
    // The relationship shows beside the friend's closeness, and a click on it opens the settings at the relationship cards.
    openMenu();
    $('menu-friends').click();
    await until(() => !$('panel-pet').hidden);
    const relChip = $('relation-chip').textContent;
    $('relation-chip').click();
    await until(() => $('pet-dialog').open);
    const relFocus =
      $('pet-dialog').open &&
      document.activeElement?.name === 'relation' &&
      document.activeElement.value === 'partner' &&
      $('pet-call-me').placeholder === E2E.ko['pet.call_me_partner'];
    $('cancel-pet-dialog').click();
    $('close-panel').click();
    await until(() => !$('pet-dialog').open && $('side-panel').hidden);
    await L(
      'relation=' +
        (relChip === E2E.ko['relation.partner'] && relFocus ? 'chip-opens-cards' : 'err:' + relChip + '/' + relFocus),
    );
    // About: the app's own pages, from the addresses the backend reports; "What's new" waits for an update.
    const project = (await playPets.bootstrap()).data.project || {};
    await L(
      'about=' +
        document.querySelectorAll('#panel-settings button[data-link]').length +
        '/' +
        (String(project.site).startsWith('https://') && String(project.repository).startsWith('https://github.com/')
          ? 'addresses'
          : 'none') +
        '/' +
        ($('update-notes').hidden ? 'notes-hidden' : 'notes-shown'),
    );
    // A new version stays in the yard dock before Place, with the Settings dot as a secondary cue.
    // The button opens the dialog, and Later puts it away while the dot stays. Nothing is installed.
    const sections = [...document.querySelectorAll('#panel-settings .settings-section > h3')].map(h => h.id).join(',');
    const inAbout = !!document.querySelector('#settings-about #settings-updates #update-button');
    $('close-panel').click();
    window.__pp('event', { type: 'update', update: { version: '9.9.9', notes: '' } });
    await until(() => !$('update-pill').hidden);
    const tabDot = $('menu-settings').classList.contains('has-update');
    const pillShown =
      !$('update-pill').hidden &&
      $('update-pill-label').textContent.includes('v9.9.9') &&
      $('update-pill').parentElement.classList.contains('yard-dock') &&
      $('update-pill').parentElement.firstElementChild === $('update-pill') &&
      getComputedStyle($('update-pill')).display !== 'none';
    $('update-pill').click();
    await until(() => !$('update-dialog').hidden);
    const updateDialogOpen =
      !$('update-dialog').hidden &&
      $('update-title').textContent.includes('v9.9.9') &&
      !!$('update-dialog').closest('#panel-settings');
    $('update-later').click();
    await until(() => $('update-dialog').hidden);
    const putAway =
      $('update-dialog').hidden && $('update-pill').hidden && $('menu-settings').classList.contains('has-update');
    // Later keeps Settings open; close it before playing, as a card waits while a sheet covers it.
    $('close-panel').click();
    await L(
      'updateUi=' +
        sections +
        '/' +
        (inAbout && tabDot && pillShown && updateDialogOpen && putAway
          ? 'ok'
          : 'err:' + [inAbout, tabDot, pillShown, updateDialogOpen, putAway].join(',')),
    );
    await L(
      'stage=' +
        ($('yard').getBoundingClientRect().height / innerHeight > 0.6
          ? 'yard-first'
          : 'small:' + $('yard').getBoundingClientRect().height),
    );
    // The webview retains its last place across isolated backend runs; outdoor checks choose it explicitly.
    $('world').value = 'woodland';
    $('world').dispatchEvent(new Event('change'));
    await until(
      () => $('yard').classList.contains('world-woodland') && $('yard').dataset.environment === 'illustrated',
    );
    $('weather').value = 'snow';
    $('weather').dispatchEvent(new Event('change'));
    await L(
      'weather=' +
        ($('yard').classList.contains('weather-snow') && $('weather-layer').width > 0 ? 'snow-canvas' : 'err'),
    );
    // A saved season changes the actual yard and wardrobe; Auto returns to the real local calendar.
    // The choice is kept in state.json (scene), saved a moment after the change.
    const appSeason = async () => (await playPets.bootstrap()).data.scene?.season ?? null,
      savedSeason = value => until(async () => (await appSeason()) === value);
    const priorSeason = await appSeason(),
      seasonRules = await import('./core/season.js'),
      seasonSprites = await import('./core/sprites.js');
    const seasonalAsset = (await import('./core/state.js')).data.assets.find(
      a => a.seasonalSpriteUrls?.summer && a.seasonalSpriteUrls?.winter,
    );
    const chooseSeason = value => {
      $('scene-season').value = value;
      $('scene-season').dispatchEvent(new Event('change'));
    };
    chooseSeason('winter');
    const chosenWinter =
      $('yard').classList.contains('season-winter') &&
      (await savedSeason('winter')) &&
      seasonalAsset &&
      seasonSprites.spriteSource(seasonalAsset) === seasonalAsset.seasonalSpriteUrls.winter;
    chooseSeason('summer');
    const chosenSummer =
      $('yard').classList.contains('season-summer') &&
      (await savedSeason('summer')) &&
      seasonalAsset &&
      seasonSprites.spriteSource(seasonalAsset) === seasonalAsset.seasonalSpriteUrls.summer;
    chooseSeason('auto');
    const calendarSeason = seasonRules.selectedSeason(
      new Date(),
      seasonRules.southern(Intl.DateTimeFormat().resolvedOptions().timeZone),
      'auto',
    );
    const chosenAuto = $('yard').classList.contains('season-' + calendarSeason) && (await savedSeason('auto'));
    chooseSeason(priorSeason ?? seasonRules.DEFAULT_SEASON);
    await until(() => $('yard').dataset.environment === 'illustrated');
    await L('seasonChoice=' + (chosenWinter && chosenSummer && chosenAuto ? 'saved-yard-wardrobe-auto' : 'err'));
    const pickClimate = (id, value) =>
      document.querySelector('input[name="' + id + '-choice"][value="' + value + '"]').click();
    const sceneNow = (await import('./yard/world.js')).scene,
      environmentUi = await import('./yard/environment.js');
    const currentLand = () => document.querySelector('.paint-land canvas:last-child');
    const landPixels = () => {
      const canvas = currentLand();
      return canvas
        ?.getContext('2d')
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.reduce((sum, value, i) => (sum + value * ((i % 29) + 1)) % 2147483647, 0);
    };
    pickClimate('scene-season', 'spring');
    pickClimate('weather', 'clear');
    await until(() => $('yard').dataset.environment === 'illustrated' && landPixels() > 0);
    await wait(80);
    const clearLand = landPixels(),
      beforeSnow = currentLand();
    pickClimate('weather', 'snow');
    await until(() => currentLand() !== beforeSnow && $('yard').classList.contains('weather-snow'));
    const springSnow =
      sceneNow.season === 'spring' &&
      environmentUi.environmentLook(sceneNow).art === 'spring' &&
      (await savedSeason('spring')) &&
      $('scene-season').value === 'spring' &&
      landPixels() === clearLand;
    pickClimate('scene-season', 'winter');
    pickClimate('weather', 'clear');
    const winterClear =
      sceneNow.season === 'winter' &&
      sceneNow.weather === 'clear' &&
      environmentUi.environmentLook(sceneNow).art === 'winter';
    await L(
      'weatherSeason=' +
        (springSnow && winterClear
          ? 'independent-radio-and-render'
          : 'err:' + JSON.stringify({ springSnow, winterClear })),
    );
    chooseSeason(priorSeason ?? seasonRules.DEFAULT_SEASON);

    // The season colours the yard and the sun or moon stands where the clock puts it.
    const yardStyle = $('yard').style;
    // The garden: a friend's find goes in the pocket, the tool plants it on the field, the backend keeps it.
    await until(() => $('seed-count').textContent === '1');
    // A press near a creature or on the lake puts the tool away and catches it (catch.js), and a beetle
    // crawls too slowly to wait for, so this one takes a clear spot.
    const yr = $('yard').getBoundingClientRect(),
      { scenery: wildlife } = await import('./yard/world.js'),
      { onLake: lakeAt } = await import('./yard/catch.js');
    const clearSpot = () =>
      [0.5, 0.4, 0.6, 0.3, 0.7]
        .flatMap(x => [0.85, 0.8, 0.9].map(y => [yr.width * x, yr.height * y]))
        .find(([x, y]) => !wildlife.near(x, y) && !lakeAt(x, y));
    const [spotX, spotY] = await until(clearSpot);
    $('plant-tool').click();
    $('yard').dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: yr.left + spotX, clientY: yr.top + spotY }),
    );
    // The friend walks to the spot first, from wherever it happened to be.
    await until(() => document.querySelectorAll('.plant').length === 1, 15000);
    const gb = (await playPets.bootstrap()).data.garden;
    const planted =
        gb.seeds === 0 &&
        gb.plants.length === 1 &&
        document.querySelector('.plant')?.dataset.stage === 'seed' &&
        $('yard').classList.contains('aiming') &&
        !$('discovery-find').hidden &&
        $('plant-tool').getAttribute('aria-disabled') === 'true',
      gardenNow = {
        ...yardNow(),
        spot: [spotX, spotY],
        garden: gb,
        plants: document.querySelectorAll('.plant').length,
        aiming: $('yard').classList.contains('aiming'),
        tool: $('plant-tool').getAttribute('aria-disabled'),
      };
    await L(
      'garden=' + (planted ? 'found-planted' : 'err:' + JSON.stringify({ ...gardenNow, frames: await framesIn(500) })),
    );
    // With the last seed spent the tool stays in hand, offering digging for more, until put away.
    $('discovery-cancel').click();
    // A drag moves a plant to another spot, and it stays moved.
    const plantEl = document.querySelector('.plant'),
      plantBox = plantEl.getBoundingClientRect(),
      plantPress = {
        bubbles: true,
        pointerId: 8,
        button: 0,
        clientX: plantBox.left + plantBox.width / 2,
        clientY: plantBox.bottom - 4,
      },
      plantX = gb.plants[0].x;
    plantEl.dispatchEvent(new PointerEvent('pointerdown', plantPress));
    plantEl.dispatchEvent(new PointerEvent('pointermove', { ...plantPress, clientX: plantPress.clientX - 80 }));
    plantEl.dispatchEvent(new PointerEvent('pointerup', { ...plantPress, clientX: plantPress.clientX - 80 }));
    const plantMoved = await until(async () => (await playPets.bootstrap()).data.garden.plants[0]?.x < plantX - 0.02);
    await L(
      'plantMoved=' +
        (plantMoved
          ? 'dragged'
          : 'err:' + JSON.stringify({ plantX, now: (await playPets.bootstrap()).data.garden.plants })),
    );
    // A gift: a friend the person did something with that day brings it, every other day; the backend picks the first
    // kind; a drag moves it and it stays moved; it can be put away.
    // In Santa's sack days the page asks for the day's sack once, the first minute the yard is seen; it is asked for
    // here, with the yard in view, so it never lands inside these checks and takes the event's gifts (by the date).
    const { askSack } = await import('./yard/santa-sack.js');
    await askSack();
    await window.__TAURI__.core.invoke('call', { name: 'e2eFreshGifts', args: [] });
    await until(() => !document.querySelector('.decor'));
    const giver = (await playPets.bootstrap()).data.pets[0].id,
      alone = await playPets.receiveGift(0.3, 0.2, '2025-01-01', null, giver);
    const giftOn = async (x, y, day, event = null) => {
      await playPets.befriend(giver, 'pat', day);
      return playPets.receiveGift(x, y, day, event, giver);
    };
    const gift = (await giftOn(0.3, 0.2, '2025-01-01')).data;
    await until(() => document.querySelectorAll('.decor').length === 1);
    const twice = await giftOn(0.5, 0.5, '2025-01-01'),
      nextDay = await giftOn(0.5, 0.5, '2025-01-02');
    const deco = document.querySelector('.decor'),
      dr = deco.getBoundingClientRect(),
      dp = { bubbles: true, pointerId: 7, button: 0, clientX: dr.left + dr.width / 2, clientY: dr.bottom - 4 };
    deco.dispatchEvent(new PointerEvent('pointerdown', dp));
    deco.dispatchEvent(new PointerEvent('pointermove', { ...dp, clientX: dp.clientX + 120 }));
    deco.dispatchEvent(new PointerEvent('pointerup', { ...dp, clientX: dp.clientX + 120 }));
    const moved = await until(async () => (await playPets.bootstrap()).data.garden.decor[0]?.x > 0.35);
    await playPets.putAway(gift.id);
    const away = await until(() => !document.querySelector('.decor'));
    await L(
      'gift=' +
        (alone.ok === false &&
        gift.kind === 'bench' &&
        gift.from === giver &&
        twice.ok === false &&
        nextDay.ok === false &&
        moved &&
        away &&
        (await playPets.bootstrap()).data.garden.received[0] === 'bench'
          ? 'bench-every-other-day-moved-away'
          : 'err:' + JSON.stringify([alone, gift, twice, nextDay])),
    );
    // A seasonal event: its gift comes on its days (the backend checks them), and the label beside the scene shows the event on now.
    const snow = (await giftOn(0.6, 0.3, '2025-12-20', 'lights')).data;
    await until(async () => (await playPets.bootstrap()).data.garden.decor.some(d => d.id === snow.id));
    await playPets.putAway(snow.id);
    const boxedTree = await until(async () =>
      (await playPets.bootstrap()).data.garden.boxed.some(d => d.kind === 'xmas_tree'),
    );
    // Ornaments: three more gifts come (the capacity check below clears them all), the tree is set out of the box, and all
    // four gifts that came hang on its free hooks on one day, with no daily count; one taken down frees its hook, and a hook
    // already taken refuses another.
    const hangable = [];
    for (const day of ['2025-12-22', '2025-12-24', '2025-12-26']) {
      const r = (await giftOn(0.2 + hangable.length * 0.2, 0.6, day)).data;
      if (r) hangable.push(r);
    }
    const treeOut = (await playPets.setOut(snow.id, 0.6, 0.3)).ok,
      hangKinds = ['bench', ...hangable.map(g => g.kind)];
    const hung = [];
    for (const [hook, kind] of hangKinds.slice(0, 3).entries())
      hung.push(await playPets.hangOrnament('gift', kind, hook, '2025-12-26'));
    const fourthHang = await playPets.hangOrnament('gift', hangKinds[3], 3, '2025-12-26'),
      takenHook = await playPets.hangOrnament('gift', 'bench', 3, '2025-12-26');
    const four =
        treeOut &&
        hangKinds.length === 4 &&
        hung.every(r => r.ok) &&
        fourthHang.ok &&
        (await playPets.bootstrap()).data.garden.ornaments.length === 4,
      refused = takenHook.ok === false;
    const down = await playPets.takeDownOrnament('gift', 'bench', '2025-12-26'),
      downAgain = await playPets.takeDownOrnament('gift', 'bench', '2025-12-26'),
      afterDown = (await playPets.bootstrap()).data.garden;
    const takenDown =
      down.ok &&
      downAgain.ok === false &&
      afterDown.ornaments.length === 3 &&
      !afterDown.ornaments.some(o => o.hook === 0) &&
      afterDown.ornamentDay.day === '2025-12-26';
    for (const item of [snow, ...hangable]) await playPets.putAway(item.id);
    await L(
      'ornaments=' + (four && refused ? 'ok' : 'err:' + JSON.stringify([four, hangKinds, fourthHang, takenHook])),
    );
    await L(
      'ornamentDown=' +
        (takenDown
          ? 'hook-freed'
          : 'err:' + JSON.stringify([down, downAgain, afterDown.ornaments, afterDown.ornamentDay])),
    );
    // A snowman: one a day, dressed in its own parts only, and a new one replaces the old.
    await window.__TAURI__.core.invoke('call', { name: 'e2eFreshGifts', args: [] });
    const snowA = await playPets.buildSnowman(0.5, 0.7);
    const dressed = await playPets.dressDecor(snowA.data.id, ['hat', 'scarf']),
      dressBad = await playPets.dressDecor(snowA.data.id, ['crown']);
    const snowDress = (await playPets.bootstrap()).data.garden.decor.find(d => d.id === snowA.data.id)?.dress;
    const snowB = await playPets.buildSnowman(0.4, 0.7),
      snowGarden = (await playPets.bootstrap()).data.garden;
    const snowOk =
      snowA.ok &&
      dressed.ok &&
      dressBad.ok === false &&
      JSON.stringify(snowDress) === '["scarf","hat"]' &&
      snowB.ok &&
      snowGarden.decor
        .filter(d => d.kind === 'snowman')
        .map(d => d.id)
        .join() === snowB.data.id &&
      snowGarden.snowmanDay === undefined;
    await window.__TAURI__.core.invoke('call', { name: 'e2eFreshGifts', args: [] });
    await L(
      'snowman=' +
        (snowOk
          ? 'again-same-day-dressed-replaced'
          : 'err:' + JSON.stringify([snowA, dressed, dressBad, snowDress, snowB])),
    );
    // The capacity check below starts with an empty box.
    await window.__TAURI__.core.invoke('call', { name: 'e2eFreshGifts', args: [] });
    const { scene: now } = await import('./yard/world.js'),
      chipOk = $('event-chip').hidden === !now.event && (!now.event || $('event-chip').textContent.length > 0);
    await L(
      'event=' +
        (snow.kind === 'xmas_tree' && boxedTree && chipOk
          ? 'gift-and-label'
          : 'err:' + JSON.stringify([snow, now.event, $('event-chip').hidden])),
    );
    // The check keeps a far-off day, so today is marked again right after it.
    const viewedOk =
      (await playPets.markViewed('2027-04-05')).ok &&
      (await playPets.markViewed('soon')).ok === false &&
      (await playPets.bootstrap()).data.garden.viewed === '2027-04-05';
    await L('viewing=' + (viewedOk ? 'day-kept' : 'err'));
    await playPets.markViewed(todayLocal());
    // Real saved gifts fill the yard; the next waits in the album, putting one away retains its album record and
    // frees the capacity, and the boxed one is set out from its own album card.
    const capacityGifts = [];
    for (let day = 1; day <= 12; day++) {
      const result = await giftOn(
        0.12 + (day % 4) * 0.2,
        0.5 + Math.floor((day - 1) / 4) * 0.1,
        '2026-03-' + String(day * 2).padStart(2, '0'),
      );
      if (!result.ok) throw Error('Gift capacity fixture failed: ' + result.error);
      capacityGifts.push(result.data);
    }
    await until(() => document.querySelectorAll('.decor').length === 12);
    $('album-button').click();
    document.querySelector('.album-tabs [data-book="gift"]').click();
    const boxedGift = (await giftOn(0.5, 0.5, '2026-03-26')).data,
      fullGiftState = (await playPets.bootstrap()).data.garden;
    const waitingButton = () => document.querySelector('[data-card="gift:' + boxedGift.kind + '"] [data-role="yard"]');
    const boxShown = await until(
      () =>
        !$('album-box') &&
        waitingButton()?.getAttribute('aria-disabled') === 'true' &&
        waitingButton().getAttribute('aria-pressed') === 'false',
    );
    const capacityExplained =
      $('album-dig-status').textContent === E2E.ko['album.gift_full'] &&
      !$('album-dig-status').hidden &&
      !$('album-odds-button') &&
      boxedGift?.boxed === true &&
      fullGiftState.decor.length === 12 &&
      fullGiftState.boxed.length === 1 &&
      !!boxShown;
    await playPets.putAway(capacityGifts[0].id);
    const capacityFreed = await until(
      () =>
        $('album-dig-status').textContent === E2E.ko['album.gift_rule'] &&
        waitingButton()?.getAttribute('aria-disabled') === 'false',
    );
    const afterGiftAway = (await playPets.bootstrap()).data.garden;
    const giftRecordKept =
      afterGiftAway.received.length === fullGiftState.received.length &&
      afterGiftAway.received.includes(capacityGifts[0].kind) &&
      afterGiftAway.decor.length === 11;
    waitingButton().click();
    const setOut = await until(async () => {
      const g = (await playPets.bootstrap()).data.garden;
      return (
        g.boxed.length === 0 &&
        g.decor.some(d => d.id === boxedGift.id) &&
        waitingButton()?.getAttribute('aria-pressed') === 'true'
      );
    });
    $('close-album').click();
    for (const item of [...capacityGifts.slice(1), boxedGift]) await playPets.putAway(item.id);
    await until(() => !document.querySelector('.decor'));
    await L(
      'giftCapacity=' +
        (capacityExplained && capacityFreed && giftRecordKept && setOut
          ? 'full-boxed-set-out-record-kept'
          : 'err:' +
            JSON.stringify({ capacityExplained, capacityFreed: !!capacityFreed, giftRecordKept, setOut: !!setOut })),
    );

    // The album: a catch is kept (the biggest fish, a count), nonsense is refused, and the album shows it.
    await playPets.catch('fish', 'carp', 41.5);
    await playPets.catch('fish', 'carp', 33);
    const tooBig = await playPets.catch('fish', 'carp', 999);
    await until(async () => (await playPets.bootstrap()).data.album?.fish?.carp?.count === 2);
    $('album-button').click();
    await until(() => document.querySelectorAll('.album-card').length > 0);
    document.querySelector('.album-tabs [data-book=fish]').click();
    const fishKinds = (await import('./yard/catalog.js')).FISH.length;
    const albumOk =
      document.querySelectorAll('.album-card').length === fishKinds &&
      document.querySelector('[data-count=fish]').textContent.endsWith('/' + fishKinds) &&
      document.querySelectorAll('.album-card:not(.unknown)').length === 1 &&
      (await playPets.bootstrap()).data.album.fish.carp.best === 41.5 &&
      tooBig.ok === false;
    $('album-dialog').close();
    await L('album=' + (albumOk ? 'kept-and-shown' : 'err:' + JSON.stringify((await playPets.bootstrap()).data.album)));
    const shootOk =
      (await playPets.gatherShoot('morel')).ok &&
      (await playPets.gatherShoot('carp')).ok === false &&
      (await playPets.bootstrap()).data.album.shoots.morel.count === 1;
    await L('shoots=' + (shootOk ? 'kept' : 'err'));
    // New catalogue IDs pass the native save boundary and use decoded local atlases.
    const extensionFish = ['stickleback', 'freshwater_prawn', 'crayfish', 'pond_snail'],
      extensionBugs = ['ladybug', 'field_cricket'];
    let extensionAccepted = true;
    for (const id of extensionFish) extensionAccepted &&= (await playPets.catch('fish', id, 3)).ok;
    for (const id of extensionBugs) extensionAccepted &&= (await playPets.catch('bug', id, 0)).ok;
    for (let day = 1; day <= 6; day++) {
      const result = await giftOn(0.4, 0.3, '2026-04-' + String(day * 2).padStart(2, '0'));
      if (result.ok) await playPets.putAway(result.data.id);
      else extensionAccepted = false;
    }
    const extensionState = (await playPets.bootstrap()).data;
    extensionAccepted &&=
      extensionFish.every(id => extensionState.album.fish[id]?.count === 1) &&
      extensionBugs.every(id => extensionState.album.bugs[id]?.count === 1) &&
      ['bunny_watering_can', 'hedgehog_planter'].every(id => extensionState.garden.received.includes(id));
    const extensionRecords = await fetch('art/collection.json').then(r => r.json()),
      extensionAtlases = [
        ...new Set(extensionRecords.filter(r => r.atlas.startsWith('collection-extension/')).map(r => r.atlas)),
      ];
    const extensionDecoded = await Promise.all(
      extensionAtlases.map(
        atlas =>
          new Promise(resolve => {
            const image = new Image();
            image.onload = () => resolve(image.naturalWidth > 0);
            image.onerror = () => resolve(false);
            image.src = 'art/' + atlas;
          }),
      ),
    );
    await L(
      'collectionExtension=' +
        (extensionAccepted && extensionDecoded.every(Boolean)
          ? 'aquatic-ground-bugs-gifts-saved-atlases-decoded'
          : 'err'),
    );
    // Friendship: the backend decides what a thing is worth and caps a day; the name tag stays the name alone.
    const fid = (await playPets.bootstrap()).data.pets[0].id,
      p0 = (await playPets.bootstrap()).data.bonds?.[fid]?.points || 0,
      bribe = await playPets.befriend(fid, 'bribe', '2026-01-02');
    let rose = 0,
      reached = 1;
    for (const day of ['2026-01-02', '2026-01-03'])
      for (let k = 0; k < 12; k++) {
        const r = (await playPets.befriend(fid, 'gift', day)).data;
        rose += r.up ? 1 : 0;
        reached = r.level;
      }
    const plain = !document.querySelector('.pet-tag')?.textContent.includes('♥');
    await L(
      'friendship=' +
        ((await playPets.bootstrap()).data.bonds[fid].points - p0) +
        '/' +
        rose +
        '/' +
        (plain ? 'plain-tag' : 'hearts') +
        '/' +
        (bribe.ok === false ? 'refused' : 'taken'),
    );
    // A friend that grew closer brings one gift for the level it reached, on a day the person did something with it
    // (the last befriend day above; the yard may bring it first on its own). The level is the one the
    // backend gave: the gifts above bring closeness of their own, so it is not a fixed number.
    const apart = await playPets.thanksGift(fid, reached, 0.5, 0.6, '2026-01-02'),
      thanks = await playPets.thanksGift(fid, reached, 0.5, 0.6, '2026-01-03'),
      thanksAgain = await playPets.thanksGift(fid, reached, 0.5, 0.6, '2026-01-03'),
      tooHigh = await playPets.thanksGift(fid, reached + 1, 0.5, 0.6, '2026-01-03');
    const thankedState = (await playPets.bootstrap()).data.garden;
    for (const d of thankedState.decor.filter(d => d.from === fid)) await playPets.putAway(d.id);
    await L(
      'thanksGift=' +
        (reached > 1 &&
        thankedState.thanked?.[fid] === reached &&
        apart.ok === false &&
        (!thanks.ok || thanks.data.from === fid) &&
        thanksAgain.ok === false &&
        tooHigh.ok === false
          ? 'once-a-level-reached'
          : 'err:' + JSON.stringify([apart, thanks, thanksAgain, tooHigh, thankedState.thanked])),
    );
    // Pats bring at most a quarter of a day's worth; at Very close (level 4) the thanks gift is the friend's memento,
    // which waits in the album when put away and comes out of it again. A friend invited for it and sent
    // away after, so the steps below keep their first friend as it was; its memento stays waiting.
    const closeFriend = (await playPets.addPet((await playPets.bootstrap()).data.pets[0].assetId)).data,
      mid = closeFriend?.id;
    const bondOf = async () => (await playPets.bootstrap()).data.bonds[mid] || { points: 0 };
    const beforePats = (await bondOf()).points;
    for (let k = 0; k < 15; k++) await playPets.befriend(mid, 'pat', '2026-01-04');
    const patsCapped = (await bondOf()).points - beforePats === 10;
    let closeDay = '2026-01-04';
    for (let n = 4; n < 40 && (await bondOf()).points < 500; n++) {
      closeDay = new Date(Date.UTC(2026, 0, n)).toISOString().slice(0, 10);
      for (let k = 0; k < 8; k++) await playPets.befriend(mid, 'gift', closeDay);
    }
    const third = await playPets.thanksGift(mid, 3, 0.4, 0.6, closeDay),
      fourth = await playPets.thanksGift(mid, 4, 0.6, 0.6, closeDay);
    const memento = fourth.data;
    let mementoFlow = third.ok && fourth.ok && memento?.memento === true && memento.from === mid;
    if (third.ok) await playPets.putAway(third.data.id);
    if (mementoFlow) {
      await playPets.putAway(memento.id);
      const boxedMemento = (await playPets.bootstrap()).data.garden.boxed.find(d => d.id === memento.id);
      const backOut = await playPets.setOut(memento.id, 0.5, 0.8);
      const outAgain = (await playPets.bootstrap()).data.garden.decor.some(d => d.id === memento.id);
      await playPets.putAway(memento.id);
      mementoFlow = boxedMemento?.memento === true && backOut.ok && outAgain;
    }
    // Something done with several friends at once is one call (time together); one not in the yard is left out.
    const many = await playPets.befriendMany([fid, mid, 'nobody'], 'chat', '2026-02-20'),
      manyFlow =
        many.ok && Object.keys(many.data).sort().join() === [fid, mid].sort().join() && many.data[fid].points > 0;
    if (mid) await playPets.removePet(mid);
    await L('befriendMany=' + (manyFlow ? 'each-friend-once' : 'err:' + JSON.stringify(many)));
    await L(
      'memento=' +
        (mid && patsCapped && mementoFlow
          ? 'pats-capped-memento-boxed-and-set-out'
          : 'err:' + JSON.stringify({ patsCapped, third, fourth, closeDay, bond: await bondOf() })),
    );
    // Yard sounds: on by default; the chip turns them off and on, the volume is kept and held to 0–100.
    // The settings change while the yard stays quiet: the volume goes to 0 before the chip turns it on.
    await playPets.setSound(null, 300);
    const held = (await playPets.bootstrap()).data.sound.volume;
    await playPets.setSound(null, 0);
    $('sound-button').click();
    const soundOn = await until(
      async () =>
        (await playPets.bootstrap()).data.sound.on === true &&
        $('sound-button').getAttribute('aria-pressed') === 'true',
    );
    $('sound-button').click();
    const soundOff = await until(
      async () =>
        (await playPets.bootstrap()).data.sound.on === false &&
        $('sound-button').getAttribute('aria-pressed') === 'false',
    );
    await L(
      'sound=' +
        (soundDefault.on && soundDefault.volume === 40 && held === 100 && soundOn && soundOff
          ? 'off-on-held'
          : 'err:' + JSON.stringify([soundDefault, held, soundOn, soundOff])),
    );
    await L(
      'season=' +
        (/ season-(spring|summer|autumn|winter)/.test($('yard').className) &&
        yardStyle.getPropertyValue('--orb-x').endsWith('%') &&
        yardStyle.getPropertyValue('--moon-lit').includes('svg')
          ? 'set'
          : 'err:' + $('yard').className),
    );
    // Discovery commits after arrival, repeated ground is replay-safe, and a planted tree renders from saved state.
    const discoveryFlow = await import('./yard/discovery.js'),
      discoveryGround = await import('./yard/ground.js'),
      discoveryRules = await import('./yard/discovery-rules.js'),
      discoveryState = await import('./core/state.js');
    const discoveryFriend = discoveryState.views.values().next().value;
    const discoveryPoints = Array.from({ length: 49 }, (_, i) => ({
      x: ((i % 7) + 1) / 8,
      y: (Math.floor(i / 7) + 1) / 8,
    })).filter(p => discoveryRules.groundAllows(p, discoveryGround.groundProfile()));
    if (!discoveryPoints.length) throw Error('No open discovery ground');
    const discoveryPoint = discoveryPoints[0],
      discoveryWorld = (await import('./yard/world.js')).scene.world;
    const discoveryBefore = (await playPets.bootstrap()).data.garden.digs.length;
    const discoveryChoice = { season: $('scene-season').value, weather: $('weather').value },
      digInvocations = [],
      nativeFetch = window.fetch;
    let changedAfterIssue = false,
      actionAtIssue = false;
    // Observe native command payloads without changing the backend result or random draw.
    window.fetch = function (input, options) {
      if (String(input).includes('/call') && typeof options?.body === 'string') {
        let payload;
        try {
          payload = JSON.parse(options.body);
        } catch {}
        if (payload?.name === 'dig') {
          digInvocations.push(payload.args);
          if (!changedAfterIssue) {
            actionAtIssue = !!document.querySelector('.dig-effect');
            changedAfterIssue = true;
            $('weather').value = 'clear';
            $('weather').dispatchEvent(new Event('change'));
          }
        }
      }
      return nativeFetch.call(this, input, options);
    };
    chooseSeason('winter');
    $('weather').value = 'rain';
    $('weather').dispatchEvent(new Event('change'));
    await until(() => $('yard').dataset.environment === 'illustrated');
    discoveryFlow.sendDiscovery(discoveryFriend, discoveryPoint, 'dig');
    $('weather').value = 'snow';
    $('weather').dispatchEvent(new Event('change'));
    const discoveryNoEarly = (await playPets.bootstrap()).data.garden.digs.length === discoveryBefore;
    if (document.visibilityState === 'hidden') {
      const trip = discoveryFriend.trip;
      discoveryFriend.trip = null;
      discoveryFriend.target = null;
      await trip.arrive();
    }
    await until(async () => (await playPets.bootstrap()).data.garden.digs.length === discoveryBefore + 1, 20000);
    await wait(1700);
    window.fetch = nativeFetch;
    const capturedDig = digInvocations.find(
      args =>
        args[0] === discoveryFriend.pet.id &&
        args[1] === discoveryWorld &&
        args[2] === discoveryPoint.x &&
        args[3] === discoveryPoint.y,
    );
    const snapshotContext =
      capturedDig?.[5]?.season === 'winter' &&
      capturedDig?.[5]?.weather === 'snow' &&
      actionAtIssue &&
      changedAfterIssue &&
      (await import('./yard/world.js')).scene.season === 'winter' &&
      (await import('./yard/world.js')).scene.weather === 'clear';
    await L(
      'digContext=' +
        (snapshotContext
          ? 'arrival-snapshot-native-bridge'
          : 'err:' +
            JSON.stringify({
              captured: capturedDig?.[5],
              calls: digInvocations.length,
              actionAtIssue,
              changedAfterIssue,
            })),
    );
    chooseSeason(discoveryChoice.season);
    $('weather').value = discoveryChoice.weather;
    $('weather').dispatchEvent(new Event('change'));
    const discoveryReplay = await must(
      'discoveryReplay',
      playPets.dig(
        discoveryFriend.pet.id,
        discoveryWorld,
        discoveryPoint.x,
        discoveryPoint.y,
        discoveryGround.groundProfile(),
      ),
    );
    const discoveryOnce =
      (await playPets.bootstrap()).data.garden.digs.length === discoveryBefore + 1 &&
      discoveryReplay.data?.repeated === true;
    const discoveryTreeBefore = (await playPets.bootstrap()).data.garden.trees.length,
      saplingsBefore = (await playPets.bootstrap()).data.garden.saplings.maple;
    discoveryFlow.sendDiscovery(discoveryFriend, discoveryPoint, 'tree', 'maple');
    if (document.visibilityState === 'hidden') {
      const trip = discoveryFriend.trip;
      discoveryFriend.trip = null;
      discoveryFriend.target = null;
      await trip.arrive();
    }
    await until(async () => (await playPets.bootstrap()).data.garden.trees.length === discoveryTreeBefore + 1, 20000);
    await until(() => !!document.querySelector('.planted-tree'));
    const discoveryTree = (await playPets.bootstrap()).data.garden.trees.at(-1),
      discoveryTreeBox = document.querySelector('.planted-tree').getBoundingClientRect();
    const discoverySaved =
      discoveryTree.world === discoveryWorld &&
      discoveryTree.stage === 0 &&
      discoveryTreeBox.width > 0 &&
      discoveryTreeBox.height > 0 &&
      (await playPets.bootstrap()).data.garden.saplings.maple === saplingsBefore - 1;
    discoveryFlow.cancelDiscoveryWork();
    // A drag moves a planted tree too, onto ground it may stand on, and it stays moved.
    const treeEl = document.querySelector('.planted-tree'),
      treePress = {
        bubbles: true,
        pointerId: 9,
        button: 0,
        clientX: discoveryTreeBox.left + discoveryTreeBox.width / 2,
        clientY: discoveryTreeBox.bottom - 4,
      };
    // This check has failed now and then on Windows with nothing to say why: when it fails, it says
    // which gate the drag stopped at (props.js movable, planted-trees.js save) and what the backend
    // answered to moveTree.
    const treeGate = {},
      treeCalls = [],
      treeFetch = window.fetch;
    treeEl.addEventListener(
      'pointerdown',
      () => {
        treeGate.down = {
          aiming: !!discoveryState.aiming,
          game: !!discoveryState.game,
          disabled: treeEl.disabled,
          connected: treeEl.isConnected,
          visibility: document.visibilityState,
        };
      },
      { capture: true, once: true },
    );
    treeEl.addEventListener(
      'pointermove',
      () => {
        treeGate.move = {
          dragging: treeEl.classList.contains('dragging'),
          invalid: treeEl.classList.contains('invalid'),
        };
      },
      { once: true },
    );
    window.fetch = async function (input, options) {
      let payload;
      if (String(input).includes('/call') && typeof options?.body === 'string') {
        try {
          payload = JSON.parse(options.body);
        } catch {}
      }
      const reply = await treeFetch.call(this, input, options);
      if (payload?.name === 'moveTree')
        treeCalls.push({
          args: payload.args,
          status: reply.status,
          body: await reply
            .clone()
            .text()
            .catch(() => null),
        });
      return reply;
    };
    treeEl.dispatchEvent(new PointerEvent('pointerdown', treePress));
    treeEl.dispatchEvent(new PointerEvent('pointermove', { ...treePress, clientX: treePress.clientX + 30 }));
    treeEl.dispatchEvent(new PointerEvent('pointerup', { ...treePress, clientX: treePress.clientX + 30 }));
    const treeMoved = await until(
      async () => (await playPets.bootstrap()).data.garden.trees.at(-1)?.x > discoveryTree.x + 0.005,
    );
    window.fetch = treeFetch;
    await L(
      'treeMoved=' +
        (treeMoved
          ? 'dragged'
          : 'err:' +
            JSON.stringify({
              from: discoveryTree,
              now: (await playPets.bootstrap()).data.garden.trees.at(-1),
              gate: treeGate,
              calls: treeCalls,
              shown: document.querySelector('.planted-tree') === treeEl,
              disabledAfter: treeEl.disabled,
            })),
    );
    await must('removeDiscoveryTree', playPets.removeTree(discoveryTree.id));
    await until(() => !document.querySelector('.planted-tree'));
    await L('discovery=' + (discoveryNoEarly && discoveryOnce && discoverySaved ? 'arrival-replay-and-tree' : 'err'));
    const homeBefore = (await playPets.bootstrap()).data.pets.map(p => p.x + ',' + p.y).join('|');
    await inView('hide');
    document.querySelector('[data-game=hide]').click();
    // Friends only walk while the window is drawn. Behind other windows (or with the screen off)
    // the webview stops animating, so the walk to the hiding spots cannot be observed.
    if (document.visibilityState === 'hidden') {
      const started = gameLabel();
      playing().click();
      await L('hide=window-hidden/' + started + '/' + gameLabel());
    } else {
      // Covered while they walk, they stop: the window is brought back once and the walk watched again.
      let hiding = 0;
      for (let tries = 0; tries < 2 && hiding < 2; tries++) {
        await inView('hide');
        await until(() => document.querySelectorAll('.yard-pet.hiding').length >= 2, 8000);
        hiding = document.querySelectorAll('.yard-pet.hiding').length;
      }
      if (hiding < 2) {
        playing()?.click();
        await L('hide=err:' + hiding + ' hid' + (document.hidden ? ', window covered' : ''));
      } else {
        // The game names a friend: someone else is a miss and stays hidden, the named one is found.
        const asked = () =>
            $('banner-label').textContent === E2E.ko['hide.find_label'] ? $('banner-title').textContent : null,
          byName = n => {
            const l = [...document.querySelectorAll('.pet-label.hiding')].find(
              l => l.querySelector('.tag-name').textContent === n,
            );
            return l && document.querySelector('.yard-pet[data-id="' + l.dataset.id + '"]');
          };
        const first = asked(),
          other = [...document.querySelectorAll('.yard-pet.hiding')].find(b => b !== byName(first));
        press(other);
        await wait(200);
        const miss =
          document.querySelectorAll('.yard-pet.hiding').length === 2 &&
          !$('game-banner').hidden &&
          other.classList.contains('missed') &&
          $('friend-speech').textContent.includes(E2E.ko['hide.miss']) &&
          asked() === first;
        press(byName(first));
        await wait(300);
        const second = asked();
        press(byName(second));
        await wait(2200);
        const cleared = $('game-banner').hidden;
        await L(
          'hide=' +
            hiding +
            '/' +
            document.querySelectorAll('.yard-pet.hiding').length +
            '/' +
            gameLabel() +
            '/' +
            (miss && cleared && second !== first ? 'by-name' : 'err:' + miss + ':' + first + ':' + second),
        );
      }
    }
    document.querySelector('[data-game=tag]').click();
    await wait(400);
    const tagger = document.querySelectorAll('.yard-pet.tagger').length;
    const gameState = await import('./core/state.js'),
      gamePlay = await import('./yard/play.js');
    // Pressing whoever is it holds it still; pressing a runner only shakes it. Who is it is read,
    // pressed and checked with no wait in between: on a slow runner the friends were already running
    // and it could pass to someone during a wait, so the press landed on the wrong one.
    const previousIt = gameState.game.it,
      catcher = gameState.views.get(previousIt),
      caught = [...gameState.views.values()].find(v => v.pet.id !== previousIt);
    press(caught.button);
    const runnerShook = caught.button.classList.contains('missed') && !caught.frozen;
    press(catcher.button);
    const tagHeld = catcher.frozen && catcher.frozenUntil > performance.now();
    await L('tagHold=' + (runnerShook && tagHeld ? 'it-held-runner-shook' : 'err:' + runnerShook + ':' + tagHeld));
    caught.px = catcher.px;
    caught.py = catcher.py;
    gamePlay.judge(Math.max(performance.now(), gameState.game.safeUntil, catcher.frozenUntil) + 1);
    const transferred =
      gameState.game.it === caught.pet.id && caught.frozen && caught.button.classList.contains('tagger');
    gamePlay.playGame(gameState.game.until + 1, 40);
    const tagFinished =
      !gameState.game &&
      [...gameState.views.values()].every(v => !v.frozen && !v.frozenUntil) &&
      !document.querySelector('.yard-pet.tagger');
    document.querySelector('[data-game=parade]').click();
    await wait(400);
    const parading = gameLabel();
    playing().click();
    await L('games=' + tagger + '/' + parading + '/' + gameLabel());
    document.querySelector('[data-game=parade]').click();
    for (const v of gameState.views.values()) {
      v.target = null;
      v.trip = null;
    }
    gamePlay.playGame(performance.now(), 26001);
    await L(
      'gameCompletion=' +
        (transferred && tagFinished && !gameState.game && !$('yard').classList.contains('playing')
          ? 'tag-transfer-and-both-end'
          : 'err:' + JSON.stringify([transferred, tagFinished, !!gameState.game])),
    );
    const home = (await playPets.bootstrap()).data.pets.map(p => p.x + ',' + p.y).join('|');
    await L('gamesKeepHome=' + (home === homeBefore));
    await inView('fishing');
    // A walk to the lake ends when a game takes the friend, and the lake can be fished again after.
    const { onLake } = await import('./yard/catch.js'),
      st = await import('./core/state.js'),
      lakeBox = $('yard').getBoundingClientRect(),
      lx = lakeBox.width * 0.52;
    let ly = 0;
    for (let y = 0; y < lakeBox.height && !ly; y += 2) if (onLake(lx, y)) ly = y + 6;
    const clickLake = () =>
      $('yard').dispatchEvent(
        new MouseEvent('click', { bubbles: true, clientX: lakeBox.left + lx, clientY: lakeBox.top + ly }),
      );
    // A trip to the lake: one that can be called off, by a friend not on its way home from a game.
    const toLake = () => [...st.views.values()].filter(v => v.trip?.cancel && !v.away).length;
    // Covered while it walks, a friend stops short of the lake: the window is brought back once.
    const fishFor = async () => {
      const go = () =>
        until(() => {
          if (!toLake()) clickLake();
          return toLake();
        }, 8000);
      return (await go()) || (await inView('fishing'), await go());
    };
    const first = await fishFor();
    document.querySelector('[data-game=tag]').click();
    await wait(200);
    const during = toLake();
    playing().click();
    // Friends walk home at their own pace, longer in a wide window (motion.js WALK).
    await until(() => [...st.views.values()].every(v => !v.away), 15000);
    const again = await fishFor();
    await L('lakeAgain=' + first + '/' + during + '/' + again);
    const catchModule = await import('./yard/catch.js');
    const cast = await until(() => document.querySelector('.bobber'), 10000);
    const countFish = async () =>
      Object.values((await playPets.bootstrap()).data.album.fish || {}).reduce((sum, item) => sum + item.count, 0);
    const fishBefore = await countFish();
    if (cast) cast.click();
    const early = cast && !cast.classList.contains('bite') && document.querySelector('.bobber') === cast;
    const bite = await until(() => document.querySelector('.bobber.bite'), 12000);
    if (bite) bite.click();
    // Backend persistence and the page's catch card complete through separate bridge replies.
    const cardShown = await until(() => !$('catch-card').hidden);
    const fishSaved = await until(async () => (await countFish()) === fishBefore + 1);
    const fishingResult = {
      cast: !!cast,
      early: !!early,
      bite: !!bite,
      saved: !!fishSaved,
      floatGone: !document.querySelector('.bobber'),
      lineGone: !document.querySelector('.fishing-line'),
      card: !!cardShown,
    };
    await L(
      'fishingFlow=' +
        (Object.values(fishingResult).every(Boolean)
          ? 'cast-bite-reward-clean'
          : 'err:' + JSON.stringify(fishingResult)),
    );
    catchModule.endFishing();
    // Switching rooms cancels an outdoor trip and leaves no invisible fishing target indoors.
    await until(() => [...st.views.values()].every(v => !v.away), 8000);
    await fishFor();
    const worldSelect = $('world');
    worldSelect.value = 'workshop';
    worldSelect.dispatchEvent(new Event('change'));
    await until(
      () => $('yard').classList.contains('world-workshop') && $('yard').dataset.environment === 'illustrated',
    );
    const indoor = (await import('./yard/world.js')).scene;
    $('weather').value = 'rain';
    $('weather').dispatchEvent(new Event('change'));
    await wait(150);
    const { environmentLook, environmentFrame, weatherPanes } = await import('./yard/environment.js'),
      { worldFor } = await import('./yard/worlds.js');
    const roomLooks = [];
    for (const period of ['morning', 'day', 'evening', 'night']) {
      $('period').value = period;
      $('period').dispatchEvent(new Event('change'));
      roomLooks.push(environmentLook(indoor));
    }
    const roomClean =
      indoor.world === 'workshop' &&
      indoor.weather === 'rain' &&
      indoor.event === null &&
      !onLake(lx, ly) &&
      !toLake() &&
      !document.querySelector('.bobber') &&
      !document.querySelector('.fishing-line') &&
      !$('weather').disabled &&
      weatherPanes(
        lakeBox.width,
        lakeBox.height,
        environmentFrame(lakeBox.width, lakeBox.height, indoor),
        worldFor(indoor.world).windowPanes,
      ).length > 0;
    await L(
      'roomLight=' +
        (roomLooks.every(look => look.art === 'workshop') &&
        new Set(roomLooks.map(look => look.filter + '|' + look.tint)).size > 1
          ? 'workshop-follows-the-day'
          : 'err:' + JSON.stringify(roomLooks)),
    );
    document.querySelector('[data-game=tag]').click();
    await wait(200);
    const indoorGame = st.game?.kind === 'tag';
    worldSelect.value = 'woodland';
    worldSelect.dispatchEvent(new Event('change'));
    $('weather').value = 'clear';
    $('weather').dispatchEvent(new Event('change'));
    $('period').value = 'day';
    $('period').dispatchEvent(new Event('change'));
    await until(() => $('yard').classList.contains('world-woodland'));
    await L(
      'worldSwitch=' +
        (roomClean && indoorGame && !st.game && !$('weather').disabled && onLake(lx, ly)
          ? 'indoor-clean-and-games-outdoor-restored'
          : 'err'),
    );
    // The exported format enters through the same file input as a downloaded studio package.
    // Packs carry PNG; the app's own scenes ship as WebP, so the fixture is redrawn as PNG.
    const scene = new Image();
    scene.src = './art/environments/green.webp';
    await scene.decode();
    const sceneCanvas = Object.assign(document.createElement('canvas'), {
      width: scene.naturalWidth,
      height: scene.naturalHeight,
    });
    sceneCanvas.getContext('2d').drawImage(scene, 0, 0);
    const pngUrl = sceneCanvas.toDataURL('image/png');
    // The hill garden's own picture with its own pond, so the point on its water (lx, ly) is on this one's too.
    const hill = worldFor('woodland').geometry;
    const portable = {
      format: 'playpets-background',
      version: 1,
      name: 'Native studio fixture',
      images: { base: pngUrl, spring: pngUrl, summer: pngUrl, autumn: pngUrl, winter: pngUrl },
      floor: hill.fieldTop,
      water: hill.lake,
      fishingSpot: { x: 0.52, y: hill.fieldTop + 0.005 },
      sky: true,
      weather: true,
      ambient: false,
      windows: [],
    };
    const transfer = new DataTransfer();
    transfer.items.add(new File([JSON.stringify(portable)], 'studio.json', { type: 'application/json' }));
    $('background-file').files = transfer.files;
    $('background-file').dispatchEvent(new Event('change', { bubbles: true }));
    const imported = await until(() => worldSelect.value.startsWith('custom-') && worldSelect.value, 10000);
    const portableWorld = worldFor(imported);
    const stored = (await playPets.listBackgrounds()).data.find(b => b.id === imported)?.pack?.name;
    // A background an older version kept in the webview moves into the data folder at the next
    // start and leaves the webview once it is there; a time of day left in the webview is newer than
    // the app's (an older version or a failed save wrote it), so it moves over too.
    const oldId = 'custom-' + crypto.randomUUID(),
      backgroundStore = await import('./yard/background-store.js'),
      { worlds: allWorlds } = await import('./yard/worlds.js'),
      worldCount = allWorlds.length;
    await new Promise((resolve, reject) => {
      const request = indexedDB.open('playpets-backgrounds', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('packs', { keyPath: 'id' });
      request.onerror = reject;
      request.onsuccess = () => {
        const db = request.result,
          tx = db.transaction('packs', 'readwrite');
        tx.objectStore('packs').put({ id: oldId, pack: { ...portable, name: 'Before 1.4.0' } });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = reject;
      };
    });
    const priorPeriod = (await playPets.bootstrap()).data.scene?.period;
    localStorage.setItem('period', 'night');
    await backgroundStore.restoreBackgrounds();
    await (await import('./yard/sky.js')).moveOldScene();
    const movedPack = (await playPets.listBackgrounds()).data.find(b => b.id === oldId)?.pack?.name,
      // Emptied, the old storage itself is deleted: opening it again finds nothing to open.
      leftInWebview = await new Promise(resolve => {
        const request = indexedDB.open('playpets-backgrounds', 1);
        request.onupgradeneeded = () => {
          request.transaction.abort();
          resolve('gone');
        };
        request.onerror = () => resolve('gone');
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction('packs'),
            rows = tx.objectStore('packs').getAll();
          rows.onsuccess = () => resolve(rows.result.length);
          tx.oncomplete = () => db.close();
        };
      });
    const shownOnce = allWorlds.filter(w => w.id === oldId).length === 1;
    allWorlds.splice(worldCount);
    await playPets.removeBackground(oldId);
    const movedPeriod = (await playPets.bootstrap()).data.scene?.period;
    if (priorPeriod) await playPets.setScene('period', priorPeriod);
    await L(
      'backgroundUpgrade=' +
        (movedPack === 'Before 1.4.0' &&
        leftInWebview === 'gone' &&
        shownOnce &&
        localStorage.getItem('period') === null &&
        movedPeriod === 'night'
          ? 'moved-to-data-folder'
          : 'err:' +
            JSON.stringify({
              movedPack,
              leftInWebview,
              shownOnce,
              period: localStorage.getItem('period'),
              movedPeriod,
            })),
    );
    await until(
      () =>
        $('yard').dataset.environment === 'illustrated' && document.querySelectorAll('.paint-land canvas').length === 1,
    );
    await L(
      'backgroundImport=' +
        (imported &&
        stored === portable.name &&
        portableWorld.capabilities.fishing &&
        portableWorld.capabilities.seasonalEffects &&
        onLake(lx, ly) &&
        document.querySelector('[data-world="' + imported + '"][aria-pressed="true"]')
          ? 'file-gallery-storage-and-fishing'
          : 'err'),
    );
    // Resizing changes layout, never the pin or the active activity.
    const nativeWindow = async rect =>
      (await window.__TAURI__.core.invoke('call', { name: 'e2eWindow', args: rect ? ['main', rect] : ['main'] })).data;
    const fits = () =>
      document.body.scrollHeight <= document.body.clientHeight &&
      document.body.scrollWidth <= document.body.clientWidth;
    const fitsFull = fits(),
      fullAt = await nativeWindow(),
      wide = innerWidth;
    await nativeWindow({ ...fullAt, width: 460, height: 320 });
    await until(() => document.body.classList.contains('compact') && innerWidth === 460);
    await wait(200);
    const compactAt = await nativeWindow(),
      fitsSmall = fits();
    const sameBounds = (a, b) => ['x', 'y', 'width', 'height'].every(k => Math.abs(a[k] - b[k]) <= 1);
    contextAt();
    await wait(30);
    const smallContext =
      !$('yard-context-menu').hidden &&
      contextFits() &&
      ['scene', 'pin'].every(action => {
        const r = document.querySelector('[data-context-action="' + action + '"]').getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
      });
    const pinTrack = document.querySelector('[data-context-action=pin]');
    const pinOffVisual = pinTrack.getAttribute('aria-checked');
    await $('always-on-top').onclick();
    const pinOnVisual = pinTrack.getAttribute('aria-checked');
    const pinOn = await until(async () => {
      const w = await nativeWindow();
      return w.alwaysOnTop && $('always-on-top').getAttribute('aria-pressed') === 'true' && w;
    });
    const trayPin = (await trayAt()).items.includes('alwaysOnTop:on');
    await $('always-on-top').onclick();
    const pinOff = await until(async () => {
      const w = await nativeWindow();
      return !w.alwaysOnTop && $('always-on-top').getAttribute('aria-pressed') === 'false' && w;
    });
    $('yard-context-menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const smallContextEsc = $('yard-context-menu').hidden && document.activeElement === $('yard');
    await L('contextSmall=' + (smallContext && smallContextEsc ? 'clamped-and-escaped' : 'err'));
    await L(
      'windowPin=' +
        (pinOn &&
        pinOff &&
        trayPin &&
        pinOnVisual !== pinOffVisual &&
        sameBounds(compactAt, pinOn) &&
        sameBounds(compactAt, pinOff)
          ? 'independent-and-synced'
          : 'err:' +
            JSON.stringify({ compactAt, pinOn, pinOff, trayPin, ui: $('always-on-top').getAttribute('aria-pressed') })),
    );
    const small =
      document.body.classList.contains('compact') &&
      compactAt.resizable &&
      getComputedStyle($('window-drag')).display !== 'none' &&
      document.querySelectorAll('[data-resize]').length === 8 &&
      !document.querySelector('#mini,#unmini');
    panelTasks.openPanel('settings');
    await wait(100);
    const settingsSmall =
      !$('settings-home').hidden &&
      $('settings-content').hidden &&
      $('settings-home').getBoundingClientRect().height > 40 &&
      $('side-panel').getBoundingClientRect().bottom <= innerHeight;
    $('close-panel').click();
    await L('settingsSmall=' + (settingsSmall ? 'body-and-navigation' : 'err'));
    await nativeWindow(fullAt);
    await until(() => !document.body.classList.contains('compact') && innerWidth === wide);
    await L('pageFits=' + fitsFull + '/' + fitsSmall);
    // Every destination remains navigable at the minimum size and retains its state when widened.
    const visibleNode = node => {
      const r = node.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.height > 0 &&
        r.left >= 0 &&
        r.right <= innerWidth + 1 &&
        r.top >= 0 &&
        r.bottom <= innerHeight + 1
      );
    };
    // Translate the real controls in place; production language changes reload the window.
    const localeUi = await import('./core/i18n.js');
    const noWrap = node => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const lines = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
      const box = node.getBoundingClientRect(),
        style = getComputedStyle(node);
      // A line's box is the font's own height, which Segoe UI and Malgun Gothic make taller than a
      // tight line-height (1.2): one line is up to one and a half times the font size, two are more.
      return (
        lines.length === 1 &&
        lines[0].height <= Math.max(parseFloat(style.lineHeight) || 0, parseFloat(style.fontSize) * 1.5) + 1 &&
        node.scrollWidth <= Math.max(node.clientWidth, box.width) + 1 &&
        parseFloat(style.fontSize) >= 12
      );
    };
    const rewardCatalog = await import('./yard/catalog.js'),
      rewardState = (await playPets.bootstrap()).data;
    const rareSeed = rewardState.garden.digs.find(dig => dig.attemptId === 'saved-rare-fixture');
    const rewardOdds = rewardState.limits.digOdds,
      rewardTrace = [];
    let customRewardProof = null;
    const blockedLedger =
      rareSeed?.kind === 'quartz' &&
      rareSeed.petId === 'previous-friend' &&
      rareSeed.world === 'courtyard' &&
      Date.now() < rareSeed.at + 86400000;
    // The odds the backend sends are the ones the page keeps for before it has (core/limits.js).
    const pageOdds = (await import('./core/limits.js')).LIMITS.digOdds;
    const actualOdds =
      Object.keys(pageOdds).length === Object.keys(rewardOdds).length &&
      Object.entries(pageOdds).every(([kind, odds]) => rewardOdds[kind] === odds);
    const inspectRewardAlbum = (book, checkLayout = false, selectBook = true) => {
      if (selectBook) {
        document.querySelector('.album-tabs [data-book="' + book + '"]').click();
      }
      const context = { season: rewardScene.season, weather: rewardScene.weather, place: rewardScene.world };
      const kinds = book === 'tree' ? rewardCatalog.TREES : rewardCatalog.TREASURES,
        cards = [...$('album-grid').querySelectorAll('.album-card')];
      let correct = cards.length === kinds.length;
      for (const [i, kind] of kinds.entries()) {
        const hint = localeUi.t('album.favored', {
          conditions: localeUi.joinList([
            ...(kind.affinity?.seasons || []).map(value => localeUi.t('catch.season_' + value)),
            ...(kind.affinity?.weather || []).map(value => localeUi.t('weather.' + value)),
            ...(kind.affinity?.places || []).map(value => localeUi.t('world.' + value)),
          ]),
        });
        // The card's pictures say their sentence as their label (album-clues.js), as a screen reader hears it.
        const heard = cards[i]?.querySelector('.album-hint')?.getAttribute('aria-label') || cards[i]?.textContent || '';
        correct &&= !cards[i]?.querySelector('.album-chance') && heard.includes(hint);
      }
      const status = $('album-dig-status'),
        expiry = new Date((rareSeed?.at ?? 0) + 86400000).toLocaleString(localeUi.language(), {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      const rawPlace = localeUi.t('world.' + context.place),
        customPlace = rawPlace === 'world.' + context.place,
        placeName = customPlace ? localeUi.t('album.custom_place') : rawPlace;
      const contextText = localeUi.t('album.dig_context', {
        conditions: localeUi.joinList([
          localeUi.t('catch.season_' + context.season),
          localeUi.t('weather.' + context.weather),
          placeName,
        ]),
      });
      const oldContextText = localeUi.t('album.dig_context', {
        conditions: localeUi.joinList([
          localeUi.t('catch.season_' + context.season),
          localeUi.t('weather.' + context.weather),
          rawPlace,
        ]),
      });
      correct &&=
        !status.hidden &&
        status.textContent.includes(contextText) &&
        status.textContent.includes(localeUi.t('album.rare_wait', { time: expiry }));
      if (checkLayout) {
        const grid = $('album-grid').getBoundingClientRect();
        const layout = {
          statusVisible: visibleNode(status),
          closeVisible: visibleNode($('close-album')),
          gridHeight: grid.height,
          gridBottom: grid.bottom,
          viewport: innerHeight,
          statusFits: status.scrollWidth <= status.clientWidth + 1,
          cardsFit: cards.every(card => card.scrollWidth <= card.clientWidth + 1),
        };
        if (!correct)
          rewardTrace.push([
            'copy-diagnostic',
            localeUi.language(),
            innerWidth,
            book,
            {
              context,
              actualStatus: status.textContent,
              expectedContext: contextText,
              expectedWait: localeUi.t('album.rare_wait', { time: expiry }),
              layout,
            },
          ]);
        if (customPlace && (!customRewardProof || localeUi.language() === 'en'))
          customRewardProof = {
            actualStatus: status.textContent,
            oldExpected: oldContextText,
            correctExpected: contextText,
            layout,
            correct: status.textContent.includes(contextText) && !status.textContent.includes(oldContextText),
          };
        correct &&=
          layout.statusVisible &&
          layout.closeVisible &&
          grid.height >= 40 &&
          grid.bottom <= innerHeight + 1 &&
          layout.statusFits &&
          layout.cardsFit;
      }
      return correct;
    };
    const inspectConditionsOnly = book => {
      document.querySelector('.album-tabs [data-book="' + book + '"]').click();
      return (
        !$('album-odds-button') &&
        !document.querySelector('.album-chance') &&
        visibleNode($('album-total')) &&
        noWrap($('album-total'))
      );
    };
    const inspectIndoorRewards = book => {
      document.querySelector('.album-tabs [data-book="' + book + '"]').click();
      return (
        !document.querySelector('.album-chance') &&
        $('album-grid').children.length === (book === 'tree' ? rewardCatalog.TREES : rewardCatalog.TREASURES).length &&
        $('album-dig-status').textContent === localeUi.t('discovery.indoors') &&
        !$('album-dig-status').hidden
      );
    };
    const rewardScene = (await import('./yard/world.js')).scene,
      rewardChoices = { world: $('world').value, season: $('scene-season').value, weather: $('weather').value };
    $('world').value = 'woodland';
    $('world').dispatchEvent(new Event('change'));
    chooseSeason('spring');
    $('weather').value = 'clear';
    $('weather').dispatchEvent(new Event('change'));
    $('album-button').click();
    const rewardLiveBefore = inspectRewardAlbum('treasure'),
      rewardStatusBefore = $('album-dig-status').textContent;
    $('weather').value = 'rain';
    $('weather').dispatchEvent(new Event('change'));
    const rewardLiveUpdated = await until(
      () => inspectRewardAlbum('treasure', false, false) && $('album-dig-status').textContent !== rewardStatusBefore,
    );
    $('close-album').click();
    await L('digRewardLive=' + (rewardLiveBefore && rewardLiveUpdated ? 'weather-updates-open-album' : 'err'));
    let rewardContexts = blockedLedger && actualOdds;
    for (const place of ['woodland', 'courtyard', 'lakeside']) {
      $('world').value = place;
      $('world').dispatchEvent(new Event('change'));
      for (const season of ['spring', 'summer', 'autumn', 'winter']) {
        chooseSeason(season);
        for (const weather of ['clear', 'rain', 'snow']) {
          $('weather').value = weather;
          $('weather').dispatchEvent(new Event('change'));
          $('album-button').click();
          for (const book of ['tree', 'treasure']) {
            const correct = inspectRewardAlbum(book);
            rewardContexts &&= correct;
            rewardTrace.push([place, season, weather, book, correct]);
          }
          $('close-album').click();
        }
      }
    }
    $('world').value = rewardChoices.world;
    $('world').dispatchEvent(new Event('change'));
    chooseSeason(rewardChoices.season);
    $('weather').value = rewardChoices.weather;
    $('weather').dispatchEvent(new Event('change'));
    await L(
      'digRewardContexts=' +
        (rewardContexts && rewardTrace.length === 72
          ? 'all-places-seasons-weather-ledger-blocked'
          : 'err:' + JSON.stringify({ blockedLedger, actualOdds, rewardTrace })),
    );
    const menuCopyTrace = [];
    let menuCopyFits = true,
      rewardLocaleFits = true,
      indoorRewardFits = true,
      conditionsOnlyFits = true,
      giftRuleFits = true;

    for (const shape of [{ ...fullAt, width: 300, height: 210 }, fullAt]) {
      await nativeWindow(shape);
      await until(() => Math.abs(innerWidth - shape.width) <= 1);
      await wait(80);
      for (const lang of ['ko', 'en', 'ja', 'zh-hans']) {
        await localeUi.setLanguageForTests(lang);
        localeUi.apply();
        (await import('./core/controls.js')).openPlay();
        await wait(40);
        // Wide windows keep every name on one line at 12px or more. In small windows nothing spills; a
        // Play name stays on one line too, never broken inside a word (three tiles a row, the
        // shortest at 11px), while a menu's name may take a second line at a space. A font wider
        // than the one here may end a Play name in its ellipsis (compact.css), which is not a break:
        // only the line is checked, by where its text lies and by the name's height.
        const folded = document.body.classList.contains('compact');
        const oneLine = node => {
          const range = document.createRange();
          range.selectNodeContents(node);
          const line =
            Number.parseFloat(getComputedStyle(node).lineHeight) ||
            Number.parseFloat(getComputedStyle(node).fontSize) * 1.4;
          return (
            new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top)))
              .size === 1 && node.getBoundingClientRect().height < line * 1.5
          );
        };
        const fits = (tile, labels, whole = false) => {
          tile.scrollIntoView({ block: 'nearest' });
          return (
            visibleNode(tile) &&
            tile.scrollWidth <= tile.clientWidth + 1 &&
            tile.scrollHeight <= tile.clientHeight + 1 &&
            (folded ? !whole || labels.every(oneLine) : labels.every(noWrap))
          );
        };
        // With seeds or without, the same: a two-digit count is the widest the seed tile shows.
        const seedsBefore = $('seed-count').textContent;
        $('seed-count').textContent = '12';
        // The snowman's row (a winter yard) and Flower viewing (blossom time) show only in their season
        // (syncGameUi): both are shown for this check, so each is fit in every language whatever the date.
        const { syncGameUi } = await import('./yard/play.js'),
          seasonal = [document.querySelector('#games-menu [data-game=snowman]'), $('viewing-tool')];
        syncGameUi();
        for (const tile of seasonal) tile.hidden = false;
        const tiles = [...$('play-sections').querySelectorAll('.play-action')].filter(tile => !tile.hidden);
        const playChecks = tiles.map(tile => ({
          id: tile.id || tile.dataset.game,
          fits: fits(tile, [...tile.querySelectorAll('span[data-i18n],.game-name')], true),
        }));
        const playOk =
          tiles.length === 13 &&
          seasonal.every(tile => tiles.includes(tile)) &&
          playChecks.every(check => check.fits) &&
          visibleNode($('play-panel'));
        syncGameUi();
        $('seed-count').textContent = seedsBefore;
        if (!playOk) menuCopyTrace.push([lang, innerWidth, 'play', playChecks]);
        $('close-play').click();
        openMenu();
        await wait(40);
        const actions = [...$('yard-controls-panel').querySelectorAll('.menu-destination')];
        const actionChecks = actions.map(button => ({
          id: button.id,
          fits: fits(button, [button.querySelector('.menu-destination-copy strong')]),
        }));
        const actionsOk =
          actions.length === 3 &&
          actionChecks.every(check => check.fits) &&
          !document.querySelector('[data-management-tab]');
        if (!actionsOk) menuCopyTrace.push([lang, innerWidth, 'menu', actionChecks]);
        menuCopyFits &&= playOk && actionsOk;
        menuCopyTrace.push([lang, innerWidth, playOk, actionsOk, menuCopyFits]);
        $('close-controls').click();
        $('scene-button').click();
        await wait(30);
        const atmosphere = $('scene-body'),
          details = [...atmosphere.querySelectorAll('.atmosphere-choice')],
          summaries = details.map(group => group.querySelector('summary'));
        // Atmosphere sits below Places on the same page: bring it into view first, as a person scrolls.
        const compactClimate = document.body.classList.contains('compact');
        // The page may still be settling from opening, on a busy machine for longer than a fixed wait.
        await until(() => {
          summaries.at(-1).scrollIntoView({ block: 'nearest' });
          return !compactClimate || summaries.every(visibleNode);
        }, 1500);
        await wait(20);
        let climateFits = details.length === 3 && (!compactClimate || summaries.every(visibleNode));
        const climateTrace = [
          [
            'initial',
            climateFits,
            summaries.map(node => ({ text: node.textContent, box: node.getBoundingClientRect().toJSON() })),
          ],
        ];
        for (const group of details) {
          const summary = group.querySelector('summary');
          if (compactClimate && !group.open) summary.click();
          await wait(20);
          const segments = group.querySelector('.atmosphere-segments');
          segments.scrollIntoView({ block: 'nearest' });
          await wait(20);
          climateFits &&=
            segments.scrollWidth <= segments.clientWidth + 1 &&
            (!compactClimate || details.filter(item => item.open).length === 1);
          const pageBox = atmosphere.getBoundingClientRect();
          climateTrace.push([
            'opened',
            summary.textContent,
            group.open,
            details.filter(item => item.open).length,
            segments.scrollWidth,
            segments.clientWidth,
            pageBox.toJSON(),
            atmosphere.scrollTop,
          ]);
          for (const label of segments.querySelectorAll('span')) {
            const box = label.getBoundingClientRect();
            const optionFits =
              noWrap(label) && visibleNode(label) && box.top >= pageBox.top - 1 && box.bottom <= pageBox.bottom + 1;
            climateFits &&= optionFits;
            if (!optionFits)
              climateTrace.push(['option', label.textContent, noWrap(label), visibleNode(label), box.toJSON()]);
          }
          if (compactClimate) {
            const radios = [...group.querySelectorAll('input')],
              selectedRadio = radios.find(radio => radio.checked),
              select = $(selectedRadio.name.replace('-choice', '')),
              original = select.value;
            radios.find(radio => !radio.checked).click();
            await wait(20);
            // WebKit can scroll one pixel when it restores focus to the last summary.
            const closedFits = !group.open && visibleNode(summary) && document.activeElement === summary;
            climateFits &&= closedFits;
            if (!closedFits)
              climateTrace.push([
                'closed',
                summary.textContent,
                group.open,
                atmosphere.scrollTop,
                summaries.map(node => ({ text: node.textContent, box: node.getBoundingClientRect().toJSON() })),
              ]);
            select.value = original;
            select.dispatchEvent(new Event('change'));
          }
          await wait(20);
        }
        menuCopyFits &&= climateFits;
        menuCopyTrace.push([lang, innerWidth, 'atmosphere', climateFits, ...(!climateFits ? [climateTrace] : [])]);
        $('scene-close').click();
        // A small window has no room for the album: its button says so, with Reset window size.
        if (document.body.classList.contains('compact')) {
          $('album-button').click();
          const asked = [...$('toast').children].find(line => line.dataset.words === localeUi.t('album.bigger')),
            fit = asked?.querySelector('.toast-action');
          const asksForRoom =
            !$('album-dialog').open &&
            !!asked &&
            visibleNode(asked) &&
            fit?.textContent === localeUi.t('win.fit') &&
            fit.scrollWidth <= fit.clientWidth + 1;
          rewardLocaleFits &&= asksForRoom;
          if (!asksForRoom) rewardTrace.push([lang, innerWidth, 'album-asks-for-room', asked?.textContent || null]);
          asked?.querySelector('.toast-close')?.click();
        } else {
          $('album-button').click();
          for (const book of ['tree', 'treasure']) {
            const correct = inspectRewardAlbum(book, true);
            rewardLocaleFits &&= correct;
            if (!correct) rewardTrace.push([lang, innerWidth, book, 'layout-or-copy-failed']);
            const toggled = inspectConditionsOnly(book);
            conditionsOnlyFits &&= toggled;
          }
          document.querySelector('.album-tabs [data-book="gift"]').click();
          const giftStatus = $('album-dig-status'),
            giftRule =
              giftStatus.textContent === localeUi.t('album.gift_rule') &&
              !giftStatus.hidden &&
              visibleNode(giftStatus) &&
              !$('album-odds-button') &&
              !document.querySelector('.album-chance');
          giftRuleFits &&= giftRule;
          if (!giftRule) rewardTrace.push(['gift-rule', lang, innerWidth, giftStatus.textContent]);
          $('close-album').click();
          const outsideWorld = $('world').value;
          $('world').value = 'workshop';
          $('world').dispatchEvent(new Event('change'));
          $('album-button').click();
          for (const book of ['tree', 'treasure']) {
            const correct = inspectIndoorRewards(book);
            indoorRewardFits &&= correct;
            if (!correct) rewardTrace.push([lang, innerWidth, book, 'indoor-odds-or-status-failed']);
          }
          $('close-album').click();
          $('world').value = outsideWorld;
          $('world').dispatchEvent(new Event('change'));
        }
      }
    }
    await localeUi.setLanguageForTests('ko');
    localeUi.apply();
    await L('menuCopy=' + (menuCopyFits ? 'four-locales-fit-small-and-wide' : 'err:' + JSON.stringify(menuCopyTrace)));
    await L(
      'digRewardLocales=' +
        (rewardLocaleFits ? 'four-locales-small-asks-wide-hints-status' : 'err:' + JSON.stringify(rewardTrace)),
    );
    await L(
      'albumConditionsOnly=' +
        (conditionsOnlyFits ? 'no-numbers-or-toggle-four-locales-wide' : 'err:' + JSON.stringify(rewardTrace)),
    );
    await L(
      'giftAlbumRule=' +
        (giftRuleFits ? 'every-other-day-four-locales-small-wide' : 'err:' + JSON.stringify(rewardTrace)),
    );
    await L('digRewardCustom=' + (customRewardProof?.correct ? 'localized-fallback-without-untranslated-key' : 'err'));
    await L('digRewardCustomDetail=' + JSON.stringify(customRewardProof));
    await L(
      'digRewardIndoors=' +
        (indoorRewardFits ? 'four-locales-small-wide-no-soil-explained' : 'err:' + JSON.stringify(rewardTrace)),
    );
    // A new frame (app.js refit, tests/reframe.test.mjs): once each size settles, no friend stands on the
    // workshop's furniture and every glint is on the lake.
    {
      const reframeWork = await import('./yard/workspace.js'),
        reframeTrace = [],
        worldWas = $('world').value;
      let reframed = true;
      for (const world of ['workshop', 'lakeside']) {
        $('world').value = world;
        $('world').dispatchEvent(new Event('change'));
        await until(() => $('yard').dataset.world === world && $('yard').dataset.environment === 'illustrated');
        for (const shape of [
          { ...fullAt, width: 640, height: 480 },
          { ...fullAt, width: Math.min(fullAt.width, 1400), height: 600 },
          fullAt,
        ]) {
          await nativeWindow(shape);
          await until(() => Math.abs(innerWidth - shape.width) <= 1);
          await wait(450);
          const onFurniture = [...yardState.views.values()]
              .filter(v => !v.drag && !v.away && !v.spot && !v.doing)
              .filter(v => {
                const f = yardField.feetAt(v.pet, v);
                return reframeWork.blocked(f.x, f.y);
              })
              .map(v => v.pet.id),
            lake = world === 'lakeside' ? yardField.lakeNow() : null,
            glints = [...document.querySelectorAll('.living-glint')].map(g => [
              parseFloat(g.style.left),
              parseFloat(g.style.top),
            ]),
            offWater = lake ? glints.filter(([x, y]) => !lake.onWater(x, y)) : [],
            ok = !onFurniture.length && !offWater.length && (world !== 'lakeside' || glints.length > 0);
          reframed &&= ok;
          if (!ok) reframeTrace.push([world, innerWidth, innerHeight, onFurniture, offWater, glints.length]);
        }
      }
      $('world').value = worldWas;
      $('world').dispatchEvent(new Event('change'));
      await L(
        'reframe=' + (reframed ? 'friends-off-furniture-glints-on-water' : 'err:' + JSON.stringify(reframeTrace)),
      );
    }
    await inView('smallPanel');
    let panelFlow = true;
    const flowTrace = [];
    const markFlow = step => flowTrace.push([step, panelFlow]);
    await nativeWindow({ ...fullAt, width: 300, height: 210 });
    await wait(200);
    openMenu();
    await wait(40);
    const destinations = [...document.querySelectorAll('#yard-controls-panel .menu-destination')];
    let primaryFirstView =
      !document.querySelector('[data-management-tab]') &&
      destinations.length === 3 &&
      destinations.every(visibleNode) &&
      !$('controls-more');
    for (const id of ['always-on-top', 'desktop', 'hide-window', 'menu-quit']) {
      $(id).scrollIntoView({ block: 'nearest' });
      await wait(20);
      primaryFirstView &&= visibleNode($(id));
    }
    await L('menuSmall=' + (primaryFirstView ? 'one-page-destinations-and-window' : 'err'));
    $('close-controls').click();
    $('scene-button').click();
    await wait(100);
    panelFlow &&=
      !$('scene-menu').hidden &&
      visibleNode($('scene-close')) &&
      document.activeElement === $('background-gallery').querySelector('[aria-pressed="true"]');
    const weatherDisclosure = document.querySelector('input[name="weather-choice"]').closest('details'),
      weatherSummary = weatherDisclosure.querySelector('summary');
    const climateSummaries = [...$('scene-body').querySelectorAll('summary')];
    climateSummaries.at(-1).scrollIntoView({ block: 'nearest' });
    await wait(40);
    panelFlow &&= climateSummaries.every(visibleNode);
    weatherSummary.click();
    await wait(80);
    weatherSummary.scrollIntoView({ block: 'nearest' });
    panelFlow &&= weatherDisclosure.open && visibleNode(weatherSummary);
    await nativeWindow(fullAt);
    await wait(100);
    weatherDisclosure.scrollIntoView({ block: 'nearest' });
    await wait(40);
    panelFlow &&=
      weatherDisclosure.open && [...weatherDisclosure.querySelectorAll('.atmosphere-segments span')].every(visibleNode);
    $('scene-close').click();
    await wait(40);
    panelFlow &&= $('scene-menu').hidden && $('yard-controls-panel').hidden;
    markFlow('scene');
    $('yard-controls-toggle').click();
    await nativeWindow({ ...fullAt, width: 300, height: 210 });
    await wait(100);
    openMenu();
    $('menu-invite').click();
    await wait(100);
    $('invite-filters').open = false;
    $('panel-invite').scrollTop = 0;
    const firstInvite = $('shelf').querySelector('.asset-card');
    if (firstInvite) {
      firstInvite.scrollIntoView({ block: 'nearest' });
      await wait(40);
      panelFlow &&= visibleNode(firstInvite);
      if (!visibleNode(firstInvite))
        flowTrace.push(['invite-card', firstInvite.getBoundingClientRect().toJSON(), [innerWidth, innerHeight]]);
    }
    $('panel-menu').click();
    await wait(40);
    panelFlow &&= $('side-panel').hidden && !$('yard-controls-panel').hidden;
    markFlow('invite');
    $('menu-settings').click();
    await wait(60);
    panelFlow &&= !$('settings-home').hidden;
    // The app's updates are About's first group; with a version waiting, About opens on its details.
    document.querySelector('.settings-index [data-section="about-title"]').click();
    await wait(60);
    panelFlow &&= !$('update-dialog').hidden && !$('settings-about').hidden && $('settings-home').hidden;
    markFlow('direct-update');
    if (!panelFlow)
      flowTrace.push([
        'direct-update-state',
        {
          detailsHidden: $('update-dialog').hidden,
          sectionHidden: $('settings-about').hidden,
          homeHidden: $('settings-home').hidden,
          title: $('panel-title').textContent,
          note: $('update-note').textContent,
          pillHidden: $('update-pill').hidden,
          back: $('panel-menu').getAttribute('aria-label'),
        },
      ]);
    // Back goes one step up: a section to the list, the list to the menu.
    $('panel-menu').click();
    await wait(40);
    panelFlow &&= !$('side-panel').hidden && !$('settings-home').hidden;
    document.querySelector('.settings-index [data-section="about-title"]').click();
    await wait(60);
    panelFlow &&=
      !$('settings-about').hidden &&
      $('settings-home').hidden &&
      visibleNode($('panel-menu')) &&
      $('settings-content').clientHeight >= 40;
    $('panel-menu').click();
    await wait(40);
    panelFlow &&= !$('settings-home').hidden;
    $('panel-menu').click();
    await wait(40);
    panelFlow &&= $('side-panel').hidden && !$('yard-controls-panel').hidden;
    markFlow('about-back');
    $('menu-settings').click();
    document.querySelector('.settings-index [data-section="about-title"]').click();
    await wait(60);
    await nativeWindow(fullAt);
    await wait(100);
    // Widened, the list of sections joins the open section beside it.
    panelFlow &&=
      !$('settings-about').hidden &&
      !$('settings-home').hidden &&
      !$('settings-content').hidden &&
      document.querySelector('.settings-index [aria-current="page"]')?.dataset.section === 'about-title';
    markFlow('settings-widened');
    $('close-panel').click();
    await playPets.openChat(p1.data.id);
    await nativeWindow({ ...fullAt, width: 300, height: 210 });
    await wait(100);
    $('friend-menu-button').scrollIntoView({ block: 'nearest' });
    $('friend-menu-button').click();
    await wait(80);
    const compactFriendMenu = $('friend-menu').getBoundingClientRect();
    panelFlow &&= compactFriendMenu.height >= 140 && visibleNode($('friend-menu'));
    $('remove-friend').scrollIntoView({ block: 'nearest' });
    await wait(40);
    panelFlow &&= visibleNode($('remove-friend'));
    $('friend-menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    markFlow('friend-menu');
    $('send').scrollIntoView({ block: 'end' });
    await wait(80);
    panelFlow &&= visibleNode($('send')) && visibleNode($('close-panel'));
    await nativeWindow(fullAt);
    await wait(100);
    panelFlow &&= visibleNode($('send')) && !$('panel-pet').hidden;
    $('close-panel').click();
    await L('smallPanelFlow=' + (panelFlow ? 'reachable-and-restored' : 'err:' + JSON.stringify(flowTrace)));

    await nativeWindow({ ...fullAt, width: 300, height: 210 });
    await wait(120);
    document
      .querySelector('.yard-pet')
      .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    document.querySelector('[data-context-action="play-friend"]').click();
    await until(() => !$('play-panel').hidden);
    // In a small window the album asks for room; Reset window size gives the window its usual size and opens it there.
    $('album-button').click();
    await wait(40);
    const roomAsked = [...$('toast').children].find(line => line.dataset.words === localeUi.t('album.bigger'));
    const closedSmall = !$('album-dialog').open && !!roomAsked;
    await roomAsked?.querySelector('.toast-action')?.onclick({ stopPropagation() {} });
    const openedBigger = await until(
      () => !document.body.classList.contains('compact') && $('album-dialog').open,
      4000,
    );
    const albumMetrics = {
      asked: !!roomAsked,
      closedSmall,
      openedBigger: !!openedBigger,
      compact: document.body.classList.contains('compact'),
      open: $('album-dialog').open,
      viewport: [innerWidth, innerHeight],
    };
    await nativeWindow({ ...fullAt, width: 300, height: 210 });
    await until(() => document.body.classList.contains('compact'));
    await wait(80);
    const closedOnShrink = !$('album-dialog').open;
    await nativeWindow(fullAt);
    await wait(100);
    await L(
      'albumSmall=' +
        (closedSmall && openedBigger && closedOnShrink
          ? 'asks-for-room-opens-bigger-closes-small'
          : 'err:' + JSON.stringify({ ...albumMetrics, closedOnShrink })),
    );
    await L('windowResize=' + (small ? 'one-responsive-window' : 'err'));
    // Quitting acts at once (as from the tray and the menu bar), so it is checked by place and name, not pressed.
    openMenu();
    await wait(30);
    $('menu-quit').scrollIntoView({ block: 'nearest' });
    await wait(20);
    const quitBeside =
      visibleNode($('menu-quit')) && $('menu-quit').parentElement === $('hide-window').parentElement && !$('quit-app');
    await L('windowQuit=' + (quitBeside && (await nativeWindow()).resizable ? 'beside-close-window' : 'err'));
    // A window is limited to its screen, and Reset window size brings it back from any size.
    const fitFrom = await nativeWindow();
    const fitLarge = await nativeWindow({ ...fitFrom, width: 4000, height: 2400 });
    await window.__TAURI__.core.invoke('call', { name: 'windowFit', args: [] });
    const fitDone = await until(async () => {
      const w = await nativeWindow();
      return w.width <= 1180.5 && w.height <= 850.5 && w.width >= fitFrom.width && w;
    });
    const fitEnd = await nativeWindow(),
      fitPage = [innerWidth, innerHeight];
    await nativeWindow(fitFrom);
    await until(() => Math.abs(innerWidth - fitFrom.width) < 2);
    await wait(300);
    await L(
      'windowFit=' +
        (fitDone && fitDone.maximum?.width >= fitDone.width && fitDone.maximum?.height >= fitDone.height
          ? 'limited-and-reset'
          : 'err:' + JSON.stringify({ fitFrom, fitLarge, fitEnd, fitPage })),
    );
    $('yard-controls-panel').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    // Fullscreen returns to the same frame and pin; Escape dismisses the current surface first.
    let fullscreenRestored = true;
    const fullscreenMisses = [];
    const fullscreenStep = (step, ok, seen) => {
      fullscreenRestored &&= ok;
      if (!ok) fullscreenMisses.push({ step, seen });
    };
    for (const pinned of [false, true]) {
      if ((await nativeWindow()).alwaysOnTop !== pinned) await $('always-on-top').onclick();
      const normal = await nativeWindow();
      await $('fullscreen').onclick();
      const expanded = await nativeWindow();
      fullscreenStep(
        'expanded',
        expanded.fullscreen &&
          document.body.classList.contains('fullscreen') &&
          $('fullscreen').getAttribute('aria-pressed') === 'true' &&
          getComputedStyle(document.querySelector('[data-resize]')).display === 'none',
        expanded,
      );
      contextAt();
      await wait(30);
      $('yard-controls-panel').dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      fullscreenStep('menu', $('yard-controls-panel').hidden && (await nativeWindow()).fullscreen);
      openSettings('general');
      await wait(100);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      fullscreenStep('panel', $('side-panel').hidden && (await nativeWindow()).fullscreen);
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      await until(async () => !$('fullscreen').disabled && !(await nativeWindow()).fullscreen, 15000);
      const returned = await nativeWindow();
      fullscreenStep(
        'returned',
        sameBounds(normal, returned) &&
          returned.alwaysOnTop === pinned &&
          !document.body.classList.contains('fullscreen'),
        { normal, returned },
      );
    }
    if ((await nativeWindow()).alwaysOnTop) await $('always-on-top').onclick();
    await L(
      'windowFullscreen=' +
        (fullscreenRestored ? 'bounds-pin-and-escape-restored' : 'err:' + JSON.stringify(fullscreenMisses)),
    );
    worldSelect.value = 'woodland';
    worldSelect.dispatchEvent(new Event('change'));
    await (await import('./yard/background-store.js')).removeBackground(imported);
    // A conversation stays inside the current window; a friend nearer the bottom is drawn over one higher up.
    await nativeWindow({ ...fullAt, width: 460, height: 320 });
    await until(() => document.body.classList.contains('compact'));
    await wait(300);
    document
      .querySelector('.yard-pet')
      .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    document.querySelector('[data-context-action="play-friend"]').click();
    await until(() => !$('play-panel').hidden);
    // Play is one page now (Find, Garden, Together), so it may take up to two thirds of a short window.
    const quickRect = $('play-panel').getBoundingClientRect();
    let quickPlayFits =
      !$('play-panel').hidden &&
      quickRect.top >= 0 &&
      quickRect.right <= innerWidth &&
      quickRect.height <= innerHeight * 0.65;
    await nativeWindow(fullAt);
    await until(() => !document.body.classList.contains('compact'));
    await wait(80);
    quickPlayFits &&= !$('play-panel').hidden && visibleNode($('play-panel'));
    await nativeWindow({ ...fullAt, width: 460, height: 320 });
    await until(() => document.body.classList.contains('compact'));
    await wait(80);
    quickPlayFits &&= !$('play-panel').hidden;
    $('close-play').click();
    openMenu();
    $('menu-friends').click();
    await until(() => !$('panel-pet').hidden && getComputedStyle($('side-panel')).display !== 'none');
    await wait(300);
    $('panel-pet').scrollTop = 0;
    const composer = $('message').getBoundingClientRect(),
      sendBox = $('send').getBoundingClientRect();
    // Past the panel's last stop, Tab comes back to its first instead of a friend hidden behind it.
    const panelStops = (await import('./panel/tabs.js')).tabStops($('side-panel'));
    panelStops.at(-1).focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    const tabStays = document.activeElement === panelStops[0],
      tabNow = [
        panelStops[0].id,
        panelStops.at(-1).id,
        panelStops.length,
        document.activeElement.id || document.activeElement.tagName,
      ];
    $('message').focus();
    const chatFromSmall =
      quickPlayFits &&
      tabStays &&
      document.body.classList.contains('compact') &&
      innerWidth < wide &&
      !$('panel-pet').hidden &&
      composer.height > 0 &&
      composer.bottom <= innerHeight &&
      sendBox.right <= innerWidth &&
      sendBox.bottom <= innerHeight;
    // By where the feet are, as the app orders them (the ground's top at each friend's x): friends of
    // different sizes have their tops elsewhere, and a hop or a glide moves the drawing off them.
    const order = [...yardState.views.values()].map(v => {
      const g = yardField.geometry(v.pet, v.x);
      return { y: g.top + v.y * g.h + yardField.petHeight(v.pet), z: Number(v.button.style.zIndex) % 200 };
    });
    const layered = order.length < 2 || order.every(a => order.every(b => (a.y <= b.y - 4 ? a.z <= b.z : true))),
      orderNow = yardNow();
    // The garden's things share the friends' depth (no layer of their own), and the labels are above both.
    const z = id => getComputedStyle($(id)).zIndex,
      labelsOver =
        z('garden-layer') === 'auto' &&
        Number(z('label-layer')) > Number(z('pet-layer')) &&
        $('pet-layer').contains($('garden-layer')) &&
        document.querySelectorAll('.pet-label').length === document.querySelectorAll('.yard-pet').length;
    await L(
      'reach=' +
        (chatFromSmall
          ? 'compact-chat'
          : 'err-small:' +
            JSON.stringify({
              tabStays,
              tabNow,
              quickPlayFits,
              quick: quickRect.toJSON(),
              viewport: [innerWidth, innerHeight],
              compact: document.body.classList.contains('compact'),
              pet: !$('panel-pet').hidden,
              composer: composer.toJSON(),
              send: sendBox.toJSON(),
            })) +
        '/' +
        (layered ? 'layered' : 'err-order:' + JSON.stringify({ ...orderNow, frames: await framesIn(500) })) +
        '/' +
        (labelsOver ? 'labels-over' : 'err-labels'),
    );
    // The name tag says "Talk to …" and opens the conversation; play is on the friend's right-click,
    // and its size last (docs/design/2026-12-19-resize-things.md).
    $('close-panel').click();
    await until(() => $('side-panel').hidden);
    await nativeWindow(fullAt);
    await until(() => !document.body.classList.contains('compact') && innerWidth === wide);
    await wait(200);
    const tag = document.querySelector('.pet-label .pet-tag');
    tag.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    tag.dispatchEvent(new PointerEvent('pointerup', { button: 0, bubbles: true }));
    await until(() => !$('panel-pet').hidden);
    const tagChat = !$('panel-pet').hidden && $('play-panel').hidden;
    $('close-panel').click();
    await until(() => $('side-panel').hidden);
    document
      .querySelector('.yard-pet')
      .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 200 }));
    await wait(40);
    const friendItems = [...$('yard-context-menu').querySelectorAll('[data-context-action]')]
      .filter(item => !item.hidden)
      .map(item => item.dataset.contextAction)
      .join(',');
    $('yard-context-menu').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await L(
      'playTag=' +
        (tagChat && friendItems === 'talk,play-friend,dig-friend,desktop-friend,settings-friend,size'
          ? 'tag-talks-right-click-offers-play'
          : 'err:' + friendItems),
    );
    // Inviting from the shelf and opening the AI dialog go through the page's own buttons.
    const before = (await playPets.bootstrap()).data.pets.length;
    openMenu();
    $('menu-invite').click();
    await until(() => !$('panel-invite').hidden);
    // A loaded machine (a build running beside the test) can take longer than the usual five seconds here.
    document.querySelector('#shelf .asset-card').click();
    await until(async () => {
      const pets = (await playPets.bootstrap()).data.pets;
      return (
        pets.length === before + 1 &&
        document.querySelectorAll('.yard-pet').length === pets.length &&
        $('friend-select').value === pets.at(-1)?.id
      );
    }, 15000);
    const after = (await playPets.bootstrap()).data.pets;
    const invited =
      after.length === before + 1 &&
      document.querySelectorAll('.yard-pet').length === after.length &&
      $('friend-select').value === after.at(-1).id;
    openMenu();
    $('menu-friends').click();
    await until(() => !$('panel-pet').hidden);
    // A friend invited here took the one connection there is, so this one lets it go to ask again.
    await must('noAi', playPets.updatePet(after.at(-1).id, { providerId: '' }));
    const sharingGuest = await must('sharingGuest', playPets.addPet(a));
    await until(() => document.querySelectorAll('.yard-pet').length === after.length + 1);
    $('friend-select').value = after.at(-1).id;
    $('friend-select').dispatchEvent(new Event('change'));
    await wait(150);
    $('configure').click();
    await until(() => $('connection-dialog').open);
    const dialogOpen = $('connection-dialog').open;
    await L('shareConnection=' + (!$('share-all-field').hidden && $('ai-share-all').checked ? 'on-by-default' : 'err'));
    $('cancel-dialog').click();
    await playPets.removePet(sharingGuest.data.id);
    await until(() => document.querySelectorAll('.yard-pet').length === after.length);
    // On a failure, which part: the friend saved, drawn, picked in the Friend tab; the dialog.
    await L(
      'pageButtons=' +
        (invited && dialogOpen
          ? 'invite-and-connect'
          : 'err:' +
            [
              after.length - before,
              document.querySelectorAll('.yard-pet').length - after.length,
              $('friend-select').value === after.at(-1)?.id,
              dialogOpen,
            ].join('/')),
    );
    // A word written to a friend with no AI waits for one: with two connections in use nothing says
    // which, so sending opens the connection dialog, and picking a kind on its cards and connecting
    // sends the word.
    const guestId = after.at(-1).id;
    const others = after.filter(p => p.id !== guestId).slice(0, 2),
      apartAi = [];
    for (const friend of others) {
      const made = await must(
        'apart',
        playPets.saveProvider({
          id: null,
          type: 'ollama',
          model: 'apart-' + friend.id,
          endpoint: E2E.endpoint,
          apiKey: '',
        }),
      );
      apartAi.push(made.data.id);
      await must('apartFriend', playPets.updatePet(friend.id, { providerId: made.data.id }));
    }
    $('message').value = '처음 인사';
    $('message').dispatchEvent(new Event('input'));
    const typable = !$('message').readOnly && !$('send').disabled;
    $('chat-form').requestSubmit();
    await until(() => $('connection-dialog').open);
    document.querySelector('.ai-type[data-type=ollama] input').click();
    await wait(100);
    $('ai-endpoint').value = E2E.endpoint;
    $('ai-endpoint').dispatchEvent(new Event('change'));
    $('ai-model').value = 'flow-model';
    $('ai-share-all').checked = false;
    $('save-provider').click();
    await until(async () => ((await playPets.getChat(guestId)).data || []).length >= 2, 15000);
    const sent = (await playPets.getChat(guestId)).data || [];
    for (const friend of others)
      await must('backFriend', playPets.updatePet(friend.id, { providerId: friend.providerId || '' }));
    for (const id of apartAi) await must('apartGone', playPets.removeProvider(id));
    // Starting at login is one switch in Settings (a test run only pretends to the system).
    const { openPanel } = await import('./panel/tabs.js');
    openPanel('settings', 'general-title');
    await until(() => !$('panel-settings').hidden && !$('settings-general').hidden);
    $('autostart').click();
    await until(async () => (await playPets.bootstrap()).data.autostart === true);
    const startsOn = $('autostart').checked;
    $('autostart').click();
    await until(async () => (await playPets.bootstrap()).data.autostart === false);
    await L('autostart=' + (startsOn && !$('autostart').checked ? 'switches' : 'err'));
    openPanel('pet');
    await L(
      'waitingWord=' +
        (typable && sent[0]?.content === '처음 인사' && sent.length >= 2 && $('message').value === ''
          ? 'sent-after-connect'
          : 'err:' + typable + '/' + JSON.stringify(sent).slice(0, 90)),
    );
    // The connection made here goes again, so the checks below count only their own.
    const madeHere = (await playPets.bootstrap()).data.pets.find(q => q.id === guestId)?.providerId;
    if (madeHere) await playPets.removeProvider(madeHere);
    // Sending a friend away from the friend tab asks first, by name: Cancel keeps everyone, confirming does not.
    const guest = after.at(-1);
    $('remove-friend').click();
    await until(() => $('confirm-dialog').open);
    const confirmAsked =
      $('confirm-dialog').open &&
      $('confirm-title').textContent.includes(E2E.ko['friend.send_away_confirm'].replace(/^\{[^}]*\}\s*/, '')) &&
      document.activeElement === $('confirm-cancel');
    $('confirm-cancel').click();
    await until(() => !$('confirm-dialog').open);
    const kept = !$('confirm-dialog').open && (await playPets.bootstrap()).data.pets.some(p => p.id === guest.id);
    $('remove-friend').click();
    await until(() => $('confirm-dialog').open);
    $('confirm-ok').click();
    await until(
      async () =>
        !(await playPets.bootstrap()).data.pets.some(p => p.id === guest.id) &&
        document.querySelectorAll('.yard-pet').length === before,
    );
    const gone =
      !(await playPets.bootstrap()).data.pets.some(p => p.id === guest.id) &&
      document.querySelectorAll('.yard-pet').length === before;
    await L(
      'sendAway=' +
        (confirmAsked && kept && gone ? 'asks-then-removes' : 'err:' + confirmAsked + '/' + kept + '/' + gone),
    );
    // A coding agent waiting for the person shows in the tray's tooltip (and a mark on the icon).
    await L('ask=waiting');
    await until(async () => (await playPets.bootstrap()).data.statuses[p2.data.id]?.state === 'waiting', 8000);
    const trayWait = await until(async () => {
      const t = await trayAt();
      return t.tooltip.includes('둘째') && t;
    }, 5000);
    await L(
      'trayWaiting=' +
        (trayWait && trayWait.tooltip.includes(E2E.trayWaiting) && trayWait.items[0] === 'attention'
          ? 'tooltip'
          : 'err:' + JSON.stringify(await trayAt())),
    );
    await must('removePet2', playPets.removePet(p2.data.id));
    const snippet = await playPets.copyConnection('claude');
    // On Windows the hook names the app and its arguments apart, so no shell reads it.
    const hook = snippet.ok && JSON.parse(snippet.data).hooks.Stop[0].hooks[0];
    const calls =
      hook && (hook.command.includes(' hook claude ') || hook.args?.slice(0, 2).join(' ') === 'hook claude');
    await L(
      'snippet=' +
        (calls && !snippet.data.includes('node ') ? 'binary' : 'err:' + (snippet.ok ? snippet.data : snippet.error)),
    );
    // An agent can report to a chosen friend: the copied settings then name it.
    await must('assignAgent', playPets.assignAgent('claude', p1.data.id));
    const assigned = await playPets.copyConnection('claude');
    const sel = document.querySelector('select[data-agent=claude]');
    await L(
      'assigned=' +
        (assigned.ok &&
        assigned.data.includes('--pet') &&
        assigned.data.includes(p1.data.id) &&
        sel.value === p1.data.id
          ? 'named'
          : 'err:' + (assigned.ok ? assigned.data.includes('--pet') : assigned.error) + '/' + sel.value),
    );
    await must('unassignAgent', playPets.assignAgent('claude', ''));
    // Connect writes the hook into the agent's own file (in a home folder of the test's own) after
    // asking which file; a file it cannot read offers only Copy settings; Disconnect is not asked.
    panelTasks.openPanel('settings', 'agent-link-title');
    await until(() => !$('settings-agents').hidden && !$('agent-connect-claude').hidden);
    const unreadableRow =
      $('agent-connect-gemini').hidden && !document.querySelector('[data-link-problem=gemini]').hidden;
    $('agent-connect-claude').click();
    const connectAsked = !!(await until(() => $('confirm-dialog').open));
    const connectNamesFile = $('confirm-body').textContent.includes('settings.json');
    $('confirm-ok').click();
    const linkedOn = !!(await until(
      () =>
        !document.querySelector('[data-link-state=claude]').hidden &&
        $('agent-connect-claude').textContent === E2E.ko['settings.disconnect'],
    ));
    const linksOn = (await playPets.agentLinks()).data;
    await L('agentConnected=claude');
    // The test reads the file now, and Disconnect would put it back before a busy machine gets there.
    await until(async () => (await playPets.bootstrap()).data.statuses[p1.data.id]?.message === 'file-read', 8000);
    $('agent-connect-claude').click();
    const unlinked = !!(await until(
      async () =>
        (await playPets.agentLinks()).data.claude === 'off' &&
        document.querySelector('[data-link-state=claude]').hidden,
    ));
    await L(
      'agentConnect=' +
        (unreadableRow &&
        connectAsked &&
        connectNamesFile &&
        linkedOn &&
        linksOn.claude === 'on' &&
        linksOn.gemini === 'unreadable' &&
        unlinked &&
        !$('confirm-dialog').open
          ? 'asks-connects-disconnects'
          : 'err:' + JSON.stringify({ unreadableRow, connectAsked, connectNamesFile, linkedOn, linksOn, unlinked })),
    );
    $('close-panel').click();
    // Hidden to the tray, the page is told so and rests (WebView2 may not say it through
    // document.hidden); shown again, it moves again.
    mayHide = true;
    await $('hide-window').onclick();
    const unseen = !!(await until(() => document.documentElement.hasAttribute('data-unseen')));
    await playPets.openChat(p1.data.id);
    await until(() => !document.documentElement.hasAttribute('data-unseen'));
    mayHide = false;
    await L('unseen=' + unseen + '/' + document.documentElement.hasAttribute('data-unseen'));
    const overlayOpen = async () =>
      (await window.__TAURI__.core.invoke('call', { name: 'e2eWindow', args: ['overlay'] })).ok;
    await must('desktopOn', playPets.toggleDesktop());
    await until(async () => (await playPets.bootstrap()).data.desktopLayout.length > 0, 8000);
    const b2 = await playPets.bootstrap();
    await L('overlayLayout=' + b2.data.desktopLayout.length);
    await must('wanderOn', playPets.toggleDesktopWander());
    const trayDesk = await until(async () => {
      const t = await trayAt();
      return t.items.includes('wander:on') && t;
    }, 5000);
    await L(
      'traySwitches=' +
        (trayDesk &&
        trayDesk.items[0] === 'open' &&
        trayDesk.items.some(i => i.startsWith('grass:')) &&
        trayDesk.items.some(i => i.startsWith('sound:')) &&
        trayDesk.items.includes('desktop:on') &&
        trayDesk.items.includes('alwaysOnTop:off')
          ? 'checked'
          : 'err:' + JSON.stringify(await trayAt())),
    );
    // One at a time: a gift out of the album goes out on its own, and a friend comes in on its own.
    const gardenOut = (await playPets.bootstrap()).data.garden;
    const outKind = gardenOut.received.find(k => ![...gardenOut.decor, ...gardenOut.boxed].some(d => d.kind === k));
    const outGift = outKind && (await playPets.takeOut(outKind, 0.5, 0.8)).data;
    await must('decorOut', playPets.setOnDesktop(outGift?.id, true));
    const withGift = await until(async () => {
      const l = (await playPets.bootstrap()).data.desktopLayout;
      return l.some(i => i.id === outGift.id && i.decor === outKind) && l;
    }, 8000);
    await must('friendIn', playPets.setOnDesktop(p1.data.id, false));
    const withoutFriend = await until(async () => {
      const l = (await playPets.bootstrap()).data.desktopLayout;
      return !l.some(i => i.id === p1.data.id) && l.some(i => i.id === outGift.id) && l;
    }, 8000);
    await L(
      'desktopItems=' +
        (withGift && withoutFriend ? 'one-at-a-time' : 'err:' + JSON.stringify({ outKind, withGift, withoutFriend })),
    );
    // A flower goes out the same way, and comes back in.
    const outPlant = (await playPets.bootstrap()).data.garden.plants[0];
    await must('plantOut', playPets.setOnDesktop(outPlant?.id, true));
    const withPlant = await until(
      async () =>
        (await playPets.bootstrap()).data.desktopLayout.some(i => i.id === outPlant.id && i.decor === outPlant.kind),
      8000,
    );
    await must('plantIn', playPets.setOnDesktop(outPlant?.id, false));
    const plantBack = await until(
      async () => !(await playPets.bootstrap()).data.desktopLayout.some(i => i.id === outPlant.id),
      8000,
    );
    await L(
      'desktopPlant=' +
        (withPlant && plantBack ? 'out-and-in' : 'err:' + JSON.stringify({ outPlant, withPlant, plantBack })),
    );
    // A flower and a tree the album has come out of their cards again, grown and free: the flower
    // onto the desktop too, the tree onto free soil of the place shown.
    const grownBefore = (await playPets.bootstrap()).data.garden,
      isNew = (list, old) => list.find(x => !old.some(o => o.id === x.id));
    $('album-button').click();
    await until(() => document.querySelectorAll('.album-card').length > 0);
    document.querySelector('.album-tabs [data-book=flower]').click();
    (await until(() => document.querySelector('.album-card:not(.unknown) .album-actions')))?.children[1].click();
    const grownFlower = await until(async () => {
      const d = (await playPets.bootstrap()).data,
        p = isNew(d.garden.plants, grownBefore.plants);
      return p?.bloomed && p.kind === 'tulip' && d.desktopLayout.some(i => i.id === p.id) && p;
    }, 8000);
    document.querySelector('.album-tabs [data-book=tree]').click();
    (await until(() => document.querySelector('.album-card:not(.unknown) .album-actions')))?.children[0].click();
    const grownTree = await until(async () => {
      const tr = isNew((await playPets.bootstrap()).data.garden.trees, grownBefore.trees);
      return tr?.stage === 2 && tr.matured && tr.kind === 'cherry' && tr;
    }, 8000);
    const grownToast = document.querySelector('.toast')?.textContent;
    $('close-album').click();
    await L(
      'albumTakeOut=' +
        (grownFlower && grownTree
          ? 'grown-out'
          : 'err:' +
            JSON.stringify({ grownFlower, grownTree, grownToast, world: (await playPets.bootstrap()).data.world })),
    );
    // A tulip in bloom stands on the desktop as its patch, and One bloom makes it a single stem
    // there too: the box the backend lays out follows the choice.
    const deskBox = async () => {
      const i = (await playPets.bootstrap()).data.desktopLayout.find(x => x.id === grownFlower?.id);
      return i && [i.width, i.height];
    };
    const patchBox =
      grownFlower &&
      (await until(async () => {
        const b = await deskBox();
        return b?.[0] === 95 && b[1] === 93 && b;
      }, 8000));
    if (grownFlower) await must('oneBloom', playPets.setSingleBloom(grownFlower.id, true));
    const oneBox =
      grownFlower &&
      (await until(async () => {
        const b = await deskBox();
        return b && b[0] < 95 && b[1] < 93 && b;
      }, 8000));
    if (grownFlower) await must('patchAgain', playPets.setSingleBloom(grownFlower.id, false));
    const backBox =
      grownFlower &&
      (await until(async () => {
        const b = await deskBox();
        return b?.[0] === 95 && b;
      }, 8000));
    await L(
      'desktopPatch=' +
        (patchBox && oneBox && backBox
          ? 'patch-one-patch'
          : 'err:' + JSON.stringify({ patchBox, oneBox, backBox, now: await deskBox() })),
    );
    // The flower's card brings it back: its screen takes it off the desktop and leaves it in the yard,
    // then Put back takes it in.
    $('album-button').click();
    await until(() => document.querySelectorAll('.album-card').length > 0);
    document.querySelector('.album-tabs [data-book=flower]').click();
    (
      await until(() => document.querySelector('.album-card:not(.unknown) .album-to-desktop[aria-pressed=true]'))
    )?.click();
    const offDesk = await until(async () => {
      const d = (await playPets.bootstrap()).data,
        p = d.garden.plants.find(x => x.id === grownFlower?.id);
      return p && !p.onDesktop && !d.desktopLayout.some(i => i.id === p.id) && p;
    }, 8000);
    (
      await until(
        () =>
          document.querySelector('.album-card:not(.unknown) .album-to-desktop[aria-pressed=false]:not(:disabled)')
            ?.previousElementSibling,
      )
    )?.click();
    const putBack = await until(
      async () => !(await playPets.bootstrap()).data.garden.plants.some(x => x.id === grownFlower?.id),
      8000,
    );
    $('close-album').click();
    await L(
      'albumBringIn=' + (offDesk && putBack ? 'off-then-in' : 'err:' + JSON.stringify({ offDesk: !!offDesk, putBack })),
    );
    if (grownFlower && !putBack) {
      await playPets.setOnDesktop(grownFlower.id, false);
      await playPets.pullPlant(grownFlower.id);
    }
    if (grownTree) await playPets.removeTree(grownTree.id);
    // A treasure found before comes out on its own, in the yard and out on the desktop; the yard draws
    // its full painting, with no shadow under it. The first found card is whichever treasure the real
    // digs above turned up first in the book's order, so the one out is read back, not assumed.
    $('album-button').click();
    await until(() => document.querySelectorAll('.album-card').length > 0);
    document.querySelector('.album-tabs [data-book=treasure]').click();
    const foundTreasures = Object.keys((await playPets.bootstrap()).data.album?.treasures || {});
    (await until(() => document.querySelector('.album-card:not(.unknown) .album-actions')))?.children[1].click();
    const shownOut = await until(async () => {
      const d = (await playPets.bootstrap()).data,
        c = d.garden.decor.find(x => x.kind === 'treasure_out');
      return (
        c?.holds?.length === 1 && foundTreasures.includes(c.holds[0]) && d.desktopLayout.some(i => i.id === c.id) && c
      );
    }, 8000);
    $('close-album').click();
    const keepsakeOut = shownOut?.holds?.[0];
    const drawnOut =
        keepsakeOut &&
        (await until(
          () => document.querySelector('.decor[data-kind=treasure_out] .held[data-held="' + keepsakeOut + '"] svg use'),
          5000,
        )),
      shaded = !!document.querySelector('.decor[data-kind=treasure_out] .decor-shade');
    await L(
      'albumFindOut=' +
        (shownOut && drawnOut && !shaded
          ? 'on-its-own'
          : 'err:' +
            JSON.stringify({
              shownOut,
              drawn: !!drawnOut,
              shaded,
              foundTreasures,
              out: (await playPets.bootstrap()).data.garden.decor.filter(x => x.kind === 'treasure_out'),
              kinds: [...document.querySelectorAll('.decor')].map(d => d.dataset.kind),
            })),
    );
    if (shownOut) {
      await playPets.setOnDesktop(shownOut.id, false);
      await playPets.putAway(shownOut.id);
    }
    // Back out again, so the switch below brings everything in rather than sending everyone out.
    await must('friendOut', playPets.setOnDesktop(p1.data.id, true));
    await playPets.putAway(outGift.id);
    // By now the startup look has long finished: a CLI or Ollama on this computer must not show,
    // or sending a word connects to it instead of to the scenario's own provider.
    const seen = (await playPets.bootstrap()).data.detected;
    await L(
      'machine=' + (seen.claude || seen.codex || seen.ollama?.length ? 'seen:' + JSON.stringify(seen) : 'unseen'),
    );
    await must('removeProvider', playPets.removeProvider(save.data.id));
    const b3 = await playPets.bootstrap();
    await L('detached=' + (b3.data.pets[0].providerId === '' && b3.data.providers.length === 0));
    await must('desktopOff', playPets.toggleDesktop());
    // Closing the overlay once aborted the whole app a moment later; stay around long enough to notice.
    await new Promise(r => setTimeout(r, 2500));
    // Everything brought in with the switch closes the windows now; none lingers.
    await L('overlayClosed=' + ((await overlayOpen()) ? 'still-open' : 'alive'));
    // How long Show on desktop takes, in the log of every system CI runs on: from the choice until the
    // overlay has placed the thing and its screen has a window. Cold: nothing out and no window; warm:
    // something already out; again: right after everything came back in, while the window lingers.
    // Polled finer than until(), which looks every 50 ms.
    const soon = async f => {
      const end = performance.now() + 8000;
      while (performance.now() < end) {
        if (await f()) return true;
        await new Promise(r => setTimeout(r, 5));
      }
      return false;
    };
    const placed = id => async () =>
      (await playPets.bootstrap()).data.desktopLayout.some(i => i.id === id) && (await overlayOpen());
    const sendOut = async id => {
      const t0 = performance.now();
      await playPets.setOnDesktop(id, true);
      return (await soon(placed(id))) ? Math.round(performance.now() - t0) : null;
    };
    const sendCold = await sendOut(p1.data.id);
    const sendWarm = await sendOut(outPlant.id);
    await playPets.setOnDesktop(outPlant.id, false);
    await playPets.setOnDesktop(p1.data.id, false);
    await soon(async () => !(await playPets.bootstrap()).data.desktopLayout.length);
    const sendAgain = await sendOut(p1.data.id);
    for (const [name, ms] of [
      ['cold', sendCold],
      ['warm', sendWarm],
      ['again', sendAgain],
    ])
      await L('perf send-out-' + name + ' ' + (ms === null ? 'none' : ms) + ' ms');
    // What a tree, a flower or a find adds once placed: the overlay fetches and decodes its painted
    // sheet the first time it draws it. Timed on this window's engine (the overlay's), from a fresh
    // address so nothing this window drew before is reused.
    const sheetCost = async sheet => {
      const t0 = performance.now(),
        img = new Image();
      img.src = 'art/' + sheet + '?cold=' + t0;
      try {
        await img.decode();
        return Math.round(performance.now() - t0);
      } catch {
        return null;
      }
    };
    for (const [name, sheet] of [
      ['tree', 'trees/cherry-summer.webp'],
      ['flower', 'collection-extension/flowers-5.webp'],
      ['find', 'fish/specimens.webp'],
    ])
      await L('perf sheet-' + name + ' ' + ((await sheetCost(sheet)) ?? 'none') + ' ms');
    await L(
      'sendOut=' +
        ([sendCold, sendWarm, sendAgain].every(ms => ms !== null)
          ? 'measured'
          : 'err:' + JSON.stringify({ sendCold, sendWarm, sendAgain })),
    );
    // Brought in with the switch, the windows close; opening the menu of something not out then readies
    // the window it would show in, empty (overlay.rs warm), so Show on desktop shows it at once.
    await must('desktopOffAgain', playPets.toggleDesktop());
    const shut = await until(async () => !(await overlayOpen()), 8000);
    await must('warmDesktop', playPets.warmDesktop(p1.data.id));
    const warmDesk = !!(await until(overlayOpen, 8000));
    await L('desktopWarm=' + (shut && warmDesk ? 'ready-before-out' : 'err:' + JSON.stringify({ shut, warmDesk })));
    // Official entries have ordinary settings and keep their independent identity.
    const aria = adults.find(x => x.sourceId === 'playpets-daisy'),
      miniAria = boot.data.assets.find(x => x.sourceId === 'playpets-clover');
    const adultA = (await playPets.addPet(aria.id)).data,
      adultB = (await playPets.addPet(miniAria.id)).data;
    await playPets.openChat(adultA.id);
    await until(async () => (await import('./core/state.js')).selected === adultA.id);
    const fullPortrait = await until(() => $('portrait-photo').hidden);
    await playPets.openChat(adultB.id);
    await until(async () => (await import('./core/state.js')).selected === adultB.id);
    const miniPortraitAbsent = !miniAria.portraitUrl && (await until(() => $('portrait-photo').hidden));
    $('edit-pet').click();
    await until(() => $('pet-dialog').open);
    const ordinarySettings = $('pet-appearance').hidden;
    $('pet-name').value = 'My Mini';
    $('pet-form').requestSubmit();
    await until(
      async () =>
        !$('pet-dialog').open &&
        (await playPets.bootstrap()).data.pets.find(x => x.id === adultB.id)?.name === 'My Mini',
    );
    const chosen = (await playPets.bootstrap()).data.pets;
    const independent =
      chosen.find(x => x.id === adultA.id)?.assetId === aria.id &&
      chosen.find(x => x.id === adultB.id)?.assetId === miniAria.id;
    const appearanceCanvas = sprites.canvas();
    await until(() => {
      sprites.drawSprite(appearanceCanvas, aria);
      return painted(appearanceCanvas);
    });
    await L(
      'illustratedChoice=' +
        (independent && ordinarySettings && fullPortrait && miniPortraitAbsent && painted(appearanceCanvas)
          ? 'ordinary-independent'
          : 'err'),
    );
    // Every bundled wardrobe renders the poses in its pet folder through the real yard canvas.
    $('close-panel').click();
    const companionUi = await import('./core/companion-actions.js'),
      companionTrips = await import('./yard/trips.js'),
      companionViews = await import('./yard/views.js');
    await until(() => st.views.has(adultB.id));
    const cloverView = st.views.get(adultB.id),
      companionSeason = $('scene-season').value;
    $('scene-season').value = 'spring';
    $('scene-season').dispatchEvent(new Event('change'));
    await until(() => world.scene.season === 'spring');
    companionTrips.release(cloverView);
    companionViews.pose(cloverView, 'idle', Infinity);
    cloverView.nextWander = Infinity;
    const extraCompanions = [];
    for (const id of ['playpets-pip', 'playpets-miso']) {
      const asset = boot.data.assets.find(a => a.sourceId === id && a.place === 'builtin');
      const pet = (await playPets.addPet(asset.id)).data;
      extraCompanions.push(pet);
      await until(() => st.views.has(pet.id));
    }
    const authoredViews = [adultA, adultB, ...extraCompanions].map(p => st.views.get(p.id));
    // Each friend's poses come from its own pet folder (petActions), asked for once.
    await companionUi.loadCompanionActionsFor(authoredViews.map(v => v.asset));
    const sourceIdentities = new Map(authoredViews.map(v => [v.pet.id, JSON.stringify(v.asset)]));
    const authoredClips = ['dig', 'plant', 'cast', 'wait', 'reel', 'discover'],
      authoredTrace = [];
    let authoredOk = true,
      cancellationOk = true;
    const sceneState = await import('./core/state.js');
    const pixelHash = canvas =>
      canvas
        .getContext('2d')
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.reduce((sum, value, i) => (sum + value * ((i % 29) + 1)) % 2147483647, 0);
    for (const shape of [{ ...fullAt, width: 300, height: 210 }, fullAt]) {
      await nativeWindow(shape);
      await until(() => Math.abs(innerWidth - shape.width) <= 1);
      await wait(80);
      for (const season of ['spring', 'summer', 'autumn', 'winter']) {
        $('scene-season').value = season;
        $('scene-season').dispatchEvent(new Event('change'));
        // The backend's answer to the pick is drawn a moment later; with a wider font (Linux) a
        // friend's tag can reach the dock then and lift it. Its box is read after that drawing.
        await until(() => world.scene.season === season && sceneState.data.scene?.season === season);
        await wait(80);
        for (const v of authoredViews) {
          companionTrips.release(v);
          companionViews.pose(v, 'idle', Infinity);
          v.nextWander = Infinity;
          for (const clipName of authoredClips) {
            const clip = companionUi.prepareCompanionAction(v.asset, clipName),
              fails = [];
            if (!clip || clip.frames.length < 2) fails.push('clip');
            if (clip) {
              const decoded = await until(() => companionUi.companionImage({ clip }), 10000);
              // Read from the ordinary drawing after the wait and checked without another one: a friend
              // still settling after the season change (its size follows its depth) cannot move between.
              sprites.drawSprite(v.canvas, v.asset, 'idle', 0);
              const canonicalBox = v.button.getBoundingClientRect(),
                canonicalHeight = v.canvas.style.height;
              const action = companionUi.beginCompanionAction(v, clipName),
                hashes = [];
              let elapsed = 0;
              for (const frame of clip.frames) {
                const sampled = companionUi.companionAction(v, action.since + elapsed + frame.duration / 2);
                sprites.drawSprite(v.canvas, v.asset, 'idle', 0, null, sampled);
                hashes.push(pixelHash(v.canvas));
                elapsed += frame.duration;
              }
              const after = v.button.getBoundingClientRect(),
                offset = clip.offset || [0, 0];
              const cell = clip.canvas || [192, 208],
                motionFrames = sprites.reduced.matches ? 1 : Math.min(3, clip.frames.length);
              const overscanOk =
                cell[0] >= 192 &&
                cell[0] <= 384 &&
                cell[1] >= 208 &&
                cell[1] <= 416 &&
                clip.frames.every(frame => frame.rect[2] === cell[0] && frame.rect[3] === cell[1]) &&
                (!offset.some(Boolean) || (clip.anchor[0] + offset[0] === 96 && clip.anchor[1] + offset[1] === 199));
              for (const [name, ok] of Object.entries({
                decoded: !!decoded,
                motion: new Set(hashes).size >= motionFrames,
                cell: v.canvas.width === cell[0] && v.canvas.height === cell[1],
                height: v.canvas.style.height === canonicalHeight,
                box: Math.abs(after.width - canonicalBox.width) < 1 && Math.abs(after.height - canonicalBox.height) < 1,
                overscan: overscanOk,
                drawn: v.canvas._pk.includes(':action:'),
              }))
                if (!ok) fails.push(name);
              const motionDescriptor = Object.getOwnPropertyDescriptor(sprites.reduced, 'matches');
              try {
                Object.defineProperty(sprites.reduced, 'matches', { configurable: true, value: true });
                sprites.drawSprite(v.canvas, v.asset, 'idle', 0, null, companionUi.companionAction(v, action.since));
                const stillHash = pixelHash(v.canvas);
                sprites.drawSprite(
                  v.canvas,
                  v.asset,
                  'idle',
                  0,
                  null,
                  companionUi.companionAction(v, action.since + elapsed - 1),
                );
                if (pixelHash(v.canvas) !== stillHash) fails.push('still');
              } finally {
                if (motionDescriptor) Object.defineProperty(sprites.reduced, 'matches', motionDescriptor);
                else delete sprites.reduced.matches;
              }
              companionUi.clearCompanionAction(v);
              cancellationOk &&= companionUi.companionAction(v, performance.now()) === null;
            }
            authoredOk &&= !fails.length;
            authoredTrace.push([innerWidth, season, v.asset.sourceId, clipName, fails.join('+') || true]);
          }
          const identity = JSON.stringify(v.asset) === sourceIdentities.get(v.pet.id);
          authoredOk &&= identity;
          for (const clipName of authoredClips) {
            const importedView = {
              asset: { ...fx, displayName: v.asset.displayName, sourceId: v.asset.sourceId },
              pose: 'idle',
              since: 0,
            };
            authoredOk &&= companionUi.beginCompanionAction(importedView, clipName) === null;
          }
        }
      }
    }
    sprites.setSpriteSeason('spring');
    const cancellation = companionUi.beginCompanionAction(cloverView, 'wait');
    sprites.setSpriteSeason('winter');
    cancellationOk &&= !!cancellation && companionUi.companionAction(cloverView, performance.now()) === null;
    await until(() => {
      sprites.drawSprite(cloverView.canvas, cloverView.asset);
      return (
        cloverView.canvas.width === 192 &&
        cloverView.canvas.height === 208 &&
        !cloverView.canvas._pk.includes(':action:') &&
        pixelHash(cloverView.canvas) > 0
      );
    });
    const ordinaryBounds = cloverView.canvas.style.scale === '' && cloverView.canvas.style.translate === '';
    $('scene-season').value = 'spring';
    $('scene-season').dispatchEvent(new Event('change'));
    await until(() => world.scene.season === 'spring');
    sprites.setSpriteSeason('spring');
    await L(
      'authoredClips=' +
        (authoredOk && authoredTrace.length === 192 && cancellationOk && ordinaryBounds
          ? 'four-friends-four-seasons-six-clips-small-wide-compatible'
          : 'err:' + JSON.stringify({ authoredTrace, cancellationOk, ordinaryBounds })),
    );
    // Digging walks to real clear ground, then holds the tool throughout the saved discovery action.
    const digHistory = (await playPets.bootstrap()).data.garden.digs;
    const cloverGround = discoveryPoints.find(point =>
      digHistory.every(
        previous =>
          previous.world !== discoveryWorld ||
          previous.tileX !== Math.floor(point.x * 8) ||
          previous.tileY !== Math.floor(point.y * 8),
      ),
    );
    if (!cloverGround) throw Error('No fresh Clover discovery ground');
    companionUi.prepareCompanionAction(cloverView.asset, 'dig');
    const digAtlas = companionUi.prepareCompanionAction(cloverView.asset, 'dig');
    await until(() => companionUi.companionImage({ clip: digAtlas }), 10000);
    // The yard's own frame loop draws the clip (motion.js); these checks read what it drew off the
    // canvas and never draw it themselves: the index of the clip's frame on the canvas, or -1.
    const liveFrame = (v, clip) => {
      const prefix = v.asset.id + ':action:' + clip?.url + ':';
      return clip && v.canvas._pk?.startsWith(prefix)
        ? clip.frames.findIndex(frame => frame.rect.join(',') === v.canvas._pk.slice(prefix.length))
        : -1;
    };
    await inView('authoredDig');
    discoveryFlow.sendDiscovery(cloverView, cloverGround, 'dig');
    const walkFirst = !!cloverView.target && companionUi.companionAction(cloverView, performance.now()) === null;
    let cloverArrival = null;
    if (document.visibilityState === 'hidden') {
      const trip = cloverView.trip;
      cloverView.trip = null;
      cloverView.target = null;
      cloverArrival = trip.arrive();
    }
    const digTrace = [],
      digTraceAt = performance.now();
    let lastDigTrace = '';
    const authoredStarted = await until(() => {
      const action = companionUi.companionAction(cloverView, performance.now());
      const effect = document.querySelector('.dig-effect');
      const sample = {
        action: action?.clip.url || null,
        expected: digAtlas?.url,
        same: action?.clip === digAtlas,
        effect: effect?.className || null,
        target: !!cloverView.target,
        trip: !!cloverView.trip,
        doing: !!cloverView.doing,
        pose: cloverView.pose,
        away: cloverView.away,
        asset: cloverView.asset.id,
        place: cloverView.asset.place,
        season: world.scene.season,
      };
      const signature = JSON.stringify(sample);
      if (signature !== lastDigTrace) {
        digTrace.push([Math.round(performance.now() - digTraceAt), sample]);
        lastDigTrace = signature;
      }
      return action?.clip === digAtlas && action;
    }, 20000);
    const effect = document.querySelector('.dig-effect.authored');
    const toolAttached = !!effect && !effect.querySelector('svg') && authoredStarted?.clip.heldTool === true;
    const soilNode = effect?.querySelector('.dig-soil'),
      soilBackground = soilNode && getComputedStyle(soilNode).backgroundImage,
      soilAtlas = new Image();
    if (soilBackground?.startsWith('url(')) soilAtlas.src = soilBackground.slice(4, -1).replaceAll('"', '');
    const soilDecoded = await until(() => soilAtlas.complete && soilAtlas.naturalWidth > 0, 10000);
    const soilLayer =
      !!soilNode &&
      effect.dataset.soil === 'base' &&
      soilBackground.includes('dug-soil.webp') &&
      Number(effect.style.zIndex) < Number(cloverView.button.style.zIndex);
    let soilContact = false;

    const liveFrames = [],
      startAt = authoredStarted?.since || performance.now();
    while (
      companionUi.companionAction(cloverView, performance.now())?.clip === digAtlas &&
      performance.now() - startAt < digAtlas.frames.reduce((sum, frame) => sum + frame.duration, 0)
    ) {
      const index = liveFrame(cloverView, digAtlas);
      if (index >= 0 && liveFrames.at(-1) !== index) liveFrames.push(index);
      soilContact ||=
        !!soilNode && effect.classList.contains('contact') && Number(getComputedStyle(soilNode).opacity) > 0;
      await wait(20);
    }
    // A clip plays once, so the loop shows its frames only forward.
    const liveForward = liveFrames.every((index, i) => !i || index > liveFrames[i - 1]);
    const cloverSaved = await until(
      async () => (await playPets.bootstrap()).data.garden.digs.length === digHistory.length + 1,
      10000,
    );
    if (cloverArrival) await cloverArrival;
    const cloverClean = await until(() => !document.querySelector('.dig-effect'));
    await L(
      'authoredDig=' +
        (walkFirst &&
        authoredStarted &&
        toolAttached &&
        liveFrames.length >= (sprites.reduced.matches ? 1 : 4) &&
        liveForward &&
        cloverSaved &&
        cloverClean
          ? 'walk-live-body-tool-save-clean'
          : 'err:' +
            JSON.stringify({
              walkFirst,
              started: !!authoredStarted,
              toolAttached,
              liveFrames,
              cloverSaved,
              cloverClean,
              digTrace,
            })),
    );
    await L(
      'authoredSoil=' +
        (soilDecoded && soilLayer && soilContact && cloverClean
          ? 'decoded-contact-depth-clean'
          : 'err:' +
            JSON.stringify({ soilDecoded: !!soilDecoded, soilLayer, soilContact, cloverClean, soilBackground })),
    );
    discoveryFlow.cancelDiscoveryWork();
    companionTrips.release(cloverView);
    companionUi.clearCompanionAction(cloverView);
    // A real fishing trip uses the held rod through cast, wait and reel, then saves and clears it.
    await playPets.openChat(adultB.id);
    await until(() => st.selected === adultB.id);
    $('close-panel').click();
    for (const clipName of ['cast', 'wait', 'reel', 'discover']) {
      const clip = companionUi.prepareCompanionAction(cloverView.asset, clipName);
      await until(() => companionUi.companionImage({ clip }), 10000);
    }
    await inView('authoredFishing');
    const authoredFishBefore = await countFish();
    $('fish-tool').click();
    const fishingWalk = !!cloverView.target && companionUi.companionAction(cloverView, performance.now()) === null;
    if (document.visibilityState === 'hidden' && cloverView.trip) {
      const trip = cloverView.trip;
      cloverView.trip = null;
      cloverView.target = null;
      trip.arrive(cloverView);
    }
    const authoredField = await import('./yard/field.js'),
      authoredRod = await import('./yard/fishing-rod.js');
    // The friend and its line as the frame loop left them: both are drawn in one tick, so the line
    // leaves the tip of the frame on the canvas.
    const heldPhase = async name =>
      until(() => {
        const clip = companionUi.prepareCompanionAction(cloverView.asset, name),
          index = liveFrame(cloverView, clip);
        const decoded = index >= 0 && companionUi.companionImage({ clip }),
          rod = document.querySelector('.fishing-rod'),
          line = document.querySelector('.fishing-line path');
        if (!decoded) return false;
        const tip = authoredRod.authoredRodTip(
          { clip, frame: clip.frames[index] },
          authoredField.drawnBox(cloverView),
          sprites.reduced.matches,
        );
        return (
          rod?.hasAttribute('hidden') &&
          getComputedStyle(rod).display === 'none' &&
          tip &&
          line?.getAttribute('d').startsWith('M' + tip.x + ' ' + tip.y + 'Q') &&
          cloverView.canvas._sheet === decoded
        );
      }, 10000);
    const heldCast = await heldPhase('cast'),
      heldWait = await heldPhase('wait');
    const authoredBite = await until(() => document.querySelector('.bobber.bite'), 12000);
    if (authoredBite) authoredBite.click();
    const heldReel = await heldPhase('reel');
    const authoredFishSaved = await until(async () => (await countFish()) === authoredFishBefore + 1, 10000);
    const authoredFishClean = await until(
      () =>
        !document.querySelector('.bobber') &&
        !document.querySelector('.fishing-line') &&
        !document.querySelector('.fishing-rod'),
      10000,
    );
    await L(
      'authoredFishing=' +
        (fishingWalk && heldCast && heldWait && heldReel && authoredFishSaved && authoredFishClean
          ? 'walk-held-cast-wait-reel-save-clean'
          : 'err:' +
            JSON.stringify({
              fishingWalk,
              heldCast: !!heldCast,
              heldWait: !!heldWait,
              heldReel: !!heldReel,
              authoredFishSaved,
              authoredFishClean,
            })),
    );
    catchModule.endFishing();
    companionTrips.release(cloverView);
    companionUi.clearCompanionAction(cloverView);

    $('scene-season').value = companionSeason;
    $('scene-season').dispatchEvent(new Event('change'));
    await nativeWindow(fullAt);
    for (const pet of [adultA, adultB, ...extraCompanions]) await playPets.removePet(pet.id);
    await playPets.openChat(p1.data.id);

    await L('calls=' + (failedCalls.length ? 'err:' + failedCalls.join(',') : 'ok'));
    await L('pageErrors=' + (pageError || 'none'));
    await L('lateWaits=' + JSON.stringify(lateWaits));
    if (covered.length) await L('covered=' + covered.join(','));
    await L('DONE');
  } catch (e) {
    await L('lateWaits=' + JSON.stringify(lateWaits));
    await L('FATAL:' + String(e).slice(0, 140));
  }
})();
