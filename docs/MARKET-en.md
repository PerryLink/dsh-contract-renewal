# Contract Renewal Tracker (dsh-contract-renewal)

Local-only DeepSeek Harness plugin for tracking 7-field contract expiry and renewal windows. Appends contracts to local `contracts.jsonl`, classifies mutually exclusive UTC-day cohorts, and exports SHA-256 verified RFC 4180 CSVs.

## When to Use

- Legal ops and procurement teams maintaining a local contract expiry register
- Projecting `expired`, `in_renewal_window`, and `expiring_soon` exposure as of any UTC date (`as_of`) without double-counting
- Exporting verifiable CSV reports with `sha256` digests for review or archiving

## Core Capabilities

- **Mutually Exclusive Cohorts**: Each contract appears at most once per `as_of` date across `expired`, `in_renewal_window`, and `expiring_soon` (others increment `counts.later`), with `in_renewal_window` taking precedence.
- **Append-Only Registry**: Writes to `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` with case-insensitive unique `contract_no` enforcement (`E_CONTRACT_DUPLICATE`).
- **UTC Calendar Arithmetic**: Eliminates local timezone and DST drift using strict `YYYY-MM-DD` UTC day numbers.
- **Verifiable CSV Exports**: `contract_report` writes RFC 4180 CSVs under `exports/` with path, row count, byte size, and `sha256`.

## Try This First

> Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.

## Scope Notice

Tracks structured dates and ledger metadata only—does not parse PDF/Word contracts (use `dsh-legal-clause` or `dsh-legal-intake`), sends no notifications, makes no network calls, and does not constitute legal advice.
