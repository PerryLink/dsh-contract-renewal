# Changelog

## [Unreleased]

## [0.2.18] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.2.17] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.2.15] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.2.14] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.13] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.12] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.


## [0.2.11] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.10] - 2026-12-15

### Fixed

- Docs: remove the duplicated `परिवार और आभार` section from `README-hi.md`, restoring the same 18 H2 sections as the other four languages and moving the family roster before the license. No code/API change.

### Fixed

- Security, correctness, documentation, and DSH 0.3.x compatibility fixes from the 2026-12-14 audit; peer dependencies and docs aligned to the 0.3 line.

## [0.2.9] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool results are this plugin's genuine `contract_ingest` ×3 / `contract_upcoming` / `contract_report` output (24 tests pass; as of 2026-12-01: 1 expired, 1 in renewal window, 1 within 90 days). `screenshots.json` records the capture as `real: true` together with the session fixture, generation command, selectors and assertions. README notes are synced to the real capture and the old generated banner/flow/demo images stay in `docs/assets/` for external deep links. No code/API change.
- Docs: the five-language README version lines were stale (0.2.7 in the Chinese/English editions, 0.2.1 in the Spanish/Portuguese/Hindi editions) after v0.2.8 bumped `package.json` without the READMEs; all five now state 0.2.9, which also restores `node scripts/lint.mjs`.

## [0.2.8] - 2026-12-13

### Changed

- Docs structure: added the canonical PerryLink family table where missing, made relative image URLs absolute (raw.githubusercontent.com), and added a compatibility section where absent. No code/API change.

## [0.2.7] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.2.6] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.2.5] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.4] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.3] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.2] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.2.1] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.0] — 2026-11-13

### Breaking

- **Tool names no longer contain dots.** The provider validates `tools[].name`
  against `^[a-zA-Z0-9_-]+$`; a dotted name (the 0.1.x style) makes it reject the
  whole `tools` array (`Invalid 'tools[N].name'`), so 0.1.x registered fine but
  every request that carried the tools failed.
- **Migration:** replace the dot in each old tool name with an underscore. The
  three registered names are now `contract_ingest`, `contract_upcoming` and
  `contract_report`. No aliases remain: the dotted names are gone, so prompts
  and scripts must be updated when moving from 0.1.x to 0.2.0. Arguments,
  results and error codes are identical.
- Minor bump rather than a patch, per the compatibility promise that tool names
  are a stable API and breaking changes require a minor bump.

### Added

- Regression test `test/tool-name-wire.test.mjs`: every registered tool name
  must match `^[a-zA-Z0-9_-]+$`, contain no dot, keep the `contract_` namespace
  and be unique — so a dotted name can never ship again.

### Changed

- READMEs (five languages), `TROUBLESHOOTING.md`, the quickstart sample, the
  acceptance suite, the metadata lint, the diagrams and their generator all use
  the underscore names, and the READMEs state the wire-name rule.
- `package.json` now ships `CHANGELOG.md` in the published files.

## [0.1.0] — 2026-11-03

### Stable

- First stable release: the CLI surface and the tool names in this package were
  covered by a compatibility promise (breaking changes require a minor bump).
- The three tools register local contracts, group them by `as_of` into expired /
  renewal-window / soon-due, and export a quoted CSV with sha256, row and byte
  counts.
