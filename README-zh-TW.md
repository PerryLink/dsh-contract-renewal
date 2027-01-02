# dsh-contract-renewal

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**面向 DeepSeek Harness 的純本地合約到期與續簽視窗登記外掛：將 7 欄位合約台帳追加到本地，按指定日期互斥劃分已過期、續簽視窗與 N 天內到期並匯出帶 SHA-256 的 CSV。**

![dsh-contract-renewal 工具結果卡片](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 零執行期依賴

## 簡介

`dsh-contract-renewal` 透過三個本地工具管理合約到期登記表：記錄合約編號、對方主體、起訖日期、續簽視窗天數、負責人與金額，基於 UTC 日曆天按指定基準日（`as_of`）將全部合約互斥歸入 `expired`、`in_renewal_window` 與 `expiring_soon` 三組，並支援匯出帶 RFC 4180 轉義與 SHA-256 校驗值的 CSV。全程僅做日期與台帳計算，不解析合約正文、不發提醒、不聯網。

> **狀態聲明**：目前處於 `alpha` / 公開合成樣本驗證階段，不含真實客戶資料，亦不構成法律意見。

## 快速上手

1. 安裝外掛：

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. 驗證掛載並執行內建範例核對金標：

```sh
node samples/quickstart/run.mjs --check
```

3. 在對話中發送範例指令：

```text
把這 5 份合約登記進來，按 2026-12-01 看哪些已過期、哪些進了續簽視窗、90 天內到期，再匯出一份 CSV。
```

![dsh-contract-renewal 快速上手輸出](docs/assets/quickstart.png)

卸載請執行 `dsh plugin --profile <profile> remove dsh-contract-renewal`。

## 核心能力

- **三組互斥分檔**：任意基準日下，每份合約僅歸入 `expired`、`in_renewal_window`、`expiring_soon` 之一（其餘計入 `counts.later`），續簽視窗優先於 N 天內到期，絕不重複計數。
- **追加式本地登記表**：寫入 `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl`，編號不分大小寫唯一（重複報 `E_CONTRACT_DUPLICATE`）。
- **UTC 日曆天計算**：日期統一轉為 UTC 日序號後相減，不受本機時區或夏令時影響。
- **可校驗 CSV 匯出與失敗關閉**：匯出 RFC 4180 CSV 並回傳 `sha256`、行數與位元組數；非法輸入回傳 `E_CONTRACT_XXX` 錯誤碼。

## 工作原理

![dsh-contract-renewal 處理流程圖](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` 校驗 7 個必填欄位後追加至 `contracts.jsonl`；讀側按 UTC 日序號計算 `days_left = end_date - as_of` 並依序執行四步互斥判定（`<0` → `expired`；`0..renewal_window_days` → `in_renewal_window`；`<=within_days` → `expiring_soon`；其餘 → `counts.later`），由 `contract_upcoming` 或 `contract_report` 輸出結果。

## 命令、工具與介面

| 工具名 | 風險等級 | 用途 |
|---|---|---|
| `contract_ingest` | R1 本地寫 | 校驗 7 欄位並追加登記合約至 `contracts.jsonl` |
| `contract_upcoming` | R0 唯讀 | 按 `as_of`（預設今日 UTC）與 `within_days`（預設 90）回傳三組到期清單 |
| `contract_report` | R1 本地寫 | 匯出 RFC 4180 CSV 至 `exports/`，回傳路徑與 `sha256` |

## 配置

外掛無 Cordis Config 鍵，所有查詢參數皆於工具呼叫時傳入。完整參數表與環境變數 `DSH_CONTRACT_HOME` 見 [docs/configuration.md](docs/configuration.md)。

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## 安全邊界、權限與已知限制

- **純本地受限讀寫**：不讀取或修改原始合約檔案，不聯網、不發信；所有落盤僅限 `$DSH_HOME/storages/dsh-contract-renewal/`。
- **能力邊界**：僅處理結構化到期台帳，不解析 PDF/Word 正文（請使用 `dsh-legal-clause` 或 `dsh-legal-intake`），亦不替代律師意見。

## 相容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式）
- **Node.js**：`^24.22.3 || >=26.13.1`（零執行期依賴）
- **Peer Dependencies**：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-tools`

## 擴充與進階

測試或 CI 環境可透過 `DSH_CONTRACT_HOME` 覆寫寫入根目錄；執行 `pnpm run quickstart` 可用 5 份合成合約核對 `samples/quickstart/expected/result.json`。

## FAQ

- **同一份合約會同時出現在續簽視窗與 90 天內到期嗎？**
  不會。三組嚴格互斥，且 `in_renewal_window` 優先於 `expiring_soon`。
- **為什麼日期計算不受時區影響？**
  所有 `YYYY-MM-DD` 日期均轉為 UTC 日序號相減。
- **續簽後的新合約如何登記？**
  因台帳採追加式且編號不分大小寫唯一，請使用新 `contract_no` 登記以保留歷史。

## 生態與互操作

可與 `dsh-contract-suite`、`dsh-legal-intake`、`dsh-legal-clause` 協同覆蓋合約錄入、條款審查與到期台帳。完整清單見 [docs/family.md](docs/family.md)。

## 開發與授權

- 本地驗證：`pnpm run check`（依序執行 `lint`、`typecheck`、`test`、`check:readmes` 與 `gate`）
- 授權：Apache-2.0（見 [LICENSE](LICENSE)）
