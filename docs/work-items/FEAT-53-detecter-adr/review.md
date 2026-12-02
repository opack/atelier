# Revue : FEAT-53 Détecter les ADR au fil du chantier

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-02
- Commit revu : e7ab2e2
- Base : 53aef06 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Tests de TEC-39 et REF-34 modifiés par le commit de tests | plugins/atelier/test/architecture-names.test.mjs, plugins/atelier/test/vocabulary.test.mjs | exception acceptée (Didier, 2026-12-02 : migration voulue par la spec, ce qui est retiré est couvert par les tests AC-13) |
| RD2. Commits 1dd8053 et cfe856d signalés par check-commits (ID du parent EPIC-50) | historique de la branche | exception acceptée (Didier, 2026-12-02 : amendements du §4 d'EPIC-50 faits au cadrage de FEAT-53, historique poussé non réécrit) |

- Bilan de la revue : aucun bloquant, deux exceptions acceptées.

Idées du reviewer : surveiller les mots génériques de VOCABULARY.adr (Date, ADR, projet) dans les tranches 2 et 3 (COMMON_WORDS en parade) ; la ligne des noms fixes de CLAUDE.md citera l'ADR 0015 une fois accepté.
