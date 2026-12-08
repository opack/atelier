# Revue : TEC-80 Retirer les tests de chantier restants

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : 350930b
- Base : 8640495 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point. Périmètre de la tranche 1 complet, rien hors périmètre ; aucun test d’absence ajouté (AC-3) ; chaque étiquette gardée couvre encore un AC cité.

Correspondance pour le bilan (AC-1, AC-2), moitié positive gardée par :
- « sans AC couvert » (criteria, A) : `plan.test.mjs` [FIX-20 AC-11] ;
- lecture de `docs/work-items` sans clé (identifiers-work-items, A) : « sans clé workItemsDir, atelier lit docs/work-items » ;
- `reviewText` null sans `review.md` (review-names, A) : `review-points-reading.test.mjs` ;
- lecture des critères AC-n (criteria, A) : « les critères AC-n se lisent en tête d’élément de liste… » ;
- valeurs de `DEFAULT_CONFIG` (architecture-names, A), `workItem`/`workItemSource` (identifiers, A), `review.md` lu (review-names, A) : les tests réduits eux-mêmes ;
- refus d’un template inconnu (review-names, A) : le test réécrit « un template inconnu échoue ».

Idée du relecteur : nommer le template absent autrement qu’`inconnu` pour la lisibilité du message.
