# dsh-contract-renewal

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Lokaler Vertragsablauf- und Verlängerungsfenster-Tracker für DeepSeek Harness: erfasst 7-Feld-Verträge im Append-only-Modus, gruppiert streng disjunkt nach UTC-Datum und exportiert SHA-256-verifizierte CSV-Dateien.**

![dsh-contract-renewal Tool-Karte](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` (angepasst an `0.4.1-alpha.1` PTC) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Null Laufzeitabhängigkeiten

## Überblick

`dsh-contract-renewal` verwaltet strukturierte Vertragsmetadaten lokal über drei Tools. Es validiert 7 Felder pro Vertrag, berechnet `days_left = end_date - as_of` in UTC-Kalendertagen für drei disjunkte Gruppen (`expired`, `in_renewal_window`, `expiring_soon`) und exportiert RFC-4180-CSVs mit SHA-256-Prüfsumme. Kein Dokument-Parsing, keine ausgehenden Benachrichtigungen und kein Netzwerkzugriff.

> **Statushinweis**: Aktuell `alpha`, nur an öffentlichen synthetischen Beispielen verifiziert; keine Kundendaten und keine Rechtsberatung.

## Schnellstart

1. Plugin installieren:

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. Golden-Fixture prüfen:

```sh
node samples/quickstart/run.mjs --check
```

3. Beispiel-Kohorte im Chat ausführen:

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![dsh-contract-renewal Schnellstart-Ausgabe](docs/assets/quickstart.png)

Deinstallation: `dsh plugin --profile <profile> remove dsh-contract-renewal`.

## Kernfunktionen

- **Streng disjunkte Gruppen**: Pro `as_of`-Datum erscheint jeder Vertrag höchstens einmal in `expired`, `in_renewal_window` oder `expiring_soon` (übrige zählen in `counts.later`).
- **Lokales Append-only-Register**: Schreibt eine JSON-Zeile je Vertrag in `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` mit case-insensitiver Eindeutigkeit von `contract_no` (`E_CONTRACT_DUPLICATE`).
- **UTC-Kalenderarithmetik**: Konvertiert strikte `YYYY-MM-DD`-Daten in UTC-Tagesnummern und vermeidet Zeitzonen- oder Sommerzeitfehler.
- **Prüfbare CSV-Exporte & Fail-Closed-Fehler**: Exportiert RFC-4180-CSVs mit `sha256`, Zeilenanzahl und Bytegröße; ungültige Eingaben liefern `E_CONTRACT_XXX`-Fehlercodes.

## Funktionsweise

![dsh-contract-renewal Ablaufdiagramm](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` prüft 7 Felder und hängt an `contracts.jsonl` an. Beim Lesen wertet das Plugin `days_left = end_date - as_of` in UTC über vier disjunkte Stufen aus (`<0` → `expired`, `0..renewal_window_days` → `in_renewal_window`, `<=within_days` → `expiring_soon`, sonst `counts.later`) für `contract_upcoming` und `contract_report`.

## Befehle, Tools und Oberfläche

| Tool | Risiko | Zweck |
|---|---|---|
| `contract_ingest` | R1 lokal schreiben | Validiert 7 Felder und hängt Vertrag an `contracts.jsonl` an |
| `contract_upcoming` | R0 nur lesen | Gruppiert Verträge nach `as_of` (Standard heute UTC) und `within_days` (Standard 90) |
| `contract_report` | R1 lokal schreiben | Exportiert RFC-4180-CSV nach `exports/` mit Pfad und `sha256` |

## Konfiguration

Keine Cordis-Konfigurationsschlüssel erforderlich; Parameter werden pro Tool-Aufruf übergeben. Siehe [docs/configuration.md](docs/configuration.md) für Parameter und `DSH_CONTRACT_HOME`.

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## Sicherheitsgrenzen, Berechtigungen und bekannte Einschränkungen

- **Begrenzter lokaler Speicher**: Liest oder verändert keine Originalverträge, sendet keine E-Mails und schreibt ausschließlich unter `$DSH_HOME/storages/dsh-contract-renewal/`.
- **Grenzen**: Nur Register- und Fristenverwaltung; kein PDF/Word-Parsing (dafür `dsh-legal-clause` oder `dsh-legal-intake`) und kein Ersatz für Rechtsberatung.

## Kompatibilität

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (angepasst an PTC `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1` (null Laufzeitabhängigkeiten)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Erweiterungen und fortgeschrittene Nutzung

In Tests lässt sich das Schreibverzeichnis per `DSH_CONTRACT_HOME` umleiten; `pnpm run quickstart` prüft die 5-Vertrags-Golden-Fixture (`samples/quickstart/expected/result.json`).

## FAQ

- **Kann ein Vertrag gleichzeitig in `in_renewal_window` und `expiring_soon` stehen?**
  Nein. Die Gruppen sind strikt disjunkt und `in_renewal_window` hat Vorrang vor `expiring_soon`.
- **Warum beeinflussen Zeitzonen die Tageszählung nicht?**
  Alle ISO-Daten werden vor der Subtraktion in UTC-Tagesnummern umgerechnet.
- **Wie wird ein verlängerter Vertrag erfasst?**
  Legen Sie zur Historienwahrung einen neuen Eintrag mit neuer `contract_no` an.

## Ökosystem und Interoperabilität

Passt zu `dsh-contract-suite`, `dsh-legal-intake` und `dsh-legal-clause`. Vollständiger Katalog der 99 Plugins in [docs/family.md](docs/family.md).

## Entwicklung und Lizenz

- Lokale Prüfung: `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes` und `gate`)
- Lizenz: Apache-2.0 (siehe [LICENSE](LICENSE))
