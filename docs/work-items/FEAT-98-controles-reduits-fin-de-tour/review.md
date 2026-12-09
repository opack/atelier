# Revue : FEAT-98 Contrôles réduits en fin de tour

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : c030870
- Base : 899271c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commit f4cf7e9 hors convention (`[EPIC-97] amend spec` sur la branche de FEAT-98) | commit f4cf7e9 | exception acceptée (Didier, 2026-12-09) : amendement de l'EPIC parent validé par Didier, fait sur cette branche ; le commit ne se réécrit pas |

- Bilan de la revue : aucun bloquant ; AC-2, AC-3 (hors arrêt au premier échec, renvoyé en tranche 2), AC-5, AC-6, AC-7, AC-9, AC-10 (décision) tenus ; AC-15 : ADR 0027 conforme à la règle codée, ligne de portée présente. Comportement du hook inchangé tant que la tranche 2 n'est pas branchée.
