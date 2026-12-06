# Bilan : FEAT-43 Le gel accepte un test seulement déplacé

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
Lot 4 d'EPIC-17 (son AC-5). À partir de la tranche 2, `atelier freeze-tests` accepte sans réouverture les lignes de tests d'une tranche précédente seulement déplacées (même fichier, autre fichier, fichier d'origine supprimé), et cite les lignes perdues quand il refuse. Le reviewer, les skills write-tests et build, le site et le README décrivent la règle et sa limite. Version 0.13.0 (FIX-42, fusionné d'abord, a pris 0.12.0).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : déplacement dans le même fichier, réindenté | livré | `test/tdd-freeze.test.mjs` « un test déplacé plus bas dans le même fichier… [FEAT-43 AC-1] » |
| AC-2 : vers un autre fichier, nouveau ou existant, ou renommé | livré | `test/tdd-freeze.test.mjs` « …autre fichier de tests… ou un fichier renommé… [FEAT-43 AC-2] » |
| AC-3 : fichier d'origine supprimé, lignes réparties | livré | `test/tdd-freeze.test.mjs` « un fichier de tests supprimé… [FEAT-43 AC-3] » |
| AC-4 : refus ciblé, lignes citées (3 au plus) | livré | `test/tdd-freeze.test.mjs` « une ligne de test modifiée, supprimée ou recopiée hors des tests… », « un refus cite au plus trois lignes… », test pur de l'appariement dans le propre fichier [FEAT-43 AC-4] |
| AC-5 : décompte à l'occurrence, lignes vides ignorées | livré | `test/tdd-freeze.test.mjs`, describe « unmatched removed lines of a diff » [FEAT-43 AC-5] |
| AC-6 : consigne du reviewer | livré | `test/docs.test.mjs`, describe « documentation of moved tests » [FEAT-43 AC-6] |
| AC-7 : write-tests, build, site | livré | `test/docs.test.mjs`, describe « documentation of moved tests » [FEAT-43 AC-7] |

Écarts : la fusion de main après FIX-42 a aligné ses règles de scission sur le gel (write-tests, build, implementer, reviewer, site), et réglé le RD19 de FIX-42. Deux tests figés contredits par la spec retirés en tranche 1 (renommage FEAT-7 AC-7, `removedTestLines`), comme la spec le prévoyait. `site/reference/limites.md` et `site/cycle/implementation.md` mis à jour en plus des pages citées par AC-7.

## 3. Choix techniques
- Une ligne retirée est retrouvée par multiensemble des lignes ajoutées de tout le diff, comparées sans espaces ; lignes vides ignorées.
- Appariement en deux passes : d'abord dans le propre fichier, puis dans tout le diff, pour ne pas citer à tort un fichier de seuls déplacements.
- Les fichiers supprimés passent par la règle des lignes ; les binaires restent refusés. Aucun appel git nouveau.
- Nettoyer un import devenu inutile après un déplacement passe par une réouverture : la consigne dit de laisser les lignes d'origine telles quelles.

## 4. Éléments de code principaux
- `plugins/atelier/lib/tdd.mjs` : `unmatchedRemovedLines(diff)` (lignes non retrouvées par fichier) et `freezeTestsRefusal` (message, trois lignes au plus).
- `plugins/atelier/lib/cli/tdd.mjs` : `testFilesWithRemovedLines`, appelée par `commandFreezeTests`.
- `plugins/atelier/agents/reviewer.md` : vérifier que chaque ligne retirée d'un ancien test se retrouve dans le même test, déplacé en entier.

## 5. Pistes écartées
- Détection des renommages par git (`--find-renames`) : la comparaison par lignes la rend inutile.
- Appariement par blocs (OD1) : heuristique de 20 à 30 lignes dans la zone critique pour un message parfois imprécis ; limite documentée.
- Traiter les imports à part dans le code (RD1) : remplacé par une consigne.
- Garder `removedTestLines` pour son test figé : code mort.

## 6. Dette assumée
- Limite assumée (OD1) : quand un fichier perd une ligne commune pendant qu'un autre déplace la sienne vers un troisième, le refus peut citer le second ; la décision de gel reste juste.
- Exceptions acceptées : RD4 (deux tests étiquetés AC-5 qui couvrent aussi la lecture des en-têtes et AC-3), RD5 (un fichier de test binaire ajouté fait refuser le gel, antérieur au chantier, sans cas réel).

## 7. Suites
- F1 : (RD2) factoriser la lecture des en-têtes de diff, dupliquée entre `unmatchedRemovedLines` et `testFilesChangedByWorkItem` (petit REF).
- F2 : (RD13) consigner dans le journal d'EPIC-17 que les lots 3 et 4 ont tourné en parallèle (transmis au fil de pilotage d'EPIC-17).
  - faite le 2026-11-30 : par EPIC-17

## 8. Verdict de revue
Revues : tranche 1 (1 revue), tranche 2 (3 revues), chantier (3 revues, la troisième après la fusion de main). Aucun bloquant.
| Point | Traitement |
|---|---|
| OD1 | limite documentée dans le commentaire de `unmatchedRemovedLines` (decisions.md) |
| OD2 | corrigé (cad1859) |
| OD3 | corrigé (cad1859) |
| OD4 | test pur ajouté en tranche 2 (9bbb7f3, rendu discriminant par RD7) ; test binaire écarté |
| RD1 | corrigé (9bbb7f3), reporté de la tranche 1 |
| RD2 | reporté (Dette et suites, F1) |
| RD3 | corrigé (9bbb7f3), reporté de la tranche 1 |
| RD4 | exception acceptée (Didier, 2026-11-29) |
| RD5 | exception acceptée (Didier, 2026-11-29) |
| RD6 à RD10 | corrigé (8189c7f) |
| RD11, RD12 | corrigé (0ef7c0b) |
| RD13 | reporté (fil de pilotage d'EPIC-17, F2) |
| RD14 | corrigé (81b163a) |
| RD15 | corrigé (40d35d8) |
| RD16 à RD18 | corrigé (aef8e60) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-11-29
