# PlayPets downloads

Downloads of PlayPets from its GitHub releases and the Microsoft Store, counted once a day by [`.github/workflows/stats.yml`](https://github.com/gaerae/playpets/blob/main/.github/workflows/stats.yml) with [`scripts/stats.mjs`](https://github.com/gaerae/playpets/blob/main/scripts/stats.mjs). This branch holds only the data and shares no history with `main`; `summary.json` has the same numbers for other tools.

![PlayPets downloads over time from GitHub releases and the Microsoft Store](downloads.svg)

Latest snapshot: 2027-01-01 (UTC).

## What the numbers say

- **This week:** 214 new downloads, +71% against the week before (125); the Store brought 2 of them, as far as it has reported.
- **Where from:** 93.7% from GitHub releases, 6.3% from the Microsoft Store.
- **Installers by system:** Windows 52.4%, macOS 19.2%, Linux 28.4% of GitHub's installer downloads. These are download events, not people: Windows and Linux in-app updates download the installer again, and every Store install is Windows too.
- **In use (estimate):** about 11 update checks a day from the GitHub builds, so about 3 to 6 copies open on a day. A copy checks 20 seconds after it starts and every six hours; Store copies and copies with updates off are not in it.
- **Fastest release:** v1.10.4, 24.3 installer downloads a day while it was the newest.
- **Store listing:** 127 Store page views, 26 installs and 14 people using it, by the Store's funnel report.
- **Store rating:** 1 from 1 rating. Low: read the review in Partner Center and answer it there.
- **Stars:** 4 (0 this week); homebrew/cask takes a cask at 75, so 71 more stars.
- The Store reports about two days late; its numbers run through 2027-01-01.

| | Downloads | Note |
| --- | ---: | --- |
| Total | 950 | GitHub on 2027-01-01, the Store through 2027-01-01 |
| GitHub releases | 890 | on 2027-01-01 |
| Microsoft Store | 60 | through 2027-01-01 |

| | Downloads | Counted from |
| --- | ---: | --- |
| Last 7 days | 214 | 2026-12-25 |
| Last 30 days | 339 | 2026-12-18, the first snapshot |

Each file is its own way of installing, counted as GitHub counts it.

| Installer | Downloads |
| --- | ---: |
| macOS .dmg | 171 |
| Windows x64 .exe | 306 |
| Windows arm64 .exe | 160 |
| Linux x64 .AppImage | 95 |
| Linux x64 .deb | 51 |
| Linux arm64 .AppImage | 61 |
| Linux arm64 .deb | 46 |
| Microsoft Store (Windows) | 60 |
| macOS in-app updates (not in the total) | 91 |
| Update checks by the GitHub builds (not in the total) | 805 |

## Recent days

A day with no GitHub snapshot shows the one before it.

| Date | Total | GitHub | Store | GitHub added | Store added |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2027-01-01 | 950 | 890 | 60 | 26 | 1 |
| 2026-12-31 | 923 | 864 | 59 | 41 | 0 |
| 2026-12-30 | 882 | 823 | 59 | 37 | 0 |
| 2026-12-29 | 845 | 786 | 59 | 29 | 0 |
| 2026-12-28 | 816 | 757 | 59 | 30 | 0 |
| 2026-12-27 | 786 | 727 | 59 | 12 | 0 |
| 2026-12-26 | 774 | 715 | 59 | 37 | 1 |
| 2026-12-25 | 736 | 678 | 58 | 34 | 3 |
| 2026-12-24 | 699 | 644 | 55 | 24 | 0 |
| 2026-12-23 | 675 | 620 | 55 | 3 | 0 |
| 2026-12-22 | 672 | 617 | 55 | 2 | 0 |
| 2026-12-21 | 670 | 615 | 55 | 57 | 1 |
| 2026-12-20 | 612 | 558 | 54 | 0 | 0 |
| 2026-12-19 | 612 | 558 | 54 | 1 | 0 |

## Releases

Installer downloads of each release, how many a day while it was the newest, and the update checks a day the GitHub builds made meanwhile.

| Release | Published | Installer downloads | Days as the newest | A day | Update checks a day |
| --- | --- | ---: | ---: | ---: | ---: |
| v1.10.4 | 2026-12-20 | 292 | 12 | 24.3 | 10.3 |
| v1.10.3 | 2026-12-07 | 82 | 13 | 6.3 | 10.9 |
| v1.10.2 | 2026-12-01 | 81 | 6 | 13.5 | 9.2 |
| v1.10.1 | 2026-11-29 | 40 | 2 | 20 | 7 |
| v1.10.0 | 2026-11-27 | 26 | 2 | 13 | 7.5 |
| v1.9.0 | 2026-11-20 | 34 | 7 | 4.9 | 15.3 |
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
| US | 5 | 8% | en |
| CN | 4 | 7% | zh-hans |
| KR | 4 | 7% | ko |
| AU | 3 | 5% | en |
| NG | 3 | 5% | en |
| PH | 3 | 5% | en |
| PL | 3 | 5% | pl |
| VN | 3 | 5% | vi |
| BR | 2 | 3% | pt-br |
| DE | 2 | 3% | de |
| DK | 2 | 3% | da |
| FI | 2 | 3% | fi |
| FR | 2 | 3% | fr |
| GB | 2 | 3% | en |
| IN | 2 | 3% | en |

## How people got it from the Store

| Way | Acquisitions | Share |
| --- | ---: | ---: |
| Microsoft Store (client) | 59 | 98% |
| Other | 1 | 2% |

## Store listing

| Page views | Installs | Used |
| ---: | ---: | ---: |
| 127 | 26 | 14 |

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
