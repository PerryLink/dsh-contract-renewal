# 合同续签与到期台账（dsh-contract-renewal）

面向 DeepSeek Harness 的纯本地合同到期与续签窗口登记插件：将 7 字段合同台账追加写入本地 `contracts.jsonl`，按指定 UTC 基准日互斥分档并导出带 SHA-256 校验值的 RFC 4180 CSV。

## 适用场景

- 法务运营或采购团队离线维护合同到期与续签窗口登记表
- 按任意基准日（`as_of`）快速查看已过期、续签窗口内与 N 天内到期合同，避免重复计数
- 导出可校验的 CSV 报表用于周报、财务复核或审计归档

## 核心能力

- **三组严格互斥分档**：在任意 `as_of` 下，合同仅归入 `expired`、`in_renewal_window`、`expiring_soon` 之一（其余计入 `counts.later`），且 `in_renewal_window` 优先于 `expiring_soon`。
- **追加式本地台账**：写入 `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl`，编号不区分大小写唯一（重复返回 `E_CONTRACT_DUPLICATE`）。
- **UTC 日历天计算**：统一转为 UTC 日序号相减，不受本机时区或夏令时影响。
- **RFC 4180 CSV 与 SHA-256**：`contract_report` 导出至 `exports/` 并返回路径、行数、字节数与 `sha256`。

## 装完后第一句试试

> 把这 5 份合同登记进来，按 2026-12-01 看哪些已过期、哪些进了续签窗口、90 天内到期，再导出一份 CSV。

## 边界说明

仅处理结构化到期台账，不解析 PDF/Word 合同正文（请配合 `dsh-legal-clause` 或 `dsh-legal-intake`），不发邮件、不联网、不替代法律意见。
