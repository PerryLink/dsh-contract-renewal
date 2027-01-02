# dsh-contract-renewal

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Local-only contract expiry and renewal-window tracker for DeepSeek Harness: registers 7-field contracts append-only, classifies mutually exclusive expired / renewal-window / expiring-soon cohorts by UTC date, and exports SHA-256 verified CSVs.**

![dsh-contract-renewal tool result card in DeepSeek Harness Web UI](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (adapted for `0.4.1-alpha.1` PTC default mode) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **2,998** (2026-11-02 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-contract-renewal); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Overview

`dsh-contract-renewal` tracks structured contract metadata locally using three tools. It validates 7 fields per contract, evaluates `days_left = end_date - as_of` in UTC calendar days to group contracts into three mutually exclusive cohorts (`expired`, `in_renewal_window`, `expiring_soon`), and exports RFC 4180 CSV reports with SHA-256 digests. It performs date and ledger arithmetic only — zero document parsing, zero outbound notifications, and zero network access.

> **Status notice**: Currently `alpha` and verified on public synthetic fixtures only; contains no customer data and makes no production or legal-advice claims.

## Quick Start

1. Install the plugin:

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. Verify registration and run the golden quickstart fixture:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-contract-renewal
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-contract-renewal
node samples/quickstart/run.mjs --check
```

3. Prompt the agent with the sample cohort:

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![dsh-contract-renewal quickstart output](docs/assets/quickstart.png)

To uninstall, run `dsh plugin --profile <profile> remove dsh-contract-renewal`.

## Core Capabilities

- **Mutually exclusive cohorts**: Every contract appears at most once per `as_of` date across `expired`, `in_renewal_window`, and `expiring_soon` (others increment `counts.later`).
- **Append-only local registry**: Persists one JSON line per contract in `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` with case-insensitive unique `contract_no` enforcement (`E_CONTRACT_DUPLICATE`).
- **UTC calendar arithmetic**: Eliminates local timezone and DST drift by converting strict `YYYY-MM-DD` dates to UTC day numbers.
- **Verifiable CSV exports & fail-closed errors**: Exports RFC 4180 quoted CSVs with `sha256`, row count, and byte size, returning actionable `E_CONTRACT_XXX` error codes on invalid dates or paths.

## How It Works

![dsh-contract-renewal workflow diagram](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` validates 7 fields and appends to `contracts.jsonl`. On read, `days_left = end_date - as_of` is evaluated in UTC through four exclusive steps (`<0` → `expired`, `0..renewal_window_days` → `in_renewal_window`, `<=within_days` → `expiring_soon`, else `counts.later`), powering both `contract_upcoming` and `contract_report`.

## Commands, Tools & UI

| Tool | Risk | Purpose |
|---|---|---|
| `contract_ingest` | R1 local write | Validates 7 fields and appends a contract to `contracts.jsonl` |
| `contract_upcoming` | R0 read-only | Groups contracts by `as_of` (default today UTC) and `within_days` (default 90) |
| `contract_report` | R1 local write | Exports RFC 4180 CSV under `exports/` with path and `sha256` |

## Configuration

No Cordis config keys are required; parameters are passed per tool call. See [docs/configuration.md](docs/configuration.md) for parameters, cohort rules, and `DSH_CONTRACT_HOME`.

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## Security Boundaries, Permissions & Known Limitations

- **Scoped local storage**: Never reads or alters source contract documents, never sends emails or calls external CLM/OA APIs, and writes strictly under `$DSH_HOME/storages/dsh-contract-renewal/`.
- **Scope limits**: Ledger and date tracking only; does not parse PDF/Word contract text or extract clauses (use `dsh-legal-clause` or `dsh-legal-intake`) and does not replace legal counsel.

## Compatibility

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (adapted for `0.4.1-alpha.1` PTC default mode)
- **Node.js**: `^24.22.3 || >=26.13.1` (zero runtime dependencies)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Extensions & Advanced Usage

Set `DSH_CONTRACT_HOME` to override the local write root in tests, and run `pnpm run quickstart` to validate against the bundled 5-contract golden fixture (`samples/quickstart/expected/result.json`).

## FAQ

- **Can a contract appear in both `in_renewal_window` and `expiring_soon`?**
  No. Cohorts are strictly mutually exclusive, and `in_renewal_window` takes precedence over `expiring_soon`.
- **Why does timezone not affect day counts?**
  All ISO dates are converted to UTC day numbers before subtraction, avoiding local timezone or DST discrepancies.
- **How should a renewed contract be recorded?**
  Because the ledger is append-only with case-insensitive unique numbers, register renewals under a new `contract_no` to preserve history.

## Ecosystem & Interoperability

Pairs with `dsh-contract-suite`, `dsh-legal-intake`, and `dsh-legal-clause` across contract intake, clause review, and renewal tracking. See the full 99-plugin catalog in [docs/family.md](docs/family.md).

## Development & License

- Local verification: `pnpm run check` (runs `lint`, `typecheck`, `test`, and `gate`)
- License: Apache-2.0 (see [LICENSE](LICENSE))

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-contract-renewal)
<!-- /automd:footer -->
