---
title: ChatGPTのペットとCodexのペットをデスクトップに
description: チャット画面のChatGPTペット、Codexペットをデスクトップへ。無料アプリPlayPetsは同じペットファイルを読み込み、最大12人の友だちと遊ばせます。
---

# ChatGPTのペットを、デスクトップへ

ChatGPTのペットは、ChatGPTのデスクトップアプリやCodexが作業のそばに表示する小さなキャラクターです。Codexペットとも呼ばれます。PlayPetsは、同じペットファイルを読み込む無料のオープンソースのデスクトップマスコットです。あなたのペットがチャットの画面を出て、絵本のような庭とデスクトップで、ほかのペットと一緒に遊びます。

## PlayPetsでのペット {#what}

- ペットのファイルをそのまま読み込みます。コピーも書き換えもしません。
- シートにある動きをすべて使って、庭とデスクトップを歩きます。
- PlayPetsに付属する4人の友だちや、ほかのペットと一緒に遊びます。
- AIをつなぐと、あなたともほかの友だちとも話します。
- Claude Code、Codex、Gemini CLIなどのコーディングエージェントのそばにいることもできます。

## ペットのファイルの場所 {#folders}

ペットは、`pet.json`とスプライトシートを入れた1つのフォルダーです。ChatGPTのデスクトップアプリの**設定 → ペット**（Settings → Pets）で**ペットを作成**（Create pet）したペットはCodexのペットフォルダーに保存され、PlayPetsは起動するたびにこのフォルダーを見ます。

| システム | フォルダー |
|---|---|
| macOS、Linux | `~/.codex/pets` |
| Windows | `%USERPROFILE%\.codex\pets` |

- `CODEX_HOME`を設定している場合は、その中の`pets`フォルダーを見ます。
- PlayPetsはこのフォルダーを読むだけなので、ChatGPTとCodexのペットはそのままです。

## ペットを迎える {#steps}

1. macOS、Windows、LinuxにPlayPetsをインストールします（[インストール方法](./guide/install.md)）。
2. ChatGPTのデスクトップアプリの**設定 → ペット → ペットを作成**でペットを作ります。すでにあるペットでもかまいません。
3. PlayPetsを開きます。ペットを作ったときに開いていたなら、いったん終了してから開き直します。フォルダーは起動するときに読み込みます。
4. **友だちと設定 → 友だちを招待**を開きます。ペットは**Codexのペットフォルダー**にあります。カードの`+`を押すと、庭に歩いてきます。
5. デスクトップに出すには、庭でペットを右クリックして**デスクトップに表示**を選びます。

Codex Pets（codex-pets.net）やPetdexなど、コミュニティサイトのペットは**取り込む**で迎えます（[ペットを取り込む](./guide/import.md)）。

## ChatGPTアプリとPlayPets {#compare}

| | ChatGPTのデスクトップアプリ | PlayPets |
|---|---|---|
| 画面のペット | 浮かぶペットが1匹 | 一緒に遊ぶ友だちが最大12人 |
| 表示すること | チャットの状態：実行中、入力待ち、完了、ブロック | 庭とデスクトップで過ごす一日と、コーディングエージェントごとの作業 |
| コーディングエージェント | ChatGPTとCodexのチャット | エージェントごとに友だちが1人：Claude Code、Codex、Gemini CLI、Cursorなど |
| 会話 | ChatGPTとクイックチャット | 選んだAIで、あなたともほかの友だちとも話す |

- ChatGPTの列は、OpenAIの[ペットのガイド](https://learn.chatgpt.com/docs/pets)を2026年12月に読んでまとめました。
- PlayPetsは別のアプリです。ChatGPTやCodexを変えることはありません。
- [ホーム](./index.md#codex-pets)でも並べて比べられます。

## よくある質問 {#questions}

### PlayPetsはOpenAIが作ったものですか？

いいえ。PlayPetsはOpenAIとは関係がなく、OpenAIの承認を受けたものでもありません。個人が作ったオープンソースアプリです（[GitHub](https://github.com/gaerae/playpets)）。

### ChatGPTのアカウントは必要ですか？

いいえ。PlayPetsはどこにもログインせずに、パソコンにあるペットファイルを読み込みます。庭で遊ぶのにもAIアカウントはいりません。友だちと話すときだけAIをつなぎます。

### ChatGPTのペットが変わってしまいませんか？

変わりません。PlayPetsはCodexのペットフォルダーを読むだけです。ペットを動かしたり、書き換えたり、消したりせず、このフォルダーのペットにはごみ箱ボタンもありません。

### codex-pets.netやPetdexのペットも使えますか？

使えます。友だちを招待の**取り込む**にペットページのアドレスを貼り付けるか、サイトにある「PlayPetsで開く」リンクを押します（[ペットを取り込む](./guide/import.md)）。

### PlayPets用に新しいペットを作れますか？

作れます。[キャラクター制作室](./guide/creator-kit.md)が、AIツールがペットを描くのに必要なものをそろえます。PlayPets用に作ったペットも、Codexのペットフォルダーに入れればChatGPTとCodexで使えます。

ChatGPTとCodexはOpenAIの商標です。PlayPetsは同じペットファイルを読み込む独立したオープンソースアプリです。
