# Contributing to PlayPets

Read **In short** first; the sections after it are there when you need them.

## In short
1. For a new feature or a large change, open an [idea issue](https://github.com/gaerae/playpets/issues/new/choose) first. First time? Pick an issue labeled `good first issue`.
2. Branch from the latest `main` as `<area>/<topic>`.
3. When a rule changes, change its test first.
4. Run `pnpm test` and `pnpm run lint`; add `pnpm run site:build` when `docs/` or `website/` changed.
5. A change people can see gets one line under `## [Unreleased]` in `CHANGELOG.md`.
6. Open a PR with the template filled in, and say whether an AI helped ([AI assistance](#ai-assistance)).

- Report security issues privately, as [SECURITY.md](SECURITY.md) describes.
- The [Code of Conduct](CODE_OF_CONDUCT.md) applies everywhere you take part.
- Developer docs start at [docs/README.md](docs/README.md): architecture, standards and procedures. This file covers the order of work up to opening a PR.

## Setup
- Follow [Set up a development environment and run the app](docs/getting-started.md) once.
- In short: Node.js 26.12.1 or later (`.node-version`), Rust stable 1.99 or later, the Tauri prerequisites for your OS, then `pnpm install --frozen-lockfile` and `rustup component add rustfmt clippy`.

## Order of changing and checking
- `pnpm run check` runs lint, unit tests and the site build together.
- For a focused iteration, use `test:js`, `test:rust`, `lint:js`, `lint:css` or `lint:rust`;
  run the combined checks before a PR.
- Where source, generated content and local output belong:
  [repository layout](docs/repository-layout.md).

1. Read the standards for the area you change ([list of standards](docs/README.md#area-map)).
   - Page: [page code structure](docs/standards/page-modules.md) and [multilingual strings](docs/standards/i18n.md) almost always apply; a button follows [buttons](docs/standards/buttons.md).
   - Backend: [backend locks and threads](docs/standards/backend-locks.md).
2. When a rule changes, change the test first, watch it fail, then change the code ([testing standard](docs/standards/testing.md)).
3. Run the unit tests and lint; CI runs the same, and a warning fails it.
   - `pnpm test`: Rust unit tests and page-side tests.
   - `pnpm run lint`: code format (rustfmt, Oxfmt) and static checks (clippy, Oxlint, Biome for CSS).
4. `pnpm run test:e2e` — runs the real app with isolated data and checks it end to end
5. Screen changed: build it and look (steps 6 and 8 of the getting-started doc).
6. Drawing loop or animations changed: run `pnpm run measure` before and after, and attach the results to the PR ([performance standard](docs/standards/performance.md)).
7. Change people can see: add one line in English under `## [Unreleased]` in `CHANGELOG.md`, in the same PR. Website, user guide and README changes go under `### Website and docs`; tests, CI and developer docs need no line. The release pages are written at release time ([release notes rules](docs/standards/writing.md#release-notes)).
8. Site (`website/`) or `docs/` changed: `pnpm run site:build` has to pass. Dead links block the build ([Edit and check the website](docs/how-to/website.md)).

## AI assistance
AI tools are welcome. Reviewers are people with limited time, so the rules are about who answers for the change.

- You are the author. You answer for every line as if you had typed it.
- Read and understand all of it before you open a PR. Be ready to explain any line in review in your own words.
- Run the checks yourself. Tick only the template's boxes for checks you ran.
- Say in the PR which tool helped and with what: code, tests, docs or a translation.
- Add a `Co-Authored-By:` trailer for an AI that wrote part of a commit.
- Keep one topic per PR, small enough to review in one sitting. No bulk or unreviewed PRs.
- A PR with code that was never run, links or APIs that do not exist, or unrelated changes may be closed without a full review.
- Write issues, PR descriptions and replies to review yourself. Mark any AI text you paste in.
- An AI draft of another language is fine. Say so in the PR, so a speaker can check its tone ([multilingual strings](docs/standards/i18n.md)).
- Security report: check the finding yourself before you send it, and say whether an AI found it.
- An AI agent working in this repository follows [AGENTS.md](AGENTS.md).

## Commits and PRs
Full rules: [commits, branches and history](docs/standards/commits-and-branches.md). In short:
- Branch from the latest `main` as `<area>/<topic>` (`yard/lake-shape`, `fix/gift-day`), then open a PR.
- Small PRs get in faster.
- Fill in the template's checklist; add the issue number if there is a related issue.
- Start the PR description with what changed and what to look at first. Reviewers may not read every file of a long diff.
- Commit title: one English sentence describing the changed result, no period, like "The yard shows friends talking and working".
- Commit body: what changed, why you did it that way, how you checked it.
- Every commit passes `pnpm test` and `pnpm run lint`.
- Commit with your GitHub no-reply email (`git config user.email <id>+<name>@users.noreply.github.com`).
- Never commit keys, tokens, personal data or generated build output.
- Reviewed source artwork and reproducible asset exports already tracked by the repository stay with their source and provenance.
- A maintainer reviews and merges.

## Code format
- Do not format by hand. `pnpm run format` formats:
  - Rust with rustfmt (`src-tauri/rustfmt.toml`)
  - JS, CSS and JSON with Oxfmt (`.oxfmtrc.jsonc`)
- The recommended extensions (`.vscode/extensions.json`) provide these formatters.
- Recommendations alone do not enable format-on-save; turn it on in your local editor settings if wanted.
- HTML, SVG and the site's Vue templates are kept by hand (a formatter does not help files like a one-line logo path).

## Tone
- UI and error text is written in every app language: Korean, English, Japanese, Simplified Chinese.
- Each language has its own tone: Korean friendly and polite, English short plain sentences.
- Spell out developer jargon in plain words.
- Per-language tone and what pet, friend, import and invite mean: [multilingual strings](docs/standards/i18n.md).
- Translate a new key in every language before integrating it.
- Need translation help? Ask in the PR. Copying English into the other tables hides missing translations from the parity checks.

## Releases and secrets
- Maintainers handle these.
- Procedure: [Release a new version](docs/how-to/release.md).
- Keys and tokens: [signing keys and secrets](docs/standards/keys-and-secrets.md).
- Contributing needs no keys at all.
