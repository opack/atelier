# Bilan : TEC-136 Moins de git dans les utilitaires de test

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul. -->

## 1. Résumé
Lot 8 d'EPIC-55, à la place de REF-120, abandonné. Les utilitaires de test `writeWorkItem` et `pointTo` lisent la branche courante et le dossier git dans `.git`, au lieu de lancer `git rev-parse`. La suite lance 4 744 `git` de moins (9 %). Rien ne change pour l'utilisateur du plugin.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Conforme sous Linux ; CI (Linux et Windows) à confirmer sur la PR | `npm test`, aucun `*.test.mjs` modifié |
| AC-2 | Conforme | Revue : ancien et nouveau code comparés dans des dépôts jetables (worktree, HEAD détachée, branche sans commit, référence compactée, sous-dossier, hors dépôt), même résultat ou même erreur, mêmes appels à `git` |
| AC-3 | Conforme : 4 744 `git` de moins, pour un seuil de 4 000 | `npm run measure:tests`, avant et après |

Mesure de l'AC-3 (2026-12-23, Linux, 4 cœurs, 2 841 tests, fichiers répartis en 4 lots parallèles avant comme après) :

| | Avant (`c8c47bc`) | Après (code de `e4a9534`) |
|---|---|---|
| `git` des tests | 50 641 | 45 897 |
| `git` de la CLI (binaire) | 2 238 | 2 238 |
| Total | 52 879 | 48 135 |

Seul le total se compare au journal d'EPIC-55, pas la répartition : `measure:tests` ne semble compter à part que les `git` lancés par le binaire `bin/atelier`.

Aucun gain de durée constaté sous Linux (78 s avant, environ 93 s après, un seul lancement chacun : écart de l'ordre du bruit). Rien n'a été mesuré sous Windows. La médiane se mesure à la clôture d'EPIC-55.

## 3. Choix techniques
- Un seul repli : toute lecture de `.git` qui ne donne pas une branche existant en fichier rend `undefined`, et l'appelant lance `git` comme avant.
- `helpers.mjs` seulement, sans nouveau fichier ni nouveau test : la suite exerce ces fonctions des milliers de fois.

## 4. Éléments de code principaux
- `plugins/atelier/test/helpers.mjs` : `looseBranchOf` (nouvelle, interne), appelée par `writeWorkItem` et `pointTo`.

## 5. Pistes écartées
- Cache des lectures git de la CLI et transmission des valeurs déjà lues : gain trop faible pour du code sensible (`REF-120/decisions.md`).
- Tester d'abord que `.git` est un dossier : la lecture de `.git/HEAD` échoue déjà quand il n'en est pas un.

## 6. Dette assumée
- Une étiquette du même nom que la branche courante donne `<branche>`, là où `git` rendrait `heads/<branche>` (SD4) : aucun test n'est concerné.

## 7. Suites
Aucune.

## 8. Verdict de revue
| Point | Traitement |
|---|---|
| Aucun | |

Revue 1 (chantier à tranche unique, commit `edfd0ca`) : aucun point, validée par l'utilisateur le 2026-12-23.

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
