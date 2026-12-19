// What each line the e2e scenario (scenario.js) reports must be, as [pattern, what it shows]: the
// runner (tests/e2e.mjs) passes a check when one line matches. A line the scenario writes only for the
// reader or for the runner is listed in NOTES instead; tests/e2e-checks.test.mjs keeps the two files in
// step, so no check goes unread and no expectation waits for a line that never comes.
import { strings as KO } from '../../src/core/strings/ko.js';

// The run uses Korean (PLAYPETS_LANG ko): a game's Stop button reads from that table.
const stopGame = game => KO['game.stop'].replace('{name}', KO[game]);
const literal = text => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

export const EXPECTED = [
  [
    /^collectionExtension=aquatic-ground-bugs-gifts-saved-atlases-decoded$/,
    'new aquatic creatures, ground bugs and cute gifts pass native persistence and all extension atlases decode',
  ],
  [/^assets=[1-9]/, 'catalog scan'],
  [
    /^giftCapacity=full-boxed-set-out-record-kept$/,
    'a full 12-gift yard explains capacity, keeps the next gift in the box, frees space without losing its album record and sets the boxed gift out',
  ],
  [
    /^albumConditionsOnly=no-numbers-or-toggle-four-locales-wide$/,
    'discovery books show conditions without exact percentages or their control in all locales and sizes',
  ],
  [
    /^giftAlbumRule=every-other-day-four-locales-small-wide$/,
    'the gift album explains how gifts come without a discovery-odds control in every locale and size',
  ],
  [
    /^digRewardCustom=localized-fallback-without-untranslated-key$/,
    'imported scenes show the localized custom-place label rather than an untranslated world key',
  ],
  [
    /^digRewardIndoors=four-locales-small-wide-no-soil-explained$/,
    'indoor tree and treasure albums explain missing soil without misleading zero percentages in every locale and size',
  ],
  [
    /^digRewardLive=weather-updates-open-album$/,
    'changing weather refreshes open album context without switching tabs',
  ],
  [
    /^digRewardContexts=all-places-seasons-weather-ledger-blocked$/,
    'all36 live place, season and weather combinations show habitat conditions and persisted rare waiting status',
  ],
  [
    /^digRewardLocales=four-locales-small-asks-wide-hints-status$/,
    'tree and treasure habitat conditions and rolling rare status fit both sizes in every language',
  ],
  [
    /^digContext=arrival-snapshot-native-bridge$/,
    'a real dig uses arrival conditions and keeps its issued native payload unchanged when weather changes during the action',
  ],
  [
    /^wardrobes=4\/8\/decoded-and-change$/,
    'all four seasonal wardrobes load and repaint with distinct artwork under native security policy',
  ],
  [/^defaultCompanions=4\/official-cast$/, 'the four official companions are available'],
  [/^illustratedAssets=12\/decoded$/, 'illustrated companion wardrobes decode through the native protocol'],
  [
    /^authoredClips=four-friends-four-seasons-six-clips-small-wide-compatible$/,
    'all 192 companion action cases decode and change frames at two native sizes while preserving identity, click bounds and imported fallback',
  ],
  [
    /^authoredDig=walk-live-body-tool-save-clean$/,
    'Clover walks, animates its body with one held tool and completes a persisted discovery without leftover effects',
  ],
  [
    /^authoredFishing=walk-held-cast-wait-reel-save-clean$/,
    'authored fishing walks, uses one held rod across cast, wait and reel, persists its reward and clears all tackle',
  ],
  [
    /^authoredSoil=decoded-contact-depth-clean$/,
    'the real transparent soil picture appears on contact behind the paws and clears after the saved discovery',
  ],
  [
    /^weatherSeason=independent-radio-and-render$/,
    'snow preserves the selected spring background and clear weather preserves winter through native radios',
  ],
  [/^illustratedChoice=ordinary-independent$/, 'the friend editor preserves its independent baseline identity'],
  [/^addPet=ok/, 'add a pet'],
  [/^intro=A test kitten\. \(animal\)$/, 'a new friend starts with the pet file description as its personality'],
  [/^rename=ok/, 'rename and resize'],
  [/^saveProvider=ok/, 'save a provider'],
  [/^attach=ok/, 'attach a provider to a pet'],
  [/^assigned=named$/, 'assign a friend to an agent'],
  [/^communities=[1-9]/, 'list of communities'],
  [
    /^windowStart=page$/,
    "the window made hidden for its page is shown by the page's windowReady, and the page starts seen",
  ],
  [/^inviteFilters=all-person-restore$/, 'Invite filters survive Settings wiring'],
  [
    /^inviteAppearance=separate-saved-duplicate$/,
    'illustrated companion shelf entries persist independently with numbered duplicates',
  ],
  [/^inviteAtomic=rejected-no-orphans$/, 'invalid or unsupported invitation options add no friend'],
  [/^inviteLegacy=default-illustrated$/, 'legacy invitations keep the illustrated default'],
  [/^inviteDiscovery=collapsed-expandable$/, 'discovery sites start collapsed and can expand'],
  [/^backgroundUpgrade=moved-to-data-folder$/, "an older version's background moves into the data folder"],
  [/^zipImport=copied-once$/, 'a pet ZIP is copied into the data folder once'],
  [/^zipRemove=guarded-removed$/, 'an imported pet leaves the shelf only when no friend uses it'],
  [/^place=codex\/folder-known$/, 'where a pet lives (Codex pet folder)'],
  [/^agentStatus=working$/, 'agent status arrives through the bridge'],
  [/^snippet=binary$/, 'agent setup points at the app binary (no Node)'],
  [
    /^agentConnect=asks-connects-disconnects$/,
    'Connect asks first and writes the hook, an unreadable file offers only Copy settings, Disconnect takes it out',
  ],
  [/^unseen=true\/false$/, 'a hidden window rests and moves again when shown'],
  [/^models=2/, 'live model list'],
  [/^chat=\*\*타우리\*\* 응답!/, 'HTTP chat round trip'],
  [
    /^personaByChat=좋아, 그렇게 할게!\|느긋하고 다정한 고양이$/,
    'personality saved through chat (marker removed from the reply)',
  ],
  [/^history=2/, 'chat history saved'],
  [/^group=타우리\+둘째$/, 'group chat (friends answer in turn)'],
  [/^groupHistory=peer-tagged$/, "a friend's line is recorded with its name"],
  [/^chatter=[2-9]$/, 'yard chatter (friends talk in bubbles)'],
  [/^pageErrors=none$/, 'no page errors (frame loops included)'],
  [/^markdown=styled$/, 'markdown emphasis in replies is styled'],
  [/^waiting=shown-then-gone$/, 'waiting indicator while a reply is on its way'],
  [/^chatPushes=busy-only$/, 'a chat turn sends who is waiting, not the whole state'],
  [/^letterAi=ai-wrote$/, "the friend's AI writes the year-end letter"],
  [/^letterOnce=same-letter$/, 'the year-end letter is written once a year'],
  [/^letterLines=page-lines$/, "a friend without an AI writes from the page's lines and nothing is sent"],
  [/^letterAnswer=kept$/, "the person's answer to the letter is kept"],
  [/^letterClear=year-only$/, "clearing the writer's conversation clears its letter and keeps only the year"],
  [/^chrome=frameless$/, 'the yard has no title-bar controls on any OS'],
  [/^selection=scenery-only$/, 'scenery cannot select text while conversation messages remain selectable'],
  [/^frontCatch=creature$/, 'a creature in front of a friend takes the press and its click; the friend hears neither'],
  [/^contextFull=clamped-escaped-and-reset$/, 'blank-yard context menu fits, closes and restores the normal anchor'],
  [/^contextSmall=clamped-and-escaped$/, 'small-window context menu fits and restores visible focus'],
  [
    /^windowFullscreen=bounds-pin-and-escape-restored$/,
    'fullscreen restores bounds and pin after Escape dismisses menus and panels',
  ],
  [/^startupNotices=floating-details-and-dismissal$/, 'startup notices retain the yard size and respect dismissal'],
  [/^windowPin=independent-and-synced$/, 'native pin, page and tray agree without changing bounds'],
  [/^panel=toggles\/tasks$/, 'panel tabs open and close, and the Settings index marks the first group when it opens'],
  [/^autoPlay=saved-both-ways$/, 'Let them dig is saved and comes back with the state'],
  [/^settingsScroll=fixed-navigation-single-body$/, 'Settings scrolls one body while its menu and title stay fixed'],
  [
    /^relation=chip-opens-cards$/,
    'the relationship shows in the Friends panel and its chip opens the relationship cards',
  ],
  [/^about=8\/addresses\/notes-hidden$/, "the About section links the app's own pages"],
  [
    /^updateUi=general-title,ai-title,agent-link-title,about-title\/ok$/,
    'an update stays at the left of the yard dock before Place, opens Settings update details, and Later puts it away',
  ],
  [/^stage=yard-first$/, 'the yard leads the window (60% of the height or more)'],
  [/^weather=snow-canvas$/, 'weather canvas (snow)'],
  [
    /^seasonChoice=saved-yard-wardrobe-auto$/,
    'season setting updates yard and wardrobe, saves the choice and restores Auto',
  ],
  [
    new RegExp(`^hide=(2/0/none/by-name|window-hidden/${literal(stopGame('game.hide'))}/none)$`),
    'hide and seek (find by name, try again when wrong)',
  ],
  [new RegExp(`^games=1/${literal(stopGame('game.parade'))}/none$`), 'tag and parade start and stop'],
  [/^tagHold=it-held-runner-shook$/, 'in tag, pressing whoever is it holds it still and a runner only shakes'],
  [/^treeMoved=dragged$/, 'a drag moves a planted tree onto ground it may stand on, and it stays moved'],
  [
    /^discovery=arrival-replay-and-tree$/,
    'friend-led digging commits at arrival, replays safely and saves a visible scene-owned tree',
  ],
  [
    /^albumSmall=asks-for-room-opens-bigger-closes-small$/,
    'in a small window the album asks for room, opens once the window is bigger and closes when it is small again',
  ],
  [
    /^reframe=friends-off-furniture-glints-on-water$/,
    'at each window size, once it settles, no friend stands on the workshop furniture and every glint is on the lake',
  ],
  [/^windowResize=one-responsive-window$/, 'one resizable window keeps its controls and native drag boundaries'],
  [/^windowFit=limited-and-reset$/, 'a window is limited to its screen and Reset window size brings it back'],
  [
    /^menuCopy=four-locales-fit-small-and-wide$/,
    'four locales keep Play and menu names on one line in wide windows and inside their tiles in small ones',
  ],
  [
    /^smallPanelFlow=reachable-and-restored$/,
    'minimum-size destinations scroll without overlap and retain state when widened',
  ],
  [
    /^menuSmall=one-page-destinations-and-window$/,
    'the small menu is one page: the three destinations show at once and the window actions scroll into view',
  ],
  [/^settingsSmall=body-and-navigation$/, 'small settings retain a usable body and navigation'],
  [
    /^windowQuit=beside-close-window$/,
    'Quit PlayPets sits beside Close window and acts at once, as in the tray and menu bar',
  ],
  [/^lakeAgain=1\/0\/1$/, 'a walk to the lake ends when a game takes the friend, and the lake can be fished again'],
  [
    /^gameCompletion=tag-transfer-and-both-end$/,
    'tag transfers on contact, tag and parade complete, and game effects clear',
  ],
  [
    /^fishingFlow=cast-bite-reward-clean$/,
    'fishing rejects an early reel, saves a bitten fish and removes its float and line',
  ],
  [
    /^worldSwitch=indoor-clean-and-games-outdoor-restored$/,
    'room switching clears fishing and games, disables indoor outdoor activities and restores the woodland',
  ],
  [
    /^roomLight=workshop-follows-the-day$/,
    'the garden workshop keeps its picture and takes the light of each time of day',
  ],
  [
    /^backgroundImport=file-gallery-storage-and-fishing$/,
    'a studio JSON enters the real file input, persists in IndexedDB and supports a small yard and fishing',
  ],
  [
    /^playTag=tag-talks-right-click-offers-play$/,
    "a click on a friend's name tag opens the conversation and its right-click offers talking or play",
  ],
  [/^season=set$/, 'the season and the clock paint the yard'],
  [/^garden=found-planted$/, 'an available seed is planted on the field with the tool and kept'],
  [/^plantMoved=dragged$/, 'a drag moves a plant to another spot, and it stays moved'],
  [
    /^album=kept-and-shown$/,
    'a catch is kept in the album (count, biggest fish), nonsense is refused, and the album shows it',
  ],
  [/^shoots=kept$/, 'a gathered spring shoot is kept in the album and anything else is refused'],
  [
    /^friendship=80\/1\/plain-tag\/refused$/,
    'friendship: a day brings so much and no more, the name tag stays plain, nonsense is refused',
  ],
  [
    /^sound=off-on-held$/,
    'yard sounds are on by default, the chip turns them off and on, and the volume is held to 0–100',
  ],
  [
    /^event=gift-and-label$/,
    'the winter lights bring the Christmas tree on their days, it waits in the album when put away, and the scene label shows the event on now',
  ],
  [/^viewing=day-kept$/, 'the day friends viewed the blossom is kept and an odd day is refused'],
  [
    /^ornaments=ok$/,
    'four gifts that came hang on the Christmas tree on one December day, and a hook already taken refuses another',
  ],
  [/^ornamentDown=hook-freed$/, 'an ornament taken down frees its hook'],
  [
    /^snowman=again-same-day-dressed-replaced$/,
    'a snowman is built once a day, wears only its own parts in drawing order, and a new one replaces the old',
  ],
  [
    /^gift=bench-every-other-day-moved-away$/,
    "a friend's gift comes every other day after something done together, is dragged to a new place that is kept, and is put away",
  ],
  [
    /^thanksGift=once-a-level-reached$/,
    'a friend that grew closer brings one gift for a level it reached, and none for one it has not',
  ],
  [
    /^memento=pats-capped-memento-boxed-and-set-out$/,
    "pats bring at most a quarter of a day's worth, and at Very close a friend brings its memento, which waits in the album when put away",
  ],
  [
    /^befriendMany=each-friend-once$/,
    'something done with several friends at once counts each friend in the yard once',
  ],
  [
    /^reach=compact-chat\/layered\/labels-over$/,
    'chat stays in the small window; nearer friends are drawn on top, among the garden things, with labels over all',
  ],
  [/^controlsOverlap=exclusive$/, 'menu and task panel never overlap; onboarding steps aside'],
  [/^quietControls=disclosed-and-restored$/, 'quiet controls open explicitly and return focus after a panel closes'],
  [/^pageFits=true\/true$/, 'the page fits the window (no scroll bars, large and small)'],
  [/^spriteLoads=1536$/, 'pet sprites load under the page security policy'],
  [/^gamesKeepHome=true$/, 'positions during games are not saved'],
  [/^pageButtons=invite-and-connect$/, 'invite and open the AI connection dialog with page buttons'],
  [/^shareConnection=on-by-default$/, 'a new connection includes other unconnected friends by default'],
  [
    /^waitingWord=sent-after-connect$/,
    'a word for a friend with no AI is sent once one is connected from the dialog cards',
  ],
  [/^welcome=starters\/no-toolbar$/, 'an empty yard shows the starter pets to pick'],
  [
    /^trayEmpty=no-switches$/,
    'with no friend the tray opens the yard, keeps sound and the window, and leaves places and games to the yard',
  ],
  [/^trayWaiting=tooltip$/, 'a coding agent waiting for the person shows in the tray tooltip, and first in its menu'],
  [
    /^traySwitches=checked$/,
    'the tray opens the yard first and shows desktop mode, strolling and the grass with check marks',
  ],
  [/^sendAway=asks-then-removes$/, 'send a friend away from the friend tab (Cancel keeps, confirm removes)'],
  [/^desktopOn=ok/, 'turn on desktop mode'],
  [/^overlayLayout=[1-9]/, 'overlay layout created'],
  [/^wanderOn=ok/, 'roaming toggle'],
  [/^desktopPlant=out-and-in$/, 'a flower goes out on the desktop from its menu and comes back in'],
  [/^albumTakeOut=grown-out$/, 'a flower and a tree come out of the album grown, the flower onto the desktop too'],
  [
    /^desktopPatch=patch-one-patch$/,
    'a tulip in bloom stands on the desktop as its patch, and One bloom makes it a single stem',
  ],
  [/^albumBringIn=off-then-in$/, 'the flower comes off the desktop and back into the album through its card'],
  [
    /^albumFindOut=on-its-own$/,
    'a treasure comes out on its own in the yard and on the desktop, drawn from its painting with no shadow',
  ],
  [
    /^desktopItems=one-at-a-time$/,
    'a gift taken out of the album goes out on the desktop, and a friend comes in, each on its own',
  ],
  [/^machine=unseen$/, 'the run never sees the AIs installed on this computer'],
  [/^removeProvider=ok/, 'delete a provider'],
  [/^detached=true/, 'deleting a provider detaches it from pets'],
  [/^overlayClosed=alive$/, 'the desktop windows close and the app stays alive when desktop mode turns off'],
  [/^perf=measured$/, 'the perf lines are written (startup, the bridge, pushes, panels, places and a season)'],
  [/^sendOut=measured$/, 'Show on desktop shows a thing cold, warm and again (the perf send-out lines give the times)'],
  [/^desktopWarm=ready-before-out$/, "a thing's menu readies its desktop window before it goes out"],
  [/^builtin=([4-9]|\d{2,})$/, 'the four friends that come with the app are on the shelf'],
  [/^autostart=switches$/, 'starting at login is one switch in Settings'],
  [/^calls=ok$/, 'every bridge call the scenario needs works'],
  [/^DONE$/, 'scenario finished'],
];

// Lines that are not checks: progress marks, details for a failure's reader, and what the runner reads
// back (zipFolder) or reports on its own (lateWaits, covered).
export const NOTES = ['ask', 'agentConnected', 'digRewardCustomDetail', 'zipFolder', 'lateWaits', 'covered'];
