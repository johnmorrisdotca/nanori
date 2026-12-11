# Agents: start here

<!--
Template: kazoku-ui templates/AGENTS.md. Copy it to AGENTS.md at the repo root and fill in the Facts table below the marker.
Everything above the marker is the same in every package repo: change it here, then copy it over, never by hand in one repo.
Everything below the marker belongs to the repo. Public repo: no private hosts, addresses, home paths, logins or keys.
-->

This repo is one of the family of John Morris's npm packages. The rules every package repo shares are below; what differs is in the **Facts** table under the marker.

## Read first

1. spx-stats `docs/package-work.md` (https://github.com/spxis/spx-stats/blob/main/docs/package-work.md), and the section "Who may change what" in spx-stats `AGENTS.md`. They hold the boards, filing, checks, release, hand-off and reporting rules. If your session has an spx-stats checkout, `git pull` it first.
2. This repo's `CONTRIBUTING.md` and README, for the rules and commands of the code itself.
3. The Facts table below: your board, ports, checks, release path and hand-off project.

## Work

- **Board.** Every ticket for this repo is on the board named in Facts, titled `<title prefix>: ...` with `--area <title prefix>`. From the spx-stats checkout's `web/` directory: `pnpm task --board <board> list`, then `claim <id> "<who>"` with the whole id before you start. Read the ticket's full detail first. Anything you find outside your ticket becomes a new ticket; say so in your report. Never run `done`: the coordinating session closes tickets.
- **A gap in a shared part** (the view controls, theme switch, language picker, address state, save-as-image) is a `kazoku-ui:` ticket on the `kazoku-ui` board, not a copy or a workaround here.
- **One agent per repo**, in a new git worktree from `origin/main`. Never work in the main checkout or in another agent's worktree.
- **The must-have list.** A package is not released without its demo on Pages, an embed page, a documentation site in English and Japanese, the family files and tested usage examples (spx-stats `docs/package-work.md`, "The must-have list"; kazoku-ui `docs/package-standard.md`). `scripts/check-standard.mjs`, copied unchanged from kazoku-ui `templates/check-standard.mjs`, fails `pnpm check` when one is missing.
- **Ports.** Only the block in Facts. Check `lsof -iTCP:<port> -sTCP:LISTEN` first, stop only your own process by its PID, never `pkill`.
- **Commits.** As John Morris <john@johnmorris.ca>, Conventional Commits, subject 50 characters or less, no AI attribution, files added by name (never `git add -A`). Push fast-forward to `main` after `git fetch` and a rebase.
- **Live 3D (WebGL) needs a freeze test and software drawing.** A package with WebGL has `e2e/freeze.demo.*` and `pnpm test:freeze` (one frame at a time, nothing drawn at rest or out of sight, live contexts and GPU objects flat, canvas within 6 million pixels and 4096 a side), its `release.yml` passes `freeze-command: pnpm test:freeze` to the shared release, and every Chromium project in `playwright.config` draws in software (`SOFTWARE_GL_ARGS` from `@johnmorrisdotca/kazoku-ui/testing`), never on the Mac's graphics card. Native browser runs one at a time, closed when finished; runs in CI's own image (`kazoku-ci-image`, kazoku-ui `docs/guides/browser-lock.md`) up to the machine's image slots, several at once. Details: spx-stats `docs/package-work.md`, "No 3D release without a freeze test".
- **No long pages of fold-open sections.** A stack or loop of `<details>` or accordions that a reader scrolls through to find things is not allowed in a demo or site. Put choices in clicks in a row (kind, then family, then model), tabs, a grid or a search, with the chosen thing and its options on one screen. One small "More options" fold, or one "The call that draws it" fold beside its own demo, is fine. Details: spx-stats `docs/package-work.md`, "No long pages of fold-open sections".
- **Never.** GitHub issues, pull requests, discussions or comments; a token, key or private address in any file, commit or ticket; John's SPX, SPXN or SPXIS marks in an MIT package; anything that bills; a new package name, first publish, major version, deprecation or licence change without John's yes.
- **Japanese.** Whatever you write for John, give the English beside it. A docs page is in one language.

## Checks, release, hand-off

- **Before every push** run the checks in Facts, all of what a release runs (`pnpm check`, the browser tests, `pnpm test:usage`, and `pnpm test:freeze` for live 3D), never a subset. Green locally, then green in CI after the push (`gh run watch`).
- **Main stays green.** Whoever turns `main` red fixes it or reverts within the hour and says so (`coord.py log --kind note`). A flaky test gets a ticket at once and is fixed, never run again until it passes. A change to a shared file (the family template, `docs-site.mjs`, `check-standard.mjs`, a workflow) is tried on a branch of every repo and green in each CI before it goes to any `main`. machine1 checks every `main` once a day and lists the red ones with their owner. Details: spx-stats `docs/package-work.md`, "Main stays green".
- **Release.** Make a release commit (bump `package.json`, move the CHANGELOG's Unreleased block under the version), push it, wait for CI on that commit. **Do not tag and do not publish.** John runs the Release workflow (Actions → Release → Run workflow, from `main`). It checks the tag against `package.json` and skips a version already on npm. When that same commit's CI has already passed, it builds and publishes without running the check or the freeze again; when no passing run is found, it runs them. It tags `v<version>` and publishes by trusted publishing. Do not wait for a second CI on main when this commit already passed. The repo's `release.yml` should call kazoku-ui's `reusable-release.yml` (kazoku-ui `docs/release-workflow.md`); the trusted-publisher entry on npmjs.com names `release.yml`.
- **Hand-off** for every finished ticket: write `<ticket-id>.json` and run `SPX_HANDOFF_PROJECT=<hand-off project> python3 -I scripts/handoff/handoff.py check|write <file>` from the spx-stats checkout (the variable on the same command line; the id is the ticket's whole id). Read the replies at the start and before you finish. Then release your hold: `pnpm task --board <board> release <id> --by "<who>"`.
- **Report** in under 12 lines, first line `<your name>, ticket <id> (<title>)` (`subagent of <name>` for a subagent): what changed, shas, CI, anything John must decide, new tickets, and last `HAND-OFF WRITTEN: <path>`. If you stop for any reason, say so at once.

<!-- repo-specific: everything below this line belongs to this repo. A template update never touches it. -->

## Facts

| | |
|---|---|
| Package | `@johnmorrisdotca/nanori` (not on npm yet; the name, the first publish and the GitHub repository wait for John's yes) |
| Repo | `johnmorrisdotca/nanori` (not created yet; local only) |
| Board | `modules` |
| Title prefix and `--area` | `nanori` |
| Ports | 8425 to 8449 only: 8425 the demo and dev server, 8426 the browser tests, 8427 the README pictures, 8428 and up anything else and worktrees. Every server and browser test names its port: `node scripts/dev.ts 8425` accepts no other block |
| Checks before a push | `pnpm check` runs Biome, strict TypeScript, Vitest with its V8 coverage floor, the build, packed-package checks and size budgets. `pnpm test:demo` runs Playwright with screenshots and axe. CI (`.github/workflows/ci.yml`) runs both and `pnpm test:usage`. |
| Release | `.github/workflows/release.yml`, run by pushing a `v*` tag: it checks the tag against `package.json` and the CHANGELOG, runs `pnpm check`, publishes to npm by trusted publishing (no token; the trusted publisher on npmjs.com names `release.yml`) and makes the GitHub release from CHANGELOG.md. Not until John says yes to the name and the first publish |
| Hand-off project | `nanori` |

## This repo

Realistic Japanese people for test data, from real names weighted by how common they are, and the helpers apps need for Japanese names. `docs/design.md` says how it is built and why; `docs/coverage.md` what the data holds.

- **Coverage thresholds only rise.** Use `pnpm lint` for Biome, `pnpm test` for Vitest and `pnpm test:coverage` for the V8 report. Raise each coverage threshold to the measured whole percentage when adding coverage. Use `pnpm test:demo` for Playwright behavior, Linux screenshots and axe.
- **Every name comes from a named real-name source; never glue kanji together.** A family name or given name is in the data only because real people carry it (Wikidata, at least two people) or a dictionary of names lists it (JMnedict, the opt-in `/jmnedict` entry). No name is made by joining kanji or readings, and no list from a site whose terms forbid copying (the baby-name rankings of insurers and magazines) is used. Every source, its licence and what was taken is in `NOTICE.md` and `docs/provenance.md`.
- **The data is generated.** `src/data/` and `data/stats.json` are written by `pnpm data` (`scripts/build-data.mjs`) from the raw files `pnpm sources` downloads to a folder outside the repo (`NANORI_SOURCES`). `pnpm refresh` does the whole update by hand (fetch, rebuild, checks, diff); nothing runs it on a timer. Never edit them by hand; never put a raw download in the repo. `docs/coverage.md` is written from `data/stats.json` by `node scripts/coverage.mjs`.
- **The default import stays small.** The main entry holds the core names; the rest is behind `/full` and `/jmnedict`. `scripts/check-bytes.ts` holds each to a budget.
- **The data's licences differ from the code's.** Code MIT; Wikidata names CC0; Unihan meanings and lists Unicode License v3; JMnedict (`/jmnedict` only) CC BY-SA 4.0 with the EDRDG's conditions. Nothing CC BY-SA goes into the main or `/full` entries.
- **Words in both languages.** Anything a person reads on the demo is in `scripts/words.ts` in English and Japanese; `docs/strings-ja.md` lists them side by side (`node scripts/strings-ja.ts`).
- **No tool or model names.** Commits are authored by a person under their own name. No co-author trailer naming a tool or model, and no tool, model, "agent" or AI name in a commit, code, comment or doc.
- **The name is in one place.** The package name lives in `package.json`; `pnpm rename <new-name>` changes it everywhere else (README, docs, family template, CLI).
