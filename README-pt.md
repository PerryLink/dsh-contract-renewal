# dsh-contract-renewal

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Rastreador local de vencimento e janela de renovação de contratos para DeepSeek Harness: registra contratos de 7 campos em modo append-only, classifica coortes mutuamente exclusivas (vencidos / janela de renovação / a vencer) por data UTC e exporta CSVs verificados com SHA-256.**

![dsh-contract-renewal tool result card in DeepSeek Harness Web UI](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (adaptado ao modo PTC `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **2,998** (2026-11-02 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-contract-renewal); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

## Visão geral

`dsh-contract-renewal` acompanha metadados estruturados de contratos localmente por meio de três ferramentas. Valida 7 campos por contrato, calcula `days_left = end_date - as_of` em dias corridos UTC para agrupar contratos em três coortes mutuamente exclusivas (`expired`, `in_renewal_window`, `expiring_soon`) e exporta relatórios CSV RFC 4180 com hashes SHA-256. Faz apenas aritmética de datas e livro-razão — zero leitura de documentos, zero notificações externas e zero acesso à rede.

> **Aviso de status**: Atualmente `alpha` e verificado apenas em conjuntos sintéticos públicos; não contém dados de clientes e não faz afirmações de produção ou aconselhamento jurídico.

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. Verifique o registro e execute a amostra padrão de início rápido:

```sh
dsh --profile <profile> --dump-config | grep dsh-contract-renewal
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-contract-renewal
node samples/quickstart/run.mjs --check
```

3. Solicite ao agente com a amostra de contratos:

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![dsh-contract-renewal quickstart output](docs/assets/quickstart.png)

Para desinstalar, execute `dsh plugin --profile <profile> remove dsh-contract-renewal`.

## Recursos principais

- **Coortes mutuamente exclusivas**: Cada contrato aparece no máximo uma vez por data `as_of` entre `expired`, `in_renewal_window` e `expiring_soon` (os demais incrementam `counts.later`).
- **Registro local append-only**: Persiste uma linha JSON por contrato em `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` com unicidade insensível a maiúsculas para `contract_no` (`E_CONTRACT_DUPLICATE`).
- **Aritmética de calendário UTC**: Elimina desvios de fuso horário ou horário de verão convertendo datas estritas `YYYY-MM-DD` em números de dia UTC.
- **Exportações CSV verificáveis e erros fail-closed**: Exporta CSVs com aspas RFC 4180, `sha256`, contagem de linhas e tamanho em bytes, retornando códigos acionáveis `E_CONTRACT_XXX` em datas ou caminhos inválidos.

## Como funciona

![dsh-contract-renewal workflow diagram](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` valida 7 campos e adiciona o contrato a `contracts.jsonl`. Na leitura, `days_left = end_date - as_of` é avaliado em UTC em quatro etapas exclusivas (`<0` → `expired`, `0..renewal_window_days` → `in_renewal_window`, `<=within_days` → `expiring_soon`, caso contrário `counts.later`), alimentando `contract_upcoming` e `contract_report`.

## Comandos, ferramentas e interface

| Ferramenta | Risco | Finalidade |
|---|---|---|
| `contract_ingest` | R1 escrita local | Valida 7 campos e adiciona um contrato a `contracts.jsonl` |
| `contract_upcoming` | R0 somente leitura | Agrupa contratos por `as_of` (padrão hoje UTC) e `within_days` (padrão 90) |
| `contract_report` | R1 escrita local | Exporta CSV RFC 4180 em `exports/` com caminho e `sha256` |

## Configuração

Nenhuma chave de configuração do Cordis é obrigatória; os parâmetros são passados por chamada da ferramenta. Veja [docs/configuration.md](docs/configuration.md) para parâmetros, regras de coorte e `DSH_CONTRACT_HOME`.

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## Limites de segurança, permissões e limitações conhecidas

- **Armazenamento local restrito**: Nunca lê nem altera documentos originais de contrato, nunca envia e-mails ou chama APIs externas de CLM/OA, e grava estritamente em `$DSH_HOME/storages/dsh-contract-renewal/`.
- **Limites de escopo**: Apenas controle de registro e datas; não analisa texto de contratos PDF/Word nem extrai cláusulas (use `dsh-legal-clause` ou `dsh-legal-intake`) e não substitui assessoria jurídica.

## Compatibilidade

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (adaptado ao modo PTC `0.4.1-alpha.1`)
- **Node.js**: `^24.22.3 || >=26.13.1` (zero dependências de runtime)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Extensões e uso avançado

Defina `DSH_CONTRACT_HOME` para substituir o diretório raiz de gravação em testes e execute `pnpm run quickstart` para validar contra a amostra padrão de 5 contratos (`samples/quickstart/expected/result.json`).

## Perguntas frequentes

- **Um contrato pode aparecer tanto em `in_renewal_window` quanto em `expiring_soon`?**
  Não. As coortes são estritamente mutuamente exclusivas, e `in_renewal_window` tem precedência sobre `expiring_soon`.
- **Por que o fuso horário não afeta a contagem de dias?**
  Todas as datas ISO são convertidas para números de dia UTC antes da subtração, evitando divergências de fuso local ou horário de verão.
- **Como devo registrar um contrato renovado?**
  Como o registro é append-only com números únicos insensíveis a maiúsculas, cadastre renovações sob um novo `contract_no` para preservar o histórico.

## Ecossistema e interoperabilidade

Integra-se com `dsh-contract-suite`, `dsh-legal-intake` e `dsh-legal-clause` na triagem de contratos, revisão de cláusulas e controle de renovações. Veja o catálogo completo de 99 plugins em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

- Verificação local: `pnpm run check` (executa `lint`, `typecheck`, `test` e `gate`)
- Licença: Apache-2.0 (veja [LICENSE](LICENSE))

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-contract-renewal)
<!-- /automd:footer -->
