# Bilan : TEC-106 Découper la CI Windows en quatre

## 1. Résumé
Sous Windows, la CI répartit les fichiers de test en quatre jobs parallèles par version de Node (`--test-shard=<n>/4`, passé à `npm test` par `NODE_OPTIONS`) ; Linux garde un job par version. Les contrôles d'une PR passent de 10 min 41 à 3 min 27 (PR #77, run 48374185202), pour toutes les PR suivantes. État final : CI verte, revue sans point ouvert.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | vérifié hors test (CI de la PR #77, run 48374185202) : 4 jobs `suite` par Node sous Windows, 1 par Node sous Linux ; 304 + 366 + 357 + 305 = 1 332 tests sur Node 22 comme sur Node 24, égal à la suite Windows entière (1 332 sur la PR #76) ; 1 336 sous Linux |
| AC-2 | livré | vérifié hors test (même run) : job le plus long 200 s (Windows, Node 22, morceau 2), sous le plafond de 5 min ; morceaux de 110 s à 200 s |
| AC-3 | livré | vérifié par lecture de `.github/workflows/tests.yml` : le job `tests` (`needs: suite`, `if: always()`) exige `needs.suite.result == success`, donc un morceau en échec le fait échouer |

Écart : quatre morceaux au lieu de trois (amendement du 2026-12-09) ; à trois, le job le plus lent faisait 5 min 35, au-delà d'AC-2.

## 3. Choix techniques
- `--test-shard` passé par `NODE_OPTIONS` : `npm test -- --test-shard=…` placerait l'option après la liste des fichiers, où `node --test` l'ignore.
- Linux reçoit `--test-shard=1/1` (sans effet) pour garder une seule expression dans le pas `npm test`.
- `NODE_OPTIONS` est hérité par les `node` lancés par les tests : `--test-shard` y est sans effet hors `--test`, et aucun test ne lance `node --test`.

## 4. Éléments de code principaux
- `.github/workflows/tests.yml` : matrice `shard` (1 à 4, morceaux 2 à 4 exclus sous Linux) et `NODE_OPTIONS` du pas `npm test` ; un commentaire lie le total (4) à la liste `shard`.
- `CLAUDE.md`, section Commandes : ligne CI.

## 5. Pistes écartées
- Trois morceaux : job le plus lent à 5 min 35 (morceaux déséquilibrés, de 2 min 30 à 5 min 15).
- Dix morceaux : plafond de 20 jobs simultanés du compte, une seule PR à la fois.

## 6. Dette assumée
- Les morceaux sont faits par nombre de fichiers, pas par durée : de 110 s à 200 s ; rien à rééquilibrer tant que le plus long reste loin des 5 min.
- Le slug et la branche (`ci-windows-en-trois`) disent « trois » alors que le chantier livre quatre morceaux : figés.

## 7. Suites
- F1 : cadrer le REF « moins de `git` par commande de la CLI » (environ 12 700 `git` lancés par la CLI sur une suite de 22 000), après TEC-96 : c'est le levier de fond sur la durée de la suite, sur toutes les plateformes.
- F2 : mesurer sous Windows le dossier temporaire sur `D:` (`RUNNER_TEMP`) et la concurrence de `node --test`, écartés du périmètre.

## 8. Verdict de revue
Revue 1 (84bc724) : aucun bloquant, RD1. Revue 2 (e8a5178) : aucun point.

| Point | Traitement |
|---|---|
| RD1 | corrigé (e8a5178) : commentaire qui lie le total des morceaux Windows à la liste `shard` |

- Verdict :
- Validé par :
- Date :
