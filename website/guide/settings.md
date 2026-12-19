---
description: Language and startup, friends and AI, updates, menus and shortcuts, quitting, the data folder, and what PlayPets saves and what it doesn't
---

# Settings

Open **Friends & settings → Settings**. It has four sections: **Language & startup**, **Friends & AI**, **Coding tools** and **About PlayPets**, where the app's updates are.

::: tip At a glance
| To | Where | More |
|---|---|---|
| Change the language | **Language & startup** | [Language](#language) |
| Start PlayPets with your computer | **Language & startup** | [Start at login](#start-at-login) |
| Edit or add an AI connection | **Friends & AI** | [Friends & AI](#friends-ai) |
| Let friends chat or dig on their own | **On their own** in **Friends & AI** | [On their own](#switches) |
| Connect a coding agent | **Coding tools** | [Coding agents](./agents.md) |
| Update PlayPets | **App updates** in **About PlayPets** | [App updates](#app-updates) |
| Open the data folder, the guide or the privacy policy | **About PlayPets** | [About PlayPets](#about) |
| Change the season, sounds or volume | Not in Settings: **Place & atmosphere → Atmosphere** | [The yard](./play.md#weather) |
| Close or quit | **Friends & settings** | [Quit PlayPets](#quit) |
| Use the keyboard | | [Shortcuts](#shortcuts) |
:::

| | Large window | Small window |
|---|---|---|
| Layout | List on the left, chosen section beside it, as in System Settings | Opens on the list, one section at a time |
| Opens on | The section you last had open | The list |
| Back | Returns to Friends & settings | From a section: to the list. From the list: to Friends & settings |

- **About PlayPets** and **Check for updates…** in the macOS menu bar, the tray's update item and an update notice open **About PlayPets** directly. In a small window, Back still returns to the list.
- Close returns to the scenery.
- When an update is available, a dot shows on Settings in the menu.

## Language <Since v="0.1.0" /> {#language}

Pick 한국어, English, 日本語 or 简体中文. At first PlayPets follows your system language.

- Changing it reloads the yard and the desktop windows in the new language; the tray menu and window title change with them.
- A reply still being generated is canceled. Earlier messages stay as they were, untranslated.
- Friends greet you and chatter in the language you picked, and AI replies use it too by default. For an answer in another language, ask for it in your latest message.
- With coding agents and the terminal, the app speaks English.
- Saved as `language` in `state.json`.
- For testing: start the app with `PLAYPETS_LANG=ko|en|ja|zh-hans`. It takes priority over the saved language for that run only; the saved language stays as it was.

## Start PlayPets when you log in <Since v="0.1.0" /> {#start-at-login}

Turn this on and PlayPets starts whenever you log in to your computer. It's off by default.

- With desktop mode on, the yard window doesn't open at login: what you put out on the desktop comes out, and the window waits in the tray.
- Your system keeps this choice: Login Items on macOS, Startup apps on Windows, an autostart entry on Linux. Turning it off in either place turns it off.
- Microsoft Store version: once PlayPets is turned off in Windows, the app can't turn it back on. Turn it on in Windows **Settings → Apps → Startup**.

## Friends & AI <Since v="1.2.0" /> {#friends-ai}

The section has two groups. **AI connections** lists every connection, with how many friends use it and an **Edit** button. No connection yet? Friends still play and react without one. **On their own** holds what friends do by themselves.

- **Edit**, or **Connect an AI** under the list for a new connection, opens the connection form right in the section. No window covers Settings.
- Editing a connection here moves no friend to it.
- **Esc** folds the form. If you typed something, it says "You have changes here. Save them, or press Cancel to discard them." instead.
- How to make a connection: [Chat with a friend](./chat.md#making-a-connection).

### On their own {#switches}

| Switch | Default | What it does | Needs an AI |
|---|---|---|---|
| **Let them chat now and then** <Since v="0.1.0" /> | Off | Friends with an AI have a short chat every 20 minutes. A round is skipped while the window is hidden or someone is answering | Yes |
| **Let them dig on their own now and then** <Since v="1.2.0" /> | Off | While the yard is shown, an idle friend digs a spot of its own every few minutes. What it finds is kept, as with any dig | No |

- Chatting uses your subscription allowance or your provider's billing, so turn it on when you want it. Local Ollama models have no hosted inference fee.
- A friend doesn't dig on its own during a game, while you hold a tool, or in places without soil, such as Garden workshop.

## About PlayPets <Since v="0.1.0" /> {#about}

Under the name come two groups, then a row of links to the project's pages. Links open in your browser.

| Group | Holds |
|---|---|
| **App updates** | Your version, when PlayPets checks, **Check for updates** and what changed in this version; see [App updates](#app-updates) |
| **Help** | The user guide, **Report a problem** with **Copy problem report** under it (the errors since PlayPets opened, to paste into the report), reporting an AI reply, **Open the data folder** (friends, settings and backups; see [Data folder](#data-folder)) |
| The row of links | The website, release notes, GitHub, the privacy policy, the license |

## App updates <Since v="0.1.0" /> {#app-updates}

The first group of **About PlayPets**. How PlayPets updates depends on where you installed it. Test MSIX packages update through their package, as the Store version does.

| | Microsoft Store | GitHub installer |
|---|---|---|
| Installs updates | The Store | PlayPets, only when you choose |
| Checks on its own | When PlayPets starts, then every six hours | 20 seconds after startup, then every six hours |
| **Check for updates** | Asks the Store now | Reads `latest.json` from GitHub releases |
| A new version | Shows in the yard and here, without a version number: the Store says an update waits, not which. **Update with Microsoft Store** has the Store download and install it, with its progress here; PlayPets closes for a moment and opens again. Where the Store cannot do it from the app, its PlayPets page opens instead | Its entry opens **Friends & settings → Settings → About PlayPets** |
| While it installs | PlayPets closes for a moment and opens again | PlayPets downloads, verifies and installs it, then restarts |

| In the group | What it does |
|---|---|
| The version row | Shows the current version, and under it that PlayPets checks quietly and installs only when you choose |
| **Check for updates** | Says "You're up to date" when you are |
| **What changed in this version** | Opens the release page of the version you use |
| **What's new** | Opens the new version's release page in your browser |
| **Install and restart** | Downloads, verifies and installs, all in this group, with no separate update window. Progress, retry after a failure and errors stay here too. With the download size unknown, progress has no percentage |

- Your friends and settings stay after the restart, and a brief notice confirms the installed version.
- Storage and network details: [privacy policy](../privacy.md).

## Quit PlayPets <Since v="0.1.0" /> {#quit}

| In **Friends & settings** | What it does |
|---|---|
| **Close window** | Hides the yard in the tray. Desktop friends and agent hooks keep running |
| **Quit PlayPets** | Exits at once; conversations are not saved. Same as **Quit PlayPets** in the tray and <kbd>⌘</kbd> <kbd>Q</kbd> on macOS |

- Neither is a direct item in the scenery's right-click menu. Choose Friends & settings first.

## Menus and shortcuts <Since v="0.1.0" /> {#menus}

- Move the pointer to the top of the yard and buttons appear to reset the window size, minimize and close. **Reset window size** is in the scenery's right-click menu too.
- If you unplug a monitor and the window no longer fits, it comes back inside the screen that is left on its own.

### Tray menu

It opens from the cat in the menu bar or taskbar. Its items, in order:

1. **Open the yard**
2. The desktop: **Show on desktop**, and while it is on, **Stroll on desktop** and **Grass on desktop**
3. This window: **Yard sounds**, **Always on top**, **Reset window size** (puts the yard back at its usual size in the middle of the screen)
4. **Settings…** and **Quit PlayPets**

- The menu stays short: friends, inviting, play and places open from the yard, and checking for updates and About PlayPets are in **Settings**.
- Without friends, the desktop switches are left out; the rest stays.
- Sound shows a check mark when on.
- When a new version is ready, **Update to v…** appears above **Settings…**.
- On Windows, left-click opens the yard; right-click opens the menu.
- A small blue or red mark signals an agent waiting for you or reporting trouble. The tooltip and the menu's first line name its friend; choose that line to go to the friend.

### macOS menu bar

| Menu | Items |
|---|---|
| **PlayPets** | **About PlayPets**, **Check for updates…**, **Settings…**, hiding, **Quit PlayPets** |
| **Edit** | Cut, copy and paste in text fields |
| **View** | **Friends & settings**, **Friends**, **Invite a friend…**, **Play**, **Place & atmosphere**; **Always on top**, **Show on desktop** and **Yard sounds** with a check mark (the desktop switch is grayed out until a friend is in) |
| **Window** | **Reset window size**, minimize and close |

### Shortcuts {#shortcuts}

<kbd>⌘</kbd> on macOS, <kbd>Ctrl</kbd> on Windows and Linux.

| Keys | Does |
|---|---|
| <kbd>⌘</kbd> <kbd>1</kbd> | Open Friends |
| <kbd>⌘</kbd> <kbd>2</kbd> | Open Invite a friend |
| <kbd>⌘</kbd> <kbd>3</kbd> | Open Play |
| <kbd>⌘</kbd> <kbd>4</kbd> | Open Place & atmosphere |
| <kbd>⌘</kbd> <kbd>,</kbd> | Open Settings |
| <kbd>⌘</kbd> <kbd>Shift</kbd> <kbd>P</kbd> | Open Friends & settings |
| <kbd>⌘</kbd> <kbd>Shift</kbd> <kbd>M</kbd> | Always on top on or off |
| <kbd>⌘</kbd> <kbd>Shift</kbd> <kbd>D</kbd> | Show on desktop, on or off |
| <kbd>⌘</kbd> <kbd>Shift</kbd> <kbd>S</kbd> | Yard sounds on or off |
| <kbd>⌘</kbd> <kbd>0</kbd> | Reset window size |
| <kbd>⌘</kbd> <kbd>Q</kbd> | Quit PlayPets (macOS) |

## Data folder <Since v="0.1.0" /> {#data-folder}

| Operating system | Location |
|---|---|
| macOS | `~/Library/Application Support/app.playpets/` |
| Windows | `%APPDATA%\app.playpets\`. Microsoft Store, also through winget: inside the package's own folder |
| Linux | `~/.local/share/app.playpets/` |

| File | Contents |
|---|---|
| `state.json` | Friends, AI connections, settings and the yard's progress (list below) |
| `bridge.json` | The port and token for agent hooks. Rewritten every time the app starts |
| `pets/` | Pet folders imported from an address or a ZIP |
| `backgrounds/` | Imported backgrounds, one file each |
| `builtin/` | Four bundled starter entries, unpacked and checked at each start. Each has its own baseline artwork |

- `state.json` holds:
  - friends: name, personality and where it came from, relationship, what it calls you, size, position, chosen AI connection
  - the list of AI connections (without keys)
  - language, desktop mode, strolling and grass on the desktop, each agent's friend, auto chatter, auto digging, yard sounds and their volume
  - the window's position and size and Always on top setting
  - the place, season, time of day and weather picked for the yard (`scene`)
  - the garden and decorations (`garden`), the album (`album`), closeness (`bonds`)
  - year-end letters and your answers (`letters`), and which days' notes friends left (`notes`)
  - hand-picked pet folders
  - the file's format number (`schema`)
- A `state.json` written by a newer version is copied aside, and the parts this version knows are read.

### Startup notices {#startup-notices}

If a friend can't load when the app opens, a collapsed **Startup notices** card floats just above the dock, taking no space from the yard. Open it to read the details.

| The card says | Do this |
|---|---|
| Pet files are missing | 1. Check the original pet folder and its files. 2. Restore them if needed. 3. Quit and open PlayPets again |
| The yard is at its 12-friend limit | Free a slot, then open the app again |

- These notices don't delete the saved friend records.
- Dismissing the card hides it for this session; new notices bring it back.

## Environment variables {#environment-variables}

| Variable | What it does |
|---|---|
| `PLAYPETS_DATA` | Moves the data folder somewhere else. Terminal commands (`playpets say` and so on) read the same value |
| `CODEX_HOME` | Codex's home folder. The Codex pet folder in Invite a friend becomes `$CODEX_HOME/pets` |
| `PLAYPETS_LANG` | Forces the language (`ko`, `en`, `ja`, `zh-hans`) |
| `PLAYPETS_PET` | The default friend for terminal commands. Same as the `--pet` option |
| `PLAYPETS_BRIDGE` | The path to the `bridge.json` that terminal commands read. Same as the `--bridge` option |

- Set them in the environment the app runs in: start the app from a terminal, or use your operating system's environment variable settings.

## What is saved and what is not <Since v="0.1.0" /> {#what-is-saved}

### Saved

- Each friend's name, personality, relationship, what it calls you, size and position in the yard
- Each friend's closeness
- Year-end letters and your answers, and the notes friends leave on days together (kept with the friend's conversation until you clear it)
- The garden, the decorations in the yard and the album
- The kind, server address and model name of each AI connection
- Language, desktop mode, strolling and grass on the desktop, the window position, size and Always on top setting, the chosen time of day, weather and season
- Imported pet files and where they came from

### Saved differently

- API keys never go into `state.json`. They're kept only in this computer's secure storage (macOS Keychain, Windows Credential Manager, Linux Secret Service).
- Deleting the connection deletes its key too.

### Not saved

- Conversations with your friends. Only in memory; gone when you quit the app.
- The memory of a coding agent's recent activity. Gone when you quit the app.
- Positions during a game. Friends go back to where they were when the game ends.

To remove every trace after uninstalling, delete the data folder and the PlayPets entries in the secure storage too.
