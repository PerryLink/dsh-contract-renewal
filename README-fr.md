# dsh-contract-renewal

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Suivi local des échéances et fenêtres de renouvellement de contrats pour DeepSeek Harness : enregistre des contrats à 7 champs en ajout seul, classe des cohortes mutuellement exclusives par date UTC et exporte des CSV vérifiés par SHA-256.**

![Carte outil dsh-contract-renewal](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` (adapté au mode PTC `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zéro dépendance runtime

## Présentation

`dsh-contract-renewal` suit localement les métadonnées structurées de contrats à l'aide de trois outils. Il valide 7 champs par contrat, calcule `days_left = end_date - as_of` en jours calendaires UTC pour répartir les contrats en trois cohortes mutuellement exclusives (`expired`, `in_renewal_window`, `expiring_soon`), et exporte des CSV RFC 4180 avec empreinte SHA-256. Aucun parsing de document, aucune notification sortante et aucun accès réseau.

> **Avis de statut** : Actuellement `alpha` et vérifié uniquement sur jeux synthétiques publics ; ne contient aucune donnée client et ne constitue pas un avis juridique.

## Démarrage rapide

1. Installez le plugin :

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. Exécutez l'échantillon de référence :

```sh
node samples/quickstart/run.mjs --check
```

3. Invitez l'agent sur la cohorte d'exemple :

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![Sortie démarrage rapide dsh-contract-renewal](docs/assets/quickstart.png)

Pour désinstaller : `dsh plugin --profile <profile> remove dsh-contract-renewal`.

## Fonctionnalités clés

- **Cohortes mutuellement exclusives** : Chaque contrat apparaît au plus une fois par date `as_of` entre `expired`, `in_renewal_window` et `expiring_soon` (les autres incrémentent `counts.later`).
- **Registre local en ajout seul** : Enregistre une ligne JSON par contrat dans `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` avec unicité insensible à la casse sur `contract_no` (`E_CONTRACT_DUPLICATE`).
- **Arithmétique calendaire UTC** : Convertit les dates `YYYY-MM-DD` en numéros de jour UTC pour éliminer les dérives de fuseau horaire ou d'heure d'été.
- **Exports CSV vérifiables et erreurs fail-closed** : Produit des CSV RFC 4180 avec `sha256`, nombre de lignes et taille, et retourne des codes `E_CONTRACT_XXX` exploitables.

## Fonctionnement

![Diagramme de flux dsh-contract-renewal](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` valide 7 champs et ajoute à `contracts.jsonl`. À la lecture, `days_left = end_date - as_of` est évalué en UTC en quatre étapes exclusives (`<0` → `expired`, `0..renewal_window_days` → `in_renewal_window`, `<=within_days` → `expiring_soon`, sinon `counts.later`) pour `contract_upcoming` et `contract_report`.

## Commandes, outils et interface

| Outil | Risque | Rôle |
|---|---|---|
| `contract_ingest` | R1 écriture locale | Valide 7 champs et ajoute un contrat à `contracts.jsonl` |
| `contract_upcoming` | R0 lecture seule | Classe les contrats par `as_of` (défaut aujourd'hui UTC) et `within_days` (défaut 90) |
| `contract_report` | R1 écriture locale | Exporte un CSV RFC 4180 dans `exports/` avec chemin et `sha256` |

## Configuration

Aucune clé Cordis n'est requise ; les paramètres sont passés à chaque appel. Voir [docs/configuration.md](docs/configuration.md) pour les paramètres et `DSH_CONTRACT_HOME`.

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## Limites de sécurité, permissions et limitations connues

- **Stockage local cloisonné** : Ne lit ni ne modifie jamais les contrats sources, n'envoie aucun e-mail et écrit uniquement dans `$DSH_HOME/storages/dsh-contract-renewal/`.
- **Périmètre** : Suivi de registre uniquement ; ne lit pas les PDF/Word (utilisez `dsh-legal-clause` ou `dsh-legal-intake`) et ne remplace pas un conseil juridique.

## Compatibilité

- **DeepSeek Harness** : `>=0.4.0-rc.1 <0.5.0-0` (adapté au mode PTC `0.4.1-alpha.1`)
- **Node.js** : `^24.22.3 || >=26.13.1` (zéro dépendance runtime)
- **Peer Dependencies** : `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Extensions et usage avancé

Définissez `DSH_CONTRACT_HOME` pour rediriger le dossier d'écriture en test, et lancez `pnpm run quickstart` pour vérifier l'échantillon de 5 contrats (`samples/quickstart/expected/result.json`).

## FAQ

- **Un contrat peut-il figurer dans `in_renewal_window` et `expiring_soon` ?**
  Non. Les cohortes sont strictement exclusives et `in_renewal_window` prévaut sur `expiring_soon`.
- **Pourquoi le fuseau horaire n'affecte-t-il pas le calcul ?**
  Toutes les dates ISO sont converties en numéros de jour UTC avant soustraction.
- **Comment enregistrer un contrat renouvelé ?**
  Utilisez un nouveau `contract_no` afin de préserver l'historique en ajout seul.

## Écosystème et interopérabilité

S'associe à `dsh-contract-suite`, `dsh-legal-intake` et `dsh-legal-clause`. Catalogue complet de 99 plugins dans [docs/family.md](docs/family.md).

## Développement et licence

- Vérification locale : `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes` et `gate`)
- Licence : Apache-2.0 (voir [LICENSE](LICENSE))
