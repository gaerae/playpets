---
title: ChatGPT pets and Codex pets on your desktop
description: Your ChatGPT or Codex pet, out of the chat window and onto your desktop. Free PlayPets reads the same pet files, so it plays with up to 12 friends at once.
---

# Your ChatGPT pet, out on the desktop

A ChatGPT pet is the little character the ChatGPT desktop app and Codex show beside your work; people also call it a GPT pet or a Codex pet. PlayPets is a free, open-source desktop pet app that reads the same pet files. Your pet leaves the chat window for a painted yard and your desktop, and plays there with other pets.

## What PlayPets does with your pet {#what}

- It reads your pet's files as they are. Nothing is copied or changed.
- Your pet strolls the yard and the desktop with every action in its sheet.
- It plays with the four friends that come with PlayPets and with your other pets.
- Connect an AI and it talks with you and with the other friends.
- It can keep a coding agent company, such as Claude Code, Codex or Gemini CLI.

## Where your pet files are {#folders}

A pet is one folder with a `pet.json` and a sprite sheet. Pets you make with **Create pet** in the ChatGPT desktop app (**Settings → Pets**) are kept in Codex's pet folder, and PlayPets looks there each time it starts.

| System | Folder |
|---|---|
| macOS, Linux | `~/.codex/pets` |
| Windows | `%USERPROFILE%\.codex\pets` |

- If you set `CODEX_HOME`, PlayPets looks in its `pets` folder instead.
- PlayPets only reads this folder, so your pet stays the same in ChatGPT and Codex.

## Bring your pet in {#steps}

1. Install PlayPets on macOS, Windows or Linux ([how](./guide/install.md)).
2. Make a pet in the ChatGPT desktop app with **Settings → Pets → Create pet**, or use one you already have.
3. Open PlayPets. If it was already open when the pet was made, quit it and open it again: it reads the folder when it starts.
4. Open **Friends & settings → Invite a friend**. Your pet is under **Codex pet folder**; click its `+` and it walks into the yard.
5. To have it on your desktop, right-click it in the yard and choose **Show on desktop**.

A pet from a community site such as Codex Pets (codex-pets.net) or Petdex comes in with **Import** instead ([Import a pet](./guide/import.md)).

## The ChatGPT app and PlayPets {#compare}

| | ChatGPT desktop app | PlayPets |
|---|---|---|
| Pets on screen | One floating pet | Up to 12 friends, playing together |
| What it shows | How your chats are doing: running, needs input, ready or blocked | Its own day in the yard and on the desktop, and what each coding agent is doing |
| Coding agents | Your ChatGPT and Codex chats | Each agent with its own friend: Claude Code, Codex, Gemini CLI, Cursor and more |
| Talking | Quick Chat with ChatGPT | Talks with you and the other friends through the AI you choose |

- The ChatGPT column comes from OpenAI's [Pets guide](https://learn.chatgpt.com/docs/pets), read in December 2026.
- PlayPets is a separate app. It doesn't change ChatGPT or Codex.
- See them side by side on the [home page](./index.md#codex-pets).

## Questions {#questions}

### Is PlayPets made by OpenAI?

No. PlayPets isn't affiliated with or endorsed by OpenAI. It's an open-source app made by one person, [on GitHub](https://github.com/gaerae/playpets).

### Do I need a ChatGPT account?

No. PlayPets reads the pet files on your computer without signing in to anything, and playing in the yard needs no AI account. Only talking with a friend needs an AI you connect.

### Will my pet change in ChatGPT?

No. PlayPets only reads Codex's pet folder. It doesn't move, edit or delete your pet, and it has no trash button for pets in that folder.

### Can I use a pet from codex-pets.net or Petdex?

Yes. Paste the pet page's address into **Import** in Invite a friend, or click an **Open in PlayPets** link where a site has one ([Import a pet](./guide/import.md)).

### Can I make a new pet just for PlayPets?

Yes. The [Character studio](./guide/creator-kit.md) gives your AI tool what it needs to draw one. A pet made for PlayPets works in ChatGPT and Codex too, once it's in the Codex pet folder.

ChatGPT and Codex are trademarks of OpenAI. PlayPets is an independent open-source app that reads the same pet files.
