# dsh-contract-renewal

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness 向けの完全ローカル契約満了・更新ウィンドウ管理プラグイン：7 項目の契約台帳を追記保存し、UTC 日付で排他分類したうえで SHA-256 検証付き CSV を出力します。**

![dsh-contract-renewal ツール結果カード](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · ランタイム依存ゼロ

## 概要

`dsh-contract-renewal` は 3 つのローカルツールで構造化契約メタデータを追跡します。契約ごとに 7 項目を検証し、UTC 暦日で `days_left = end_date - as_of` を計算して `expired`、`in_renewal_window`、`expiring_soon` の 3 つの排他コホートへ分類し、SHA-256 ダイジェスト付き RFC 4180 CSV を出力します。文書解析・外部通知・ネットワーク通信は一切行いません。

> **ステータス通知**：現在 `alpha` であり公開合成フィクスチャのみで検証されています。顧客データは含まず、法的助言を提供するものではありません。

## クイックスタート

1. プラグインをインストールします：

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. 登録確認とゴールデンフィクスチャの実行：

```sh
node samples/quickstart/run.mjs --check
```

3. サンプル 5 件を登録して出力します：

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![dsh-contract-renewal クイックスタート出力](docs/assets/quickstart.png)

アンインストールは `dsh plugin --profile <profile> remove dsh-contract-renewal` を実行してください。

## 主な機能

- **排他的コホート分類**：任意の `as_of` で各契約は `expired`、`in_renewal_window`、`expiring_soon` の最大 1 つにのみ属し（その他は `counts.later`）、二重計上を防ぎます。
- **追記専用ローカル台帳**：`$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` に 1 行 1 件で追記し、大文字小文字を区別しない `contract_no` 一意性を強制します（`E_CONTRACT_DUPLICATE`）。
- **UTC 暦日計算**：厳格な `YYYY-MM-DD` を UTC 日番号に変換して減算し、タイムゾーンや夏時間によるずれを排除します。
- **検証可能な CSV 出力とフェイルクローズ**：RFC 4180 準拠 CSV と `sha256`、行数、バイト数を返し、不正な日付やパスには `E_CONTRACT_XXX` を返します。

## 仕組み

![dsh-contract-renewal ワークフロー図](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` が 7 項目を検証して `contracts.jsonl` に追記します。参照時は UTC で `days_left = end_date - as_of` を 4 段階で排他判定（`<0` → `expired`、`0..renewal_window_days` → `in_renewal_window`、`<=within_days` → `expiring_soon`、それ以外 → `counts.later`）し、`contract_upcoming` と `contract_report` を駆動します。

## コマンド・ツール・UI

| ツール | リスク | 用途 |
|---|---|---|
| `contract_ingest` | R1 ローカル書込 | 7 項目を検証して `contracts.jsonl` に追記 |
| `contract_upcoming` | R0 読取専用 | `as_of`（既定は当日 UTC）と `within_days`（既定 90）で 3 区分に分類 |
| `contract_report` | R1 ローカル書込 | `exports/` に RFC 4180 CSV を出力しパスと `sha256` を返却 |

## 設定

Cordis 設定キーは不要で、各ツール呼び出し時にパラメータを渡します。詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## セキュリティ境界・権限・既知の制限

- **限定ローカル保存**：原本契約ファイルを読み書きせず、外部通信や通知も行いません。書き込み先は `$DSH_HOME/storages/dsh-contract-renewal/` のみです。
- **範囲の制限**：台帳・日付管理専用であり、PDF/Word 本文解析（`dsh-legal-clause` や `dsh-legal-intake` を利用）や法律相談の代替ではありません。

## 互換性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応）
- **Node.js**：`^24.22.3 || >=26.13.1`（ランタイム依存ゼロ）
- **Peer Dependencies**：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-tools`

## 拡張と応用

テスト時は `DSH_CONTRACT_HOME` で保存ルートを上書きできます。`pnpm run quickstart` で 5 件のゴールデンフィクスチャ（`samples/quickstart/expected/result.json`）を検証できます。

## FAQ

- **同じ契約が `in_renewal_window` と `expiring_soon` の両方に含まれますか？**
  いいえ。排他分類であり、`in_renewal_window` が優先されます。
- **タイムゾーンが日数計算に影響しない理由は？**
  すべての ISO 日付を UTC 日番号に変換してから減算するためです。
- **更新後の契約はどう登録しますか？**
  履歴保持のため新しい `contract_no` で追記登録してください。

## エコシステムと相互運用

`dsh-contract-suite`、`dsh-legal-intake`、`dsh-legal-clause` と連携できます。全 99 プラグインは [docs/family.md](docs/family.md) をご覧ください。

## 開発とライセンス

- ローカル検証：`pnpm run check`（`lint`、`typecheck`、`test`、`check:readmes`、`gate` を実行）
- ライセンス：Apache-2.0（[LICENSE](LICENSE)）
