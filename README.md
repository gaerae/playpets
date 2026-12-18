# PlayPets downloads

Downloads of PlayPets from its GitHub releases, counted once a day by [`.github/workflows/stats.yml`](https://github.com/gaerae/playpets/blob/main/.github/workflows/stats.yml) with [`scripts/stats.mjs`](https://github.com/gaerae/playpets/blob/main/scripts/stats.mjs). This branch holds only the data and shares no history with `main`.

![PlayPets downloads from GitHub releases over time](downloads.svg)

Latest snapshot: 2026-12-18 (UTC).

| | Downloads | Counted from |
| --- | ---: | --- |
| Total | 557 | the first release |
| Last 7 days | — | no earlier snapshot yet |
| Last 30 days | — | no earlier snapshot yet |

| System | Downloads |
| --- | ---: |
| macOS | 140 |
| Windows | 204 |
| Linux | 213 |
| macOS in-app updates (not in the total) | 79 |

## Recent days

| Date | Total | Since the snapshot before |
| --- | ---: | ---: |
| 2026-12-18 | 557 | — |

## What counts

- The installers: the macOS `.dmg`, the Windows `-setup.exe` and the Linux `.AppImage` and `.deb`.
- winget and Homebrew install from these same files, so their installs are in the counts.
- An in-app update on Windows or Linux downloads the same installer, so it is counted too. On macOS the in-app update is its own file (`.app.tar.gz`), shown on its own line.
- Left out: `latest.json` (the updater's check), checksums, signatures and source lists.
- Microsoft Store installs are not here yet.
- GitHub counts every download, repeated and automated ones included.
- `downloads.csv` has one row per day, source, system and kind, with the running total.
