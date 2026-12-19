# PlayPets downloads

Downloads of PlayPets from its GitHub releases and the Microsoft Store, counted once a day by [`.github/workflows/stats.yml`](https://github.com/gaerae/playpets/blob/main/.github/workflows/stats.yml) with [`scripts/stats.mjs`](https://github.com/gaerae/playpets/blob/main/scripts/stats.mjs). This branch holds only the data and shares no history with `main`; `summary.json` has the same numbers for other tools.

![PlayPets downloads over time from GitHub releases and the Microsoft Store](downloads.svg)

Latest snapshot: 2026-12-19 (UTC).

## What the numbers say

- **Where from:** 91.3% from GitHub releases, 8.7% from the Microsoft Store.
- **Fastest release:** v1.10.2, 12.3 app downloads a day while it was the newest.
- **Store listing:** 103 Store page views, 22 installs and 11 people using it, by the Store's funnel report.
- **Store rating:** 1 from 1 rating. Low: read the review in Partner Center and answer it there.
- **Stars:** 4; homebrew/cask takes a cask at 75, so 71 more stars.
- The Store reports about two days late; its numbers run through 2026-12-16.

| | Downloads | Note |
| --- | ---: | --- |
| Total | 611 | GitHub on 2026-12-19, the Store through 2026-12-16 |
| GitHub releases | 558 | on 2026-12-19 |
| Microsoft Store | 53 | through 2026-12-16 |

| | Downloads | Counted from |
| --- | ---: | --- |
| Last 7 days | 1 | 2026-12-18, the first snapshot |
| Last 30 days | 1 | 2026-12-18, the first snapshot |

| System | Downloads |
| --- | ---: |
| macOS | 141 |
| Windows | 204 |
| Linux | 213 |
| Microsoft Store (Windows) | 53 |
| macOS in-app updates (not in the total) | 79 |
| Update checks by the GitHub builds (not in the total) | 660 |

## Recent days

A day with no GitHub snapshot shows the one before it.

| Date | Total | GitHub | Store | GitHub added | Store added |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2026-12-19 | 611 | 558 | 53 | 1 | 0 |
| 2026-12-18 | 610 | 557 | 53 | — | 0 |
| 2026-12-16 | — | — | 53 | — | 2 |
| 2026-12-15 | — | — | 51 | — | 1 |
| 2026-12-11 | — | — | 50 | — | 1 |
| 2026-12-10 | — | — | 49 | — | 3 |
| 2026-12-06 | — | — | 46 | — | 2 |
| 2026-12-05 | — | — | 44 | — | 1 |
| 2026-12-04 | — | — | 43 | — | 3 |
| 2026-12-02 | — | — | 40 | — | 1 |
| 2026-11-30 | — | — | 39 | — | 1 |
| 2026-11-29 | — | — | 38 | — | 1 |
| 2026-11-28 | — | — | 37 | — | 1 |
| 2026-11-27 | — | — | 36 | — | 1 |

## Releases

App downloads of each release, and how many a day while it was the newest.

| Release | Published | App downloads | Days as the newest | A day |
| --- | --- | ---: | ---: | ---: |
| v1.10.3 | 2026-12-07 | 74 | 12 | 6.2 |
| v1.10.2 | 2026-12-01 | 74 | 6 | 12.3 |
| v1.10.1 | 2026-11-29 | 32 | 2 | 16 |
| v1.10.0 | 2026-11-27 | 19 | 2 | 9.5 |
| v1.9.0 | 2026-11-20 | 26 | 7 | 3.7 |
| v1.8.7 | 2026-11-19 | 16 | 1 | 16 |
| v1.8.6 | 2026-11-18 | 10 | 1 | 10 |
| v1.8.5 | 2026-11-16 | 30 | 2 | 15 |
| v1.8.4 | 2026-11-16 | 10 | 1 | 10 |
| v1.8.2 | 2026-11-16 | 9 | 1 | 9 |
| v1.8.1 | 2026-11-15 | 10 | 1 | 10 |
| v1.7.2 | 2026-11-14 | 10 | 1 | 10 |

## Microsoft Store markets

Acquisitions by market since the listing went up. A language reaching 5% that the app does not speak is listed under What the numbers say.

| Market | Acquisitions | Share | Language |
| --- | ---: | ---: | --- |
| CN | 4 | 8% | zh-hans |
| KR | 4 | 8% | ko |
| AU | 3 | 6% | en |
| PH | 3 | 6% | en |
| US | 3 | 6% | en |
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
| Microsoft Store (client) | 53 | 100% |

## Store listing

| Page views | Acquisitions | Installs | Used |
| ---: | ---: | ---: | ---: |
| 103 | 0 | 22 | 11 |

## What counts

- GitHub: the installers, the macOS `.dmg`, the Windows `-setup.exe` and the Linux `.AppImage` and `.deb`. winget and Homebrew install these same files, and Windows and Linux in-app updates download them too, so all of those are in these numbers.
- macOS in-app updates download the `.app.tar.gz`; they are counted apart and left out of the total.
- Update checks: every GitHub build reads `latest.json` on start and every six hours. It shows use, not installs, and stays out of the total.
- Microsoft Store: acquisitions per day from Partner Center, read again in full on every run so late corrections land. Store updates are not acquisitions.
- GitHub keeps only running totals, so a day is the difference from the snapshot before; a missed day lands in the next one.
- Not counted: checksums, signatures and source lists.
