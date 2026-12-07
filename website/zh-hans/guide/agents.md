---
description: 让伙伴跟着编码代理的工作状态做出反应：一键连接或要粘贴的设置、终端命令和安全说明
---

# 编码代理联动

Claude Code、Codex CLI、Gemini CLI、Cursor、Grok Build、Qoder、Kimi Code 以及用 MCP 的工具干活时，伙伴也会跟着做出反应。点一下**连接**，或粘贴一段设置就好，不需要 Node.js。

::: tip 速查
| 想做的事 | 怎么做 | 详见 |
|---|---|---|
| 连接代理 | **伙伴与设置 → 设置 → 编码工具连接 → 连接** | [一键连接](#connect-in-one-press) |
| 自己加设置 | **复制设置**，粘贴到提示的文件里 | [复制设置并粘贴](#copy-and-paste-the-settings) |
| 看代理在做什么 | 伙伴名牌上名字旁边的圆点 | [乐园里看得到的东西](#what-you-see-in-the-yard) |
| 给每个代理指定伙伴 | 在工具那一行选**负责的伙伴** | [每位伙伴负责一个代理](#a-friend-for-each-agent) |
| 同一个代理开两个会话 | 每个会话用 `PLAYPETS_PET=名字` 启动 | [两个会话](#two-sessions-of-the-same-agent) |
| 从脚本跟伙伴说话 | `playpets say`、`status`、`run` | [直接在终端里](#from-the-terminal) |
:::

## 一键连接 <Since v="1.4.0" /> {#connect-in-one-press}

1. 打开**伙伴与设置 → 设置 → 编码工具连接**。还没用过的工具在列表下方的**其他编码工具**里，展开就能看到。
2. 点你所用工具旁边的**连接**。PlayPets 会先告诉你要改哪个文件，并询问你。
3. 在确认框里点**连接**。那一行显示**已连接**，之后启动的会话都会通知伙伴。

- PlayPets 只加自己的钩子，其他设置和其他工具的钩子保持不变。
- 原文件会留在旁边，比如 `settings.json.playpets-backup`。
- 已经连接时再点一次，什么也不会变。
- 换了负责的伙伴或挪了应用，那一行会提示需要重新连接，点**重新连接**就好。
- **断开连接**只删除 PlayPets 的条目，文件的其他部分不会动。
- 像带注释的设置这样读不懂的文件，绝不会改写。那一行会说明原因，**复制设置**照样能用。
- Codex 只运行一个 `notify` 程序。那里已经有别的程序时，PlayPets 不会动这个文件。

## 复制设置并粘贴 <Since v="0.1.0" /> {#copy-and-paste-the-settings}

<Shot name="settings-agents" caption="设置 → 编码工具连接。每个工具都有连接和复制设置按钮。" />

1. 打开**伙伴与设置 → 设置 → 编码工具连接**。还没用过的工具在列表下方的**其他编码工具**里，展开就能看到。
2. 点你所用工具旁边的**复制设置**。提示会告诉你要粘贴到哪个文件。
3. 打开那个文件，粘贴并保存。重新启动代理，马上就能接上。

| 工具 | 粘贴到哪里 | 何时通知 |
|---|---|---|
| Claude Code（推荐） | `~/.claude/settings.json` | 通过钩子（hook），每一步 |
| Codex CLI | `~/.codex/config.toml` 的最上面 | 任务结束时 |
| Gemini CLI | `~/.gemini/settings.json` | 通过钩子，每一步 |
| Cursor | `~/.cursor/hooks.json` | 编辑、命令和完成。只用观察用的钩子 |
| Grok Build | `~/.grok/hooks/playpets.json`，另存为新文件 | 通过钩子，每一步 |
| Qoder | `~/.qoder/settings.json` | 通过钩子，每一步。Qoder IDE 重启后生效 |
| Kimi Code | `~/.kimi-code/config.toml` 的末尾 | 通过钩子，每一步 |
| 其他 MCP 工具 | 工具的 MCP 设置 | AI 用 `set_pet_state`、`say`、`react`、`list_pets` 工具直接发送状态和气泡 |

- 复制的设置里有 PlayPets 可执行文件的路径。这个可执行文件本身就是联动命令，不用另外安装。
- 把应用挪到了别处，就点**重新连接**，或重新复制设置再粘贴。
- 在 1.4.0 之前复制过 Claude Code 设置的，请重新粘贴一次。这样遇到使用上限之类的错误停下时，伙伴也会告诉你。
- 文件里已经有 `hooks` 或 `mcpServers` 项时，把这段设置合并到那一项里。
- Grok Build 也会运行 Claude Code 和 Cursor 的钩子，但它的工作只显示在 Grok Build 的伙伴身上。

## 乐园里看得到的东西 <Since v="0.1.0" /> {#what-you-see-in-the-yard}

有负责代理的伙伴，名牌上名字后面有个小插头，鼠标移上去会显示**会转达Claude Code的动态**这样的提示；**伙伴**面板里名字下方的小标签也写着同样的话。名字旁边的小圆点是代理的状态。

名牌平时只在鼠标移到伙伴身上时出现。代理在等你或因出错停下时，名牌会自己出现。

| 代理在做什么 | 伙伴的状态 | 圆点 | 持续到 |
|---|---|---|---|
| 正在思考、正在使用工具（例：“正在使用 Bash”） | 工作中 | 闪动的橙色 | 代理再次通知时 |
| 等待确认或回答 | 等待回答 | 蓝色 | 代理再次通知时 |
| 完成了任务 | 任务完成 | 绿色 | 30 分钟后消失 |
| 出了错误 | 出了点问题 | 红色 | 30 分钟后消失 |
| 会话结束 | 休息中 | | |

- 状态显示在**伙伴**面板的状态胶囊里、乐园的名牌上，在桌面上会变成浮在伙伴头顶的气泡。聊天的回答在对话窗里。
- 并不是每个代理都会报告每一步。Codex CLI 只在回复结束时报告，所以它的伙伴只显示任务完成，不显示工作中或等待回答。
- Cursor 没有在等待确认时调用的钩子，所以它的伙伴不会显示等待回答。
- 伙伴最多记得 8 条最近的活动。在[聊天](./chat.md)里问它“刚才在做什么？”就好。

### 伙伴去哪儿 <Since v="1.7.0" /> {#where-friends-go}

伙伴也用自己在做的事显示代理的状态。

| 状态 | 室外空间 | 花园工坊 |
|---|---|---|
| 工作中 | 停在原地工作 | 坐到长桌前 |
| 等待中 | 走到乐园前面 | 到前面挂着铃铛的长椅旁等着 |
| 完成 | 继续散步 | 在茶桌旁歇着，等代理的下一步 |
| 出了问题 | 停在原地 | 留在座位上 |

- 一起等待的伙伴并排站着。
- 工作的伙伴比座位多时，其余的在桌子旁工作。
- 窗口又矮又宽、桌子落到画面外时，伙伴就在站着的地方工作。

### 伙伴来帮忙 {#friends-come-to-help}

代理把一部分工作交给子代理时，伙伴们会来帮忙。每有一个子代理在工作，就有一个没有自己的代理、手头也没事的伙伴走过来，在忙碌的伙伴身边一起工作。那个子代理完成后，帮忙的伙伴会得意一小会儿，再慢慢走回自己的位置。

支持 Claude Code、Qoder、Grok Build、Cursor 和 Kimi Code。如果在这个功能出现之前就连接过，请在 **伙伴与设置 → 设置 → 编码工具连接** 中按那一行的 **重新连接**，或再复制粘贴一次设置。Codex CLI 和 Gemini CLI 不会告知子代理何时开始，所以不会有伙伴来帮忙。

所有伙伴都在忙或都有自己的代理时，没有伙伴会来；桌面上只显示忙碌的那个伙伴。

## 每位伙伴负责一个代理 <Since v="0.1.0" /> {#a-friend-for-each-agent}

让每位伙伴负责不同的代理，乐园就成了一块状态板，谁在做什么一眼就能看到。

1. 在**设置 → 编码工具连接**里，每个工具那一行都有**负责的伙伴**，选好伙伴。
2. 点那一行的**重新连接**，或重新复制设置再粘贴。

- 设置里写着这位伙伴（`--pet`），所以可以让 Clover 负责 Claude Code，让 Pip 负责 Codex。
- 没有指定时（“未指定，由第一位伙伴反应”），或负责的伙伴被送走后，由第一位伙伴接收。
- 每位伙伴只显示自己负责的代理：状态点、名牌和桌面气泡都是各自的。
- 问伙伴“你刚才在做什么？”，它只讲自己那个代理最近做的事。

| 代理 | 伙伴 | 你会看到 |
|---|---|---|
| Claude Code | Clover | 改文件时显示工作中 |
| Codex CLI | Pip | 一次回复结束后显示任务完成 |
| Gemini CLI | Daisy | 等待确认时显示等待回答 |
| Cursor | Miso | 运行命令时显示工作中 |

### 同一个代理开两个会话 {#two-sessions-of-the-same-agent}

1. 在**设置 → 编码工具连接**里，这个工具的**负责的伙伴**留空，然后连接，或复制设置并粘贴。
2. 每个会话启动时指定各自的伙伴：

```bash
PLAYPETS_PET=Clover claude
PLAYPETS_PET=Pip claude
```

- PowerShell 里这样写：`$env:PLAYPETS_PET="Clover"; claude`。
- `PLAYPETS_PET` 和 `--pet` 一样，填伙伴的名字或 ID。
- 选了**负责的伙伴**后，设置里会写上这位伙伴（`--pet`），它比 `PLAYPETS_PET` 优先。
- 从终端启动的 Claude Code、Codex CLI、Gemini CLI、Grok Build、Qoder CLI、Kimi Code 都可以这样用。Cursor 的钩子由 Cursor 应用运行，所以只会通知一位伙伴。

## 直接在终端里 <Since v="0.1.0" /> {#from-the-terminal}

同一个可执行文件也能在终端里调用，用来跟伙伴说话。下面的 `playpets` 指应用的可执行文件，在 macOS 上是 `/Applications/PlayPets.app/Contents/MacOS/playpets`。

```
playpets hook claude|gemini|cursor|grok|qoder|kimi   # 钩子（stdin 传入 JSON，退出码始终为 0；对 Gemini、Cursor 输出 {}）
playpets hook codex <json>      # Codex notify
playpets mcp                    # MCP stdio 服务器
playpets status <状态> [消息]   [--pet 名字|ID] [--bridge 文件]
playpets say <话>
playpets react <动作>
playpets pets
playpets run -- <命令>
```

| 命令 | 作用 |
|---|---|
| `playpets pets` | 伙伴列表和当前状态 |
| `playpets say "测试通过"` | 不改状态，只显示一个气泡 |
| `playpets status working "正在构建"` | 更改状态。`idle`、`working`、`waiting`、`done`、`error` 之一 |
| `playpets react wave` | 做一次反应。`wave`、`jump`、`pet` 之一 |
| `playpets run -- npm test` | 命令运行期间是“工作中”，结束后变成“任务完成”或“出了点问题”。用 Ctrl-C 停下时，回到“休息中” |

- 用 `--pet 名字` 或 `--pet 伙伴ID` 指定某位伙伴，不加就发给第一位伙伴。
- 伙伴 ID 在伙伴设置窗口的最下面，有代理向这位伙伴汇报后才显示。用名字也可以。

## 安全 <Since v="0.1.0" /> {#security}

| 项目 | 怎么运作 |
|---|---|
| 联动去哪儿 | 只在这台电脑内。应用在 `127.0.0.1` 上打开一个随机端口，并对每个请求检查随机令牌；两者都保存在数据文件夹的 `bridge.json` 里，每次启动应用都会更换 |
| 发送什么 | 不带用户提示词和工具输入。简短的完成或通知报告（包括截取的代理回复）可能带有工作细节，可能会在伙伴聊天时发给你选的 AI 服务 |
| 代理的工作 | 不会卡住：钩子几秒内悄悄结束；应用没打开时，代理也照常运行 |
| 聊天 | 和聊天用的 AI 连接是两回事。只设置联动，并不能和伙伴聊天 |

- 通过终端或 MCP 发送的消息，请先检查一下。
- 想把工作细节留在本机，就用已下载的本地模型聊天。
- 更详细的结构见开发者文档[编码代理联动](/dev/agent-integration)。

## Windows 上的注意事项 {#notes-for-windows}

- 用本地构建的试验性 MSIX 包安装时，可执行文件在 `WindowsApps` 下，没法通过路径调用。这时复制出的设置会指向执行别名 `%LOCALAPPDATA%\Microsoft\WindowsApps\playpets.exe`。
- 用 npm 安装的 `claude`、`codex` 要在 `%APPDATA%\npm` 里，应用才找得到。装在别处的话，可能无法自动检测。
