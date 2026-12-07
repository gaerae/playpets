---
title: 把 ChatGPT 宠物和 Codex 宠物带到桌面上
description: 把聊天窗口里的 ChatGPT 宠物、Codex 宠物带到桌面上。免费应用 PlayPets 读取同样的宠物文件，让它和最多 12 位伙伴一起玩。
---

# 让你的 ChatGPT 宠物来到桌面上

ChatGPT 宠物是 ChatGPT 桌面应用和 Codex 在你工作时显示在旁边的小角色，也有人叫它 Codex 宠物。PlayPets 是一款读取同样宠物文件的免费开源桌宠应用。你的宠物离开聊天窗口，来到画里一样的乐园和你的桌面上，和其他宠物一起玩。

## 宠物在 PlayPets 里能做什么 {#what}

- 原样读取宠物文件，不复制，也不修改。
- 用精灵图里的全部动作，在乐园和桌面上散步。
- 和 PlayPets 自带的四位伙伴、你的其他宠物一起玩。
- 连接 AI 之后，它会和你聊天，也会和其他伙伴聊天。
- 还能陪着 Claude Code、Codex、Gemini CLI 等编码代理工作。

## 宠物文件在哪里 {#folders}

一只宠物就是一个文件夹，里面有 `pet.json` 和一张精灵图。在 ChatGPT 桌面应用的**设置 → 宠物**（Settings → Pets）里用**创建宠物**（Create pet）做出的宠物，保存在 Codex 宠物文件夹里。PlayPets 每次启动都会读取这个文件夹。

| 系统 | 文件夹 |
|---|---|
| macOS、Linux | `~/.codex/pets` |
| Windows | `%USERPROFILE%\.codex\pets` |

- 如果设置了 `CODEX_HOME`，PlayPets 会读取其中的 `pets` 文件夹。
- PlayPets 只读取这个文件夹，所以你的宠物在 ChatGPT 和 Codex 里保持原样。

## 把宠物带进来 {#steps}

1. 在 macOS、Windows 或 Linux 上安装 PlayPets（[安装方法](./guide/install.md)）。
2. 在 ChatGPT 桌面应用里用**设置 → 宠物 → 创建宠物**做一只宠物，已有的宠物也可以。
3. 打开 PlayPets。如果做宠物时它已经开着，先退出再重新打开：它在启动时读取文件夹。
4. 打开**伙伴与设置 → 邀请伙伴**。你的宠物在 **Codex 宠物文件夹**里，点卡片上的 `+`，它就走进乐园。
5. 想让它待在桌面上，就在乐园里右键点它，选择**在桌面上显示**。

Codex Pets（codex-pets.net）、Petdex 等社区网站上的宠物，用**导入**带进来（[导入宠物](./guide/import.md)）。

## ChatGPT 应用和 PlayPets {#compare}

| | ChatGPT 桌面应用 | PlayPets |
|---|---|---|
| 屏幕上的宠物 | 一只浮动的宠物 | 最多 12 位伙伴一起玩 |
| 显示什么 | 聊天状态：运行中、需要输入、已就绪、受阻 | 它在乐园和桌面上的一天，以及每个编码代理在做什么 |
| 编码代理 | ChatGPT 和 Codex 的聊天 | 每个代理有自己的伙伴：Claude Code、Codex、Gemini CLI、Cursor 等 |
| 聊天 | 和 ChatGPT 快速聊天 | 通过你选的 AI，和你聊，也和其他伙伴聊 |

- ChatGPT 一栏整理自 OpenAI 的[宠物指南](https://learn.chatgpt.com/docs/pets)，2026 年 12 月查阅。
- PlayPets 是一款单独的应用，不会改动 ChatGPT 或 Codex。
- 在[首页](./index.md#codex-pets)也能并排比较。

## 常见问题 {#questions}

### PlayPets 是 OpenAI 做的吗？

不是。PlayPets 与 OpenAI 没有关联，也没有得到 OpenAI 的认可，是一位开发者做的开源应用（[GitHub](https://github.com/gaerae/playpets)）。

### 需要 ChatGPT 账号吗？

不需要。PlayPets 不登录任何服务，直接读取你电脑上的宠物文件。在乐园里玩也不需要 AI 账号，只有和伙伴聊天时才要连接 AI。

### 我在 ChatGPT 里的宠物会变吗？

不会。PlayPets 只读取 Codex 宠物文件夹，不会移动、修改或删除你的宠物，这个文件夹里的宠物也没有删除按钮。

### 能用 codex-pets.net 或 Petdex 上的宠物吗？

能。把宠物页面的地址粘贴到邀请伙伴的**导入**里，或者点网站上的**在 PlayPets 中打开**链接（[导入宠物](./guide/import.md)）。

### 能专门为 PlayPets 做一只新宠物吗？

能。[角色制作室](./guide/creator-kit.md)会准备好 AI 工具画宠物需要的东西。为 PlayPets 做的宠物放进 Codex 宠物文件夹后，在 ChatGPT 和 Codex 里也能用。

ChatGPT 和 Codex 是 OpenAI 的商标。PlayPets 是一款读取同样宠物文件的独立开源应用。
