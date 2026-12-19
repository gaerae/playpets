<div align="center">

<a href="https://playpets.gaerae.com/"><img src="assets/banner.png" alt="Banner: a yard where your pets talk to each other"></a>

# PlayPets

**A desktop companion: pet friends live in a painted yard, step out onto your desktop, and keep you and your coding agents company.**

Free and open source. No account. An AI is optional.

[![Latest release](https://img.shields.io/github/v/release/gaerae/playpets?style=flat-square&color=f4c44f&label=release)](https://github.com/gaerae/playpets/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/gaerae/playpets/total?style=flat-square&color=b98257)](https://github.com/gaerae/playpets/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-4a3523?style=flat-square)](LICENSE)
![macOS · Windows · Linux](https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-Tauri%202-c45237?style=flat-square)

**[Download](https://playpets.gaerae.com/#download)** · **[User guide](https://playpets.gaerae.com/guide/)** · **[Studio](https://playpets.gaerae.com/guide/creator-kit)** · **[Releases](https://playpets.gaerae.com/releases/)** · **[Developer docs](https://playpets.gaerae.com/dev/)**

[English](https://playpets.gaerae.com/) · [한국어](https://playpets.gaerae.com/ko/) · [日本語](https://playpets.gaerae.com/ja/) · [简体中文](https://playpets.gaerae.com/zh-hans/)

<img src="assets/demo.gif" alt="Four friends dig up a find and catch a fish in the yard, then watch a show light up the night sky">

</div>

## What makes it special

- **A painted yard to look around.** Four places change with the season, the time of day and the weather.
- **Things to do together.** Friends dig, plant, fish and play four games (one only in winter), and fill a 253-entry album with you.
- **Out on your desktop.** Send a friend, a gift, a flower or a tree out from its right-click menu. On macOS they stay over full-screen apps too.
- **Never in the way.** PlayPets waits in the tray, can start at login, and draws only while something moves.
- **They talk.** Up to 12 friends chat with you and with each other, each through the AI you pick for it.
- **They keep your coding agent company.** A friend works while the agent works, comes forward when it needs your approval and cheers when it is done.
- **Bring your own friends.** Codex pet files work as they are. The studio gives your AI tool a kit to draw a new friend or a new place.

| Friends talk among themselves | Out on your desktop while you code | A friend for each coding agent |
|---|---|---|
| ![Four friends in the yard, chatting in speech bubbles](website/public/shots/1.10.3/en/yard-talk.webp) | ![Four friends on the desktop below a terminal running tests](website/public/shots/1.10.3/en/desktop.webp) | ![Coding tools settings with a reacting friend chosen for each agent](website/public/shots/1.10.3/en/settings-agents.webp) |

## Works with

| For | Choices |
|---|---|
| Chat | A signed-in Claude Code or Codex CLI, local Ollama, an OpenAI or Grok key, or any OpenAI-compatible server |
| Coding agents | Claude Code, Codex, Gemini CLI, Cursor, Grok Build, Qoder, Kimi Code and other MCP tools |

## Install

| System | Runs on | Get it |
|---|---|---|
| macOS | Apple Silicon and Intel | Homebrew, or the `.dmg` |
| Windows | Windows 10 or 11, x64 and ARM | [Microsoft Store](https://apps.microsoft.com/detail/9NSKXQ6R187M), winget, or the `-setup.exe` |
| Linux | Ubuntu 22.04 or newer, x64 and arm64 | The `.deb` (Debian, Ubuntu) or the `.AppImage` (needs FUSE 2) |

macOS:

```bash
brew install gaerae/tap/playpets
```

Windows:

```powershell
winget install --id 9NSKXQ6R187M --source msstore
```

- Every file is on the [latest release](https://github.com/gaerae/playpets/releases/latest).
- The macOS app is signed and notarized.
- The Store and winget packages are signed by Microsoft and need Windows 10 version 2004 or later.
- The Windows installer from GitHub is not code-signed yet, so SmartScreen may warn: [how to get past it](https://playpets.gaerae.com/guide/install#installer-from-github).
- Updates, the data folder and the rest: the [install guide](https://playpets.gaerae.com/guide/install).

## First steps

1. Open **Friends & settings → Invite a friend** and pick Daisy, Clover, Pip or Miso.
2. To chat, connect an AI in **Settings → Friends & AI**. Installed Claude Code and Codex are found for you. Without one, friends still play, garden, fish and go out onto your desktop.
3. Point at a friend and click its name tag to chat.
4. Optional: in **Settings → Coding tools**, press **Connect** next to your coding agent.

The [user guide](https://playpets.gaerae.com/guide/) covers the rest:

| Topic | Guide |
|---|---|
| Chat, AI connections and what they cost | [Chat](https://playpets.gaerae.com/guide/chat) |
| The yard, the album and the games | [Play](https://playpets.gaerae.com/guide/play) |
| Friends and finds on the desktop | [Desktop](https://playpets.gaerae.com/guide/desktop) |
| Coding agents | [Agents](https://playpets.gaerae.com/guide/agents) |
| Codex and community pets | [Import](https://playpets.gaerae.com/guide/import) |
| Common questions | [FAQ](https://playpets.gaerae.com/guide/faq) |

## Privacy

- No account, no analytics, no ads.
- Pets and settings stay in a data folder on your computer.
- API keys go only to the system's secure storage.
- Conversations stay in memory and are gone when the app quits.
- With an AI connected, a chat sends your message, the recent conversation, the friend's name and persona, and a few yard facts to the AI you picked. That service's own policy applies.
- The coding-agent bridge stays on this computer (127.0.0.1, with a token).
- Hooks leave out your prompts and tool inputs.
- Short completion reports can still reach your chosen AI in a conversation. A local model keeps them on this computer.
- Details: the [privacy policy](https://playpets.gaerae.com/privacy).

## Development

Needs Rust stable 1.99+, Node.js 26.12.1+ and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
pnpm install --frozen-lockfile
pnpm test            # Rust and page tests
pnpm run lint
pnpm run test:e2e    # the real app, in a desktop session
```

Run your build with its own data, so your usual friends stay untouched:

```bash
pnpm run build:app && PLAYPETS_DATA="$PWD/.dev-data" pnpm run start
```

- Start with [Set up a development environment](docs/getting-started.md).
- Architecture, standards and the coding-agent CLI and MCP specs: the [developer docs](docs/README.md).
- Before a PR: [CONTRIBUTING.md](CONTRIBUTING.md), including the note on AI-assisted changes. Also [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [CHANGELOG.md](CHANGELOG.md).
- Rules for AI coding agents and review bots: [AGENTS.md](AGENTS.md).
- A bug or an idea: [open an issue](https://github.com/gaerae/playpets/issues), or read the [FAQ](https://playpets.gaerae.com/guide/faq) first.
- A security problem: report it privately ([SECURITY.md](SECURITY.md)), not in an issue.

## License and trademarks

- MIT ([LICENSE](LICENSE)), including the pet mascot art in `assets/`.
- Imported community pets belong to their creators; the source is saved with each in `pet.json`.
- PlayPets is not affiliated with or endorsed by OpenAI, and only reads the Codex pet file format.
- ChatGPT and Codex are trademarks of OpenAI. Claude, Gemini, Cursor, Grok and Ollama are trademarks of their companies.
