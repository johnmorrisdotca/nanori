# Agents: start here

<!--
Template: kazoku-ui templates/AGENTS.md. When adopting it, copy it to the repo root and fill in Facts. For updates, copy only the text above the marker from this source so package rules stay in sync.
-->

## Read first

- **Family rules.** Before work, fast-forward any spx-stats checkout with `git pull --ff-only` to get current policy. Read its `AGENTS.md` section on who may change what and [`docs/package-work.md`](https://github.com/spxis/spx-stats/blob/main/docs/package-work.md) for board, check, release and hand-off rules.
- **Repo rules.** Before work, read `CONTRIBUTING.md`, the README and Facts for this repo's commands, board, port block, checks, release path and hand-off project.

## Work

- **Board.** To keep work and counts on one board, use the board in Facts with title `<title prefix>: ...` and `--area <title prefix>`. In spx-stats `web/`, list with `pnpm task --board <board> list`, read the full ticket, then use `pnpm task --board <board> claim <id> <who>` with the full ID and the actor as one argument. Claim before work. File and report separate tickets for out-of-scope findings. Leave `done` to the coordinator.
- **Shared look and parts.** When building family pages, use kazoku-ui's header, single Menu, footer and styles so visitors find the same controls. File gaps in shared parts as `kazoku-ui:` tickets on the `kazoku-ui` board and fix them at the source to avoid local copies or workarounds. See kazoku-ui `docs/guides/family-look.md`.
- **Worktrees.** Start in a new worktree from `origin/main` with one agent per repo. Leave the main checkout and other agents' worktrees alone so parallel work stays isolated.
- **Ports.** Use only the block in Facts. Before binding a port, run `lsof -iTCP:<port> -sTCP:LISTEN`. Stop only your own process by PID. Do not use `pkill`, which can stop another session's server.
- **Commits.** Use the configured git identity and Conventional Commits with subjects up to 50 characters for consistent history. Keep AI attribution out and stage named paths only to keep each commit scoped.
- **Generated files.** When output needs changing, edit its source and rerun the generator so the next build keeps the change.
- **Demo and site choices.** Use rows (kind, family, model), tabs, a grid or search so the selection and its options fit on one screen. Do not stack or loop accordions or `<details>`. A single small options fold or a code fold beside its demo is fine.
- **Public work.** Keep private hosts, addresses, home paths, logins, tokens and keys out of files, commits and tickets because they can spread. Keep ticket work on its board and leave GitHub issues, pull requests, discussions and comments untouched.
- **Permission.** Use free operations only so spending stays with the owner. Get owner approval for a new package name, first publish, major version, deprecation or licence change because these affect users or publishing rights.
- **Marks.** Keep SPX, SPXN and SPXIS marks out of MIT packages so the licence cannot be mistaken for permission to use the marks.
- **Languages.** Write user-facing words in English and Japanese for both audiences. In reports and hand-offs put the English beside any Japanese. Use one language per docs page so each version reads on its own.

## Checks, release, hand-off

- **Tooling.** When creating or syncing a family repo, apply `templates/tooling/` from kazoku-ui. Use Biome for lint, `pnpm test:coverage` for Vitest and its four coverage thresholds, and `pnpm test:demo` for Playwright screenshots and axe checks. Coverage thresholds only rise. Keep the release-age and build-script settings in pnpm. See kazoku-ui `docs/agents-template.md` for the files and commands.
- **Package standard.** Before release, require the Pages demo, embed page, docs site in English and Japanese, family files and tested usage examples so people can try and use the package. Copy kazoku-ui's `templates/check-standard.mjs` unchanged to `scripts/` so `pnpm check` catches missing items. See kazoku-ui `docs/package-standard.md`.
- **WebGL.** For live WebGL, use `SOFTWARE_GL_ARGS` from `@johnmorrisdotca/kazoku-ui/testing` in every Chromium project in `playwright.config` to keep draws off the GPU. Run `e2e/freeze.demo.*` via `pnpm test:freeze` in CI and pass `freeze-command: pnpm test:freeze` in `release.yml` to catch excess drawing or leaks. Allow at most one pending frame, no draws at rest or out of sight, no growth in live contexts or GPU objects, and at most 6 million canvas pixels and 4096 per side.
- **Browser runs.** To avoid test contention, run one native browser job at a time and close it when finished. Jobs in `kazoku-ci-image` may run up to the machine's image slots (kazoku-ui `docs/guides/browser-lock.md`).
- **Push gate.** Run `git fetch` and rebase before pushing. To keep main green, pass all Facts checks and the full release gate locally (`pnpm check`, browser tests, `pnpm test:usage` and `pnpm test:freeze` for live WebGL), push fast-forward to `main` and confirm CI with `gh run watch`.
- **Main stays green.** Fix or revert a break you caused on `main` within an hour and report it with `coord.py log --kind note` so it won't hide other failures. File flaky tests at once and fix them before rerunning. For shared files, require green branch CI in each repo before landing in any. machine1 checks each `main` daily and lists failures with their owners.
- **Release.** Bump `package.json`, move the CHANGELOG's Unreleased block under the version, push and wait for CI on that commit. Do not tag and do not publish. To avoid duplicates, the coordinator starts Release from `main` in Actions. Call kazoku-ui's `reusable-release.yml` from the repo's `release.yml`, the file named on npm for trusted publishing (kazoku-ui `docs/release-workflow.md`).
- **Release workflow.** It validates `v<version>` against `package.json`, creates a missing tag and publishes only versions absent from npm. With `require-ci-workflow`, green CI on the same commit counts on any branch and skips repeat checks and the freeze. Failed or timed-out CI without a green run blocks release. With no CI gate or conclusive result, the workflow runs the check and any freeze itself.
- **Hand-off.** To pass finished work to the coordinator, write `<ticket-id>.json` with the full ID and run `python3 -I scripts/handoff/handoff.py` from spx-stats with `check <file>` then `write <file>`, each with `SPX_HANDOFF_PROJECT=<hand-off project>` on the same line. Read replies at the start and before finishing, then release the hold with `pnpm task --board <board> release <id> --by <who>` (actor as one argument).
- **Report.** So the coordinator can act, keep the report under 12 lines. Start with `<your name>, ticket <id> (<title>)` and identify subagents as `subagent of <name>`. Include changes, commit SHAs, CI, decisions and new tickets. End with `HAND-OFF WRITTEN: <path>`. Report any stop at once.

<!-- repo-specific: everything below this line belongs to this repo. A template update never touches it. -->

## Facts

| | |
|---|---|
| Package | `@johnmorrisdotca/nanori` (not on npm yet; the name, the first publish and the GitHub repository wait for the owner's yes) |
| Repo | `johnmorrisdotca/nanori` (not created yet; local only) |
| Board | `modules` |
| Title prefix and `--area` | `nanori` |
| Ports | 8425 to 8449 only: 8425 the demo and dev server, 8426 the browser tests, 8427 the README pictures, 8428 and up anything else and worktrees. Every server and browser test names its port: `node scripts/dev.ts 8425` accepts no other block |
| Checks before a push | `pnpm check` runs Biome, strict TypeScript, Vitest with its V8 coverage floor, the build, packed-package checks and size budgets. `pnpm test:demo` runs Playwright with screenshots and axe. CI (`.github/workflows/ci.yml`) runs both and `pnpm test:usage`. |
| Release | `.github/workflows/release.yml`, run by pushing a `v*` tag: it checks the tag against `package.json` and the CHANGELOG, runs `pnpm check`, publishes to npm by trusted publishing (no token; the trusted publisher on npmjs.com names `release.yml`) and makes the GitHub release from CHANGELOG.md. Not until the owner says yes to the name and the first publish |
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
