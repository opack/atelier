# Revue : TEC-64 Essai d'atelier sur un dépôt client

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : e58f0bf
- Base : 8eda450

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commit 64b187d hors convention (identifiant EPIC-14) | commit 64b187d | exception acceptée (Didier, 2026-12-09) : commit de document de l'EPIC parent (decisions.md d'EPIC-14, rattachement hors plan), sujet exact ; réécrire une branche poussée qui contient une fusion coûterait plus que l'écart |
| RD2. Une « Conséquence » de l'ADR 0020 est devenue fausse | docs/adr/0020-registre-des-compagnons.md:27 | corrigé (7a63e72) : entrée datée dans decisions.md, limite levée par la tranche 1 sauf l'écriture par une commande ; reprise au bilan |
| RD3. Le registre est contrôlé deux fois, le second contrôle ne refuse plus rien | plugins/atelier/lib/cli/write-guard.mjs:161 | corrigé (62a87cf) |
| RD4. Le motif de `stateFileRefusal` n'est plus jamais affiché | plugins/atelier/lib/write-guard.mjs:101 | corrigé (417f18c) |

- Bilan de la revue : aucun bloquant ; 4 points à discuter, traités selon l'arbitrage de Didier.

Idées du reviewer (non retenues comme points) : lien d'ancre au lieu de « voir ci-dessous » dans site/reference/configuration.md:32 ; titre de la section « Limites » de site/projet/compagnon.md:112 ; dire d'où viennent OD1 à OD4 dans decisions.md.

## Revue 2 : tranche 1 : 2026-12-09
- Commit revu : 7a63e72
- Base : 8eda450
- Corrections depuis la revue 1 : 62a87cf, 417f18c, 7a63e72

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. L'entrée RD2 de decisions.md dit « seule limite restante » et oublie la limite d'OD3 | docs/work-items/TEC-64-essai-depot-client/decisions.md:36 | corrigé (a46c31a) |

- Bilan de la revue : RD2 à RD4 réglés ; aucun bloquant ; un point à discuter.

Idée du reviewer (non retenue comme point) : site/projet/compagnon.md:112 ne cite pas la limite d'OD3 (erreur de résolution du chemin dans un dépôt muet).

## Revue 3 : tranche 1 : 2026-12-09
- Commit revu : a46c31a
- Base : 8eda450
- Corrections depuis la revue 2 : a46c31a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD5 réglé ; aucun point nouveau.
