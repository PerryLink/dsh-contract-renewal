# dsh-contract-renewal

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness용 완전 로컬 계약 만료 및 갱신 기간 추적 플러그인: 7개 필드 계약 대장을 추가 전용으로 기록하고, UTC 날짜 기준 상호 배타적 그룹으로 분류하며 SHA-256 검증 CSV를 내보냅니다.**

![dsh-contract-renewal 도구 결과 카드](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC 기본 모드 지원) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 런타임 의존성 없음

## 개요

`dsh-contract-renewal`은 3개의 로컬 도구로 구조화된 계약 메타데이터를 관리합니다. 계약당 7개 필드를 검증하고 UTC 달력 일수 기준 `days_left = end_date - as_of`를 계산해 `expired`, `in_renewal_window`, `expiring_soon` 3개 배타 그룹으로 분류하며 SHA-256 해시가 포함된 RFC 4180 CSV를 내보냅니다. 문서 파싱, 외부 알림, 네트워크 통신을 수행하지 않습니다.

> **상태 안내**: 현재 `alpha` 단계이며 공개 합성 픽스처에서만 검증되었습니다. 고객 데이터를 포함하지 않으며 법률 자문을 제공하지 않습니다.

## 빠른 시작

1. 플러그인을 설치합니다:

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. 골든 퀵스타트 픽스처를 실행합니다:

```sh
node samples/quickstart/run.mjs --check
```

3. 샘플 5건으로 에이전트에 요청합니다:

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![dsh-contract-renewal 빠른 시작 출력](docs/assets/quickstart.png)

제거하려면 `dsh plugin --profile <profile> remove dsh-contract-renewal`을 실행하세요.

## 핵심 기능

- **상호 배타적 그룹 분류**: 임의의 `as_of` 기준일에서 각 계약은 `expired`, `in_renewal_window`, `expiring_soon` 중 최대 하나에만 포함됩니다(나머지는 `counts.later`).
- **추가 전용 로컬 대장**: `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl`에 한 줄씩 추가하며 대소문자 구분 없는 `contract_no` 유일성을 보장합니다(`E_CONTRACT_DUPLICATE`).
- **UTC 달력 연산**: 엄격한 `YYYY-MM-DD`를 UTC 일 번호로 변환해 시간대 및 서머타임 오차를 제거합니다.
- **검증 가능한 CSV 내보내기**: RFC 4180 CSV와 `sha256`, 행 수, 바이트 크기를 반환하며 잘못된 입력에는 `E_CONTRACT_XXX` 오류 코드를 반환합니다.

## 작동 방식

![dsh-contract-renewal 워크플로 다이어그램](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest`가 7개 필드를 검증해 `contracts.jsonl`에 추가합니다. 조회 시 UTC 기준으로 `days_left = end_date - as_of`를 4단계 배타 판정(`<0` → `expired`, `0..renewal_window_days` → `in_renewal_window`, `<=within_days` → `expiring_soon`, 그 외 → `counts.later`)하여 `contract_upcoming`과 `contract_report`에 제공합니다.

## 명령, 도구 및 UI

| 도구 | 위험도 | 용도 |
|---|---|---|
| `contract_ingest` | R1 로컬 쓰기 | 7개 필드 검증 후 `contracts.jsonl`에 추가 |
| `contract_upcoming` | R0 읽기 전용 | `as_of`(기본 오늘 UTC)와 `within_days`(기본 90)로 3개 그룹 반환 |
| `contract_report` | R1 로컬 쓰기 | `exports/`에 RFC 4180 CSV 내보내기 및 경로·`sha256` 반환 |

## 구성

별도의 Cordis 구성 키가 필요 없으며 모든 매개변수는 도구 호출 시 전달합니다. 자세한 내용과 `DSH_CONTRACT_HOME`은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## 보안 경계, 권한 및 알려진 제한 사항

- **제한된 로컬 저장소**: 원본 계약 문서를 읽거나 변경하지 않고 네트워크·외부 API를 호출하지 않으며 `$DSH_HOME/storages/dsh-contract-renewal/`에만 기록합니다.
- **범위 제한**: 날짜와 대장 추적 전용이며 PDF/Word 본문 분석(`dsh-legal-clause`, `dsh-legal-intake` 사용)이나 법률 자문을 대체하지 않습니다.

## 호환성

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC 기본 모드 지원)
- **Node.js**: `^24.22.3 || >=26.13.1` (런타임 의존성 없음)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## 확장 및 고급 사용

테스트 시 `DSH_CONTRACT_HOME`으로 로컬 쓰기 루트를 재정의할 수 있으며, `pnpm run quickstart`로 5건의 골든 픽스처(`samples/quickstart/expected/result.json`)를 검증합니다.

## FAQ

- **한 계약이 `in_renewal_window`와 `expiring_soon`에 동시에 나타날 수 있나요?**
  아니요. 두 그룹은 엄격히 배타적이며 `in_renewal_window`가 우선합니다.
- **시간대가 일수 계산에 영향을 주지 않는 이유는?**
  모든 ISO 날짜를 UTC 일 번호로 변환한 뒤 뺄셈을 수행하기 때문입니다.
- **갱신된 계약은 어떻게 기록하나요?**
  이력을 보존하기 위해 새로운 `contract_no`로 추가 등록하세요.

## 생태계 및 상호운용성

`dsh-contract-suite`, `dsh-legal-intake`, `dsh-legal-clause`와 연계할 수 있습니다. 전체 99개 플러그인은 [docs/family.md](docs/family.md)에서 확인하세요.

## 개발 및 라이선스

- 로컬 검증: `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes`, `gate` 실행)
- 라이선스: Apache-2.0 ([LICENSE](LICENSE) 참조)
