# dsh-contract-renewal

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Rastreador local de vencimientos y ventanas de renovación de contratos para DeepSeek Harness: registra contratos de 7 campos en modo de solo anexión, clasifica cohortes mutuamente excluyentes (vencidos / ventana de renovación / próximos a vencer) por fecha UTC y exporta CSV verificados con SHA-256.**

![dsh-contract-renewal tool result card in DeepSeek Harness Web UI](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (adaptado a PTC `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **2,998** (2026-11-02 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-contract-renewal); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

## Descripción general

`dsh-contract-renewal` realiza seguimiento local de metadatos estructurados de contratos mediante tres herramientas. Valida 7 campos por contrato, evalúa `days_left = end_date - as_of` en días calendario UTC para agrupar contratos en tres cohortes mutuamente excluyentes (`expired`, `in_renewal_window`, `expiring_soon`) y exporta informes CSV RFC 4180 con resúmenes SHA-256. Realiza únicamente aritmética de fechas y registro: cero análisis de documentos, cero notificaciones salientes y cero acceso a red.

> **Aviso de estado**: Actualmente en estado `alpha` y verificado solo con datos sintéticos públicos; no contiene datos de clientes ni ofrece garantías de producción o asesoramiento legal.

## Inicio rápido

1. Instala el complemento:

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. Verifica el registro y ejecuta el caso de prueba dorado de inicio rápido:

```sh
dsh --profile <profile> --dump-config | grep dsh-contract-renewal
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-contract-renewal
node samples/quickstart/run.mjs --check
```

3. Pide al agente que procese la cohorte de ejemplo:

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![dsh-contract-renewal quickstart output](docs/assets/quickstart.png)

Para desinstalarlo, ejecuta `dsh plugin --profile <profile> remove dsh-contract-renewal`.

## Capacidades principales

- **Cohortes mutuamente excluyentes**: Cada contrato aparece como máximo una vez por fecha `as_of` entre `expired`, `in_renewal_window` y `expiring_soon` (los demás incrementan `counts.later`).
- **Registro local de solo anexión**: Persiste una línea JSON por contrato en `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` con unicidad insensible a mayúsculas en `contract_no` (`E_CONTRACT_DUPLICATE`).
- **Aritmética calendario UTC**: Elimina la deriva por zona horaria local o horario de verano convirtiendo fechas estrictas `YYYY-MM-DD` a números de día UTC.
- **Exportaciones CSV verificables y errores cerrados ante fallos**: Exporta CSV con comillas RFC 4180, `sha256`, recuento de filas y tamaño en bytes, devolviendo códigos `E_CONTRACT_XXX` accionables ante fechas o rutas inválidas.

## Cómo funciona

![dsh-contract-renewal workflow diagram](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` valida 7 campos y anexa el registro a `contracts.jsonl`. Al consultar, `days_left = end_date - as_of` se evalúa en UTC mediante cuatro pasos excluyentes (`<0` → `expired`, `0..renewal_window_days` → `in_renewal_window`, `<=within_days` → `expiring_soon`, en otro caso `counts.later`), alimentando tanto `contract_upcoming` como `contract_report`.

## Comandos, herramientas e interfaz

| Herramienta | Riesgo | Propósito |
|---|---|---|
| `contract_ingest` | R1 escritura local | Valida 7 campos y anexa un contrato a `contracts.jsonl` |
| `contract_upcoming` | R0 solo lectura | Agrupa contratos por `as_of` (predeterminado hoy UTC) y `within_days` (predeterminado 90) |
| `contract_report` | R1 escritura local | Exporta CSV RFC 4180 en `exports/` con ruta y `sha256` |

## Configuración

No se requieren claves de configuración de Cordis; los parámetros se pasan en cada llamada de herramienta. Consulta [docs/configuration.md](docs/configuration.md) para parámetros, reglas de cohortes y `DSH_CONTRACT_HOME`.

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## Límites de seguridad, permisos y limitaciones conocidas

- **Almacenamiento local acotado**: Nunca lee ni modifica documentos fuente de contratos, nunca envía correos ni llama a APIs externas de CLM/OA, y escribe estrictamente en `$DSH_HOME/storages/dsh-contract-renewal/`.
- **Límites de alcance**: Seguimiento de registro y fechas únicamente; no analiza texto de contratos PDF/Word ni extrae cláusulas (usa `dsh-legal-clause` o `dsh-legal-intake`) y no sustituye asesoramiento legal.

## Compatibilidad

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (adaptado a PTC `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1` (cero dependencias de ejecución)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Extensiones y uso avanzado

Define `DSH_CONTRACT_HOME` para sobrescribir la raíz de escritura local en pruebas, y ejecuta `pnpm run quickstart` para validar contra el archivo dorado incluido de 5 contratos (`samples/quickstart/expected/result.json`).

## Preguntas frecuentes

- **¿Puede un contrato aparecer tanto en `in_renewal_window` como en `expiring_soon`?**
  No. Las cohortes son estrictamente mutuamente excluyentes y `in_renewal_window` tiene prioridad sobre `expiring_soon`.
- **¿Por qué la zona horaria no afecta el cálculo de días?**
  Todas las fechas ISO se convierten a números de día UTC antes de restar, evitando discrepancias por zona horaria local o cambio de hora.
- **¿Cómo debe registrarse un contrato renovado?**
  Como el registro es de solo anexión con números únicos insensibles a mayúsculas, registra las renovaciones bajo un nuevo `contract_no` para conservar el historial.

## Ecosistema e interoperabilidad

Se combina con `dsh-contract-suite`, `dsh-legal-intake` y `dsh-legal-clause` para recepción de contratos, revisión de cláusulas y control de renovaciones. Consulta el catálogo completo de 99 complementos en [docs/family.md](docs/family.md).

## Desarrollo y licencia

- Verificación local: `pnpm run check` (ejecuta `lint`, `typecheck`, `test` y `gate`)
- Licencia: Apache-2.0 (consulta [LICENSE](LICENSE))

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-contract-renewal)
<!-- /automd:footer -->
