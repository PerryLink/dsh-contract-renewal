# dsh-contract-renewal

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**面向 DeepSeek Harness 的纯本地合同到期与续签窗口登记插件：将 7 字段合同台账追加到本地，按指定日期互斥划分已过期、续签窗口与 N 天内到期并导出带 SHA-256 的 CSV。**

![dsh-contract-renewal 在 DeepSeek Harness Web UI 中的真实工具结果卡片](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies · 轴1 执行隔离：Plugin Local-Only（插件零外联） · 轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（非 `E2E-Airgapped` 自证，取决于宿主机模型端点）
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**2,998**（2026-11-02 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-contract-renewal)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->


### 装完后第一句试试

> 把这 5 份合同登记进来，按 2026-12-01 看哪些已过期、哪些进了续签窗口、90 天内到期，再导出一份 CSV。

## 简介

`dsh-contract-renewal` 通过三个本地工具管理合同到期登记表：记录合同编号、对方主体、起止日期、续签窗口天数、负责人与金额，基于 UTC 日历天按指定基准日（`as_of`）将全部合同互斥归入 `expired`（已过期）、`in_renewal_window`（续签窗口内）与 `expiring_soon`（N 天内到期）三组，并支持导出带 RFC 4180 转义与 SHA-256 校验值的 CSV。全程仅做日期与台账计算，不解析合同正文、不发提醒、不联网。

> **状态声明**：当前版本处于 `alpha` / 公开合成样本验证阶段，不含真实客户数据，也不作生产可用或法律意见声明。

## 快速上手

1. 安装插件：

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. 验证挂载并运行自带样例核对金标：

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-contract-renewal
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-contract-renewal
node samples/quickstart/run.mjs --check
```

3. 在对话中发送样例指令：

```text
把这 5 份合同登记进来，按 2026-12-01 看哪些已过期、哪些进了续签窗口、90 天内到期，再导出一份 CSV。
```

![dsh-contract-renewal 快速上手输出](docs/assets/quickstart.png)

卸载请执行 `dsh plugin --profile <profile> remove dsh-contract-renewal`。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **三组互斥分档**：任意基准日下，每份合同仅归入 `expired`、`in_renewal_window`、`expiring_soon` 之一（其余只计入 `counts.later`），续签窗口优先于 N 天内到期，绝不重复计数。
- **追加式本地登记表**：每份合同以一行 JSON 追加写入 `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl`，编号不区分大小写唯一（重复报 `E_CONTRACT_DUPLICATE`）。
- **UTC 日历天计算**：日期统一转换为 UTC 日序号后相减，不受本机时区、夏令时或 `TZ` 环境变量影响。
- **可校验 CSV 导出与失败关闭**：导出支持 RFC 4180 引号转义并返回 `sha256`、行数与字节数；非法日期或越权文件名均返回带下一步动作的 `E_CONTRACT_XXX` 错误码。

## 工作原理

![dsh-contract-renewal 处理流程图](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

写侧 `contract_ingest` 校验 7 个必填字段后追加至 `contracts.jsonl`；读侧按 UTC 日序号计算 `days_left = end_date - as_of` 并依次执行四步互斥判定（`<0` → `expired`；`0..renewal_window_days` → `in_renewal_window`；`<=within_days` → `expiring_soon`；其余 → `counts.later`），最后由 `contract_upcoming` 输出结构化视图或由 `contract_report` 导出 CSV。

## 命令、工具与界面

| 工具名 | 风险等级 | 用途 |
|---|---|---|
| `contract_ingest` | R1 本地写 | 校验 7 字段并追加登记合同至 `contracts.jsonl` |
| `contract_upcoming` | R0 只读 | 按 `as_of`（默认今日 UTC）与 `within_days`（默认 90）返回三组到期清单与 `days_left` |
| `contract_report` | R1 本地写 | 导出 RFC 4180 转义 CSV 至 `exports/`，返回路径与 `sha256` |

## 配置

插件无 Cordis Config 键，所有查询参数均在工具调用时传入。完整参数表、分组边界与环境变量 `DSH_CONTRACT_HOME` 见 [docs/configuration.md](docs/configuration.md)。

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## 安全边界、权限与已知限制

- **纯本地受限读写**：不读取或修改原始合同文件，不联网、不发邮件或调用外部 OA/CLM；所有落盘仅限 `$DSH_HOME/storages/dsh-contract-renewal/`。
- **能力边界**：仅处理结构化到期台账，不解析 PDF/Word 合同正文或抽取条款（相关需求请使用 `dsh-legal-clause` 或 `dsh-legal-intake`），也不替代律师续签意见。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`（零运行时依赖）
- **Peer Dependencies**：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-tools`

## 扩展与进阶

测试或 CI 环境中可通过 `DSH_CONTRACT_HOME` 覆盖本地写根目录；运行 `pnpm run quickstart` 可用 5 份含逗号与引号主体名的合成合同复跑并核对金标 `samples/quickstart/expected/result.json`。

## FAQ

- **同一份合同会同时出现在“续签窗口”和“90 天内到期”吗？**
  不会。三组严格互斥，且 `in_renewal_window` 优先级高于 `expiring_soon`，每份合同在单个基准日下只出现一次。
- **为什么合同日期计算不受时区影响？**
  插件将所有 `YYYY-MM-DD` 日期统一转为 UTC 日序号后相减，保证跨时区与夏令时结果完全一致。
- **续签后的新合同怎么登记？**
  由于登记表为追加式且编号不区分大小写唯一，续签请使用新合同编号登记以保留历史记录。

## 生态与互操作

可与 `dsh-contract-suite`、`dsh-legal-intake`、`dsh-legal-clause` 协同覆盖合同录入、条款审查与到期续签台账。完整 99 个 PerryLink 插件清单见 [docs/family.md](docs/family.md)。

## 开发与许可证

- 本地验证：`pnpm run check`（依次执行 `lint`、`typecheck`、`test` 与 `gate`）
- 许可证：Apache-2.0（见 [LICENSE](LICENSE)）

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-contract-renewal)
<!-- /automd:footer -->
