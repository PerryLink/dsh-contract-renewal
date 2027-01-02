# Screenshot Storyboard — dsh-contract-renewal

## Shot 1: Tool Result Card (`docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png`)
- **Goal**: Show `contract_ingest`, `contract_upcoming`, and `contract_report` running in DeepSeek Harness Web UI.
- **Key elements visible**: Mutually exclusive cohorts (`expired`, `in_renewal_window`, `expiring_soon`, `counts.later`) as of `2026-12-01` and exported CSV `sha256`.

## Shot 2: Quickstart Verification (`docs/assets/quickstart.png`)
- **Goal**: Show `node samples/quickstart/run.mjs --check` matching `samples/quickstart/expected/result.json`.
- **Key elements visible**: 5 synthetic contracts (including commas and quotes in counterparty names) passing golden check.

## Shot 3: Workflow Diagram (`docs/assets/dsh-contract-renewal-flow-v5-light.svg`)
- **Goal**: Illustrate `contract_ingest` -> `contracts.jsonl` -> 4-step UTC day-number classification -> `contract_upcoming` / `contract_report` CSV export.
