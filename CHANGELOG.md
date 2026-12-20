# Changelog

Changes people can see in PlayPets, release by release. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

- In the PR that makes a change people can notice, add one line under `## [Unreleased]`: Added, Changed, Fixed, Removed, Security, Known limitations, then `### Website and docs` last.
- People here are those who use the app, install it or read the site. Tests, CI, release tools and developer docs need no line, unless they change what those people see; then the line says what they see.
- Changes to the website, the user guide and the README go under `### Website and docs`, apart from changes to the app.
- This is the full record. The release pages on the website say what changed for people using the app ([release notes by audience](docs/decisions/2026-10-28-release-notes-by-audience.md)).
- At release time, `pnpm run release x.y.z` moves this section into a dated `## [x.y.z]`, and pushing the tag turns that section into the GitHub release, after a link to the website's release page.

## [Unreleased]

## [1.10.4] - 2026-12-20

### Added

- Make a friend, a gift, a find, a flower or a tree smaller or larger: **Size** at the end of its menu has **−** and **+** for five steps, from **Tiny** to **Huge**, and stays open between presses. In a small window something very large is drawn smaller to fit and grows back in a larger window; on the desktop it keeps the chosen size and where it stands, and a right-click there has the same five sizes under **Size**, above **Take off the desktop**, which stays last. A very small gift stays easy to click.
- After the first pat, a small mouse on a friend and the line above the yard show once that a right-click opens a friend's or a thing's menu, where its size and its other choices are.
- When a friend's coding agent is waiting for you or ran into trouble, the tray menu says so on its first line, with the friend's name, as the icon's tooltip does; choosing it opens the yard on that friend. A click on the icon opens the menu on macOS and Linux, where only the mark said something was wrong.
- Each day in the yard looks a little different: the clouds in a clear sky stand in another place, the breeze leans the trees, flowers and grass a little less on a still day and a little more on a breezy one, and one of the birds sits the day out. The day changes in the morning, at five, so nothing shifts while you watch.
- On a later day, a friend may bring up what the sky did last time you saw the yard: a rainbow, shooting stars, glittering snow, a sunshower, mist, snow or rain. Each memory is said once, the same one not again within a week, and only what you saw counts.
- Friends also remember what happened in the yard: a friend who joined, a kind of gift you had not had before, or a new kind in the album. On a later day one of them is brought up once, like the sky's memories; a new friend comes first, and a find comes before everyday rain or snow.
- On the 100th, 200th, 300th, 500th and 1,000th day since you and a friend first did something together, and on that date every year (or the first time you open the yard within a week after), the friend leaves a short note at the top of its conversation, with an envelope on its name tag until you read it. It needs no answer and no AI connection, and **Clear chat** clears it.
- On an evening or a night with a campfire in the yard, friends sometimes come and sit by it for a while, and two by the fire say a word to each other.
- The yard's wind of the day reaches the desktop: the petals, leaves or snow that fall after you pet a friend on the grass fall straight on a still day and blow aside on a windy one, a few more of them, and flowers and trees on the desktop sway with them for a moment.

- Up to three friends fish at the lake together, each at its own place on the shore with its own float, a body's width from the next, so a small window's lake holds three too: press **Fish** again, or click more water, and the next friend goes. Each float bites, gets away or is reeled in on its own, and **Fish** goes to a float that is biting. With three at the water, or no room left on a small lake, a line says there is no more room to fish.
- A wedding gown set out from the album sways gently at the skirt in the day's breeze, more on a breezy day and less on a still one, while its bodice and stand keep still; the bridal bouquet's blooms sway above its ribbon the same way. With reduced motion they stay still.

### Changed

- Glittering snow under the moon shimmers slowly instead of brightening all at once every few seconds, and the end of a rainbow sparkles about every seven seconds instead of every two.
- The ponds and the lake no longer blink with little white flashes every second or so; the water keeps the shine painted into it. Cloud shadows, swaying grass and the room's light and dust still move.
- In a friend's settings, the look cards lose their radio dots like the other choice cards, and the relationship and look titles match the other field names.
- The campfire is drawn anew, one fire rising between its crossed logs, and its flames sway while the yard is shown. On the desktop it burns for a few seconds after a click; with reduced motion it stays still.
- The year-end letter comes as a message at the top of the writer's conversation, and its name tag shows an envelope until you read it. **Write back** under the letter answers it, with or without an AI connection; the dock's Letter chip, the letter card and the yard menu's Letter row are gone. A letter stays with the conversation instead of losing its text after January 15, and **Clear chat** clears it.
- The tray menu is shorter: it opens the yard, holds the desktop and window switches, and keeps settings and quitting. Friends, inviting, play and places open from the yard; checking for updates and About PlayPets are in Settings, and an update item appears in the tray only once a new version is ready.
- On a snowy winter evening or night, a ribbon tree or a pastel retro tree out grows with the Christmas tree, the same way, into the big ribbon tree or the big pastel retro tree, and goes back when the snow stops. The sleigh still comes with the Christmas tree.
- The big ribbon tree and the big pastel retro tree stand in larger versions of their small trees' pots instead of on a mound of snow, so every Christmas tree in the album is potted alike.
- With a small window, the spot a ground tool marks (planting a tree, sowing seeds, digging) is drawn smaller with the yard instead of staying as big as in a large window.
- In a small window, **Play** shares each group's buttons evenly over its rows, as many side by side as their names leave room for, so a fourth game (Flower viewing in spring, or Dig's row in the narrowest window) no longer stands alone under three.
- Every button, tile, chip and Close gives a little when pressed and springs back, the same way everywhere (one marked unavailable does not); Play, its tiles and the welcome card's friends each had a press of their own, and most buttons had none. **Snowman** on Play shows a painted snowman like the other games instead of a thin snowflake.
- **About PlayPets** fits a usual window without scrolling: the project's pages (the website, release notes, GitHub, the privacy policy, the license) are one row of small links at its foot instead of five rows, and **Copy problem report** sits right under **Report a problem**, which asks for it.
- **Settings** has four sections: App updates are the first part of **About PlayPets**, where the version is said once, with when it is checked on the same row, so a small window lists the sections in two even rows. The Recommended badge beside Claude Code is green instead of a warning red, and Settings' notes are a size larger. In a wide window the sheet is titled **Settings** instead of repeating the chosen section, its group labels wear the sprig the dock's do, **Connect an AI** sits under the list it adds to, and the switches line up with the rows around them.
- Friends walk down nearly to the bottom of the yard. Where there is no room for a name tag under a friend's feet, at the bottom or above the dock, the tag shows over its head, and a speech bubble with it goes above the tag. Gifts, flowers, trees and seeds can be set down nearly as low, except right above the dock; nothing already in the yard moves.
- A name tag now comes with a chat answer, but not with a friend's everyday lines, and in a game only the friend who is "it" shows its tag.
- Notices, find cards, the wish card, the tool strip, the game line and the dropdown menus (right-click, tree picker, a friend's ⋯ menu, chat companions) wear the thin wooden rim of the window's own buttons instead of a thick one, and every menu's choices have the same corners. Their × is one small mark at the end of the line, the startup notice's included, faint until you point at the message, and the tool strip's loses its ring. Every panel's and dialog's Close is the same plain × in place of a round wooden disc. The dock wears the same thin rim as the window's buttons and the messages, and Play's edge, the welcome card's friends and the step numbers keep to the same few borders. The wish card takes the brown ink and buttons of the other messages.
- The Christmas tree's **Decorate** and the snowman's **Dress up** are in their right-click menus, in the yard and on the desktop, like everything else's choices; a click on them sends a friend over instead of opening them.
- A find's card no longer has **See in album**: **Album**, which carries a dot when something new is there, now opens on the newest find.

### Fixed

- A friend no longer turns smaller for a moment when it finishes reeling in a fish, or larger when it casts: its fishing poses are drawn at the size of the rest of its pictures.
- A friend given an AI while its year-end letter waits, as when Codex is connected from the first steps, has its message box back for chatting; Write back still turns it to the letter's answer.
- Pressing Write back under a year-end letter, or Escape to stop, changes the line under the message box too: it no longer says an answer stays on this computer while you are chatting.
- A notice that comes up while a friend's sheet, Play, Places or Controls is open shows in the yard beside it instead of over its words, such as the chat box. A small window does the same for Places and Controls when they leave room beside them.
- Send under the pointer shows its arrow on the dark fill; it all but vanished in light and dark.
- In the album, the card shown on the left page keeps its ring when it is a found rare, and wears the same ring as everything chosen.
- Connecting an AI from **Settings → Friends & AI** shows the form as the dialog does: names above their fields, notes in the small grey type.
- A chosen pet kind in Invite and a chosen ornament kind take the chosen fill and ring like every other choice; a tool in hand keeps its fill under the pointer.
- The message box shows the keyboard with the same ring as every field; its faint halo was hard to see.
- In the shortest window the friends to pick on first start show whole, from the top of the yard.
- In a low window the seed count sits on the seed picture, clear of its word.
- A speech bubble moves out from under the Friends panel and the notices, also when they open after it. A season's card, a message with Undo or a game's line at the foot of the yard no longer covers a friend's words near it either: the bubble rises just above them, over its friend.
- Japanese speech bubbles and place names break between words, not inside one.
- The album's left page fits its last row of hints in a window about 850 high.
- A friend's menu says **Settings** in English, as it does in the other languages, and its next closeness step reads "Next: At ease. Greets you when you come back".
- In the smallest window the menu's three icons stay in a row when a name takes two lines, and a panel's vine stops before its buttons.
- Everything that cannot be pressed fades by the same amount; an AI's **Edit** is the same small button as **Add** under it; the AI kinds' title and notes are the friend dialog's size; a button whose menu is open takes the pointer's tint, not the chosen fill; a Second button and a chip take the same tint under the pointer as the other controls.
- The album's **−** and **+** beside how many are out are the same icons as **Size** in a menu.
- In the smallest window, **Hide this** on the next steps stays inside the card instead of past its bottom edge.
- On a first start in December, the question about showing the winter yard waits until you have picked a friend, instead of opening over the friends to pick.
- The menu bar and the tray menu show “&” again: in English, “Friends & settings” and “Place & atmosphere” read “Friends  settings” and “Place  atmosphere”.
- A friend's speech bubble no longer leaves its last word, or a short ending such as 「な。」, alone on a second line.
- On the desktop, a flower in bloom no longer takes clicks in a see-through strip above its head: its window is as tall as its drawing.
- Escape on the day's wish card closes only the card and puts the keyboard back on its tag; in full screen it also left full screen. Escape while typing Korean, Japanese or Chinese no longer folds the AI form or closes a menu or the side panel.
- A notice with Undo stays while the keyboard is on it, as long as that lasts; it went away after a few seconds even with Undo focused.
- Every Close says "Close" under the pointer, and the controls panel's Close says "Close" like the others instead of "Close panel". A friend's name tag shows a speech bubble when you can click it to talk, as the desktop's Talk does, instead of a sparkle.
- A page error shown as a notice also goes into the problem report, wherever it came from.
- A switch that is off has an edge you can see; on the cream paper of Settings and the dock it had almost disappeared. **Friends & AI** draws one line under its last connection, not two.
- In the evening and at night, a friend walking into a lit gift's light or standing over it no longer shows a pale square round the friend.
- The × on an error notice, grey on dark, can be seen again.
- Clicked, the wreath stand's wreath swings whole, its ring and leaves included, instead of leaving its top and edges behind, and the pinwheel's blades spin without their tips staying put.
- At either side of the yard, friends walk round a grown Christmas tree where it is drawn instead of through it, and no longer step round an empty patch of grass beside it.
- Every fold opens with the app's chevron after its words; Invite's search and the community list still showed the browser's triangle. **Connect an AI** opens on its first choice instead of putting a ring on its Close, and no longer says "AI connection" above its own title.
- Fields, choice cards and the chat box have an edge you can see (3:1 against the paper, in light and dark), and a field's hint text is the muted ink instead of the browser's pale grey. Small red words (the update pill, New on a catch card, the album's stamp) are a deeper red that reads on the cream.
- After a click, Enter, Escape or a shortcut brings the focus ring back, so the place the focus lands on shows; before, only Tab or an arrow did. A menu row under the keyboard is outlined, not only tinted.
- The AI connection and friend dialogs' notes (where a key is kept, where a conversation goes) are a size larger; **Send away** keeps its word in a small window, down to the narrowest; a notice's quiet × is the touch size on a touch screen.
- In a small window **Place & atmosphere** ends where its controls end instead of covering the whole yard it changes.
- Something chosen looks the same everywhere: a Play tile, the tool in hand, a friend joining the chat, a season or weather, an AI or relationship card and a place all take the selected fill and one darker honey ring you can make out against it (3:1 in light and dark). A place's picture had a dark outline, and a chosen card a thin green one.
- The yard's right-click menu, a friend's ⋯ menu and a tree's menu have the same rows: the same height, weight and icon size, and a ring under the keyboard in all three.
- Recommended, Connected, Found and a friend's status are one round green stamp; Invite's shelf names wear the same sprig as the other group labels; the decorating kinds are chosen like Invite's pet kinds instead of turning solid dark.
- The day's wish card closes when you press a friend, a gift or a plant, as it does for any other press outside it; the snowman's **In the yard** keeps its tooltip and can be reached with the keyboard.
- The AI kind, relationship and look cards share one edge, corner and hover, and the controls that still moved at their own pace (the yard switch, a window button, a chevron, the message box) now move at the same one.
- Every × is a rounded square under the pointer instead of a circle, the Play button's rim is as thin as the other buttons', **Undo** on a message is the ↶ icon, and pointing at the chosen row of a menu (one bloom or the patch) no longer hides which is chosen.
- **Undo** is a plain ↶ beside the message's ×, the same size and as faint until you point at it. The ⋯ beside a panel's × is the same size as it, the window's own buttons match the messages' ×, Send is as large as the other icon buttons, and **Add an AI** is as tall as the buttons beside it.
- Everything chosen or on is marked one way, a soft fill with a ring: a game being played and a worn snowman part (no longer pink), an album find out in the yard (no longer solid gold), a chosen ornament (no longer amber) and a checked menu row (no longer in bolder words).
- The dock's buttons, the window and desktop switches and the Controls rows use one text size.
- Every panel, dialog and card has the same thin wooden rim as the messages and the dock: Play, Settings, a friend's panel and the first-run steps no longer wear a thick frame.
- A snowman out on the desktop has **Dress up** in its right-click menu, which opens its dressing tray in the yard, as the yard's own right-click menu does.
- **Next steps**' buttons and **Hide this** are as tall as the other small buttons, and the small window's update button gives when pressed like the corner button beside it.
- A friend who is speaking is drawn over the chosen friend's name tag, so the tag no longer covers its words.
- With **Picnic** in hand, the bar along the bottom shows the picnic with its picture, as it shows seeds.
- An error notice says what went wrong in plain words, without the program's own message; that message still goes into the problem report.
- After a choice in a thing's right-click menu, the keyboard focus goes back to that thing, or to the yard when it was put away or pulled up, instead of the dock's **Menu** button.
- On the desktop, the hearts from a pat rise behind what the friend is saying, so its words stay readable.

### Website and docs

- The guide explains the **Size** row and how to find a thing's menu, and the desktop snowman's **Dress up**, in every language.
- The guide's Christmas night says the ribbon and pastel retro trees grow too.
- The guide's weather section says each day looks a little different and that friends remember last time's sky, a new friend, a gift and a new find.
- The guide says when a friend's name tag shows and that it moves over the friend's head at the bottom of the yard.
- The README lists what each system needs, says an AI is optional, and says what a chat sends to the AI you picked.
- The guide covers the shorter tray menu, the year-end letter and notes on days together in a friend's conversation, evenings by the campfire, and the wind on the desktop, in every language.
- The landing says the Christmas tree is decorated from its right-click menu, and the album guide gives the current gift pace: seed packets and saplings once every gift has come, and one event gift each day of play during its event.
- The desktop guide has the same grass section in every language: Korean gains the grass row and its winter snow, Chinese loses a heading the others lacked.
- The site's pictures and film, the README's pictures and film, and the Store and Linux listing pictures show the current app in every language.

## [1.10.3] - 2026-12-07

### Added

- From December 15 to 25, the first time you open the yard, Santa's sleigh leaves every winter lights gift you haven't had yet in the album's Gifts book. The little Christmas tree, the baby reindeer and Santa are among them, so the sleigh can cross the moon on Christmas night. Its card's **See in album** opens the Gifts book on them.
- Nine more trees to plant and find in the album, each changing through the seasons: an apple tree with blossom and small apples, a zelkova with its vase of limbs, a rowan with drooping berry clusters, a kousa dogwood with white star flowers, a purple smoke tree with pink plumes, a slim poplar that turns gold, and three evergreens, an olive tree, a deodar cedar and a windmill palm, whose flowers, fruit, catkins and new growth change instead of their leaves.
- Fourteen wedding keepsakes to dig up: wedding rings tied with a bow, a ring box, stacking rings, a pearl necklace, pearl earrings, a pearl hair comb, satin wedding shoes, a bridal bouquet, a wedding cake, and four wedding dresses and a groom's tuxedo seen from the front: a peony ball gown, a pearl lace gown, an off-shoulder satin gown and a cape veil gown, and a black tuxedo with a peony buttonhole. Set out, each dress stands a little taller than a friend beside it and the tuxedo a touch taller still, like a young tree, with the cake a little shorter than a friend and the bouquet and the shoes shorter still, and the jewellery stays small. On the desktop, the rings chime when clicked and the shoes give a little hop.
- Eleven wedding decorations for a garden ceremony, brought by friends like the other everyday gifts, even once you have every other one: a flower arch taller than a friend, a petal aisle runner friends walk on, a ribbon bench, a candle table, a white flower stand, fairy lights strung between two posts, a pair of lace chairs, a pair of garden lanterns, a peony flower wall, a dessert table with a three-tier sweets stand, and a garden pergola draped in chiffon with a low floor friends stand on. They are ivory lace, blush peonies and pale gold like the wedding cake, and each one holds small lights: bulbs in the arch's flowers, the bench's garland, the chairs' posies, the flower wall's tulle and along the pergola's beam, a lantern on the bench's bow, candles in the flower stand, on the table and in the lanterns, and tea lights along the aisle and on the dessert table. They glow softly from evening on, and a click switches each one off and on.
- When a coding agent hands work to subagents (Claude Code, Qoder, Grok Build, Cursor and Kimi Code), a free friend with no agent of its own walks over for each one and works beside the busy friend, then strolls back to its own place when the subagent is done. Press **Connect again** for the agent in **Friends & settings → Settings → Coding tools** so it sends these events.

### Changed

- Rare keepsakes turn up in 4 digs of 100 instead of 3, so the bigger keepsakes book takes about as long to fill as before, and following an animal's trail in winter still turns up its own finds about as often.
- Keepsakes set out from the album come out about a third bigger, so a toy robot or a ring box stands about as tall as a young flower beside a friend instead of looking lost at its feet. Smaller keepsakes are still smaller than big ones.
- On Christmas night the sleigh crosses the moon right after the tree grows, instead of 20 to 60 seconds later. Click Santa to call it again whenever you like. It is bigger, flies in front of the clouds with a little rise and dip, and the friends wave as it goes by while one of them says so. It flies in its own colours with a warm glow instead of a dark shape, trails longer sparkling gold dust, lights the moon's halo as it crosses, and leaves stars twinkling one after another behind it.
- At night, gifts, flowers, trees and the other things set out in the yard keep more of their own colour: a red gift stays red and a bench brown, instead of going dark grey-blue beside the friends.
- Santa, the baby reindeer, the Christmas tree and the other seasons' gifts, and the fish, bugs, keepsakes and animals set out from the album, keep their own bright colours in the evening and at night, as the friends do; Santa and the baby reindeer, painted a little deeper, are lifted a touch then so they shine beside them.
- A find card is shorter: a stamp a find earns shows on its album page only, not on the card, and **See in album** shows only for something new. It now opens the album on that find, its page shown and its card in view, instead of at the book's start; a small window, where the album needs a larger window, no longer offers it.
- Fewer bugs fly at once so the yard stays calm: two by day in spring and summer (three in the blossom festival, was up to six) and four fireflies on a full night (six in their festival, was up to eight). Each bug is sized by its real length against the longest of its kind and drawn by its longest side, so the slender damselfly is a thin stick shorter than a dragonfly instead of standing taller than any bug, and a long grasshopper no longer towers over the crickets.
- The album's pictures are lighter, so they look as bright as the friends beside them: fish, bugs, flowers, gifts, keepsakes, animals and shoots, in the album and set out in the yard or on the desktop. Their light parts are lifted while outlines and dark things such as the snowman's top hat stay dark, and every colour keeps its hue.
- A dragonfly crosses the yard once and flies off, instead of darting back in from the far side again and again, which looked like a swarm of dragonflies in autumn.
- The window's own buttons at the top (fit, minimize, close) are smaller, in a thinner frame, so a small window keeps more of its yard.
- The menu at the yard's bottom right (the place, Play, and Friends & settings) has a thin, soft line and a lighter shadow instead of its wooden frame, so the yard holds the eye. The panels it opens keep their frame.
- During a seasonal event, its own gifts come one a day on the days you play with a friend, not every other day, and a closeness gift or a wish's gift brings them first.
- Once every everyday gift has come, friends no longer bring furniture you already have. About once a week a friend brings a packet of seeds or a sapling instead, and closeness and wish gifts do the same; a memento still comes as itself.
- A snowman can be built as often as you like, not once a day; a new one replaces the one standing.
- Every book you fill again and again gives stamps at the same pace: fish, bugs and keepsakes at 10 and 50, flowers, trees and shoots at 5 and 20. The stamps show on each find's album page, and keepsakes and shoots say how many times they were found rather than caught.
- When you grant a friend's wish, a heart and a little bar over the friend show it growing closer, filling toward the next level. A wish that reaches a new level still shows its own card.
- `playpets mcp` speaks the stateless MCP protocol of 2026-07-28 as well as the earlier handshake, and its tools say which only read and which never reach outside the computer.

### Fixed

- Dragging across the names in the menu at the bottom right, or in the panels it opens, no longer selects their text.
- The rainy season's pale chub is named for its breeding colours, so the Aquatic life book no longer has two cards called Pale chub.
- Long Japanese names in the album, such as the wedding dresses, break between their words instead of in the middle of one.
- When the window turns small or large again, a friend standing still no longer stays drawn over a friend in front of it until it moves, and gifts stand on the new floor, which Linux could leave behind.
- Grok Build's terminal hooks that name their event in camelCase (`hookEventName`) show on its friend again, and a Qoder turn that ends on a rate limit or a sign-in error says so instead of a plain error.
- In Korean, a friend whose name ends in an English r, such as Clover, takes the particle for a name that ends in a vowel, as the name is read aloud.
- On Christmas night a friend walking behind the grand tree no longer cuts it down to a box with only part of the tree showing; the tree stays whole and only fades a little round the friend.
- After the window grows or shrinks, the glints on the lake stay on the water instead of floating in the sky or over the roofs.
- A tree or a flower you were dragging when the window changed size goes back to its place, and letting go of it no longer counts as a click on it.
- After the window changes size, friends in the garden workshop no longer end up standing on a table, the bench or a shelf. Once the size settles, a friend at a desk or in line sits where that is now, a walk finds its way round the furniture again, and a friend left on furniture fades in on the floor beside it and stays there. Its own spot moves off the furniture too, so it no longer walks back onto a desk after its agent's work or a game.
- The rainbow's glimmering dig spot stays on its patch when the window changes size, the side panel opens or closes, or the window goes small or full.
- A wish card stays beside its friend's tag, and the thicker petals of flower viewing keep falling round the tree, when the yard changes size.
- When the window changes size, the pin marking where a friend was sent fades instead of marking the old spot, and a friend on its way to plant a seed stops, with the seed back in hand.
- When the place's picture cannot be shown and the painted land stands in, the glints sparkle on its lake, and the hand showing where to fish follows the water.
- On Christmas night friends no longer end a stroll inside the grand tree; they keep clear of the whole tree, not only the small tree it grows from.
- Fireworks and a wished-for shooting star move with the sky when the window changes size, instead of bursting past its edge or beyond the moon.
- Ladybugs, crickets and other ground bugs stay on the field where friends walk, not in the hills above it, in a short, wide window or on the painted land.
- A flower, gift or tree being dragged when the yard changes size goes back to its place, and letting go then leaves it there, instead of dropping it somewhere it was never shown.
- A bauble's card in the Christmas tree view stays beside its bauble when the window changes size.
- A friend fishing keeps its float at the same spot along the lake when the window changes shape.
- In the Microsoft Store version, a waiting update no longer says the version you already have is new. The Store says an update waits but not which version, so the yard, Settings and the tray now say a new version is ready without a number, and **What's new** opens the list of releases.
- Fruit under an oak, a chestnut or a fig starts its fall at the lower edge of the leaves, which hang lower than on other trees, not from among them.
- Friends' speech bubbles stack again when the yard changes size: two friends now apart no longer have a bubble hanging high over nothing, and two brought together no longer talk over each other.
- From December 15 to 25, Santa's sack card waits for you if the yard was hidden just as the sack came, instead of showing to an empty screen; the gifts were already in the album.

### Security

- The Linux app is built on Tauri 2.13, whose GTK and GLib bindings (gtk 0.19, glib 0.22) clear the two advisories Linux packages carried since the first release (RUSTSEC-2024-0429 and RUSTSEC-2024-0370).

### Website and docs

- The README is shorter and easier to scan: one point per line, a table of the AIs and coding agents it works with, and the development commands in a block. Its links to the site's languages, and the creator kit's links to its guides, name each language in that language.
- The guide says how an event's gifts, Santa's sack and the packets after a full set of gifts come, and that a gift is set down by a friend while a keepsake is dug up.
- The guide names the nine new trees and counts the album's 253 entries, its 43 keepsakes, its 54 gifts and the 34 ordinary ones; the README counts the 253 entries.
- The guide says the lantern, the campfire and the wedding decorations glow from evening on, that a click switches the lantern and the wedding decorations off and on, and which wedding decorations friends stand on.
- The guide says the Christmas sleigh comes right after the tree grows and that clicking Santa calls it again.
- The guide says that See in album shows only for a new find or Santa's sack and opens on it, and where a find's stamps show (10 and 50, or 5 and 20) in the album.
- The landing says the sleigh comes right after the tree grows and that clicking Santa calls it again, that an event's gifts come one a day you play together, that Santa's sack fills the Christmas gifts from December 15 to 25, and that friends bring seeds or a sapling once every gift has come.
- The landing page says what granting a friend's wish brings: it grows a little closer and sometimes brings a gift.
- The guide says a snowman can be built as often as you like.
- The guide calls the rainy season's fish the pale chub in breeding colours.
- The coding agents guide says how friends come to help a busy friend while its agent's subagents work.
- The guide says the Microsoft Store version shows a waiting update without a version number.
- The landing is four chapters now: the desktop, the yard, friends and getting started, each ending with a link to its guide page. A slim bar under the first screen stays under the header, lights the chapter you're reading and jumps to any of them. The yard's places, album, seasons, and weather and closeness are tabs, so the page is about a third shorter on a computer and over 40% shorter on a phone, and links to the old sections still land. Picking a tab puts it in the address, so a shared or reloaded link opens that tab. The guide and the landing open the Character and Background studios with a button that says it opens a tool page of its own and what you do there, and each studio links back to the guide and the landing. Search results get a shorter title and description for the landing, the studios, the play and settings guides, and release pages whose headline is long, in each language. The FAQ now answers whether you need an AI account or key and which computers PlayPets runs on, and the landing's download section links to it. `llms.txt` is built from the FAQ and the guide, so it stays in step with them. On a phone the Chinese landing's headline no longer splits a word across lines.
- A new page for people with a ChatGPT or Codex pet, in each language, says where its files are, walks through bringing it into the yard and onto the desktop, and sets the ChatGPT app's pet beside PlayPets. The landing, the FAQ, the import guide and `llms.txt` link to it. The landing and its search result now say PlayPets is a calm app to leave on all day at work, and the FAQ answers whether you can: clicks pass through on the desktop, it stays quiet, and its measured CPU use is given. The desktop chapter no longer says friends rest while you type, which the app doesn't do; they rest while no one is with them.

## [1.10.2] - 2026-11-30

### Changed

- Pressing a friend's **Wish** tag opens a card: what it wished for, how the wish comes true and the album's clues for finding it, with **Talk** and **Let the wish go**. In a chat the friend knows its wish of the day; say you can't grant it and it takes it kindly, then you are asked before the wish goes. This works in every language.
- A wish the day can no longer give, like a morning fish after dark or a flower whose plant was pulled up, fades by itself, and its friend says it will wish again another day.
- A friend's **Wish** tag shows for a few minutes, then tucks away instead of staying all day. Pointing at the friend shows it, and it comes back by itself while a friend fishes for a wished fish, when the wished thing can turn up again, and once before the day passes it. **Hide for today** on the wish card keeps it away until the day ends; the wish still comes true.
- The smallest keepsakes set out from the album come out bigger: a freshwater pearl or a glass marble now reads beside a friend. Larger ones keep their size, and smaller things are still smaller than big ones. Bugs stay small.
- What the album sets out stands at a size that fits beside a friend. The Christmas trees are as tall as a tree, so the baubles hung on them can be seen, and the grand tree on Christmas night grows by half again. The smallest trees stand clearly taller than a friend. A signpost, a birdhouse, a mailbox and a lamp come up to a friend's shoulder, and a watermelon, a flowerpot, a hydrangea or a camellia no longer looks like a crumb.
- A bauble on the Christmas tree shows what hangs there: the flower, tree, gift or treasure it stands for is drawn inside it, in the yard and on the desktop. On a tree too small to read it, the bauble keeps only its color.
- **Decorate the tree** and the **Album** open only when the window is big enough for them. In a small window they tell you so and offer **Reset window size**, and open once the window is bigger; making the window small closes them. The album's one-page small-window layout and its book chooser are gone. In a short window the tree picture gives way, so decorating fits without scrolling.
- In a small window a friend's **Wish** tag shows only its picture. Pressing the tag, in any window, has the friend say its wish again.
- A friend asked how the app works now knows about wishes, the winter snowman and flower viewing, the snails and tree frogs of summer rain, and where closeness hearts, the desktop buttons and a coding agent's friend are.
- Fishing hints and a friend's fish wishes say the water, not the lake: only Lakeside has one.
- In Japanese, the garden section of **Play** is called **ガーデン**, so it is no longer named like the whole yard. In Korean and Chinese, every mention of the yard uses the yard's own word.
- The **Album** button's tooltip counts all eight books instead of naming four.

### Fixed

- The snowman's dress tray keeps clear of a friend's whole speech bubble; it could cover the bubble's edge since bubbles grew wider.
- On Christmas night the pool of light round the grand tree's foot fades out on the snow; it used to end in a straight line just below the tree.
- A friend pressed on its way somewhere stops where it is; it used to jump back to where it set out from.
- On Windows, **Place & atmosphere** in a window up to 720 px tall shows all four places in one row again; the panel's scrollbar left too little room and the row scrolled sideways.
- Pointing at a friend's **Wish** tag shows what it wished for again; the pointer used to pass through it.
- In the garden workshop friends no longer walk across a desk's legs, a stool, the bench's ends or the tea cushions: each piece of furniture keeps its own outline, and friends walk round it.
- In winter, **Play → Group games** keeps all five games on one row, every name whole: **Play** is a little wider in a full window, and **Let them chat** no longer drops to a wide row of its own that made the panel scroll.
- In Settings, the switch rows under **Language & startup** and **Friends & AI** light up in the panel's honey color under the pointer, not green.

### Website and docs

- The guide says how to read a friend's wish, talk about it and let it go.
- The guide says when a wish's tag shows and how to hide it for the day.
- The landing page and the guide catch up with the app: closeness hearts are in the Friends panel and a friend's menu (not on the name tag), the yard's window buttons show at its top, the update button is **Try again**, a friend's menu is a bar with **Talk** and **Play**, and menu paths name their section (**Play → Garden → Plant a seed**).
- The privacy page lists the yard facts a friend's AI may hear: first finds, a gift it brought, closeness and its wish of the day.
- The guide says the album and tree decorating ask for a bigger window when the window is small.
- The guide and the landing page say fish come up in the water (only Lakeside has a lake) and use the Japanese garden section's new name.
- The issue forms find the version in **Settings → About PlayPets**, and the creator skill's install note names what the commands install from.

## [1.10.1] - 2026-11-29

### Added

- Every flower can bloom as a patch outdoors and on the desktop. Its menu offers **One bloom** or **A patch**, so each one can be a single stem again; in the garden workshop flowers stay one bloom in a pot.
- A flower, a tree or a gift answers a press, in the yard and on the desktop: a flower bobs and drops a few of its petals, a tree rustles and lets a few leaves go in its season's colours (snow in winter), and a gift bobs. Nothing moves with reduced motion.
- A gift or a find set out in the yard answers a press as it does on the desktop: a pinwheel spins, a wind chime swings, a lamp switches, and a fish swims, a bug flutters or a treasure twinkles. As it moves, each album book's finds let out their own bits: bubbles, glints, sparkles or hearts.
- Now and then a friend standing near what you pressed says something about it, in the yard and on the desktop.
- Something sent to the desktop while PlayPets runs arrives: a friend drops in from above, lands in a puff of dust and waves, and a gift, a flower or a tree pops up from its foot while the nearest friend hops over to greet it. Nothing moves with reduced motion.
- Friends with an AI know what happened in the yard over the last day, in a chat with you and when they chat among themselves: the album's first catches and finds, a first tree of its kind grown up, a gift they brought you, and how close you two are. They bring it up now and then, in your language.
- Soft sounds for more of the yard: a find dug up, a seed or a tree planted, a flower or a tree pressed (also on the desktop), a friend found in hide and seek, a jump into a leaf pile, and a longer one when a book of the album is complete.
- **Play → Find → Catch a bug**: the Play panel closes and the selected friend goes after the bug nearest to it, a step at a time, swinging its net once the bug is in reach. A bug that keeps away gets away, and with none out the friend says so.
- Friends on the desktop count and celebrate too: a pat there adds closeness as one in the yard does, a new level is cheered with a hop, hearts, a chime and a line, and while the yard window is closed a gift that is due comes to a friend on the desktop, who tells you and sets it down beside it. Opening the yard brings no second gift or celebration.
- Now and then a friend makes a small wish for the day, such as a fish from the lake, a firefly tonight or a flower about to open, and wears a little **Wish** tag with its picture; pointing at the tag shows what it said. Catch, find or grow that thing the same day and the friend thanks you, grows a little closer and sometimes brings a gift. A wish that comes true while the friend is out on the desktop is thanked there, gift included. A wish is only ever something the yard can give right then, and it is fine to let it pass.
- When a new season comes, a card says what it brings and a friend hops and says something about it, once each season. A season picked by hand stays quiet.
- The album's left page says the day each find was first found, and a bug or a keepsake found 10 or 50 times wears a stamp, on its page and on the card of that catch.
- Two seasonal events: the rainy season (June 10 to July 10) brings more rain, snails and tree frogs that come out in it, pale chub in the lake, lacecap hydrangeas from seeds planted then and an umbrella stand (south of the equator January 8 to 19, between New Year and the firefly nights); falling leaves (October 20 to November 12) lays leaf piles on the grass that friends jump into, in the yard and on the desktop's grass, and brings a leaf rake.

### Changed

- Digging, planting a tree and planting seeds choose a spot the same way: a patch of soil under the pointer holds a see-through sapling or seed at the size it will be (indoors, the pot a seed goes in); where nothing can go it greys and leans with a small "no" sign beside it.
- The tool strip shows what is in hand as a picture, a name and a count, and each sapling in its menu has its picture. With no seeds left the seed tool stays in hand, says where seeds come from and offers digging, as the tree tool does with no saplings; with the field full it says so before anyone walks off.
- A click on the grass marks where a friend is walking with a small star pin bobbing over the spot, instead of a ring of bent grass. It is as big as a friend standing there, and smaller farther back.
- On a large screen, friends and what stands on the grass grow with the place's picture, so they stay as big next to the cottage as in a smaller window. Smaller windows are unchanged.
- Every place keeps its main part in view from 4:3 to 16:9: the cottage's roof, the big tree, the workshop's windows. In a wider window the place's own edge, blurred, fills a little of each side; in a tall, narrow window outdoors the whole width of the scene shows, with sky above.
- A bug, a keepsake or an animal taken out of the album is sized by what it is, as a fish is: a ladybug comes out small and a swallowtail large, a pearl smaller than a toy robot, and a water deer larger than a sparrow.
- Trees grow as tall as their kind: a metasequoia, a ginkgo or an oak stands well over a cherry, and a lilac, a yuzu or a fig stays small. Seedlings are alike, and a young tree is halfway there.
- In the footprint book, an animal followed once or twice shows its own prints in the card's corner beside its tail, so a hare and a water deer behind the same snowy bush can be told apart.
- The Christmas tree has no daily count: hang as many album finds in a day as it has free spots. Taking one down frees its spot, and the tray says how many are left instead of showing dots.
- Seven pictures that were easy to misread are drawn again: the freshwater pearl, the field cricket, the pond snail, the damselfly, the water deer, the morel and the wild garlic.
- When a change cannot be saved, PlayPets tries again a few times at once, then again a little later and when it quits, and its notice no longer blames the disk unless the disk really is full. If it keeps happening, Settings > About PlayPets > Copy problem report copies what went wrong since the app opened, failed saves and every other error, to paste into a report; it writes the home folder as `~`, on Windows however a program spelled it.
- A friend who tells of a new season or an event, or thanks you for a wish, stops where it is and says it standing, instead of talking on as it strolls.
- With reduced motion turned on, a pressed flower, tree or gift still answers: it brightens for a moment instead of moving, and nothing falls from it.

### Fixed

- A friend walking toward you grows steadily, instead of shrinking and growing again on the woodland and lakeside places, whose far edge curves.
- A friend strolling on its own walks straight across a place whose far edge rises, instead of bending up toward it and shrinking.
- In the garden workshop friends walk around the tables, the shelves and the bench instead of over them, and reach a desk from behind it.
- Resizing the window in winter no longer leaves a thin pink line across the snow beside a footprint trail.
- Opening **Play** no longer shows a sideways scrollbar on Windows.
- Album cards stand the same height in every row, found or not, and can be chosen with the keyboard: arrow keys move between them, Enter or Space chooses one.
- In a small window the chat is as wide as the other panels and only as tall as the conversation.
- Clicking the first-run card no longer sends a friend walking there.
- Friends on the desktop's grass keep walking in it, instead of wandering a little higher with each stroll until they walk in the air above it.
- Pulling an end of the desktop's grass keeps going when the pointer slips down onto the Dock or the taskbar, or past the screen's side, until you let go.
- Letting go of an end of the desktop's grass no longer leaves its screen taking clicks for a few seconds now and then.
- The desktop follows a screen whose usable area changes while things are out (the Dock hidden or moved, the taskbar resized, a new resolution): the grass moves down to the new bottom, and what is out there takes clicks where it is drawn.
- A flower left on the desktop stays where it was left when it grows or blooms while PlayPets is closed, instead of shifting off its spot or below the floor.
- A click on the sky or the painting behind the field no longer sends a friend walking, and the star pin stands where the friend stops, at the yard's sides too.
- A sapling a friend is on its way to plant counts as spent: the tool strip's count drops at once, and the spot greys when none is left or the yard already holds all its trees.
- In a short, wide window the garden workshop draws friends and gifts no taller than outdoors, instead of almost as tall as the window.
- In a window wider than the place's picture, digging, planting and seeds stay on the picture instead of its blurred sides, and friends, flowers, trees and gifts kept near the yard's edge stand on the picture. On older macOS, the sides are blurred instead of drawn sharp.
- Dragging the window wider into a strip along the screen changes the scene and friends a little at a time, instead of jumping at once.
- In a tall, narrow window outdoors, friends shrink with the picture, so they stay as big next to the cottage.
- A bug, a keepsake or an animal left on the desktop before the update stays where it was left, instead of floating up or sinking now that it is sized by what it is.
- A notice that changes could not be saved shows once, also after the language changes.
- With a tool in hand, no soil is marked over a creature or the lake, where a click catches or fishes instead. Indoors, the strip no longer offers digging or a tree beside the seeds.
- In a small window, whose dock is hidden, the corner button carries the dot for something new in the album and stays in sight while it does, and the hand that shows a new tool points at it.

- A season's or an event's card, and a friend's thanks for a wish, wait while the yard window is minimized and come when it is seen again, instead of playing to nobody. A gift that is due then goes to a friend on the desktop, as it does while the window is closed.
- A gift that comes to a friend on the desktop is marked new in the album, as one found in the yard is.
- South of the equator, summer's card comes once for a summer that runs past New Year, not again in January.

### Website and docs

- The website's and the README's pictures of the yard show it as it is played, without the painted hand that points at a friend until it has been patted.
- The guide's chat and play pages say that friends know what happened in the yard over the last day.
- The guide's play page names **Catch a bug** in every language.
- The landing's event cards show their dates south of the equator beside the northern ones.
- The Desktop mode and Play guides say that a desktop pat counts toward closeness and that a gift can come to a friend on the desktop.

## [1.10.0] - 2026-11-27

### Added

- Daisy, Clover, Pip and Miso walk with real steps: their legs pass each other and their arms swing against them, in every outfit. Walking down the yard they walk toward you, walking up they walk away, and in a game they run, both feet leaving the ground. A flower, a bow or a bag stays on its own side of the body whichever way they go.
- Click open ground in the yard and the selected friend walks there, or the nearest one when none is selected; a ring of bent grass marks the spot until it arrives. A spot on the water moves to dry ground close by, and nothing walks during a game or with a tool in hand.
- A pet's own files can bring walks toward and away from the viewer and a run, like the four friends (`walk-front`, `walk-back`, `run-right`, `run-left` in its game poses).
- The creation skill packs those walks and runs from four more pictures per outfit and draws grey guides for their eight poses (`render-gait-guide`); the website's pet request asks for them, and the kit carries the guides.
- In the footprint book, an animal you have followed three times turns to look: its card shows the whole animal, face and all, instead of its tail, and until then the card says how many more follows are left. At a trail's end it still only shows its tail.
- An animal seen whole in the footprint book comes out of its card once, to the yard and the desktop, like a fish or a keepsake. It hops when you click it, and a friend who visits greets it by name.
- Ten new winter decorations come with the winter lights, one each gift day after Santa: a coquette ribbon tree and a pastel retro tree, each in a small and a big size, a string-light arch, a stack of gift boxes, a wreath stand, a candy cane star lamp, a gingerbread house and a sundries cart. They show from November 15 to January 7, and whenever the yard shows winter. The trees, the arch, the lamp, the house and the cart light up from evening; on the desktop the arch and the lamp switch off and on with a click, and the wreath can hang from a screen's top. The album now has 213 entries.
- The yard moves on its own: light glints on the water (pale stars in it at night), the shadows of clouds pass over the field on a clear day, and tufts of grass sway in the near corners. In the garden workshop, dust drifts in the window's light. Nothing moves with reduced motion, and the small window keeps its corners clear.
- Outdoors, friends do more than stroll, wave and jump: they stop to look at a friend walking by, call a friend over to meet face to face, and sit down for a rest or have a stretch. Each moves its own way: Pip briskly with short rests, Miso slowly with long ones, and Daisy stops to look more often. A pet can bring its own sitting and stretching drawings; without them it strolls instead.
- A strip of grass runs along the bottom of the screen friends come out on, and they stroll on it. Drag the pebble at either end to make it narrower or wider, or double-click a pebble to spread it across the whole screen again. The first few times the grass comes out, the yard's hand shows a pebble being pulled; right-click a pebble to spread the grass across the floor or roll it up. The pebble takes the pointer only after you rest on it a moment, so a quick click in the corner still reaches the window behind. The grass thins while the pointer is over it, and turns to snow in winter when the yard does. Now and then, after you pat, feed or wave to a friend standing on it, a few petals, leaves or snowflakes drift down around the friend and settle; nothing falls in summer or with reduced motion. **Grass on desktop**, next to **Stroll on desktop** in Settings and the tray menu, turns it on and off.
- Any pet can bring its own drawings for digging, planting, showing a find and fishing, as Daisy, Clover, Pip and Miso do, with a set for each outfit it wears. A friend made in the Character studio, imported from a ZIP or a folder, or found in the Codex folder plays them; a pet without them plays its usual rows, as before.

- The yard shows what to try instead of saying it. Until a friend has been patted a painted hand taps it, then the water until the first fishing, and with a tool in hand it taps the ground until the tool has been used once.
- The album shows how a kind is found in pictures, each with one word under it, in up to three rows, each under its tag: **How** (the steps joined by arrows: dig, plant, the hours it takes; for an everyday gift, play, the two days between, the gift), **When** (seasons, times of day, weather; for what comes only at an event, the event's own picture and its dates on a calendar) and **Best in** (what makes it likelier, places by their own thumbnails). A tool's word is the name on its button. Hovering over the pictures shows the sentence, and a screen reader reads it.
- The first time something goes out on the desktop, its notice shows three painted gestures, each with one word: click the name to chat, drag to move, right-click to take it off. The sentence is still read aloud and shows when you point at it.
- A game of Play you finish brings every friend in it closer, as the gift clue always said, and a dig you ask a friend for counts too. A finished game ends with the friends jumping and hearts.
- A card for something found says what kind of find it is: a first one pops with a **New** tag, a rare one wears **Rare** with a gold edge, and a fish bigger than any of its kind you caught before wears **Best ever**. A gift that comes only with an event wears **Rare** too.
- After the first fishing trip the hand keeps teaching: **Play** and then **Dig** until the first dig, **Plant a seed** once you have seeds, and **Album** once something is in it, until it is opened.
- In the album, a fish, a bug or a flower you have not found yet that the yard could give right now wears a green **Now** tag, and the book opens scrolled to the first one.
- Filling a book in the album shows a card of its own after the find that filled it, with the book's name and how many kinds it holds.
- In **Tag**, click whoever is it to hold it still for a moment while the others get away. It can be held again a few seconds later, and a friend who is not it shakes its head.
- **Play** and **Place & atmosphere** have keys of their own, ⌘3 and ⌘4 (Ctrl on Windows and Linux), listed in the menu bar's View menu.

### Changed

- On Christmas night the lit tree glows: a warm halo and a pool of light on the snow breathe slowly, its bulbs twinkle in warm colours and gold flecks drift around it. As it grows, the star opens soft rays and a warm light fills the snow and the friends nearby, and the sleigh leaves a long ribbon of light whose sparkles drift down.
- After rain, a faint second rainbow shows outside the first, and shooting stars glow as they cross.
- Every friend's feet stay where they step: a walk's steps follow the ground it covers, so a friend no longer slides at a stroll or scurries at a walk, and the body rises and falls in time with its steps instead of bobbing on its own clock. A friend looks where it is going before it sets off, turns in an arc, slows into its stop with its feet together, and shows a moment's stand when it turns round. A friend that can only walk sideways strolls nearly across the yard, where its walk looks right. On the desktop, friends walk at a pace for their size and slow into their stops too.
- A friend's name tag no longer stays under it all the time, in any window size. It shows while the pointer or the keyboard is on the friend, while it talks or thinks, when its coding agent is waiting for you or stopped on an error, and during a game. The selected friend is marked by the ring at its feet. Point at a friend and click its tag to talk, as before.
- Friends are a little larger: a new friend starts at **Medium** as its settings say, and a friend at the old first size, between Small and Medium, becomes Medium too. A friend's size is always one of the five in its settings.
- **Friends & settings** sets its three places side by side in every window, and the panel each opens has the same name (**Invite a friend** in Korean and Japanese, **Friends** in English). In a small window, **Always on top** and **Enter fullscreen** each keep their own row and icon, so the switch no longer reads as full screen's. **Language & startup** in Settings has a globe instead of Settings' own icon.
- The **Play** board is titled **Play**, with the selected friend's name under it beside their picture, since the album, the picnic and the group games are not one friend's. Right-clicking a friend says **Play with …** in Korean too ("…와 놀기" in place of "…의 놀이"). In a small window a line now marks each group, and a group's last row sits in the middle, so **Let them chat** is no longer left alone at the left. The Japanese album hint names all four books.
- **Place & atmosphere**: on **Auto**, a small green **Now** tag marks the season, time of day and weather the yard is in. **Auto** weather has its own picture (a weathervane), and **Snow** is drawn so it no longer looks like **Rain**. In a small window each folded row shows the chosen picture beside its word, and the places come before **Import background** and **Background studio**. The dock button's hint names the season too, and **Yard sounds** lines up with the rows above. In Korean the panel is called 장소와 분위기, as in the other languages and its own **Places** section.
- **Friends & settings → Window & desktop**: **Fullscreen** is a switch like its neighbours and keeps its name while it is on. **Stroll on desktop** and **Grass on desktop** show, indented, only while **Show on desktop** is on, as in the tray, instead of standing dimmed with their switches lit. The window's switches and the desktop's stand as two groups, and the two switches whose tooltip only repeated their name lost it.
- **Settings**: every switch sits at the end of its row, as in the menu, and all switches are one size. The folds in **Coding tools** open with the app's chevron, **Copy settings** stays beside a tool's name in a small window when it fits, and the small window's list of sections has no broken rules under it. The startup switch says it starts on the desktop when something is out there, instead of naming a "desktop mode". In the AI connection dialog, the switch for other friends ends its row without a stray line after it.
- **Yard sounds** are quiet between calls: the breeze, rustling leaves, the lake's lapping and the patter of rain no longer play on and on. Now and then a bird sings, cicadas buzz on summer days, geese pass over in autumn, frogs call by the lake on spring and summer nights, crickets chirp on autumn evenings and nights only, as in the album, and a raindrop falls. In the Garden workshop they come softly through the window, with rain ticking on the glass. Between sounds the audio rests.
- In Settings, **Coding tools** shows the tools you use first and folds the rest under **More coding tools**, which names them; a tool moves up once it is connected or has a reacting friend. **Friends & AI** has two groups, **AI connections** and **On their own**, with **Connect an AI** under the list.
- The tray menu opens **Play** and **Place & atmosphere** too, since Windows and Linux have no menu bar, and groups its items: places, the desktop's switches, this window, then settings. In English, the tray and the macOS menu bar name things as the yard does, such as **Invite a friend…** and **Yard sounds**.
- **About PlayPets** shows the version at the end of the name's row and its pages in two groups, Help and Project, so every page fits a large window without scrolling.
- A copy from Microsoft Store updates from inside the app: **Update with Microsoft Store** has the Store download and install the new version, with its progress and Cancel in Settings and on the yard's update button, as the other copies do. PlayPets closes for a moment and opens again. Where the Store will not do it from the app (it wants Wi-Fi, the battery is low, or it fails), its PlayPets page opens as before.
- Daisy looks about 11 or 12 now, with longer hair and new clothes in cream and butter yellow: a cardigan over a yellow dress in spring and autumn, a sundress and headband in summer, and a honey coat and scarf in winter. Every pose, game and outfit has the new look, and so does her page in the Character studio.
- The yard's panels look like part of the garden: **Play** is the honey-gold button in the dock, as tall as the dock's other buttons with its word a size larger, its panel shows the friend it is for with painted pictures beside each game, the album opens as a book with ribbon tabs and shows the chosen card large on its left page, and the menu for a friend or a thing in the yard is a bar above it with its name and, for a friend, its hearts. Every panel, Settings, a friend's sheet, every dialog, the window buttons and the first card of an empty yard sit in the same cream paper and honey-wood frame with no green left over from the old look, every Close at a panel's or a dialog's corner is the same round wooden button with the same size of ×, a notice's or a card's Close is a plain × inside its frame and grows to touch size on a touch screen, the album's Close keeps a dark edge on its wooden cover, titles share one ink with a painted vine after them, an album card not found yet is a pencil outline, and name tags and speech bubbles, in the yard and on the desktop, are written in the paper's brown. A speech bubble steps aside when a panel opens over it.
- Friends standing on the desktop rest a little longer between their idle gestures, which halves the CPU those gestures use. For a minute after you point at one, hold it or pat it, or after it gets news, it is as lively as in the yard.
- The yard and the desktop use less CPU while friends move: each step of a friend is drawn from pixels kept ready, where it decoded the friend's whole picture again, and news waiting under an open panel no longer measures the yard every second.
- The dock's **Play** brightens where it stands under the pointer instead of rising out of the dock, and the line between it and **Friends & settings**, and after a new version's chip, is gone; each part of the dock is rounded alike.
- An album card now brings back what it set out, from the same place. Found once, **Set out** turns into **Put back**; found more often, **−** and **+** take one in or set one more out, up to how many you found and the yard's room, with how many are out between them. The buttons stay where they are, so pressing again at once, by mouse or keyboard, keeps working. Gift cards work the same way.
- The small screen button on an album card stays lit while that kind is on the desktop; press it again to take them all off the desktop, and they stay in the yard.
- Every notice along the bottom of the yard has a close button, and one without **Undo** also closes with a click anywhere on it. A notice with **Undo** closes only from its close button, which keeps the removal, so a click that misses **Undo** saves nothing. Neither these notices nor the card for something found get their words selected when you drag.
- The gift box above the album's Gifts book is gone: a gift waiting for room is set out from its own card, and a friend's memento shows its heart on the card, with the friend's name when you point at it.
- The yard holds 12 of every kind: friends, gifts, flowers (was 24), trees (was 6), and fish, bugs and keepsakes set out from the album, which no longer take gifts' places. The desktop shows up to that many of each. Flowers you already planted beyond 12 stay.
- Gifts that arrive while the yard is full wait in the album without a limit, one of each kind, so friends keep bringing them.
- In the Wild garden, friends walk all the way back across the meadow left of the pond, where ferns and boulders used to stop them, and look smaller the farther back they go.
- The outdoor pictures meet the sky in a smooth edge: treetops, hills and the meadow's line no longer show a pale, stepped outline.
- The little Christmas tree is redrawn in gold and cream, in the yard and on Christmas night. Its ornaments stay on its twelve hooks.
- A winter trail now ends on the open snow in front, where its bush stands out instead of hiding among the bushes painted in the back. The sparrow and the magpie sit behind the bush's snowy top with their tails up, and the bush and the bare twigs stand in a soft drift of snow.
- The menu calls the friends' panel **Friends**, as the tray and the menu bar do, and **Enter fullscreen** looks like the switches beside it. In a small window the corner button is named **Yard menu** for screen readers. The first row of **App updates** in Settings says PlayPets and its version, instead of repeating the section's name.
- In a small window, each album card shows where to look in pictures with one word each, as the left page does in a large window, instead of a sentence.
- In a low window, **Play** draws each tile's picture beside its word, so the board stays within two thirds of the window and every name stays whole.
- The tool strip at the bottom is one row of tools and Close at every window size. What a tool does is shown by the hand on the ground rather than a sentence, and the sentence is still read aloud. The hand taps open grass, never a friend standing there.
- An album card's number and its **Rare** mark are small matching paper tags in the top corners of its picture, Rare with a painted gold star, on the card and on the left page alike. A rare card not found yet no longer draws a second frame inside its own. A keepsake's heart is a painted heart on a paper tag of the same kind, in the album and in the yard, where the letter waiting in the mailbox is a painted envelope beside it. Every dot that marks something new is the same size with a paper ring, so it shows on the honey **Play** button and in dark mode.
- Every book in the album has its tab from the first day. A book with nothing in it yet shows a sealed card that rattles when pressed, and a ? instead of a count.
- The album's Close sits on the wooden cover at the end of its tabs, so the pages hold only the books, and the album opens with the keyboard on the book's tab.
- The album's right page is a column of its own: its line and its cards start at the top whatever the left page holds, so a long clue no longer pushes the cards down.
- While a tool is in hand, news moves up into the sky, out of the way of the hand and the friends. In a large window a card shows its picture and name, and its sentence when you point at it; a fish's size and a bug's count stay in view.
- The tool in hand and a pressed **Play** action wear a wooden rim that pointing never gives, so it is clear which is chosen.
- **Place & atmosphere** shows seasons, times of day and weather as pictures, each with one word, fits without scrolling in a short window, and its sound is a switch like the others. A place's description shows when you point at its card.
- Speech bubbles are larger with a tail pointing at the friend who speaks, menus that open from a control are on the same paper as the yard menu, and the friends to bring into a talk are pills that fill when chosen.
- A friend's name tag shows a small plug when an agent reports to it, instead of the agent's name. The friend panel hides the AI picker once the friend has an AI, shows the keyboard hint only before the first message, and says what the next level of closeness brings without counting points. The friend's ID shows only when an agent reports to it.
- Invite shows bigger portraits without a line under each, and the built-in pets have no **Open folder** button.
- Plainer words for the AI connections, the game's limits (enough digging for a day, too many finds out of the album, a spot that cannot be dug), the letter, start at login and updates. A letter is deleted with a trash button.
- In hide-and-seek a wrong guess shakes the spot with a ?, and reeling in too early shows on the float instead of in a notice.
- The first card of an empty yard has the starter friends on framed cards that lift under the pointer.

### Fixed

- Every tree that grows counts in the album, so a kind grown twice can be set out twice with **+**, and an album from an earlier version catches up with the trees grown in the yard.
- The album's tabs stay in one row in a window just above the small one: where the names do not fit, each tab shows its picture and count, so the last books, Secrets among them, are no longer cut off. Secrets has its own painted keyhole and night-blue ribbon. A book with a new find carries a dot on its tab until it is opened, and the album opens at the latest one.
- A friend's right-click menu has Friend settings, under a painted profile card, so its name and personality are two clicks away instead of through Talk and the friend panel's own menu. On the bar it says only Settings, so the row still fits a narrow window in Japanese.
- The small window's corner menu button has its dots in the middle of its circle, and the friend in the Play board's portrait sits in the middle of its circle instead of to the right.
- In Japanese, the album breaks a line between phrases instead of inside a word, so a card's record no longer ends with a lone kana on its second line.
- The large picture on the album's left page is drawn from the full painting instead of the small card picture stretched to two or three times its size, so it is sharp, outlines of kinds not found yet included. Its hint wraps in even lines.
- With the yard full and every everyday gift out or waiting, friends still bring an event's own gift the first time and their memento, which wait in the album as before.
- **−** on a tree's album card takes back a tree from the place you are looking at first, and a copy you already removed in the yard, its **Undo** still showing, is no longer removed a second time with an error later.
- The small screen button on a Christmas gift's card waits while the gift is out of sight for the season and says when it shows, as the desktop leaves it out too. One already on the desktop can still come off.
- In a window 280px tall or less, Settings and Invite keep their title row instead of laying Back, the size button and Close over their first lines, and the list of settings sections scrolls when it is taller than the window. A chat opened from the menu there keeps Back apart from the friend's menu and shows the friend's name. **Bring friends in** is at least 24px tall.
- The × on the round Close of the side panels, the dig tool and every dialog sits in the middle of its circle; on macOS and Linux it sat a little high, and on the smaller panel buttons 2px to the right. In a narrow window Close stays round.
- A friend's menu no longer paints a pale patch inside itself above its point, and the point is the frame's own wood. It also opens above what the friend is saying instead of over the line. Its name plate joins the frame as one piece instead of reaching into the menu, and closeness shows its empty hearts as outlines, so you can see all five.
- **Place & atmosphere** is as tall as what it holds, so Weather and the yard's sound show without scrolling at the window's usual size. In a shorter window the places sit in one row that scrolls sideways.
- A card already on show, such as an event starting, steps aside when the friend panel or Settings opens over it, instead of covering the chat box, and comes back when the panel closes.
- The winter question waits while the friend panel, Settings, a menu or a tool is open, and is asked once they close, instead of opening over them.
- News in an empty yard waits instead of covering the welcome card.
- In a small window the friend panel still shows how close the friend is, as its heart and name beside the relationship.
- In a short window the menu's three places sit side by side, so **Close window** and **Quit** fit without scrolling, and the album's large picture is smaller, so a kind's hint fits under it.
- Text buttons such as **Cancel** in a dialog have room around them, so they are easy to press.
- An invite card's keyboard focus ring is drawn inside the card, so the shelf no longer cuts it into two bars.
- In Japanese, an event's title on its card breaks between phrases instead of inside a word.
- In Japanese and Chinese, an event's card and the question that deletes an AI connection no longer put a space between their sentences.
- A friend's settings show its relationship chosen; the cards could open with none chosen.
- In a small window Back sits before the title instead of beside Close, and a friend's ⋯ menu opens under its button instead of over it.
- In Japanese, the yard menu, the choice cards and **OpenAI互換サーバー** keep their words whole.
- When two speech bubbles stack, the upper one's tail no longer touches the lower one.
- Clicking the yard no longer draws a dark focus ring around it; the keyboard still gets a light one.
- A friend is picked up only where it is drawn, and a little around it, in the yard and on the desktop: a click on the empty space beside or above it reaches what is there, on the desktop the window behind.
- Winter trails keep to the near snow, so their prints no longer run up over the bushes and trees painted at the back of the field, and prints farther back are smaller, as friends are.
- The marks over friends (hearts, sparkles, a question mark) and the checks in menus are drawn pictures, so they look the same on every system instead of in each system's own font.
- The sky shows through between the leaves and treetops of every outdoor place, where small patches of white were left; snow and blossom stay as they were.
- A friend sent to the desktop while its window is still opening shows there, instead of staying invisible until it next moves.
- In a large window the menu keeps **Invite a friend** on one line with wider system fonts, as on Linux.

### Security

- Update url to 2.5.9, so a web address made of nested `blob:` addresses can no longer overflow the stack (RUSTSEC-2026-0592).
- Update cookie to 0.18.3, whose private cookie nonces could repeat in processes that fork (RUSTSEC-2026-0594).

### Website and docs

- The website wears the app's cozy look: cream paper, honey-wood frames and a warm night theme. The landing opens on the yard itself, shows friends stepping out onto the desktop to keep you company while you work, and moves the Codex pet comparison lower as a short block. The link previews and the README banner say the same.
- The landing's film shows a friend walking to a pressed spot of grass and a game of tag before the dig and the fishing.
- The character and background studios look like a cozy workshop and walk you through four steps: pick, describe, take the kit to your AI tool, import.
- The install page lists what each system needs and puts the download in a framed card.
- The guide uses the app's current button and menu names in every language.
- The README is shorter and leads with what PlayPets is.
- The guide says when a friend's name tag shows, now that it is not always there: point at a friend to talk, and a friend whose agent waits for you or failed shows its tag by itself.
- The settings guide lists About's pages in its two groups.
- The settings and coding agent guides describe the two groups in Friends & AI and where the other coding tools are.
- The settings guide lists the tray menu in its new order, and **Play** and **Place & atmosphere** in the macOS View menu and the shortcuts.
- The play guide calls the time and weather choices **Auto** as the app does, and says what the **Now** tag marks.
- The play guide describes **Fullscreen** as a switch, and the desktop guide says **Stroll on desktop** and **Grass on desktop** appear under **Show on desktop** once it is on.
- The play guide says the yard is mostly quiet and names the calls of each season, and that indoors they come through the window.
- The play guide's table of games says that clicking whoever is it in **Tag** holds it still for a moment.
- The guide's install and settings pages say that a Microsoft Store copy now updates from inside the app, with its progress.
- The README and the guide count the album's 213 entries and 41 gifts, and the guide describes the new winter decorations.
- The site's album guide says a gift that comes while the yard is full waits on its own card, no longer in a gift box.
- The play guide says an animal followed three times turns to look and shows its face in the footprint book, and can then come out to the yard and the desktop; the desktop guide says it hops when clicked.
- The chat, play and settings guides call the menu's first item **Friends**, as the app now does.
- The background studio starts from the app's own places: the garden kit from the Wild garden, an open meadow with no house, and the interior kit from the garden workshop, with its glass where the workshop has it, in place of the living room the app no longer has. Its cards load small pictures, about 300 KB for all three instead of about 10 MB.
- A background kit's request asks only about what its layout has: water and a fishing spot by the lake, a see-through sky outdoors, glass panes indoors. It names the app's own menu, **Place & atmosphere → Import background**.
- The Character studio, its kit and its guide ask for a friend's game poses too: four more pictures per outfit, which the kit's script packs and draws on a sheet to check. A starter friend downloaded from the site brings its poses, so it plays as it does in the app.
- The character studio and its kit say how to import a pet ZIP without the old note on versions before 1.4.0, and a kit named in Korean, Japanese or Chinese is saved under its starter's name, such as `my-clover-creation-kit.zip`, instead of `my-pet`.

## [1.9.0] - 2026-11-20

### Added

- A flower or tree you have found can come out of its album card again, fully grown and free, as many as the yard has room for (24 flowers, 6 trees): Set out puts it in the yard, and the small screen beside it puts it on the desktop too. It works in any season, and a tree shows its season's leaves.
- Gifts on the desktop answer: the lantern and the campfire light up from evening by the computer's clock, a friend that strolls to a bench, swing, hammock, stump or picnic blanket stands on it, and a click spins the pinwheel, swings and rings the wind chime, or switches the lantern off and on until the time of day changes. With reduced motion nothing turns, but the light still switches and the chime still rings.
- A fish, bug or treasure you have found can come out of its album card on its own, with no container or shadow: Set out puts it in the yard, and the small screen beside it puts it on the desktop too, as many as the yard has room for. A fish floats a little and, clicked on the desktop, swims a turn with a few bubbles; a firefly glows from evening.
- The desktop's edges come into play. The wind chime and two new gifts friends bring, a hanging flower pot and a wooden mobile, hang from the top of a screen on a cord when set down near it, and swing when clicked.
- Eighteen new entries join the album, now 203: the hanging flower pot and the wooden mobile among the gifts; eight flowers, two for each season (lily of the valley and peony, rose and lily, marigold and Japanese anemone, poinsettia and amaryllis); four trees to plant (lilac, silk tree, sweet osmanthus and holly), each with its own look in every season; and four keepsakes to dig up (a heart locket, a rare tiny perfume bottle, a pearl ribbon clip and a seashell mirror).
- Every find out on the desktop answers a click its own way: fish swim, butterflies and moths flap, dragonflies dart, fireflies blink, beetles and crickets hop, keepsakes sparkle, the heart locket sways and the perfume bottle gives a little spray. With reduced motion nothing moves, but the spray still sounds.
- A fish out of the album is drawn by its length, from a tiny killifish to a big sturgeon, in the yard and on the desktop.
- A friend who visits a find out names it, in the yard and on the desktop.

### Changed

- Seven keepsakes are redrawn to sit with the newer ones, each still the same find, and the app carries 1.3 MB less keepsake art: a porcelain shard with a painted flower and a gold rim, a mint bottle cap with a little heart, a mint-and-cream toy robot, a gold filigree crown with three pearls, a warm gold coin tied with a red thread, a key with a heart-shaped bow and a flower-shaped mother-of-pearl button. The shard is called a porcelain shard in English, Japanese and Chinese.
- The winter lights start on November 15 instead of December 1, as people start decorating early: the lights on the trees, the gifts friends bring (the Christmas tree, then the baby reindeer, then Santa) and the question about showing a winter yard all come from then. The three gifts show in the yard and on the desktop from November 15 to January 7. Ornaments hung from November 15 stay up through December, and the next tree starts bare on the next November 15.
- The year-end letter has a longer season: your closest friend writes it on the first day you open PlayPets from December 15 to 31 (was December 26), and brings your answer back on the first day from January 1 to 15 (was January 7). The letter can be read again until January 15.

### Fixed

- Wide keepsakes such as the crown, the bottle cap, the wooden whale and the acorn teacup stand on the ground where they are set out, in the yard and on the desktop, instead of hovering a little above it.

### Website and docs

- The README and the guide count the album's 203 entries, and the guide says how finds on the desktop answer a click.
- The guide gives the winter lights' new dates, November 15 to December 31, and the year-end letter's, December 15 to January 15.
- The guide and the landing in every language say that a found flower, tree, fish, bug or keepsake can be set out again from its album card, and how gifts on the desktop answer and hang from a screen's top. The guide counts 31 gifts, 23 of them ordinary, and 29 keepsakes, and lists the new flowers and trees.

## [1.8.7] - 2026-11-19

### Changed

- A friend standing still mostly stands and does its little idle gesture now and then, at its own moments, instead of fidgeting nonstop; friends no longer move in step with each other.
- A friend looking at the pointer turns toward it a step at a time and leans a little that way, instead of jumping to face it.
- Walks speed up from a stand and slow into their stop, and the friend leans with the change of pace.
- A carried friend is lifted off the ground and swings with the pull, its feet trailing; let go, it drops the last bit and lands with a small squash. A jump lands the same way. A drag the system cancels sets the friend back down without the drop.
- Friends in the yard have a soft shade on the ground under their feet, which shrinks while they are lifted and stays level while they lean.

### Website and docs

- Friends standing in the website's yard and desktop previews do their idle gesture now and then, each at its own moment, instead of fidgeting nonstop.

## [1.8.6] - 2026-11-18

### Changed

- Friends walk at an easy pace measured in their own steps, and stroll a few steps at a time, the same in a small window and on a full screen, instead of hurrying across a wide window.
- A friend's name tag shows its name without hearts; how close it is shows in the Friend panel.
- Album hints say what finding a kind takes: seeds, saplings and keepsakes come from digging, a flower blooms 4 hours after planting and a tree grows up in 12, a snowman is built once a day in a winter yard, a blossom, firefly or harvest gift also needs the yard to show that season, new prints come every day and new snow covers them, and a spring shoot stays about 6 hours. Each condition listed for a tree or keepsake helps on its own.
- The album opens on its books, without the introduction above them; each card says how to find its kind.
- Games keep the same pace in any window: hide-and-seek and tag go a little quicker than an errand instead of racing across a full screen, friends watching a snowman walk over like on an errand, and a parade walks at a stroll with friends a body and a half apart, so they no longer bump into each other in a small window.

### Fixed

- Resizing the window keeps the bugs, falling leaves, petals, rain and stars that are out, moved to where they now lie, instead of putting different ones in their place.
- A dig cut short by resizing the window still says what was found; before, the find went into the album without a word.
- Resizing the window during a picnic moves the cloth with the yard, and friends still on their way head for their seats around it.

### Website and docs

- The guide's Closeness section says the Friend panel shows how close a friend is, since name tags no longer carry hearts.

## [1.8.5] - 2026-11-16

### Fixed

- Friends say only their words, without a long action in brackets or between asterisks before what they say, as if they read out a script's directions.
- Friends no longer guess whether you are a man or a woman and call you older sister or older brother; they use what you set in "What it calls you", or a neutral word.
- The footprints and the snowy bush at a trail's end shrink with a smaller window, as the friends do, instead of staying as large as in a full window.

## [1.8.4] - 2026-11-16

### Changed

- Planted trees stand in every outdoor place, as flowers and gifts do, instead of only in the place where they were planted. The yard holds up to six; trees planted before in several places all stay.

### Fixed

- Flowers and trees in the yard can be planted and moved as low as gifts go, just above the dock, instead of stopping higher up than friends walk.
- A tree or a flower at either side of the yard shows whole instead of half off the window, as gifts already did; its fruit and the friends who visit it stay under it.
- A flower or a tree placed low in a small window no longer stands below the floor of a larger one or of another place.
- A tree, a flower or a gift with a friend behind it stays in sight and shows the friend through a soft window, instead of fading almost away.
- A tree or a flower on the left of the yard, under the house for one, no longer disappears in the morning, the evening, the rain or at night on macOS; it was still there to drag, only not drawn.

### Website and docs

- The garden guide says trees stand in every outdoor place, up to six.

## [1.8.2] - 2026-11-16

### Fixed

- Gifts, flowers and trees out on the desktop stay where you put them, as friends do, instead of always dropping to the bottom of the screen. The first time out, they still start along the bottom.
- Friends, gifts, flowers and trees out on the desktop come back onto a screen when one is unplugged or its size or Dock changes, instead of staying out of sight until the app restarts; a tree that grows near the edge of the screen stays on it.

### Website and docs

- The landing's tree card says grown fruit trees drop fruit for a friend to pick up, and the coding tools on the first screen end with "and more".
- On phones, the Japanese landing's coding agents section fits the screen instead of running off its right edge.
- The site's footer separates its links with commas instead of middle dots, and the Chinese and Japanese landings use one word each for friends, the yard and digging.
- The desktop guide says friends and things on an unplugged or resized screen come back onto one that is still there.

## [1.8.1] - 2026-11-15

### Added

- Grown trees have a moment in their season: in winter friends sometimes walk over to a red plum in bloom to smell the blossom; fruit trees drop their fruit in the season it shows (a chestnut's burrs, acorns and persimmons in autumn, figs and the red plum's green plums in summer, yuzu in winter), and a friend picks it up when you click it, with a special line for the day's first of each.

### Changed

- The red plum is drawn fuller, with crimson blossom along every branch in winter and green plums in summer.
- Friends out on the desktop use less CPU while they stand about: the desktop is drawn only when a friend's picture changes, not ten times a second, and with reduced motion not at all until something happens; the app also checks where the pointer is less often while it is far from them.

### Website and docs

- The guide's trees section describes the red plum's visits and the fruit that fruit trees drop.

## [1.7.2] - 2026-11-14

### Added

- Eight new trees to plant (wisteria, Korean fringe tree, fig, golden rain tree, chestnut, red plum, yuzu and juniper) and eight new flowers to grow (bleeding heart and pasque flower in spring, daylily and hollyhock in summer, buckwheat and gentian in autumn, flowering kale and winter heath in winter), so the album holds 185 entries.

### Changed

- The cherry tree's autumn and winter, the maple's, birch's and dawn redwood's winter and the crape myrtle's spring are drawn again, each on its own tree's trunk, and the grown pine is now a Korean red pine.
- Show on desktop answers at once: a friend, gift, flower or tree sent out shows on the desktop right away, also when nothing was out before or everything just came back in.
- The yard opens sooner and stays lighter while friends talk, coding agents report and the pointer moves, and a long conversation with a friend opens at once on its latest lines, with earlier ones coming in as you scroll up.
- Friends keep walking smoothly when the computer slows its timers (Windows on battery), and the yard's backdrop and weather stay sharp when the window moves to a screen of another resolution.
- Patting a friend, picking a scene, moving things in the yard and the tray's switches no longer wait for the save to disk, and time together with many friends is saved once instead of once a friend, so the yard no longer stutters every ten minutes.
- With imported backgrounds the app starts sooner and uses less memory: a background's pictures are read only when its place or its card is shown.
- The album opens each book at once: gifts, keepsakes and trees no longer pause for a moment the first time they are shown.
- Hidden to the tray or minimized for a while, the yard uses less memory, and it is painted again as it comes back.
- Friends out on the desktop use less CPU while you chat with friends, pat them and change things in the yard, most of all on Windows with more than one screen: each desktop window now hears only what it draws.
- The yard window waits up to three seconds for the yard to be drawn before it opens, so it shows empty less often while the app starts.
- On Windows, a still yard asks less of the computer, most on one without a graphics card: the clouds drift a pixel at a time.

### Fixed

- Started with the computer and kept in the tray, the yard no longer flashes on screen first, and no longer keeps moving where nobody sees it.
- The first time the app opens, its window is in the middle of the screen instead of in the top-left corner.
- In a small window, Invite opens at its full width again instead of as a thin strip.
- In the smallest window, a conversation keeps room for its lines, and a long friend name ends in an ellipsis instead of running under the menu button.
- In a small window, the first-run card shows all four starter friends whole instead of cutting off a row.
- In a small window, Play shows every game whole, three to a row, with each name on one line instead of broken in the middle of a word.
- In the smallest window, the question before sending a friend away shows everything it warns of, even for a friend with a long name.
- In a small window, the window's own buttons no longer come over an open panel's title and Close while the pointer is on the panel.
- In a small window, the next-steps card stays clear of the corner button, and its Hide this is easier to press.
- On the desktop, a long line in a friend's bubble ends at its ellipsis instead of showing half of the next line under it.
- A name tag with a coding agent has room for both names instead of cutting both, and friends at the front stop with their name tag above the dock instead of behind it.
- With a tool in hand, friends at the front step up out from behind its strip, so they and their names stay in sight.
- A friend's coding agents read "Reports from Claude Code" instead of "Reports from, Claude Code", and alike in Korean, Japanese and Chinese.
- The dock shows the place's whole name ("Garden workshop, a sunny day") where the window has room, instead of cutting it short.
- Friends' speech bubbles stay inside a small window: when several friends talk at once and there is no room above, a newer line waits until the one it would cover has had time to be read, then takes its place; a letter waiting to be opened stays.
- Crickets, fireflies, rain and snow pass under friends' name tags and lines instead of over them.
- The numbers on the album's cards are easier to read, in light and dark mode.
- The hearts on a friend's name tag are drawn at the size of the name, so how close you are reads at a glance.
- The wooden whale you dig up shows its whole tail.
- A friend with a long name tag no longer stops with the tag under the dock or the corner button.
- The keyboard focus ring looks the same everywhere, in the scene menu, the Play panel and the album too.
- A friend standing behind a tree, a flower or a gift no longer vanishes with only its hat showing: what covers it fades while it is there.

### Website and docs

- The guide lists the eight new trees among the saplings to plant, and the guide and README count 185 album entries.

## [1.7.1] - 2026-11-13

### Changed

- Friends walk smoothly in the yard and on the desktop instead of in small hops, a walk no longer starts with a jump, and their legs keep an even step.
- Butterflies, dragonflies, fireflies and falling petals and leaves move smoothly, and wings beat without flickering.
- Gifts, flowers and trees farther back look smaller, as friends do, so a swing at the back no longer looks bigger than the house.
- Gifts, flowers and trees stand on their feet: no gap under them, and a soft shadow under each leg of a bench or a swing.
- Gifts, flowers and trees take the morning, evening and rain light of the place, as they already took the night's.
- In the Garden workshop, gifts keep to the size of the room's own furniture and cannot be set down inside it.
- Gifts, flowers and trees out on the desktop come down to the bottom of the screen when you let go of them, instead of staying in mid-air.

### Fixed

- Trees, flowers and gifts placed at the back of the Hill garden stand on the lawn, not in the hedge behind the big tree or in the flower bush at its left edge.
- When a place's picture cannot be loaded, friends, plants and gifts move onto the painted land at once instead of floating over it until the yard changes.

## [1.7.0] - 2026-11-12

### Added

- A new place for friends who help a coding agent: the **Garden workshop**, a glass-roofed workshop. A working friend sits at one of two long potting tables, a friend waiting for your approval stands by the bell at the front, and one whose agent is done rests by the tea table. The sky, the time of day and the weather show through its glass.
- With or without a coding agent, friends in the Garden workshop now and then sit down at a table to read, have tea together or rest by the bench, then stroll on.

### Changed

- The Garden workshop replaces the Cozy living room, so there are four places. If the living room was your place, the app opens the workshop. Flowers stand in pots there, and rain and snow stay beyond the glass.
- A friend's agent state dot sits in its name tag, beside its name, instead of by its head.
- In the Garden workshop, friends grow with the room in a large window, so the furniture never looks up to twice as big next to them at full screen.
- Seasonal events come on any day when you pick the season yourself and the scene fits: a clear spring morning or day brings the cherry blossom festival, a clear summer evening or night the firefly nights, a clear autumn night the harvest moon, a winter evening or night the winter lights, and a winter morning the New Year. Their dates still bring them on their own, and the gifts they bring still come only on those dates. The album says which scene calls up the golden firefly and the moonlight carp.
- A friend linked to a coding agent shows what the agent is doing: it stays put while the agent works or hits an error, comes to the front of the yard when the agent waits for your approval, and goes back to its own place and strolls again once that is over.
- New pictures for the three outdoor places. The Hill garden's cottage has a sage-green roof and its low wall is gone, so the garden opens toward the lake. The Lakeside cottage gets a stone terrace beside its dock. Spring, summer, autumn and winter now share one calm tone: the lawn stays the same gentle green from season to season instead of turning bright in spring and dark olive in autumn.
- The Stone courtyard is now the **Wild garden**: an open meadow with a pond, a little waterfall and a big oak, with no buildings or walls. If it was your place, it opens as the Wild garden.
- Friends walk wherever the picture shows ground: up to the cottage doors and steps and onto the Lakeside cottage's terrace, never into the water. Flowers, trees and gifts can go there too, and a dragged one stays under the pointer there as well.

### Fixed

- Baubles hung on the Christmas tree sit on its painted baubles or in the gaps between branches, at the painted baubles' size with a thin rim, instead of floating over the needles. The grand tree's baubles take the places of its painted ones.
- Gifts that stand on the grass or the snow, such as the bench, the scarecrow, the lantern, the tent, Santa and the baby reindeer, cast a soft shadow on the ground instead of floating over it.
- At night, gifts, flowers, trees and the bush at the trail's end take on the night's blue instead of turning grey, and white things such as the snowman stay a pale moonlit white.
- The birds peeking out of the bush at the trail's end are drawn at a bird's size next to it.
- A lantern or a campfire at night lights a warm pool on the ground under it, and the snow around it no longer turns grey.
- The fishing float sits in the water with a ripple at its waterline.
- With reduced motion, the sleigh over the moon on Christmas night is a dark blue shape against the moon instead of a black sticker.
- Fireflies in the yard are mostly their light, a soft halo with a warm-white heart, over a small body that shows as the light fades, instead of a long beetle with a faint glow. Each kind keeps its own colour, size and blink.
- Fewer, quieter fireflies: a handful on a full yard and one or two in a small window instead of nine whatever the size, up to eight on firefly nights instead of twenty-two. Each glows as a soft halo around one bright point, and about half are lit at any moment, so they no longer wash over friends and gifts. The Firefly nights announcement and the guide now say more fireflies, not many more.
- A friend holds the bug net in its paws and leans it out under its face, instead of the handle starting behind its hip. A friend from an imported pet file holds the fishing rod in front of its body too.
- A friend whose agent is already working, waiting or done takes its seat in the Garden workshop as soon as you go there, and lets it go when you leave for another place, instead of waiting for its agent's next report.
- On a harvest moon night the moon is a whole round moon, instead of tonight's phase drawn large.
- Dragging a planted tree no longer slows down in a garden with many plants and gifts.
- A flower you drag stays right under the pointer instead of trailing behind it and jumping to the spot when you let go. A flower or a tree in your hand stops swaying where it leans and sways on once it is put down, and trees and flowers no longer all jump in their sway when something new appears in the yard or goes away.

### Website and docs

- The guide is easier to scan: the Garden workshop compared with the gardens in one table, weather moments in a table, rules as bullets and steps, and the same headings and tables in every language. It says the agent dot sits in the name tag, lists Grok Build, Qoder and Kimi Code, names daytime beetles and grasshoppers, and calls the creator page Character studio everywhere. The landing says more fireflies, not many more.
- The guide lists the Garden workshop in place of the Cozy living room, says where a friend goes for each state of its agent, and shows the state dot beside the name. Its living room picture is gone.
- The website's place picker shows four places, with the Garden workshop's day sky through its glass, and the site and README count four places.
- The landing's seasons and the yard's own moments read as recipes: what has to come together (season, time of day, weather, a gift out in the yard, a Play menu item) as small chips, then what happens in one short line. Christmas night shows its two steps: the tree that grows, then the sleigh.
- The Korean and Japanese landings also name the app in their own script, the Chinese landing calls it a desktop pet in the words people search with, and each landing says it is a Desktop Companion you leave running, in Steam's own words for that language.
- The site, the guide, the Studio pages and the README call the third garden the Wild garden, and the share pictures and the macOS installer show the new Hill garden.
- The landing shows the four places in their new pictures, each with a line about it, and its coding-agent list, closeness and privacy sections have their spacing back.
- The creator studio shows what the work rows (`working`, `waiting`, `done`, `error`) make a friend do in each place, and the background studio compares the built-in places with your own background in a table. Requirements and steps are short tables and lists.

## [1.6.1] - 2026-11-12

### Added

- A flower or a planted tree can go out on the desktop: right-click it in the yard and choose **Show on desktop**. It grows there as in the yard, a grown tree wears the yard's season, and friends strolling on the desktop walk over to it.
- Flowers can be moved: drag one, or use the arrow keys on it. It keeps growing where you put it.

### Changed

- Right-clicking a flower or a planted tree opens its menu, with **Show on desktop** and **Pull up** or **Remove**, instead of pulling it up at once. **Delete** still pulls it up at once, with Undo.
- Friends farther back in the yard look a little smaller, bob along as they walk and settle as they stop, and no longer stroll onto a tree or a flower.
- Friends walk all the way down to the foot of the yard, with their name tags still in view, and do not stop behind the tools in the corner.
- Outdoors, trees and flowers sway in the breeze. Indoors, and with reduced motion, they stay still.
- A double-click on a friend is two pats and no longer opens the conversation. To talk, click the friend's name tag or choose **Talk to** from its right-click menu.
- In a small window, a new find's card takes one line: its name, a short "New" and its album button. The card still puts itself away on a click or after a while, so Close is left out there.
- Planting a tree shows the sapling in hand as one button, and it opens a list of only the saplings you have. The tools stay one row however many kinds you find, and the list no longer covers the ground.
- A flower keeps its kind a surprise until its bud shows: a seed, a sprout or leaves is "a flower yet to show", and pulling one up does not tell either. Finding a seed and the seed tool now say that the season it is planted in picks the flower.
- Panels come in three sizes: Place & atmosphere, Play and Friends & settings share one width above the dock, a friend and Invite share one sheet width, and Settings is a smaller sheet that keeps one size from section to section, in small windows too.
- A panel chosen from the right-click menu opens in its usual place above the dock instead of at the pointer.
- Settings over a wide window keeps the keyboard inside it, and Back shows only where there is a step to go back to.
- Text is never smaller than 11px: badges, counts and notes that were 8 to 10px grew to the smallest readable size, and the other sizes settled on one scale.
- Coding tools opens with one sentence, and how connecting works waits behind "What connecting does". In Friends & AI, the button to connect an AI comes before the list.
- In a short window, the message box keeps its own line, so its hint and the AI's name show whole.
- In a small window, a friend's status shows under its name when the window has room for the line.
- On a touch screen, Settings' sections, the right-click menu and the friend picker keep 44px targets in small windows too.
- A built snowman wears its scarf wrapped around its neck, redrawn as worn, and its hat on top of its head, a little askew, instead of a scarf laid on its chest and a hat pulled down to its eyes.
- A snowman can go out on the desktop too, from its right-click menu. Out there, a snowman wears its scarf, hat and nose and the Christmas tree its ornaments, as in the yard; before, the tree went out bare.
- The Christmas tree, the baby reindeer and Santa show whenever the yard shows winter, not only from December 1 to January 7, and ornaments can be hung on the tree on any day it is out.
- Christmas night no longer waits for December: a snowy evening or night in a winter yard grows the tree on any day. It grows again each time the snow comes back, a sleigh crosses the moon each time, and a tree out on the desktop grows along with it.

### Fixed

- A tree or a flower takes a click only where it is drawn, so a gift, a friend or the ground showing through its empty corners can be clicked.
- The rainbow's end now glimmers only on ground not dug that day, so a dig there always finds something instead of saying the spot was already looked at, and it stops glimmering once dug.
- In the album, the trees book counts the trees you grew in its own words instead of a flower's, and a gift's line says it was received instead of always saying it is in the yard.
- In a small window, the dig and planting tools no longer cover the ground they aim at: they sit in one row up in the sky, so any spot of ground can be chosen. Before, a window about 360 by 240 or smaller left none of it to click.
- In a small window, the dig and planting tools no longer run into each other in English or Japanese.
- The keyboard focus ring on the buttons in Play and Friends & settings is drawn whole instead of cut at the panel's edge.
- In Japanese, the Updates row in Settings no longer runs the current version into the Check for updates button in a small window.
- In the narrowest windows, Import background and Background studio stay on one line over the gallery, and Invite's title stays on one line beside Import's icon.
- Settings' switches no longer turn smaller in windows narrower than about 860px.
- In dark mode, the Remove button in a friend's settings, the Quit button under the pointer, the Settings sheet's shadow and the picture placeholder in Place & atmosphere now darken instead of staying light.
- The note under **Start PlayPets when you log in** says that what you put out comes out on the desktop, not only your friends.
- A friend's chips (how you know each other, its status, closeness) and the yard count use the same pink and green as the rest of the app, a little deeper, so their words read more clearly.

### Website and docs

- The guide's first-friend page no longer says a double-click opens the conversation.
- Right after a release is published, the website's download buttons offer it, instead of the previous release until the next site update.
- The website's moving friends load smaller pictures, drawn at the size the page shows them, and each friend's `playpets-<name>.zip` now carries the same lossless WebP sheets the app uses, about a third smaller.
- The desktop guide explains flowers and trees on the desktop, and the yard guide says how to move a flower and where pulling up and removing went.
- The yard guide says how to bring Christmas night on any day: pick winter, night and snow with the tree out.
- The landing page's year has a **Christmas night** card of its own, with no dates, saying what brings it on any day and that the desktop tree grows too; the Winter lights card says its gifts also come out in any winter yard.
- The yard guide no longer says a snowman never goes out on the desktop. The desktop guide says the snowman and the Christmas gifts show there only while the yard shows them, dressed and decorated, and that the switch and the next start cover flowers and trees too; the settings guide and the README say the same.

## [1.6.0] - 2026-11-10

### Added

- The album has a new book, **Spring shoots**: shepherd's purse, mugwort, fiddleheads, wild garlic, bamboo shoots, horsetail, asparagus and morels.
- While the yard shows spring, a few shoots poke up after rain, and one comes up on fair mornings. Click one and a friend digs it up for the album's Spring shoots book; they stay for a few hours.
- During the cherry blossom festival, friends gather once a day under a cherry tree you grew, on a picnic blanket or in the middle of the yard to look at the flowers while petals fall a little thicker around them, then wander off after a minute or so. They never interrupt a game, fishing or digging.
- **Flower viewing** in the play menu calls your friends to the blossom during the festival, at most once an hour.
- Friends connected to an AI talk about the blossom in their own words while they view it; a gathering they start on their own does so only with **Let them chat now and then** on.
- On clear festival days a falling petal sometimes lands on a friend's head and stays until it moves or the blossom weather ends, and now and then the friend notices.
- Click a falling petal during the festival to catch it: it twirls into a little glint, and the first one each day brings a friend's wish that it will come true.
- In the Microsoft Store version, PlayPets asks the Store for a newer version when it starts and every six hours, and **Check for updates** in Settings asks it at once. A version waiting in the Store shows beside the place selector and in Settings, and **Open in Microsoft Store** opens PlayPets' page there to install it. When the Store updates PlayPets while it is open, PlayPets opens again afterwards instead of staying closed.
- On macOS, installing an update from a copy opened straight from the disk image now says to move PlayPets to the Applications folder first, instead of failing with a message to try again later.
- After an update, the first start says which version PlayPets is now, however it was installed, including updates the Microsoft Store made while the app was closed.
- During the winter lights, friends bring a small Christmas tree, then a baby reindeer, then Santa, one each time a gift is due. They show in the yard and on the desktop from December 1 to January 7; the rest of the year they wait out of sight in their places, still counting toward the yard's 12, and the album says when they show. Put away, they go back into the gift box, as a memento does, so they can be set out again.
- In December, if the yard isn't showing winter, PlayPets asks once whether to show the winter yard until January 7. If you say yes, your season comes back on January 8.
- On a snowy December evening or night, with the yard showing winter, the little Christmas tree lights up and grows into a grand tree, once a night. It stays while the snow falls, a bulb glinting now and then, and goes back when it stops.
- With the baby reindeer and Santa set out in the yard, they look up, a sleigh crosses the moon once that night, and gold drifts down from the star.
- Press the Christmas tree to decorate it: hang up to three things a day from the album (flowers, trees, gifts and keepsakes) as small baubles tinted by kind that arc onto the branch and swing to rest, and point at one to see what it is or take it down. They stay on the tree in the yard, grand tree included, until the next December starts a fresh tree.
- **Snowman** in the play menu: while the yard shows winter, roll snowballs with your friends (press a ball to help, or drag it to roll it yourself) and stack a snowman, once a day. It stays in the yard while the yard shows winter, and a new one replaces the one before. Now and then a friend suggests building one and starts rolling.
- A snowman can wear a hat, a scarf and a carrot nose: press it or choose **Dress up** from its menu. A snowman stays in the yard (it doesn't go out on the desktop), and putting it away melts it.
- In winter, animal footprints cross the snowy yard. Click them and a friend follows, sniffing, to a bush where a tail peeks out and a small find waits. The album's new Footprints book keeps whose prints you followed.
- On the first day you open PlayPets from December 26 to 31, the friend you're closest to writes you a year-end letter about your year together and asks how it went and what you'd like to do next. It waits in the mailbox if you have one; you can write back in up to 200 characters, skip it, or delete it. Letters and answers stay on this computer. A friend with an AI connection writes in its own words, and next December, if the friend writing to you has an AI connection, that AI reads your answer to write the new letter. On the first day you open PlayPets from January 1 to 7, that friend (or your closest one, if it has left) brings your answer back and cheers you on, and next December's letter looks back on it.
- Claude Code and Codex CLI sign in from PlayPets: when one is on the computer but signed out, a card above the message box (and in the connection window) opens the sign-in in your browser and connects once you finish, with a box for the code Claude's page may show. The message box opens once you're signed in. No terminal needed.
- **About** has **Report an AI reply**, which opens a short public form on GitHub: which AI, the relationship and what was wrong, in your own words and without the conversation.
- The first time you connect an AI, PlayPets says once that friends with an AI chat among themselves about every 20 minutes on your AI plan, and where to turn it off.

### Changed

- The firefly and the Heike firefly no longer look the same. In the album the firefly is long with a cross on its pink thorax, and the Heike firefly is small and round with one stripe on its orange thorax. In the yard at night the Heike firefly is smaller and flickers quickly in mint green, the firefly flashes slowly, and the late firefly is the big one that glows without blinking.
- The gudgeon in the album no longer looks like the loach: it is pale and sandy, with a long pointed snout and large eyes set high.
- The cherry, maple and oak no longer look alike in winter: the cherry spreads wide with plum bark and pink buds, the maple stands tall with red twig tips, and the oak keeps a few dry leaves.
- The persimmon seedling and young tree no longer look like the magnolia's: they have round glossy leaves, and the young tree bears green fruit.
- The field cricket is chestnut brown in the album and the yard, no longer the green of the katydid.
- In the yard, the damselfly flies smaller than the dragonfly, and the little blue butterfly smaller than the cabbage white.
- The winter lights now run from December 1 to 31, on the same dates south of the equator.
- The gifts of the winter lights and the New Year come whatever season the yard shows, in every place, the Cozy living room too.
- The snowman no longer comes as a gift. One already in the yard shows only while the yard shows winter, so not in the Cozy living room, and waits out of sight the rest of the time.
- The yard rests while its window is hidden, checking once a second instead of ten times, and the desktop opens a window only on a screen with a friend or a gift on it. A coding agent's status now updates just that friend instead of redrawing the whole app.
- Who joins a group chat opens as a dropdown.
- Friends have a few new things to say to themselves by day, in the evening and at night.
- **Connect now** and sending a first message no longer connect a CLI that is signed out, which used to fail at the first message; **Connect now** starts the sign-in in your browser instead, and a first message waits for it. With a signed-in CLI found, sending a first message connects it without opening the connection window.
- The place gallery shows small previews instead of the full pictures, so it opens with about 5 MB less to load.
- The birds at the end of winter footprints now dive head first into the bush, tail and feet up, and the bush has lost its white plate. Spring shoots sit on smooth earth, and the fiddlehead is easier to see. In a small window, shoots and the bush stay at least three quarters of their size.
- Downloads are smaller again, with the four friends who come with the app looking exactly as before: their pictures take 27.6 MB inside the app instead of 37.0 MB.
- An update removes the folders of built-in friends the app no longer ships, which stayed in the data folder before.
- Moving the window or a friend no longer waits while a change is written to disk, which could stutter on a slow drive.
- Friends keep every AI reply suitable for ages 13 and up, whatever personality or relationship they're given; a partner stays sweet, never explicit.
- **About** names Anthropic beside OpenAI: PlayPets isn't affiliated with either, and Claude and Claude Code are Anthropic's trademarks.
- The import window says the pets on community sites are made by other people, and that you report one on the site it came from.
- The Microsoft Store version's icons come in more sizes, so the taskbar, Start and the Store logo stay sharp on high-resolution screens.
- The Microsoft Store version needs Windows 10 version 2004 or later, instead of 1809.
- The Microsoft Store gets PlayPets as one bundle of the x64 and ARM64 versions, so a Windows on ARM computer is offered the ARM64 one.

### Fixed

- Sending an empty message asks you to say something first instead of saying the message is too long.
- Esc while typing Korean, Japanese or Chinese no longer cancels planting or aiming, and one Esc closes one thing at a time.
- While you aim a treat or seed or play a game, the arrow keys, Delete and the menu key leave a selected gift alone, as they already did a tree.
- A pet link opened while the import dialog is busy waits its turn instead of importing at the same time.
- A save put off for a moment is tried again if writing fails, and an older save never replaces a newer one.
- Linking a coding agent writes its settings file to disk in full before it replaces the old one, so a crash at that moment can't leave it empty.
- The arrow keys move a selected friend in the yard again, and holding Enter or Space on a friend pats it once instead of over and over.
- While you aim a treat or seed or play a game, Delete, Backspace and a right-click leave a flower alone, as they already did a tree and a gift.
- A friend on the desktop stops showing that its coding agent finished after a while, as in the yard, instead of keeping it for hours.
- Pressing **Connect now** twice quickly makes one connection, and sending a message twice quickly sends it once.
- **Edit** on an AI connection in Settings shows its current address, also right after you changed it.
- In the Microsoft Store version, the check for a newer version tells the Store which window it belongs to, as Microsoft asks of desktop apps, so the check no longer risks failing quietly.
- On Windows without the Microsoft Edge WebView2 Runtime, PlayPets says it needs it and offers to open its download page, instead of closing without a word.
- In the Microsoft Store version, Claude Code started by PlayPets no longer updates itself, so an update can't land in PlayPets' own folder, unseen by your terminal and deleted with PlayPets.
- A friend's speech bubble stays inside the yard sideways, also in a small window, instead of running off the edge.
- A butterfly, dragonfly or firefly flying in front of a friend, a plant, a gift, a tree, a snowball or the fishing float can be caught by clicking it, instead of the click picking up, patting, opening or rolling what is underneath. A click just beside the creature still goes to what is behind it.
- Fishing goes on when you make the window smaller or larger: the friend keeps walking to the lake, or stays there with its float on the water, instead of the trip ending.
- The line under the scene names the place you picked, such as "Lakeside cottage, a golden evening", in every place and in a background of your own with a sky, instead of only the Cozy living room.
- The Stone courtyard and the Lakeside cottage each describe themselves, instead of repeating the Hill garden's description.

### Removed

- Codex PokéPets is no longer among the community sites in the import window. A pet folder on GitHub still imports from its address.

### Website and docs

- The guide explains flower viewing: when friends gather, calling them from the play menu, petals on heads and petal wishes.
- The guide explains the winter footprints and the album's Footprints book, and the album now counts 169 entries.
- The guide and the discovery guide describe spring shoots: when they come up, how friends dig them up and the album's new book.
- The guide explains building a snowman with friends and dressing it up.
- The guide explains how to decorate the Christmas tree with album finds.
- The guide describes Christmas night: the grand tree on snowy December evenings and the sleigh across the moon.
- The guide gives the winter lights' new dates and gifts, December's winter question, and when Christmas decorations show.
- The guide describes the year-end letter, and the privacy policy says what it keeps on your device and what it sends to a friend's AI.
- The privacy policy says how to report an AI reply: the in-app link or the GitHub form, which asks for no conversation and is public.
- The website publishes only the screenshots its pages show, so it deploys faster; earlier captures stay in the repository.
- The install guide, the settings guide and the privacy policy say that the Microsoft Store version asks the Store for a newer version and shows it in the app.
- The FAQ's first answer and the site summary for AI search say four friends come with the app before Codex pets, like the front page, and the sitemap tells search engines when each page last changed.
- The landing's play section and the README show a short film of the app: a find from digging, a catch at the lake, a chat and a show in the night sky.
- The chat guide says how Claude Code and Codex CLI sign in from PlayPets.
- The install guide says to press **Disconnect** for each coding agent and delete AI connections before uninstalling, because agent hooks and saved keys stay behind otherwise.
- The privacy policy has a section on children.
- The import guide no longer lists Codex PokéPets, and says community pets are made by other people and reported on their own site.
- The front page opens on the four friends in the yard with a coding agent at work beside them: when it finishes, one friend says so and the others cheer. The yard to play with, its places and seasons, and the button to pause the page's motion are now in the play section.
- The front page shows all eight album books, each with a few of its kinds as the app draws them and how to fill it, and counts the album's 169 entries instead of 153.
- The front page walks through the year: every seasonal event with its dates and what to do, the spring shoots, the snowman, winter footprints and the year-end letter.
- The front page describes the weather's moments, such as the rainbow you can dig under and shooting stars on summer nights, and what each closeness level brings.
- The discovery guide says gifts come at most every other day, from a friend you played with that day, instead of one a day.

## [1.5.0] - 2026-11-04
- The README says the Microsoft Store version needs Windows 10 version 2004 or later.

### Added

- When a rainbow follows the rain, the ground glimmers where it ends, a friend points it out, and a dig there before it fades never comes up empty.
- The sky has more moments as the weather turns, one at a time and never over a seasonal event's own look: a sunshower when rain falls from a clear daytime sky, mist on clear autumn mornings, snow glittering under the moon when it stops at night, and a meteor shower all through clear summer nights. A friend points each one out.
- Ask a friend about the app, such as how to fill the album, how fishing works or what this place is, and it answers from the app's own facts instead of guessing. The facts go with that question only, so other chats cost no more.
- Fifteen more finds for the album: a Korean bullhead, rose bitterling, paradise fish, dark sleeper, mitten crab, freshwater mussel and a rare softshell turtle in the lake, and a tiger beetle, white-spotted longhorn, praying mantis, long-headed grasshopper, hummingbird hawk-moth and a rare rhinoceros beetle and butterfly dragonfly in the yard. Winter and night fishing have more to catch, and on clear autumn evenings and nights emma field crickets come out in the grass.
- The album grows to 150. In the lake: a Korean splendid dace, skygazer, melania snail, Korean aucha perch and a rare sturgeon on cold nights. In the yard: katydids on autumn nights, late fireflies in summer, and dandelions, azaleas, morning glories, balsam, red spider lilies, celosia, adonis and pansies to grow. Six new trees to plant (ginkgo, persimmon, bamboo, magnolia, crape myrtle, dawn redwood), eight new keepsakes to dig up, from an old coin to an uncommon four-leaf clover, and six new gifts: a water wheel, hammock, scarecrow, stepping stones, crock stand and, at New Year, a kite. The peacock butterfly and emperor dragonfly are no longer rare.
- Right-click a friend in the yard and choose **Show on desktop** to send just that friend out to the desktop; choose it again to bring it back.
- Gifts can go out to the desktop too: right-click the bench, a flowerpot or any decoration in the yard and choose **Show on desktop**, then drag it where you like. Friends strolling on the desktop walk over to it now and then and say something about it.
- Any gift that came before can come back out: press **Set out** on its card in the album's Gifts book, once there's room in the yard.
- A right-click on a friend or a gift on the desktop opens a menu to talk to the friend or take it off the desktop.

### Changed

- Right-clicking a decoration in the yard opens a menu (**Show on desktop**, **Put away**) instead of putting it away at once; **Delete** and **Backspace** still put it away.
- With anything out on the desktop, the **Show on desktop** switch brings everything in; otherwise it sends every friend out.
- A memento's heart shows for a day after it arrives, then only while you point at the memento, select it or drag it, so a yard of mementos is no longer covered in hearts.
- Downloads are smaller, with the yard's pictures unchanged to the eye: the macOS disk image is about 200 MB instead of 315 MB, and the Windows and Linux packages nearly 60 MB lighter.
- Fish and bug odds follow how common they are: bass and bluegill are everyday catches, snakeheads, sweetfish, eels and mandarin fish come more often, and goldfish less. The golden carp, now only at dusk and night, is the rarest fish outside an event, the moon carp is a rarer find during the harvest moon, and the common skimmer flies from spring to autumn.
- The album marks everything that comes only during a seasonal event as rare, and its hint now gives the event's dates.
- The album's digging note calls its 24-hour limit a rule for rare finds, the same word as the badge, instead of uncommon ones.
- The album reads like a collector's notebook: each find sits on its own numbered card over its book's ground (water for aquatic life, wood for gifts), the ones still to find wait as faint outlines with where to look, rare ones have a gold edge, and each book's tab shows its count under its name and fills as you collect, with a star once the book is complete; every name stays whole on one row in every language.

### Fixed

- On a narrow album card, a catch's biggest size stays on one line with its "cm" instead of leaving the unit alone on the next line.
- In the Microsoft Store version, the icon on the taskbar and in the Start menu no longer sits on a blue square.
- Switching books in the album starts at the top of the new book instead of where the last one was scrolled.
- In the Microsoft Store version, **Open folder** in Invite a friend and **Open the data folder** in About PlayPets now open the folder in File Explorer instead of failing.

### Website and docs

- The front page opens with pet friends that live on your desktop, four of which come with the app, and then Codex pets as ones that can join, in its title, its search result and its first lines in every language.
- The README opens with friends that come with the app, so it no longer reads as only for people with Codex pets, and is shorter: it adds a Windows installer (.exe) download beside the Microsoft Store, describes friends and gifts going out to the desktop one by one, says which Windows the Store package needs and where to report a bug, and leaves the developer commands, workflows and repository map to the developer docs.
- On Windows, the download section shows the GitHub installer (.exe) for your PC with its version right under the Microsoft Store button, and the SmartScreen note under it, instead of only in the folded list.
- The desktop guide and the play guide describe sending one friend or one gift to the desktop, the desktop's right-click menu and setting a gift out again from the album.
- Each of the four friends can be downloaded by itself from the front page as `playpets-<name>.zip`, seasonal outfits included: PlayPets imports it as it is, and unzipped into `~/.codex/pets` the friend comes to ChatGPT and Codex too. The character studio's ready friend is the same download, and the old kit ZIPs are gone.
- The play guide says where the rainbow ends and what a dig there finds.
- The play guide describes the sunshower, the morning mist, the moonlit snow and the meteor shower.
- The guide says how long a memento's heart shows.
- The front page is plainer: each section says what is in the app and where to find it, the download block ends with three steps for after installing, and gifts are described as coming at most once every two days.
- The README's moving picture now shows a friend cheering when Claude Code finishes its task.
- The install guide gives where the Microsoft Store version keeps its data folder.
- The front page's scenes are about eight times smaller to download, and the guide, the FAQ and each release page now show their own description in search results.
- The guide counts 150 album entries, names some of the new finds, lists all twelve trees and says when crickets come out on autumn nights, in all four languages.
- The character and background studios each ask for their own kind of details (a friend's look and clothes, a place's scenery and light), and the switch between them no longer shows an outward arrow.

## [1.4.0] - 2026-11-01

### Added

- Move the pointer to the top of the yard to find buttons for **Reset window size**, minimize and close. **Reset window size** is also in the tray, the macOS Window menu, the scenery's right-click menu and <kbd>⌘</kbd>/<kbd>Ctrl</kbd> <kbd>0</kbd>, and puts the yard back at its usual size in the middle of the screen.
- Import a pet from a ZIP file on your computer, such as one from the creator kit or a compressed pet folder. PlayPets copies the pet in, so the ZIP can be moved or deleted afterwards.
- Remove a pet you imported or picked from the trash button beside its card in Invite a friend. An imported pet's files are deleted; a picked folder only leaves the list. While friends made from the pet are in the yard, PlayPets names them to send away first.
- A friend brings a gift each time it grows closer, from At ease on, on a day you play with it, and at Very close its own memento, marked with a heart. A friend already close when you update brings one for the level it is at.
- Connect a coding agent in one press from Settings → Coding tools: PlayPets names the file, asks, then adds its hook to the agent's own settings beside everything already there and keeps a backup. Disconnect takes out only PlayPets' entries; a file PlayPets cannot read is left alone and Copy settings still works. Qoder and Kimi Code join the agents a friend can follow.
- Cancel stops a pet being imported from an address, and an update while it downloads. An update called off stays ready to install.
- A gift box in the album's Gifts book keeps up to 12 gifts that came while the yard was full; press one to set it out once there is room. A memento you put away goes back into the box.

### Changed

- File errors say what went wrong in your language, such as a full disk or a folder PlayPets may not use, instead of the system's own words.
- A panel chosen from the right-click menu opens where you clicked instead of in the corner above the dock.
- A friend you invite takes the AI connection your friends already use, and writing to a friend without one uses it too, so nothing asks you to connect again. With two or more connections in use, you still choose.
- PlayPets starts on the yard with the friend you last talked to, instead of on whichever panel was open when you quit.
- Right-clicking during a chat leaves the chat open until you pick something from the menu.
- A chat opens ready to type in however you reach it, and the cursor stays in the box after you send, so the next message needs no click.
- In a very short window the message box, the AI and Send share one line, leaving about three times the room for answers.
- Closeness grows from what you do together: time with the yard seen counts up to an hour a day, and pats up to a quarter of a day's worth. Leaving the window open no longer makes friends close faster than playing; points already earned stay.
- A friend fishing on its own calls you when a fish bites; press the float within a few seconds to reel it in together, or it gets away. The album keeps only what you catch.
- Everyday gifts come from friends, not from the clock: at most one every other day, brought by a friend you did something with that day, 10 to 20 minutes after it may come. Leaving the yard open alone brings none. The wait is saved in `state.json` instead of the app's webview storage.
- Gifts can be set further down the yard, just above the dock, or nearly to the bottom of a small window, and stand in front of friends behind them. A bench, swing, stump or picnic blanket stops where friends can still reach it, and gifts already in the yard stay where they are. A wide gift dragged at the edge moves at once, and the arrow keys move a gift the same distance in any window size.
- Imported backgrounds and the place, season, time of day and weather picked for the yard are saved in the data folder (`backgrounds/` and `state.json`), so a copy of the folder keeps them and deleting it removes them. At the first start of 1.4.0 they move over from the app's webview storage, which keeps its copy until the move is saved. Going back to 1.3.0 afterwards shows the default place and no imported backgrounds; they come back with 1.4.0.

### Fixed

- Sending a group chat again after it failed no longer asks the question twice. Once a friend has answered, the question stays in the log and does not come back to the message box.
- In a small window, Tab stays in the open panel instead of moving on to friends hidden behind it.
- After you unplug a monitor, a window bigger than the remaining screen comes back inside it without a restart, and a window can no longer grow past the screen it is on.
- What you are writing stays with the friend you are writing to, instead of going to whoever you pick next. A message that fails after you moved on comes back to its friend.
- The first time you open a friend's chat after starting PlayPets, it shows the latest messages, not the oldest.
- Close the panel while a friend is answering and you still get the answer as a speech bubble in the yard, or a notice if it failed.
- Connecting an AI that is not signed in now tells you to sign in, instead of promising a chat that never starts. The chat also stops asking you to connect once you have.
- Connecting an AI with no friends in the yard leaves you in Settings, instead of telling you to greet nobody.
- If the saved state can't be read at all, a copy of it is kept before anything replaces it, and the notice opens by itself.
- A change that could not be saved now says it still stands and will be saved again, so nobody repeats it and ends up with two of a friend.
- A coding agent that could not be connected says so in its own row, and a plan's usage limit is said in your language.
- Importing a pet with the yard full, or one already in the yard, reports the import that worked and makes no copy.
- Esc while composing Korean, Japanese or Chinese text no longer closes the chat, and Esc closes Place & atmosphere wherever the focus is.
- A press on a friend closes an open menu, as a press anywhere else does.
- The right-click menu shows all its rows in a small window after being squeezed once, and the Next up card is no longer cut off at the left.
- A notice goes away when you press it, and a pointer left on it no longer holds it there.
- Shift+F10 opens a friend's menu on any keyboard, and the Friends shortcut opens the friend the keyboard is on.
- In Places, the Import, Remove and Background studio buttons no longer run over the Places title or get cut off at the right in a narrow window or a longer language; what does not fit moves to the next line.
- Starting PlayPets with `PLAYPETS_LANG` no longer replaces the language you picked: the next start without it is in your language again.
- A Claude Code friend no longer turns to Waiting for you a minute after each finished turn, and a turn stopped with Esc no longer leaves it Working. With the Claude Code settings copied again, a turn that stops on an error says so: a usage limit, a sign-in to redo, or another error. The idle notice also leaves a chat answer's Thinking alone.
- The chat log keeps up to the last 500 messages with each friend for the session, instead of silently dropping everything before the last 24; a friend still answers with the latest 24 in mind.
- winget's package for the GitHub installer names the app's product code, so `winget list` and `winget upgrade` recognize PlayPets installed with that installer.
- On Windows, the Microsoft Store version declares `playpets://` links, so a pet gallery's import link opens PlayPets.
- A friend on an API connection (OpenAI, Grok, Ollama or a compatible server) keeps who it is in a long conversation: its persona and notes are no longer dropped once the chat passes 24 messages.
- ■ stops a friend on an API connection at once, instead of after the server answers or times out.
- Changing an AI connection to another type or server without typing a new key, when the new one needs a key, is refused without deleting the key the connection had.
- A coding agent reporting for a friend that was sent away now reaches the first friend, as a report with no name does, instead of failing. A `playpets say` message that starts with `@` is shown as written, unless it is one of the app's own status codes.
- `state.json` is written to disk before it replaces the old file, so a power cut while saving cannot leave an empty file.
- On Windows, the hooks for Claude Code, Gemini CLI and Cursor run under PowerShell. Before, PowerShell could not read them: Gemini CLI and Cursor friends never reacted, and Claude Code without Git Bash could stop its tool calls. Connect, or copy the settings again, to get the new hooks.
- An update download that takes more than 20 minutes stops with an error instead of waiting on a stalled connection forever, so Update can be tried again.
- The tray's red mark for a coding agent's error goes away after 30 minutes, as the yard's dot does.
- In the yard, a friend whose coding agent finished or failed more than 30 minutes ago stands and chats like the others again, as its dot and the desktop show.
- A tree pulled up just before moving to another place is removed, instead of coming back.
- In hide and seek, two quick wrong guesses no longer leave "not them" in place of who is still hiding.
- A friend sent to dig rests from when it digs, so a second dig shortly after is no longer refused once it has walked over. A dig called off on the way does not count.
- The tree tool says a place or the yard is full when you click, counting trees friends are on their way to plant, instead of letting a friend walk over to fail.
- The page is no longer redrawn every minute once anyone has chatted, so a picker or an open album keeps its place and focus.
- Inviting a pet again uses the first free number, so sending one copy away and inviting again never repeats a name.
- In the Microsoft Store version, Start PlayPets when you log in now starts it at sign-in, through Windows Settings → Apps → Startup, and with desktop mode on the yard window waits in the tray. If PlayPets was turned off there, the switch says to turn it on there. On every system, the switch also shows a change made in the system's settings while PlayPets was open, once you come back to its window.
- Two coding agents reporting for one friend no longer undo each other: one session's idle notice no longer turns another session's Working friend to Resting.
- A command stopped with Ctrl-C under `playpets run` leaves its friend Resting, instead of Working, and a `kill -INT` sent to `playpets run` alone now reaches the command.
- On macOS and Linux, a Claude or Codex CLI still answering when PlayPets quits is stopped with it.
- Removing a pet that a friend waiting to come back still uses names that friend, instead of a general error.
- With `PLAYPETS_DATA` set to another folder, PlayPets copies the installed app's backgrounds and scene into it instead of moving them, so the installed app keeps its own.
- A pet folder you picked by hand from inside the data folder's `pets` only leaves the list when removed; its files are no longer deleted.
- A pet ZIP brings in only the pet's JSON, pictures and text notes; a script, a web page or a shortcut packed beside them is left out.
- Fishing with a friend chosen while it is busy takes the nearest free friend, and fishing from the tool counts toward its hint like other play.
- A question that comes while another is open, such as a pet link arriving, waits for the first to be answered instead of answering it No.
- On macOS and Linux, Claude Code or Codex CLI installed with nvm, fnm, asdf, mise, Volta, Bun or pnpm is now found and marked Installed. One installed with nvm, fnm, asdf, mise or Volta runs with the Node it was installed with, instead of failing to find `node` or picking up an older one.

### Known limitations

- Codex CLI tells PlayPets only when a reply finishes, so its friend shows Done but never Working or Waiting for you. Cursor has no hook for a confirmation, so its friend never shows Waiting for you.
- On Linux with Wayland, clicking and dragging friends on the desktop has not been tested.

### Website and docs

- The settings guide explains the window buttons and **Reset window size** in all four languages.
- The guide explains how gifts, the gift box and mementos come, what each coding agent can report, and that clicking friends on Wayland has not been tested.
- The import guide explains importing a pet ZIP directly in 1.4.0 and removing a pet in the app; the creator kit page, the kit's request and the creator skill say the same and keep the folder steps for earlier versions.
- The user guide counts 20 gifts in the album, says an OpenAI-compatible server needs an API key only when it asks for one, lists what About PlayPets holds under Privacy and license in every language, and gives the Store and winget data folder in the FAQ. The README says Ollama and compatible servers need a model name, and that friends dig on their own only with the switch on.
- Release pages say what changed in the app in one short line per change, and mark a change for one system with its name; install ways, the user guide and security updates move to a section of their own. The Microsoft Store shows the Windows lines and Linux software centers the Linux lines; winget and the GitHub release link to the page.
- The README shows three screenshots, its Windows button opens PlayPets in the Microsoft Store, and its install section lists the Store and the winget command before the GitHub installer. Its updates, data and language sections are shorter and link to the user guide.
- On the website, a visitor on macOS or Linux who opens the other platforms list finds the Microsoft Store first for Windows, before the GitHub installers.
- The website's front page shows real pictures of play: a garden decorated with flowers, trees and gifts, tag, digging, fishing and the album. Its comparison with a Codex pet starts with moving: friends stroll the yard and, with Stroll on desktop, your desktop, with a picture of them there.
- Screenshots and the README animation no longer show a keyboard focus ring around a friend.
- On Windows, the website's download section says the installer from GitHub is not code-signed yet and links to the install guide's steps for the SmartScreen warning; the README links there too, and the install guide links Microsoft's page on where SmartScreen is set.
- The website's download buttons link the release files directly from the first moment: the site reads the published releases when it is built and is built again when one is published, so a busy network or GitHub's lookup limit no longer sends visitors to the release list. The README's download badges open that section.
- The guide's first page starts with four steps and what each one shows, and the FAQ's answers on problems become one table of what you see, why and what to do.
- The guide's quick start and the FAQ point to Connect instead of pasting settings, and the 1.4.0 release page names Connect, Qoder and Kimi Code. The wording of the 1.4.0 strings and guide pages is smoother in all four languages.
- The coding agents guide says a hook gives up within a few seconds, not three: a hook that waits for the app can take a little longer.
- The coding agents guide says a `playpets run` stopped with Ctrl-C leaves its friend Resting.
- The settings guide says how Start at login works in the Microsoft Store version, and its data folder table gives the Store location, as the FAQ and the install page do. The first-friend guide names the group of pets imported from an address or a ZIP, and the privacy page says the season and time of day picked are saved too.

## [1.3.0] - 2026-10-27

### Added

- The coding agents guide explains several agents at once, each friend showing only its own agent, and how two sessions of the same agent report to different friends with `PLAYPETS_PET`.
- Grok support: Grok Build reports to its own friend through hooks in `~/.grok/hooks/playpets.json`, without also showing on the Claude Code or Cursor friend, and a friend can talk through Grok with an xAI API key kept in the system keychain.
- Install from the Microsoft Store, signed by Microsoft, or with `winget install --id 9NSKXQ6R187M --source msstore`. The website's download button offers the Store on Windows and shows the Homebrew or winget command for your system, and the install guide covers every way in four languages.
- The website's front page moves: friends stroll and look toward the pointer, a button plays a chat between two friends, and a coding session replays beside a friend for Claude Code, Codex, Gemini CLI or Cursor, with an Allow step to press.
- The website's front page shows friends talking among themselves and keeping you company on the desktop while a coding agent works, with the Homebrew install command.
- The website's first screen says PlayPets is a desktop pet app and names the coding agents a friend reacts to, and the front page copy is rewritten in all four languages.
- Install on macOS with Homebrew: `brew install gaerae/tap/playpets`.
- The website leads with Codex pets: the first screen says PlayPets plays your Codex pet files, up to 12 together, and a new block lists what it adds. Every page has a Home link, the FAQ opens with what PlayPets is and how it works with Codex pets, and search and answer engines get structured data, `robots.txt` and `llms.txt`.

### Changed

- The macOS app is signed with Apple's Developer ID and notarized by Apple, so it opens without the Open Anyway steps; the install guide and FAQ say so in four languages.
- The coding-company section on the website's front page moves up, right after what PlayPets adds to Codex pets.
- The user guide in English, Korean, Japanese and Simplified Chinese is rewritten with steps, tables and bullets for settings and options, and natural sentences where it explains, with button names matching the app; the privacy policy reads more plainly in all four languages.
- The website's first screen gathers its place, season and pose choices into one dock under the scene, in the same control as the friend gallery's poses.
- The website's first screen shows a computer screen with a wallpaper, a taskbar and the yard as an app window, and a switch lets the friends out onto the desktop, so it is clear PlayPets is a desktop app.

### Fixed

- The user guide's "On this page" outline lists headings only; a "since" badge appears only on features added after the first release.
- Friends on the website's front page no longer blink out or flicker when they walk, look around or change season.
- Keep the seed count inside the Plant a seed tile when the tile is narrow, as in Chinese with ten or more seeds.
- Retake the desktop-mode screenshot on the website and in the Linux software-center listing without the macOS screen-sharing indicator that sat in its corner.
- On the website's front page, Japanese no longer breaks words in the middle on a phone, the dark theme keeps the friends' card in the page's green, and the chat picture stays readable on a phone.

### Security

- Update ctutils to 0.4.5, used by the Linux keyring, so its mask generation and u128 comparisons run in constant time (RUSTSEC-2026-0385).
- Update webpki-roots and webpki-root-certs to 1.0.11, so the app's update and AI connections no longer trust the eMudhra roots Mozilla removed (emSign ECC Root CA - G3, emSign Root CA - C1 and emSign ECC Root CA - C3).
- Update tokio to 1.54.1, clearing its unsoundness advisory (RUSTSEC-2026-0386), along with Tauri 2.12.5 and the other Rust dependencies.

## [1.2.0] - 2026-10-22

### Added

- Manage every AI connection in one place, in Settings → Friends & AI, with automatic chat beside them; Edit and Connect an AI open the form right there, without a second window over Settings.
- Open the short right-click menu (Place & atmosphere, Play, Friends & settings, Always on top) from a corner button in small windows, where the dock is hidden; the button, like the update button in the other corner, shows only while the pointer is over the window or it has the keyboard focus, so a small window kept on the desktop shows just the yard.
- Dig at a right-clicked spot of bare ground with Dig here, without opening Play.
- Ask a friend to dig from its right-click menu.
- Open the album at the right book from a find's card, and see a dot on Album and Play while something new waits there.
- Let idle friends dig on their own now and then with a new switch in Settings → Friends & AI.
- Switch between Dig, Plant a tree and Plant a seed with 1, 2 and 3 while a tool is in hand.
- Open the data folder from About PlayPets, which now groups its pages into Help, Project, and Privacy and license, and open the notes of the version in use from App updates, which says that updates are checked quietly and installed only when you choose.

### Changed

- Show Place & atmosphere, Play and Friends & settings each as one page of sections, without tabs, sub-views or Back buttons: Play groups Find, Garden and Group games, and a running game ends from its own tile.
- Keep one Settings entry in Friends & settings. In a large window Settings is a centred sheet sized to the window (up to 760 × 640) that keeps its list of sections on the left beside the open section and reopens where it was left; a small window opens on the list, one section at a time, and Back returns one step at a time.
- Offer Talk and Play in a friend's right-click menu, matching the name tag and the dock.
- Keep the dig and tree tools in hand after each spot, sending the next free friend each time, and switch between digging, trees and seeds from the strip at the bottom until Esc or Close puts the tool away.
- Fish or catch a creature with one press even while a play tool is in hand; the press puts the tool away first.
- Show the tool strip where the dock was, right where Play was opened and just above the ground.
- Put everything the yard tells you (a startup warning, what a game asks, a find's card, a notice) in one lane just above the dock, where play starts, instead of the top of the yard, above the finder and the bottom; the game's line is one row, and the lane rises above the tool strip while a tool is in hand.
- Give every message on the yard one look and one reading time: notices stack two lines along the bottom (one in small windows, beside a pending Undo) with failures in dark ink, cards wait while a panel covers the yard, overlapping speech bubbles rise clear of each other, and a friend's words are read aloud to screen readers.
- Pull up flowers and trees and put gifts away at once, with a few seconds to undo it in the notice below, instead of a red confirmation each time.
- Keep confirmations calm unless something that cannot come back is lost (a saved key, a friend's closeness, a background, a conversation), give every dialog a Close button and its destructive action at the far left, and say what stays before what goes when a friend is sent away.
- Fold the dock's panels into tiles in small windows, keeping a chosen atmosphere row in view.
- Open the conversation from a friend's name tag, as its tooltip says; play stays on the friend's right-click.
- Move Quit PlayPets out of About to sit beside Close window, and quit at once from the page, as from the tray and the macOS menu bar.
- Use one name for each action across the page, the tray and the macOS menu bar.
- Show Import background and Background studio beside Places as two plain actions with icons, so the pair no longer looks like tabs with one chosen.

### Fixed

- Keep Settings open after choosing Later in App updates, and dim the whole window behind Settings.
- Keep a friend's name readable when a coding agent's name shares its tag.
- Stop editing a connection from Settings from moving the selected friend to it.
- In dark mode, keep a friend's speech bubbles and name tags in one light look that belongs to the painted yard, deepen dialog shadows and the dimmed backdrop, and make faint captions on selected cards readable.
- Keep a small dialog's actions on one row so its fields stay in view, with the destructive action down to its icon, and stop Korean, Japanese and Chinese text from breaking mid-word or leaving one character alone on a line.
- Let a card that arrives while another is on show wait its turn instead of replacing it, so a closeness card no longer wipes the catch that earned it.
- Keep notices in small windows clear of the corner button, skip a notice that repeats an error already shown in the open form, end a cut speech bubble with an ellipsis, and stop a first keepsake's card from saying it was kept twice.
- Plant a seed from the keyboard with a second press of the seed tool, as with the picnic treat.
- Give each coding tool's controls in Settings a distinct name for screen readers, and remove a stale note about unpublished pages from About.
- Keep night stars and shooting stars in the sky behind hills and trees, and hide the twinkling stars on rainy or snowy nights.
- Draw the moon's phase as it looks, a tapering crescent or a bulging gibbous moon with a soft edge and its dark side faintly visible, instead of a disc of night sky sliding over it, and let it glow only from its lit part, with no bright ring around the dark side.
- Raise the harvest moon big and golden only on the nights around the event's first real full moon, two days either side, as at Chuseok and the Mid-Autumn Festival, instead of a full moon every night of the event; the other nights keep the real phase. The harvest event now starts on September 8 (March 8 south of the equator), so that full moon falls inside it every year.

### Security

- Update rustls-webpki to 0.103.16 and the bundled web PKI roots to 1.0.10, so certificate checks no longer trust the distrusted emSign intermediates (RUSTSEC-2026-0381, RUSTSEC-2026-0382, RUSTSEC-2026-0383).

### Known limitations

- The moon's phase and the harvest moon follow the average lunar month, so on some nights they can be up to about a day off the real sky.

## [1.1.0] - 2026-10-20

### Added

- Expand the album from 72 to 100 entries: 16 flowers, 23 aquatic creatures, 18 bugs, 20 gifts, 6 trees and 17 keepsakes. New arrivals include the stickleback, freshwater prawn, crayfish, pond snail, ladybug and field cricket.
- Give Daisy, Clover, Pip and Miso their own digging, planting, fishing and discovery animations in every season. Imported pets and the other bundled pets keep their original animation sheets.
- Find tree saplings by digging, keep them in a saved pocket and spend one when planting. Oak, birch and willow, each with seasonal artwork, join cherry, maple and pine, and the yard now holds up to six trees per place and 24 in total (up from three and 12).
- Discover nine new keepsakes, including bottle caps, toy robots, tiny crowns and star fragments.

### Changed

- Get new flower seeds only by digging; friends no longer drop seeds to pick up while they stroll. Seeds you already have and planted gardens are kept.
- Saplings and keepsakes are more likely in the season, weather and place that suit them, and uncommon keepsakes are paced over a 24-hour window shared by all friends and places. The album names the conditions that favor each find, and the guide uses these clues instead of exact percentages.
- Digging now opens a painted hole in the soil with dirt and shovel effects, and the find appears once the action and its save have both finished.
- Snow no longer turns the yard into winter: the selected season's landscape stays, including imported backgrounds and indoor window views.
- Use one Play board at every window size, short Friends, Settings and Window tabs in the menu, and put sound and volume beside season, time and weather in the atmosphere controls. The duplicate yard settings are gone.
- Use compact desktop controls and smaller panels, and show yard events in one feedback lane.
- After the first check 20 seconds after launch, keep checking for updates every six hours and retry after network failures. Download progress, retry and the install-and-restart action are together in Settings → App updates, and small windows show a download icon instead of a text banner. Microsoft Store packages keep their own updates.
- Finish brief jump, wave and celebration gestures once instead of cutting them off.

### Fixed

- Keep gift waiting progress across launches and while the yard is full, instead of restarting the wait every time the app opens.
- Remember every patch dug in the last 24 hours instead of only the latest 32, and let friends dig again right away after the computer clock moves backward.
- Keep dialog headings and buttons visible in small windows, scroll errors into view, and keep a typed import address when Esc or a click outside would close the dialog.
- Let the AI connection dialog close normally after it fills in a discovered Ollama model, instead of treating the untouched form as edited.
- Show messages above open dialogs, and keep discovery cards open while you read them, with a close button.
- Keep dragged furniture under the point where you grabbed it, and put it back if the move cannot be saved.
- Keep the downloadable creator skill compatible with current Codex skill validation.

### Known limitations

- macOS packages are signed ad hoc until Developer ID signing and notarization are configured, and Windows installers are not Authenticode-signed. The updater signature is separate from operating-system trust.
- Linux builds still include two known upstream advisories in the GTK/GLib Rust bindings (RUSTSEC-2024-0429, RUSTSEC-2024-0370); see SECURITY.md before deploying.
- Microsoft Store certification and publication are separate from this GitHub release; no Store package was built for 1.1.0.

## [1.0.0] - 2026-10-19

### Added

- Ask a friend to dig at a chosen spot, record eight keepsakes, and plant scene-owned cherry, maple and pine trees with saved growth.
- Preserve optional soil capabilities through background creation kits and app import.
- Add an approval-gated Store API credential check and separate Store package and certification workflows, disabled during initial registration and held for manual publication.
- Check Windows x64/ARM64 MSIX installation, production activation, package upgrades, retained settings and Store updater guards in CI.
- Provide privacy information in all four website languages and link it from About.

### Changed

- Keep small windows quiet at rest, with brief friend-led play actions instead of a full activity panel.
- Separate Place, Play and Menu, group window controls, and add a short keyboard-accessible yard context menu.
- Tighten control-surface spacing and separate headings and functional groups with consistent boundaries.
- Keep update downloads over the yard with collapsible details and a progress entry in small windows.
- Enlarge the bench, swing, tent, picnic blanket and stump to fit friends across window sizes and display densities.
- Align the app and MSIX version series at 1.0.0 and 1.0.0.0, without a major-version offset.

### Fixed

- Keep small-window collection content visible in WebKit, preserve the yard after a tree-growth save error, and leave delayed update-check results quiet after Settings closes.
- Keep MSIX installations on package-managed updates instead of downloading GitHub EXE installers, validate Store identity fields together and scope test-package removal to its test publisher.
- Restrict Store package execution to the current trusted main workflow commit and its matching version tag.
- Reject partially configured Apple signing builds and verify Developer ID trust and notarization when signing is enabled.

### Known limitations

- macOS packages are signed ad hoc until Developer ID signing and notarization are configured; Windows installers are not Authenticode-signed. The updater signature is separate from operating-system trust.
- Linux retains the documented upstream GTK/GLib advisory exceptions; review SECURITY.md before deployment.
- Microsoft Store certification and publication are separate from this GitHub release. Store drafts and installed end-user update paths need their own verification.

## [0.2.0] - 2026-10-18

### Security

- Add independent source, secret and dependency security checks, require reviewed CI before normal merges, and protect published release files and version tags.

- Document the Linux GLib advisory, official upstream fixes and migration work, and the separate risk review required before publishing Linux packages. The dependency remains affected; this documentation does not resolve the advisory.
- Disable unused legacy ZIP updater compatibility, removing the vulnerable ZIP extraction dependency reported as RUSTSEC-2026-0367, RUSTSEC-2026-0368 and RUSTSEC-2026-0369. Native installer updates and macOS tar updates remain supported.

### Added

- Add fullscreen with restoration of the previous window size, position and Always on top setting; Esc closes an open menu or dialog before leaving fullscreen.
- Add distinct Close window and Quit actions: closing leaves the app in the tray, while quitting asks for confirmation.
- Welcome Miso as a fourth starter companion, with baseline, summer and winter outfits, character stories and a condition-aware collection guide.
- Provide complete character and background creation kits with reference sheets, a personalized request and a portable skill that assembles, validates and packages files for direct app import.
- Offer project-scoped skill installation for Codex and Claude Code, compatible plugin archives and explicit frame selection for spacious animation source sheets.

### Changed

- Update Tauri CLI to 2.12.2, Tauri to 2.12.3, tauri-build to 2.7.3 and serde_json to 1.0.154, with regenerated native license notices.

- Replace Mini mode with one frameless, freely resizable yard down to 300 × 210. Save its bounds and independent Always on top setting, and keep the same activities available at every size.
- Separate scene Places and Atmosphere, provide explicit Back to menu and Close actions, and reveal invite filters and secondary play/display tools on demand.
- Hide the bottom dock in small windows; open the shared menu by right-click or Cmd/Ctrl+Shift+P, and toggle Always on top with Cmd/Ctrl+Shift+M.
- Start new yards in sunny spring daylight while preserving saved scene choices, and refresh localized captures and guides.
- Replace web inspection and conversion forms with reusable creation kits; completed work goes directly from the chosen image tool to the app.
- Dress Pip in coordinated denim outfits, share the white-and-gold flower motif and show four companions in landing interactions, installer art and share images.
- Keep one installer per Windows architecture, embed third-party notices in native packages instead of duplicating them beside every release file, and activate version-page downloads from GitHub publication without a follow-up site deployment.
- Make download a primary landing destination, select the first visit from the browser language and remember a language chosen from the site menu.
- Move the website and documentation to `https://playpets.gaerae.com/`.

### Fixed
- Push the release commit and tag atomically so a rejected main update cannot publish an orphaned version tag.
- Install the creator image-validation dependency in native release CI, and keep the four-language version-page introduction accurate after publication.
- Confirm Linux pin state from the native window and wait for frame restoration before reporting fullscreen completion. Headless desktop checks now include a window manager.

- Distinguish download lookup from an unpublished version on the website, and keep release-page guidance accurate after the first release in all four languages.

- Collect and verify bundled system-library notices in local Linux AppImages, and keep older cached packages and source manifests out of local Linux exports.

- Keep startup notices in a collapsible, dismissible card above the yard. Distinguish missing pet files from the 12-friend limit without deleting saved friends.
- Show the selected Always on top state, retain settings and conversations when resizing, and keep friend actions and scene controls reachable in short windows.
- Prevent scenery text selection, overlapping panels and lost keyboard focus when opening or dismissing controls.
- Offer all four companions on the first-run welcome screen, with a two-column choice in narrow windows.
- Match the three supplied wardrobes and flower-placement prompts to the accepted artwork, and use seasonal high-resolution motion previews for all four companions.
- Keep close fishing casts ahead of the friend without leaving the background's water bounds.

### Known limitations

- Linux packages retain the documented GLib RUSTSEC-2024-0429 and proc-macro-error RUSTSEC-2024-0370 advisories in Tauri's compatible GTK dependency family. See the [security policy](https://github.com/gaerae/playpets/blob/main/SECURITY.md#dependency-advisories) for upstream references and the release review boundary; these advisories have not been fixed or suppressed.
- macOS notarization and Windows publisher signing are not configured. Operating-system trust prompts can still appear; updater signatures use a separate key.
- Release CI installs and launches the native packages. Interactive installer review and the complete signed upgrade from 0.1.0 on every supported desktop remain unverified.

## [0.1.0] - 2026-10-15

### Security

- Update rustls to 0.23.46 to address RUSTSEC-2026-0346, RUSTSEC-2026-0347, RUSTSEC-2026-0348 and RUSTSEC-2026-0349.
- Verify installed release packages by launching them on their native CI runners, collect and verify the distribution copyright files for every system library copied into an AppImage, and publish an exact Ubuntu source-package manifest beside each image.

### Known limitations

- Linux remains on Tauri's stable GTK 3 dependency family. GLib RUSTSEC-2024-0429 and the build-time proc-macro-error RUSTSEC-2024-0370 remain upstream-blocked; Linux publication needs an explicit review until stable Tauri moves to a fixed family.

### Changed

- Add Oxlint correctness checks alongside Biome formatting and retain explicit draft status on version pages until the release is public.

- Refresh the unpublished 0.1.0 notes in all four languages to describe the current companions, places, controls and update flow.

- Align the README and four-language guide with the three starter companions, current update controls and offline requirements; correct pet and installer documentation.

- Offer English, Korean, Japanese and Simplified Chinese in the Windows installer and uninstaller.
- Use a continuous sage background for readable macOS installation instructions and file labels, soften Windows installer artwork, and clarify the Linux software-center description.
- Retire the historical flat pet generator and unused window/menu styles; align installation guides with the current update controls.

- Keep the new-version button before the place selector in the yard, and briefly confirm the installed version after restart.
- Show an in-app update dialog before installation, report download, signature verification and installation separately, and keep a retry path after failure.
- Group Settings and album tabs into matching compact selectors, and draw the fishing line and float ahead of the rod and casting friend.
- Match the four landing page descriptions to the current friends and places, and give the Japanese home page a complete browser title.
- Give the yard menu, Friend, Invite and Settings one quieter surface language: text-led navigation, unboxed settings rows, shared corner sizes and matching close and overflow buttons.
- Make menu hover and selected settings states distinct, simplify nested menu surfaces, and size Settings to its content while its navigation stays visible during scrolling.

### Added

- Include third-party copyright and license notices with native packages and the website.
- Replace the single-cookie treat with a shared picnic spread, space friends around the food, clarify the desktop strolling switch and expand game choices across the menu width.
- Give scenery controls a subtle frosted surface with solid accessibility fallbacks, and keep matching desktop and strolling switches together while the menu stays open.
- Replace the fishing rod with painted cork, reel and guide details while keeping each place's fishing positions.
- Keep new conversations in the selected app language, cancel pending replies when it changes, and correct localized conversation captures; existing chat history stays unchanged.

- Show Daisy, Clover and Pip together at matching visible heights across the landing page, installer art and captures; use the same Clover face for the app mark and tray icon on every platform.

- Redraw the three companions and seasonal outfits with clear painted outlines, keep Pip in shorts or trousers, and use high-resolution animated artwork on the landing page.
- Keep three official companions (Daisy, Clover and Pip), bring place, season, time and weather together in a background gallery, and introduce a bright interactive four-language landing page.
- Hide navigation completely in mini mode and group full-yard menu actions by purpose. Keep browser context commands and pointer focus rings out of the scenery.

- Keep Place & atmosphere beside Menu in the full yard; keep navigation hidden in mini mode.

- Keep the yard menu and task panels from overlapping, hide onboarding behind open panels, name mini and sound controls, and enlarge conversation text and supporting labels. Let Escape close every task panel and keep only the expand control in mini mode.

- A quiet default yard with one Menu entry in the full view. Secondary controls stay tucked away, the clock is removed, and branding lives in About. More compact Friend and Invite panels preserve reading space; the tray adds Friends, Invite and Sound.

- Edge-to-edge yard scenery with floating navigation and panels, matching the quiet mini view. Softer sunlight, corrected rainbow colors and visibility, and grounded growing plants with evening-lit indoor pots.
- Add three seasonal garden settings and a compact village study with seasonal window views, plus a four-language background studio with placement sheets, prompts and local background package import.
- Start fishing from the full-yard menu when friends cover the water.
- Show planted flowers in ceramic pots indoors.
- Keep neighboring atlas artwork out of the picnic blanket drawing.
- The yard: invite friends from Codex pet files, pet them, put down a treat, and watch them stroll through scenery whose time of day, weather and season change: the sun and moon cross the sky by the clock and the moon shows its phase, cherry blossoms in spring give way to deep green, autumn leaves and muted winter green, petals and leaves drift down, birds pass now and then, and a rainbow follows the rain. Auto weather follows the season (snow only in winter). Games are hide and seek (find the friend whose name is called), a parade and tag. A friend's name tag opens the conversation (it shows a speech mark under the pointer). Petting scatters hearts, treats and an agent's finished work scatter sparkles, a pressed friend squashes and bounces back, speech bubbles pop in, and stars twinkle at night. All of it stops when the system asks for reduced motion.
- A painted yard: the hills, trees, clouds and sky are painted after the backgrounds of hand-painted animated films and the trees of Animal Crossing (flat masses of leaves in deep shade, shade and warm light, heaped clouds white on top and blue below, groves on the far hill, mountains in haze, a small lake in the valley mirroring the sky, a big tree framing the edge), and painted again only when the time of day, the weather or the season changes, so it costs nothing while it stands still.
- Fishing and bugs: click the lake and the nearest friend goes to the shore and casts; click the float when it dips to land the fish, which differs by season, time and weather (eighteen kinds through the year, each a different size every time, and the moonlight carp only during the harvest moon). Click a butterfly, dragonfly or firefly and a friend leaps for it (fifteen kinds, and the golden firefly only on firefly nights). Rare kinds say so in the album. An Album in the tools gathers everything in four books (Flowers counted when they bloom, Fish, Bugs, Gifts), the ones not yet found as silhouettes with when and where to look.
- Seasonal events: a cherry blossom festival (more petals and butterflies), firefly nights (many more fireflies and a golden one), the harvest moon (a big full moon and the moonlight carp), winter lights (little lights on the big tree) and the New Year. Each announces itself once a year, gets friends talking, and brings a gift that comes only then (cherry sapling, watermelon, pumpkin, snowman). South of the equator they come six months later.
- Yard sounds: a breeze, waves on the lake, gusts through the leaves, birds by day, crickets on warm nights and rain when it rains, all following the time of day, the weather and the season, with small notes when you pat a friend, a fish bites or is landed, a gift comes or a closeness level is reached. Made in the app, nothing downloaded. On by default at a low volume and only while the yard can be seen; turn them off with Menu → Sound, Settings → The yard (with a volume slider), View → Yard Sounds or Cmd/Ctrl+Shift+S.
- Closeness: each friend grows closer through time in the yard and what you do together (patting, treats, chatting, watering, catching, gifts), up to a day's worth, so it comes over days. Hearts on the name tag and a row in the Friend tab show how close it is and what the next level brings: a welcome back, fishing on its own, more seeds, and at the last level a flower on its tag and words just for you. Nothing is lost by being away.
- The garden: friends out for a stroll find seeds now and then; plant them on the field and they grow by the clock (also while the app is closed) from sprout to bud to a flower of the season they were planted in, one of two each season: tulip or daffodil, sunflower or hydrangea, cosmos or chrysanthemum, camellia or snowdrop. Friends water a plant you click and visit the flowers on their own. Once a day a friend brings a gift for the yard (fourteen kinds: a bench, a lantern, a birdhouse, a little pond, a mailbox, a picnic blanket, a pinwheel, a campfire, a swing, a flowerpot, a stump stool, a tent, a signpost and a wind chime) and sets it down; drag it wherever you like, and friends sit on the bench, the swing and the stump, gather on the blanket and look into the pond. A friend behind a gift or a flower is hidden by it, and names and speech bubbles stay on top. The lantern and the campfire glow from evening on, and the wind chime rings when a friend visits it. The yard holds twelve. The yard becomes your own over the days.
- Friends are never lost to a missing pet file: one whose file is not found at start (a folder unplugged or moved) is kept with its closeness and comes back once the file does, and a notice says how many are waiting; a coding agent that reports to it goes to the first friend meanwhile.
- Starter pets: three come with the app: Daisy the explorer, Clover the kitten gardener and Pip the cheerful puppy. They are under "PlayPets starter pets" on the Invite tab. All three change into summer and winter outfits, and Clover is the face of the app icon, the website and the installers.
- Places: choose Hill garden, Stone courtyard, Lakeside cottage or Cozy living room from the scene menu. Outdoor places have seasonal scenery and their own fishing positions; the study has time-of-day lighting, seasonal window views and weather outside the glass. Friends, plants and collections stay with you when you change places.
- Pick a season in Place & atmosphere or Settings for the scenery and the friends' outfits, or let it follow the calendar; festivals keep their real dates either way.
- Painted artwork for the yard's layers, flowers and garden growth, gifts, and every fish and bug, each shown in the album on a softly lit stage; leaves, petals, rain and snow have their own textures, and a net sweeps when a bug is caught.
- A Type filter on the Invite tab (All, People, Animals, Other), from the pet file's `kind`, together with a search by name and creator; the import dialog lists community sites to browse for pets.
- The Friend tab reads like a messenger: the friend's name, state, relationship and closeness at the top with a menu for what is done to the friend (settings, AI connection, clearing the chat, sending it away), the conversation filling the panel, and the AI and "Bring friends in" at the bottom of the message box. A conversation not yet started offers a few first lines to pick with one click. A friend's turn in the conversation opens with its picture, as in a messenger.
- Chat: give each friend its own AI (a Claude Code or Codex subscription, Ollama, or an OpenAI-compatible server). Set a personality or change it by talking, and talk with several friends at once.
- Relationships: in friend settings, pick Friend, Partner, Dependable mentor or Playful younger sibling from cards that say the voice each brings, and fill in "What it calls you" (its example follows the relationship). The Friend tab shows the relationship beside the friend's closeness, and a click on it changes it; the closeness levels (Just met to Dearest) say how close, not what you are to each other. A partner, a mentor and a younger sibling each welcome you back, grow closer and say what you mean to them in a voice of their own, with no AI. The tone and form of address change, and friends know each other's relationships and keep that tone when they talk or chat among themselves.
- Let them chat: from the yard toolbar, friends with an AI talk among themselves about the time and the weather. In Settings they can also chat on their own every 20 minutes.
- The first time the app opens, the empty yard asks who to play with and shows the starter pets, moving: one click brings one in. Then a small card lists what is left (give a friend an AI, pick a friend for your coding agent) and ticks off what is done. When Claude Code or Codex CLI is installed, one press of "Connect now" connects every friend with no key, and with two or more friends they start talking right away. The AI connection dialog shows each kind of AI as a card that says what it needs, marks what this computer has, and has a switch to give the same AI to the other friends that have none yet. A message written to a friend with no AI is sent once one is connected.
- Coding agent integration: through Claude Code, Gemini CLI and Cursor hooks, Codex notifications and MCP, a friend reacts while the agent works and tells you about recent work. The app executable receives it directly, without Node.js.
- Assigned friends: in Settings, pick which friend each coding agent reports to. The copied settings name that friend, so Claude Code can go to Tabby and Codex to Smoky.
- The assigned agent shows on the friend's name tag and as a chip in the Friend tab, and when several are busy, the yard caption counts them.
- A dot by a friend's head shows the coding agent's state (working: blinking orange, waiting: blue, done: green, trouble: red). Done and trouble fade after 30 minutes, and the state stays while you chat with that friend during the agent's work.
- Pet import: from a community pet page address, a GitHub folder, or a folder on your computer. The Invite tab groups pets by where they live and opens that folder.
- Import links: opening `playpets://import?url=<pet page address>` imports that pet and opens the Invite tab, so a pet gallery can add an "Open in PlayPets" button.
- Desktop mode: friends come out on every monitor, stroll around, can be dragged, and look toward the mouse. Pointing at a friend shows its name as a button that opens the conversation, and petting scatters hearts. On macOS they also show over other apps in full screen.
- Start at login: a switch in Settings → General. With desktop mode on, the friends come out at login and the yard window waits in the tray.
- The yard fills its frame: the scene label (which opens the time of day and weather), the tools and a Games menu float over the painting, and the tools keep one row in any width. How the yard is shown sits on the yard itself, beside the clock, as a video player keeps its controls: Show on desktop (a switch that stays pressed while on, with Stroll beside it), the mini view and the sounds; the top bar only has the tabs, and Settings is a gear at the end of them; it opens as a wide sheet over the yard with an index of its groups (General, The yard, Coding agent hooks, About PlayPets), since nothing in it needs a view of the yard. On macOS a View menu opens the Friend and Invite tabs and switches mini view and desktop mode; the same keys (Cmd or Ctrl+1, +2, +Shift+M, +Shift+D) work on every system.
- Mini mode: a small window with just the yard that stays on top. It first opens in the screen's bottom-right corner, then where it was last left; treat and let-them-chat buttons rise over the yard under the pointer.
- Quick conversations open inside the mini yard, without leaving mini mode.
- Dark appearance: the shell, menus, album, dialogs and mini conversations follow the system's dark mode.
- Languages: Korean, English, Japanese and Simplified Chinese. The app follows the system language at first and can be changed in Settings; the desktop window switches along with it.
- Updates and menus: a newer version shows as a button in the top bar and a dot on the Settings gear; it opens an update window with "What's new" (the version's page on the site), "Later" and "Install and restart" with download progress. Settings is grouped into General, The yard, Coding agent hooks and About PlayPets (the version, updates, and links to the site, the user guide, release notes, GitHub, a problem report and the license). The tray menu has check-marked switches for the mini view, desktop mode and strolling (shown only when they apply), then Settings, Check for updates ("Update to v…" once one is known) and About; on Windows a left click on the icon opens the yard; when a coding agent waits for the person or ran into trouble, the icon gets a small blue or red mark and its tooltip names the friend; on macOS the menu bar has About, Check for Updates, Settings (⌘,) and an Edit menu; Ctrl+, opens Settings on Windows and Linux.
- Installer screens: the macOS disk image opens on a picture of the yard that shows dragging the app to Applications, and the Windows installer has pets on its first and last pages and in the step headers. Linux software centers (Ubuntu App Center, GNOME Software, KDE Discover) show a description and screenshots and list the app under Games.
- Downloads: macOS dmg, Windows installer and portable zip, Linux deb and AppImage (x64 and arm64) on GitHub releases; a trial MSIX from a local build.
- The website in English, Korean, Japanese and Simplified Chinese, with a creator kit for each companion: character, wardrobe, expression and motion references, the prompts used, and pet files ready to import.

### Security
- Coding-agent hooks never send your prompts or tool inputs, but the short completion and notification reports they carry can contain work details, and those reports can reach the AI provider of the friend that hears them.
- Pet import downloads files only from the site of the pasted address (its subdomains and the hosts of registered communities), and does not follow a page that points anywhere else. Private addresses are blocked when the name is resolved.
- A pet file's description reaches the AI labeled as a description, not an instruction, and a personality saved during a chat keeps that label.
- Claude Code and Codex run in a folder of the app's own that no one else can write to, and get the friend's instructions from a file there or from standard input rather than the command line, where other programs could read them (unless that folder cannot be made).

### Known limitations
- The downloads are not code-signed, so macOS Gatekeeper and Windows SmartScreen block the first launch.
- On Linux the window is drawn with WebKitGTK's shared-memory renderer, because its DMA-BUF renderer leaves the window blank or frozen where there is no usable GPU (a virtual machine, a remote desktop, some drivers).
- The Windows build was checked in a virtual machine (the x64 installer on Windows 11 ARM), installing and running, but has not been tested enough on real machines yet.
