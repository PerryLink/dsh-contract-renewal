# dsh-contract-renewal

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Локальный трекер сроков действия и окон продления договоров для DeepSeek Harness: регистрирует договоры из 7 полей в режиме только добавления, распределяет по взаимоисключающим группам по дате UTC и экспортирует CSV с SHA-256.**

![Карточка инструмента dsh-contract-renewal](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` (адаптировано к PTC `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Ноль зависимостей времени выполнения

## Обзор

`dsh-contract-renewal` локально ведёт структурированные метаданные договоров с помощью трёх инструментов. Плагин проверяет 7 полей, вычисляет `days_left = end_date - as_of` в календарных днях UTC для распределения по трём взаимоисключающим группам (`expired`, `in_renewal_window`, `expiring_soon`) и экспортирует CSV RFC 4180 с контрольной суммой SHA-256. Без разбора текстов, без уведомлений и без выхода в сеть.

> **Уведомление о статусе**: Текущая стадия `alpha`, проверена только на открытых синтетических примерах; не содержит клиентских данных и не является юридической консультацией.

## Быстрый старт

1. Установите плагин:

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. Запустите эталонную проверку:

```sh
node samples/quickstart/run.mjs --check
```

3. Выполните запрос на 5 тестовых договорах:

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![Результат быстрого старта dsh-contract-renewal](docs/assets/quickstart.png)

Удаление: `dsh plugin --profile <profile> remove dsh-contract-renewal`.

## Основные возможности

- **Взаимоисключающие группы**: На любую дату `as_of` каждый договор попадает не более чем в одну из групп `expired`, `in_renewal_window` или `expiring_soon` (остальные учитываются в `counts.later`).
- **Локальный журнал только на добавление**: Записывает по одной строке JSON в `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` с регистронезависимой уникальностью `contract_no` (`E_CONTRACT_DUPLICATE`).
- **Календарная арифметика UTC**: Преобразует даты `YYYY-MM-DD` в номера дней UTC, исключая смещения часовых поясов и летнего времени.
- **Проверяемый экспорт CSV и fail-closed**: Создаёт CSV RFC 4180 с `sha256`, числом строк и размером в байтах, возвращая коды ошибок `E_CONTRACT_XXX` при неверных данных.

## Как это работает

![Схема работы dsh-contract-renewal](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` проверяет 7 полей и добавляет запись в `contracts.jsonl`. При чтении `days_left = end_date - as_of` вычисляется в UTC в четыре взаимоисключающих шага (`<0` → `expired`, `0..renewal_window_days` → `in_renewal_window`, `<=within_days` → `expiring_soon`, иначе `counts.later`) для `contract_upcoming` и `contract_report`.

## Команды, инструменты и интерфейс

| Инструмент | Риск | Назначение |
|---|---|---|
| `contract_ingest` | R1 локальная запись | Проверяет 7 полей и добавляет договор в `contracts.jsonl` |
| `contract_upcoming` | R0 только чтение | Группирует договоры по `as_of` (по умолчанию сегодня UTC) и `within_days` (по умолчанию 90) |
| `contract_report` | R1 локальная запись | Экспортирует CSV RFC 4180 в `exports/` с путём и `sha256` |

## Конфигурация

Ключи конфигурации Cordis не требуются; параметры передаются при вызове инструментов. Подробнее о параметрах и `DSH_CONTRACT_HOME` см. в [docs/configuration.md](docs/configuration.md).

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## Границы безопасности, права и известные ограничения

- **Ограниченное локальное хранилище**: Не читает и не изменяет исходные файлы договоров, не отправляет письма и пишет строго в `$DSH_HOME/storages/dsh-contract-renewal/`.
- **Границы**: Только учёт сроков и реестра; не разбирает PDF/Word (используйте `dsh-legal-clause` или `dsh-legal-intake`) и не заменяет юриста.

## Совместимость

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (адаптировано к PTC `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1` (ноль зависимостей времени выполнения)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Расширения и продвинутое использование

В тестах можно переопределить каталог записи через `DSH_CONTRACT_HOME`, а команда `pnpm run quickstart` сверяет 5 договоров с эталоном `samples/quickstart/expected/result.json`.

## Часто задаваемые вопросы

- **Может ли договор попасть одновременно в `in_renewal_window` и `expiring_soon`?**
  Нет. Группы строго взаимоисключающие, и `in_renewal_window` имеет приоритет над `expiring_soon`.
- **Почему часовой пояс не влияет на расчёт дней?**
  Все даты ISO переводятся в номера дней UTC до вычитания.
- **Как зарегистрировать продлённый договор?**
  Укажите новый `contract_no`, чтобы сохранить историю в журнале.

## Экосистема и совместимость

Работает в связке с `dsh-contract-suite`, `dsh-legal-intake` и `dsh-legal-clause`. Полный каталог из 99 плагинов: [docs/family.md](docs/family.md).

## Разработка и лицензия

- Локальная проверка: `pnpm run check` (выполняет `lint`, `typecheck`, `test`, `check:readmes` и `gate`)
- Лицензия: Apache-2.0 (см. [LICENSE](LICENSE))
