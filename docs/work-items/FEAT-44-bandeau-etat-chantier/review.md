# Revue : FEAT-44 Bandeau d'état du chantier

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-30
- Commit revu : 42b4e70
- Base : 9908034 (merge-base avec main après fusion de main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. « tests d'abord » affiché avant le plan, contre la prochaine étape et `atelier list` | plugins/atelier/lib/band.mjs:23 | corrigé (0edcf60) : spec amendée (be76a34), test ajouté (f306aae) |
| RD2. Apostrophe droite dans « tests d'abord », libellés de phase en double avec `lib/list.mjs` | plugins/atelier/lib/band.mjs:18-26 | corrigé (0edcf60) : apostrophe, spec amendée (be76a34), test ajouté (f306aae) ; mise en commun des libellés reportée à EPIC-14 (catalogue des messages, avec OD3) |

- Bilan de la revue : aucun bloquant ; RD1 et RD2 retenus par Didier, traités par amendement, réouverture des tests et correction avant la revue 2. Idée retenue : supprimer la ligne inatteignable de `phaseSegment`.

## Revue 2 : tranche 1 : 2026-11-30
- Commit revu : 0edcf60
- Base : 9908034 (merge-base avec main après fusion de main)
- Corrections depuis la revue 1 : be76a34, f306aae, 0edcf60

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 et RD2 réglés ; aucun nouveau point. Idée non retenue : essai par la vraie CLI du cas « à planifier » (`files` lu au même endroit que pour la prochaine étape).
