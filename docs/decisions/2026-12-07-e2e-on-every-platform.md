# Decision: The real-app e2e keeps running on all five platforms in every pull request

## Context
- `build.yml` builds the app on macOS arm64, Windows x64 and arm64, and Linux x64 and arm64, and runs `tests/e2e.mjs` on each. The main ruleset requires all five jobs.
- A pull request waits about 15–17 minutes; one that changes `Cargo.lock` waits about 22–24, because the Rust cache comes from `main`.
- Linux x64 is the slowest job, and its e2e takes about 4 of those minutes. Running the e2e on fewer platforms would shorten the wait only when Linux x64 is among those left out.
- AGENTS.md says CI runs the e2e on every platform. Only the testing standard's Recommendations list per-platform checks, and those cover a contributor's own machine, not CI.

## Decision
- Keep the e2e on all five platforms in every pull request, and keep all five jobs required.
- Make the jobs faster instead:
  - Linux compiles the release app once (`tauri build --no-bundle`) and bundles that executable twice (`tauri bundle`). The AppImage notices still come from the exact executable that gets packaged.
  - The creator helper's slow image tests are split across `creator-workflow`, `creator-poses` and `creator-walks`, so the test runner runs them side by side.

## Consequences
- Positive:
  - Failures that only one runner shows are caught before merging. Recent examples: a first friend still settling on the slower windows-arm64 runner, a menu name wrapping onto two lines on Linux, captions failing the one-line check under Segoe UI, and Store update code that only the Windows MSIX gate runs.
  - The move to GTK 0.19 and the Windows 0.101 crates were checked only by these jobs, because the local Linux Docker build needs a Docker daemon and no Windows machine is at hand.
- Negative: every pull request still waits for the slowest of the five jobs.

## Alternatives considered
| Alternative | Why rejected |
|---|---|
| Run the e2e on macOS and Linux x64 only, and the rest only on `main` | A failure on the other three is found only after merging and needs a pull request of its own. The ruleset would also need a different check list for each branch. |
| Run the e2e only when `src/` or `src-tauri/` change | Most pull requests change one of them. A workflow, script or packaging change can break the app just as well. |
| Drop the second AppImage bundling pass on pull requests | The notices pass is release packaging. Testing it only at a tag would leave its first run to a release. |
