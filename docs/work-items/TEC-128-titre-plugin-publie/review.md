# Revue : TEC-128 Version éprouvée du titre de session avec le plugin publié

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : chantier : 2026-12-22
- Commit revu : bc517c17bcc188bd8a50d0b04a88f12159f80be1
- Base : origin/main (merge-base eec07d3856e5c695cfaefe7167212d4f58621c0b)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Titre « posé dès le premier prompt d'une session neuve » sans la condition du chantier actif | `site/reference/limites.md:124` | corrigé (1951e0c) |

- Informations :
  - AC-1 et AC-2 tenus par relecture ; les deux suites d'origine (FEAT-122/F1, FIX-121/F1) sont couvertes.
  - La puce « Sessions cloud » cite 2.1.355 pour `/rename` et garde 2.1.348 pour le renommage dans l'app, non éprouvé de nouveau : deux observations distinctes, pas un empilement.
  - L'essai 2.1.351 retiré, la page ne cite plus le renommage en `auto` fait dans l'app ; le geste reste étayé par la puce cloud (le renommage dans l'app met à jour le titre local).
  - La puce cloud parle des apps « Desktop, web, mobile » sans dire lesquelles ont été observées.
- Bilan de la revue : aucun bloquant ; RD1 (correction directe) corrigé.
