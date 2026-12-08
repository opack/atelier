# Revue : TEC-76 Contrats entre textes et CLI

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-08
- Commit revu : aae1c95
- Base : e8c752f (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Blocs de code repérés par simple bascule, pas par la règle CommonMark de `scanVisibleLines` : un bloc imbriqué désynchronise la lecture et des commandes ne sont plus vérifiées, sans signal | `plugins/atelier/test/docs-contracts.test.mjs:41` | corrigé (09f7d1f) |
| RD2. Extracteur sans cas construit : seul un compte non nul le garde, une perte partielle de lecture (blocs, CRLF) passerait inaperçue | `plugins/atelier/test/docs-contracts.test.mjs:78` | corrigé (09f7d1f) |

- Bilan de la revue : aucun bloquant ; contrats 1 et 4 conformes, corpus entier relu sans citation manquée, sabotages de l'AC-6 refaits en mémoire. RD1 et RD2 : correction décidée par l'utilisateur.

## Revue 2 : tranche 1 : 2026-12-08
- Commit revu : 09f7d1f
- Base : e8c752f (merge-base avec `main`)
- Corrections depuis la revue 1 : 09f7d1f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. Blocs de code indentés de plus de 3 espaces (sous-point de liste) plus reconnus depuis la correction de RD1 : leurs commandes ne sont plus vérifiées | `plugins/atelier/test/docs-contracts.test.mjs:42` | corrigé (b05e817) |

- Bilan de la revue : RD1 et RD2 réglés (403 citations identiques avant et après sur tout le corpus ; cas construit discriminant). RD3 : correction décidée par l'utilisateur.

Idée du reviewer, non traitée : un code en ligne à doubles backticks inverse la parité du découpage pour le reste de la ligne (`docs-contracts.test.mjs:49`) ; une seule ligne concernée (`site/reference/configuration.md:165`), sans effet.

## Revue 3 : tranche 1 : 2026-12-08
- Commit revu : b05e817
- Base : e8c752f (merge-base avec `main`)
- Corrections depuis la revue 2 : b05e817

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD3 réglé (403 citations identiques sur tout le corpus, blocs équilibrés, cas construit discriminant dans les deux sens). Aucun point nouveau.
