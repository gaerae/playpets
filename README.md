# PlayPets downloads

Downloads of PlayPets from its GitHub releases and the Microsoft Store, counted once a day by [`.github/workflows/stats.yml`](https://github.com/gaerae/playpets/blob/main/.github/workflows/stats.yml) with [`scripts/stats.mjs`](https://github.com/gaerae/playpets/blob/main/scripts/stats.mjs). This branch holds only the data and shares no history with `main`; `summary.json` has the same numbers for other tools.

![PlayPets downloads over time from GitHub releases and the Microsoft Store](downloads.svg)

Latest snapshot: 2026-12-22 (UTC).

## What the numbers say

- **Where from:** 92% from GitHub releases, 8% from the Microsoft Store.
- **Installers by system:** Windows 37%, macOS 24.5%, Linux 38.6% of GitHub's installer downloads. These are download events, not people: Windows and Linux in-app updates download the installer again, and every Store install is Windows too.
- **In use (estimate):** about 10.9 update checks a day from the GitHub builds, so about 3 to 5 copies open on a day. A copy checks 20 seconds after it starts and every six hours; Store copies and copies with updates off are not in it.
- **Fastest release:** v1.10.2, 13.5 installer downloads a day while it was the newest.
- **Store listing:** 105 Store page views, 24 installs and 11 people using it, by the Store's funnel report.
- **Store rating:** 1 from 1 rating. Low: read the review in Partner Center and answer it there.
- **Stars:** 4; homebrew/cask takes a cask at 75, so 71 more stars.
- The Store reports about two days late; its numbers run through 2026-12-18.

| | Downloads | Note |
| --- | ---: | --- |
| Total | 671 | GitHub on 2026-12-22, the Store through 2026-12-18 |
| GitHub releases | 617 | on 2026-12-22 |
| Microsoft Store | 54 | through 2026-12-18 |

| | Downloads | Counted from |
| --- | ---: | --- |
| Last 7 days | 60 | 2026-12-18, the first snapshot |
| Last 30 days | 60 | 2026-12-18, the first snapshot |

Each file is its own way of installing, counted as GitHub counts it.

| Installer | Downloads |
| --- | ---: |
| macOS .dmg | 151 |
| Windows x64 .exe | 150 |
| Windows arm64 .exe | 78 |
| Linux x64 .AppImage | 91 |
| Linux x64 .deb | 45 |
| Linux arm64 .AppImage | 58 |
| Linux arm64 .deb | 44 |
| Microsoft Store (Windows) | 54 |
| macOS in-app updates (not in the total) | 87 |
| Update checks by the GitHub builds (not in the total) | 692 |

## Recent days

A day with no GitHub snapshot shows the one before it.

| Date | Total | GitHub | Store | GitHub added | Store added |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2026-12-22 | 671 | 617 | 54 | 2 | 0 |
| 2026-12-21 | 669 | 615 | 54 | 57 | 0 |
| 2026-12-20 | 612 | 558 | 54 | 0 | 0 |
| 2026-12-19 | 612 | 558 | 54 | 1 | 0 |
| 2026-12-18 | 611 | 557 | 54 | — | 1 |
| 2026-12-16 | — | — | 53 | — | 2 |
| 2026-12-15 | — | — | 51 | — | 1 |
| 2026-12-11 | — | — | 50 | — | 1 |
| 2026-12-10 | — | — | 49 | — | 3 |
| 2026-12-06 | — | — | 46 | — | 2 |
| 2026-12-05 | — | — | 44 | — | 1 |
| 2026-12-04 | — | — | 43 | — | 3 |
| 2026-12-02 | — | — | 40 | — | 1 |
| 2026-11-30 | — | — | 39 | — | 1 |

## Releases

Installer downloads of each release, how many a day while it was the newest, and the update checks a day the GitHub builds made meanwhile.

| Release | Published | Installer downloads | Days as the newest | A day | Update checks a day |
| --- | --- | ---: | ---: | ---: | ---: |
| v1.10.4 | 2026-12-20 | 23 | 2 | 11.5 | 5 |
| v1.10.3 | 2026-12-07 | 82 | 13 | 6.3 | 10.9 |
| v1.10.2 | 2026-12-01 | 81 | 6 | 13.5 | 9.2 |
| v1.10.1 | 2026-11-29 | 39 | 2 | 19.5 | 7 |
| v1.10.0 | 2026-11-27 | 26 | 2 | 13 | 7.5 |
| v1.9.0 | 2026-11-20 | 33 | 7 | 4.7 | 15.3 |
| v1.8.7 | 2026-11-19 | 16 | 1 | 16 | 18 |
| v1.8.6 | 2026-11-18 | 10 | 1 | 10 | 9 |
| v1.8.5 | 2026-11-16 | 30 | 2 | 15 | 15.5 |
| v1.8.4 | 2026-11-16 | 10 | 1 | 10 | 5 |
| v1.8.2 | 2026-11-16 | 9 | 1 | 9 | 4 |
| v1.8.1 | 2026-11-15 | 10 | 1 | 10 | 6 |

## Microsoft Store markets

Acquisitions by market since the listing went up. A language reaching 5% that the app does not speak is listed under What the numbers say.

| Market | Acquisitions | Share | Language |
| --- | ---: | ---: | --- |
| CN | 4 | 7% | zh-hans |
| KR | 4 | 7% | ko |
| US | 4 | 7% | en |
| AU | 3 | 6% | en |
| PH | 3 | 6% | en |
| DE | 2 | 4% | de |
| DK | 2 | 4% | da |
| FI | 2 | 4% | fi |
| FR | 2 | 4% | fr |
| GB | 2 | 4% | en |
| IN | 2 | 4% | en |
| NG | 2 | 4% | en |
| PL | 2 | 4% | pl |
| PT | 2 | 4% | pt |
| SE | 2 | 4% | sv |

## How people got it from the Store

| Way | Acquisitions | Share |
| --- | ---: | ---: |
| Microsoft Store (client) | 54 | 100% |

## Store listing

| Page views | Installs | Used |
| ---: | ---: | ---: |
| 105 | 24 | 11 |

## What counts

- GitHub: the installers, the macOS `.dmg`, the Windows `-setup.exe` and the Linux `.AppImage` and `.deb`. winget and Homebrew install these same files, and Windows and Linux in-app updates download them too, so all of those are in these numbers.
- macOS in-app updates download the `.app.tar.gz`; they are counted apart and left out of the total.
- Update checks: every GitHub build reads `latest.json` 20 seconds after it starts and every six hours. It shows use, not installs, and stays out of the total.
- Microsoft Store: acquisitions per day from Partner Center, read again in full on every run so late corrections land. Store updates are not acquisitions.
- GitHub counts download events, not people: it keeps no address or browser, so a person who downloads twice, a mirror, a scanner and a crawler all count. Old releases show about one download on every file, the mark of something that fetches them all. Nothing is taken off, because nothing tells those apart from people.
- Other fetches this project knows of: the release job reads `SHA256SUMS.txt` once per release, winget checks the Windows installers of each submission, and the Homebrew tap's online audit reads the `.dmg` address. The e2e runs never check for updates.
- Each installer is its own way of installing: Linux has four a release (x64 and arm64, AppImage and `.deb`), Windows two and macOS one, so compare systems by their sums, not by how many rows they have.
- GitHub keeps only running totals, so a day is the difference from the snapshot before; a missed day lands in the next one.
- Not counted: checksums, signatures and source lists.
