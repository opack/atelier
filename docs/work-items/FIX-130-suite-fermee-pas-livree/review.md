# Revue : FIX-130 La fermeture d'une suite ne compte pas comme un livrable

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : chantier : 2026-12-23
- Commit revu : 4a4ec5ebc1972645e1de2ec0ec22bf91614b9b1c
- Base : a421f42 (base de fusion avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - AC-8 satisfait : `site/cycle/revue.md`, `site/reference/commandes.md` et la skill `review` décrivent les deux exceptions, « hors compagnon » compris.
  - `plugins/atelier/test/slices.test.mjs:5` : `atelierRun` et `writeReview` ne servent plus depuis le déplacement du bloc FIX-48 ; à retirer au prochain passage dans ce fichier, figé ici.
  - `parentPlanPaths` (`lib/cli/slices.mjs`) et `parentPlanPath` (`lib/cli/commit-docs.mjs`) ont presque le même nom et n'ont pas la même règle ; écart voulu, consigné dans `decisions.md`.
- Bilan de la revue : aucun point ; suite de tests complète verte (2781 réussis, 3 ignorés), lecture de git et reconnaissance des fermetures éprouvées par le reviewer dans un dépôt jetable.
