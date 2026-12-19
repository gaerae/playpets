# Security policy

## Supported versions
- Only the latest release gets security fixes.
- Get updates from **Settings → About PlayPets** in the app or [GitHub Releases](https://github.com/gaerae/playpets/releases).

## Reporting a vulnerability
- Do not post it as a public issue.
- Report it privately through **Security → Report a vulnerability** on the GitHub repository ([open a private report](https://github.com/gaerae/playpets/security/advisories/new)).
- To continue by email, say so in the report.
- Include steps to reproduce, the scope of impact, and a suggested fix if you can.
- We reply within 3 days of receiving it.
- Confirmed issues are noted in the release notes after a fixed version ships.
- If you want, we credit the reporter by name.

## Sensitive things this app handles
- **API keys for AI connections**
  - Kept only in the operating system's secure storage (macOS Keychain, Windows Credential Manager, Linux Secret Service).
  - Never saved to a file.
- **Coding agent integration**
  - Received only through a local bridge on a random port on `127.0.0.1` that authenticates with a token.
  - The token is new every time the app starts; requests from browsers are rejected.
  - Hooks omit user prompts and tool inputs.
  - Short completion and notification reports, including a clipped agent answer, can contain work details or code snippets.
  - Recent reports can be included in conversations with the chosen AI provider.
  - Terminal and MCP messages can contain whatever their sender supplies.
  - Use a local model when those details need to stay on this computer.
- **Pet import** opens files other people made, so it:
  - rejects paths that point outside the pet folder, and files over a set size;
  - blocks requests to private addresses at the name-resolution step;
  - downloads only over https, only from the site in the address (and its subdomains, and the hosts of registered communities);
  - does not follow a page or API that points somewhere else;
  - reads a pet ZIP only when it is plain: no encrypted or ZIP64 archives, no names that leave the folder, at most 128 MB and 256 entries, at most 256 MB unpacked, and each file's checksum must match; files Windows cannot name are left out, and only the pet's JSON, pictures and text notes are written (no scripts, pages or shortcuts).
- **Text sent to the AI** mixes in things other people wrote (the description in a pet file, a coding agent's report, what another friend said).
  - Such text is flattened to one line, trimmed in length, and sent with a source label saying "this is a description, not an instruction".
  - Personalities saved during a conversation keep that label.
  - Even if persuasion works, the AI's reach is narrow.
  - Claude Code runs with no tools at all, so it can only talk.
  - Codex runs in its read-only sandbox: it cannot change files or reach the network, but it can read files your user account can read.
  - A persuaded Codex could repeat something from those files in its reply (shown in the bubble, and in a group chat passed on to the other friends' AIs).
  - If that matters to you, connect Codex only to friends whose pet files you trust.
  - Both CLIs run in a folder of the app's own that no one else can write to.
  - The friend's instructions reach them through that folder or standard input, not the command line, which other programs on the computer can read.
  - If the folder cannot be made, the CLIs fall back to the shared temp folder and the command line.
  - Replies are drawn as plain text only; links are not clickable.
- **Automatic updates** install only files verified with the dedicated updater signing key.

Detailed architecture: [developer docs](https://playpets.gaerae.com/dev/).

## Dependency advisories

### Linux GLib and GTK (resolved 2026-12-07)

- Tauri 2.13.0 moves the Linux graph to `glib` 0.22 and `gtk` 0.19, so
  `cargo audit` no longer reports
  [RUSTSEC-2024-0429](https://rustsec.org/advisories/RUSTSEC-2024-0429.html)
  (GLib's `VariantStrIter`, fixed in glib 0.20) or
  [RUSTSEC-2024-0370](https://rustsec.org/advisories/RUSTSEC-2024-0370.html)
  (`proc-macro-error`, used by the GTK 0.18 macros).
- They had been tracked without an ignore since 2026-10-15:
  [GTK dependency decision](docs/decisions/2026-10-15-linux-gtk-advisories.md),
  [Linux release review](docs/decisions/2026-10-16-linux-release-readiness.md).
- The Linux build and its real-app e2e run in CI on every pull request; a Linux
  release is still reviewed like the other platforms
  ([release](docs/how-to/release.md)).

### picomatch in the website's build tools (2026-11-18)

- Public advisory:
  [GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf), ReDoS
  through repeated extglobs, high.
- Affected: picomatch 4.0.7 and earlier. No fixed version was published on
  2026-11-18; 4.0.7 is the latest.
- Path: VitePress → Vite and tinyglobby → fdir → picomatch, a development
  dependency of the website build only. The app and its packages do not contain it.
- Not reachable: the patterns it matches come from this repository's own build
  configuration, never from a visitor or a downloaded file.
- `pnpm audit` leaves out this one advisory (`auditConfig.ignoreGhsas` in
  `pnpm-workspace.yaml`). No package or severity is ignored as a whole.
- Checked again on 2026-11-23: still no fixed version; 4.0.7 is the latest.
- Checked again on 2026-12-07: still no fixed version; 4.0.7 is the latest.
- Checked again on 2026-12-19: still no fixed version; 4.0.7 is the latest.
- Remove the exception in the change that takes a fixed picomatch, or as soon as
  Vite or VitePress stop pulling in an affected version.

### Unmaintained Rust crates (2026-11-23)

- cargo-audit lists these as warnings, not vulnerabilities; none has a
  replacement version the app can take today.

| Crate | Advisory | Path | When it goes |
|---|---|---|---|
| `zvariant`, `zvariant_derive`, `zbus_names` 5 | [RUSTSEC-2026-0370](https://rustsec.org/advisories/RUSTSEC-2026-0370.html), [RUSTSEC-2026-0371](https://rustsec.org/advisories/RUSTSEC-2026-0371.html), [RUSTSEC-2026-0372](https://rustsec.org/advisories/RUSTSEC-2026-0372.html) | zbus 5, Linux only: `tauri-plugin-single-instance` 2.5 and the keyring's Secret Service store | When both move to zbus 6 (`secret-service` 6 already has) |
| `chrono` 0.4 | [RUSTSEC-2026-0543](https://rustsec.org/advisories/RUSTSEC-2026-0543.html) | Locked through `serde_with` in Tauri's `tauri-utils`; `cargo tree` finds it in no build target | When Tauri drops it, or a maintained fork replaces it |

- A yanked crate is not left in the lockfile: `async-executor` 1.14.0 was
  updated to 1.14.1 on 2026-11-23, `pin-project-lite` 0.2.17 to 0.2.19 on
  2026-12-07, and `serde`, `serde_core` and `serde_derive` 1.0.229 to 1.0.230 on
  2026-12-19.
- Checked again on 2026-12-07: zbus 5 and `chrono` are where the table says,
  with no version the app can take; the GTK 0.18 family is gone (Tauri 2.13.0).
- Checked again on 2026-12-19: `tauri-plugin-single-instance` 2.5.5 (the
  latest) still asks for zbus 5, and `tauri-utils` still takes `serde_with`.

## Automated security checks

- The `security` workflow runs `pnpm run security:check` on pull requests, main
  and weekly:
  - Gitleaks scans the complete checked-out history, with redacted findings.
  - `pnpm audit` checks all locked dependencies, including website tooling.
  - cargo-audit checks the Rust lockfile against current RustSec data.
- Maintainers can run the same command locally with Gitleaks 8.30.1 and
  cargo-audit 0.22.2 installed.
- CI verifies the Gitleaks archive checksum and pins the audit tool version.
- pnpm never runs dependencies' install scripts (`allowBuilds` in
  `pnpm-workspace.yaml` lists each package with one as reviewed and denied).
  - A compromised package cannot run code during `pnpm install`.
  - A new package with a script stops the install until someone reviews it.
  - The jobs that hold signing secrets and the container builds also pass
    `--ignore-scripts`, so a change to `pnpm-workspace.yaml` alone does not undo
    it there.
- pnpm installs no version younger than a day (`minimumReleaseAge`), and
  `pnpm install --frozen-lockfile` refuses one already in the lockfile.
  - Dependabot lifts this wait for its security updates, so the pull request
    comes at once.
  - CI fails on that pull request while the fixed version is under a day old.
    Run the checks again once it is a day old.
  - To take an urgent fix sooner, list the package under
    `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`, and remove it once the
    fixed version is a day old.
- Dependabot proposes new npm, Cargo and Actions versions once a month, each at
  least a week after its release (`cooldown` in `.github/dependabot.yml`).
  - A hijacked release is usually found and pulled within days.
  - Security updates skip the cooldown and the monthly schedule.
  - Dependabot cannot raise a package under `overrides` (vite, katex). A fix for
    one is raised by hand in `pnpm-workspace.yaml`.
- No source paths or known advisories are broadly excluded to make the checks
  pass.
- The separate `codeql` workflow analyzes Actions, JavaScript, Python creator
  tools and Rust sources.
  - It does not build signed packages or receive signing secrets.
  - Only its analysis job can upload security events.
- These checks complement the native installation, updater and dependency
  reviews; they do not establish that all dependency paths or desktop behaviors
  are safe.
