# dsh-contract-renewal 配置、工具参数与分组规则参考

本文档汇总 `dsh-contract-renewal` 的 Cordis 挂载、三个工具的参数与返回格式、四步互斥分档规则、错误码及环境变量。

## 1. Cordis 挂载配置

`dsh-contract-renewal` 无 Config 键，`cordis.patch.yml` 仅挂载插件本体：

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## 2. 工具参数一览

| 工具 | 参数 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| `contract_ingest` | 7 个合同字段 | 是 | — | `contract_no`、`counterparty`、`start_date`、`end_date`、`renewal_window_days`（0–3650 整数）、`owner`、`amount`（非负，最多两位小数） |
| `contract_upcoming` | `as_of` | 否 | 今天（UTC） | 分组基准日（`YYYY-MM-DD`） |
| `contract_upcoming` | `within_days` | 否 | `90` | “N 天内到期”的窗口天数（0–3650 整数） |
| `contract_report` | `as_of` / `within_days` | 否 | 同上 | 导出 CSV 时的分组基准日与窗口天数 |
| `contract_report` | `filename` | 否 | `contracts-<as_of>.csv` | 仅允许 `[A-Za-z0-9._-]` 单段文件名 |

## 3. 四步互斥分组与校验规则

所有日期均转换为 UTC 日序号后计算 `days_left = end_date - as_of`，不受本机时区或夏令时影响：

1. `days_left < 0` → `expired`（已过期）
2. `0 <= days_left <= renewal_window_days` → `in_renewal_window`（已进续签窗口，优先于 N 天内到期）
3. 不在窗口内且 `days_left <= within_days` → `expiring_soon`（N 天内到期）
4. 其余 → 仅计入 `counts.later`

合同编号在同一登记表内**不区分大小写唯一**（重复报 `E_CONTRACT_DUPLICATE`）；非法日期报 `E_CONTRACT_DATE_INVALID`；所有错误均遵循 `<一句人话>（E_CONTRACT_XXX）｜下一步：<动作>`。

## 4. 存储路径与环境变量

- **追加式登记表**：`$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl`
- **CSV 导出目录**：`$DSH_HOME/storages/dsh-contract-renewal/exports/`
- **测试覆盖变量**：`DSH_CONTRACT_HOME`（默认严格等于 `$DSH_HOME/storages/dsh-contract-renewal`）
