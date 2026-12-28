# Revue : FEAT-150 Savoir s'arrêter : relectures bornées et objectifs en ratio

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Le motif est court : quand le choix a son entrée dans `decisions.md`, le raisonnement y reste et la cellule y renvoie en une ligne. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : chantier : 2026-12-28
- Commit revu : 001da1166b4b9557ef1876933dab9b60635b8da0
- Base : origin/main (7a7ef381041d8c1b22d19b1b79d1f8a6c4679e62)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Deux textes décrivent encore des revues sans limite | `plugins/atelier/agents/reviewer.md:3`, `site/guide/demarrage-rapide.md:86` | corrigé (8d2dbec) |
| RD2. L'IA dite libre de trancher un cas improbable de spec ou d'ADR, réservé à l'utilisateur | `plugins/atelier/agents/spec-critic.md:50`, `site/cycle/revue.md:128` | corrigé (8d2dbec) |
| RD3. « Son choix » ne dit plus qui décide d'un passage de plus dans `build` | `plugins/atelier/skills/build/SKILL.md:136` | corrigé (8d2dbec) |
| RD4. Commentaire de la clé inexact en `minimal` | `plugins/atelier/lib/common.mjs:40` | corrigé (8d2dbec) |

- Informations :
  - `site/cycle/revue.md:165` et `site/cycle/implementation.md:105` ne rappellent pas la limite ; la section « Relance » la donne.
  - `common.mjs` est à 399 lignes : le prochain ajout imposera une scission.
- Bilan de la revue : AC-1 à AC-7 atteints, aucun bloquant ; quatre corrections de texte.

## Revue 2 : chantier : 2026-12-28
- Commit revu : 9eeab1d1b87ca9c40b1b00623c5337227cf273b6
- Base : origin/main (7a7ef381041d8c1b22d19b1b79d1f8a6c4679e62)
- Corrections depuis la revue 1 : 8d2dbec

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `site/fondations/supervision.md:106` dit encore « ou à l'IA en `minimal` » sans « hors spec et ADR » ; la page liée donne la règle exacte.
  - `site/reference/glossaire.md:22` définit encore la revue sans la limite de passages ; la section « Relance » la donne.
- Bilan de la revue : RD1 à RD4 réglés, aucune régression, aucun point nouveau.
- Validée par : utilisateur (chantier à tranche unique : validé par l’utilisateur)
