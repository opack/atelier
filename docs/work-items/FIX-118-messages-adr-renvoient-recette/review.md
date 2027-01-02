# Revue : FIX-118 Faire renvoyer les messages ADR de la CLI à la recette de création

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique ou une revue d'ensemble d'EPIC (`## Revue 1 : …`). Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->
## Revue 1 : 2026-12-13
- Commit revu : 3c9f325
- Base : origin/main (a5896de)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le message de close-check dit que le commit `renumber` tient lieu du commit de réservation, au lieu du commit `ADR NNNN draft` | `plugins/atelier/lib/cli/close.mjs:107` | corrigé (a248d26) |
| RD2. Commit hors convention `0be5236 Update spec.md` | commit 0be5236 | exception acceptée (Opack : commit déjà poussé, correction de `signed_by` faite par l'utilisateur dans l'interface GitHub ; réécrire l'historique changerait `tests_commit`) |

- Informations :
  - La recette commune donne `commit-docs <ID>` quand la suite du message de close-check donne l'identifiant réel : la constante est partagée avec la garde, qui ne le connaît pas.
  - La recette écrit `atelier adr new <slug> <titre>` sans guillemets autour du titre, la skill `'<titre>'` : défaut bruyant (erreur d'usage), antérieur au chantier.
  - Le test AC-4 ne voit que les template literals interpolant `FIXED_NAMES.adr` ou `NAME` : limite acceptable, aucun autre cas dans `lib/`.
  - `assertAdrRecipe` est importé par une seconde ligne d'import dans deux fichiers de tests figés : forme.
  - `/atelier:sign` a écrit `signed_by: Claude` (dcb7e85), corrigé à la main en 0be5236 : le nom de l'auteur git vaut « Claude » en session cloud, en tension avec l'ADR 0013 ; hors diff.
  - Les entrées OD1 à OD3 de `decisions.md` sont sans marqueur `(Claude)` : elles ont été validées par l'utilisateur avec le commit de l'implémentation.
  - La renumérotation supprime l'ancien ADR proposé alors que l'ADR 0047 dit qu'un ADR réservé ne se supprime pas : cas déjà décrit ainsi dans `/atelier:close`, le numéro appartenant à un autre ADR ; rien à faire ici.
- Bilan de la revue : AC-1 à AC-5 couverts et verts ; un point corrigé, une exception acceptée.
