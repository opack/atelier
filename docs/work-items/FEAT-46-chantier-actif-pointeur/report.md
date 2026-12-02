# Bilan : FEAT-46 Chantier actif par pointeur

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
Lot 1 d'EPIC-14. Le chantier actif ne se devine plus d'après le nom de la branche ou les commits `[<ID>]` : il est désigné par un pointeur local `.atelier/pointer.json` (une entrée par branche, jamais versionné), à défaut par le seul chantier non clos dont la spec déclare la branche (`branch:`). `atelier use <ID>` et la skill `/atelier:use` écrivent le pointeur et `branch:` ; garde, commandes, `status`, démarrage, `list` et bandeau d'état suivent la même résolution. Version 0.15.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : pointeur prioritaire sur `branch:` | livré | `test/pointer.test.mjs` « l’entrée du pointeur pour la branche courante désigne le chantier actif… [FEAT-46 AC-1] » |
| AC-2 : le chantier actif suit la branche | livré | `test/pointer.test.mjs` « le chantier actif suit la branche : A, puis B, puis de nouveau A [FEAT-46 AC-2] » |
| AC-3 : repli sur le seul chantier non clos qui déclare la branche | livré | `test/pointer.test.mjs` « sans entrée du pointeur, le seul chantier non clos… », « un EPIC sans branche d’intégration… [FEAT-46 AC-3] » |
| AC-4 : plusieurs candidats, même message partout, `candidates` | livré | `test/pointer.test.mjs` « deux chantiers déclarent la branche : garde, commande et démarrage… », « sans candidat, candidates vaut []… », « un chantier actif donne candidates []… [FEAT-46 AC-4] » |
| AC-5 : plus de déduction par nom de branche ni commits | livré | `test/pointer.test.mjs` « ni le nom de la branche ni les commits [<ID>]… », « les fonctions de déduction… n’existent plus… [FEAT-46 AC-5] » |
| AC-6 : entrée vers un chantier clos, absent ou sans spec ignorée | livré | `test/pointer.test.mjs` « une entrée vers un chantier clos, absent, ou un dossier sans spec est ignorée… [FEAT-46 AC-6] » |
| AC-7 : `atelier use` écrit pointeur et `branch:` | livré | `test/pointer-use.test.mjs` « écrit l’entrée de la branche… », « dit quand branch: change… », « accepte l’identifiant en minuscules… », « rattache une branche dont le nom contient #… [FEAT-46 AC-7] » ; `test/common.test.mjs` « un # collé à une valeur en fait partie… [FEAT-46 AC-7] » |
| AC-8 : refus de `use` et cas qui ne bloquent pas | livré | `test/pointer-use.test.mjs` « refuse un chantier clos, un chantier absent… et une HEAD détachée », « refuse de changer de chantier avec du code… non commité », « …actif par le repli », « ne bloque pas… », « refuse une branche dont le nom ne se relirait pas… [FEAT-46 AC-7, AC-8] » ; `test/pointer.test.mjs` HEAD détachée [FEAT-46 AC-8] |
| AC-9 : avertissements de `use` | livré | `test/pointer-use.test.mjs` « avertit en nommant le chantier quitté… », « avertit en nommant l’ancienne branche… [FEAT-46 AC-9] » |
| AC-10 : `branch:` réservé à la commande | livré | `test/write-guard.test.mjs` « refuse d’éditer branch:, en brouillon comme signée… [FEAT-46 AC-10] » |
| AC-11 : deux worktrees, deux chantiers | livré | `test/pointer.test.mjs` « deux worktrees, chacun avec son pointeur… [FEAT-46 AC-11] » |
| AC-12 : EPIC à branche d'intégration actif sur sa branche | livré | `test/pointer.test.mjs` « un EPIC à branche d’intégration qui déclare sa branche y est actif… [FEAT-46 AC-12] » |
| AC-13 : `atelier list` sur `branch:` | livré | `test/list-versions.test.mjs`, cinq tests [FEAT-46 AC-13] |
| AC-14 : démarrage, chantiers à rattacher | livré | `test/pointer.test.mjs` « le démarrage propose /atelier:use pour un FEAT non clos sans branch:… », « avec un chantier actif, le démarrage ne liste aucun chantier… [FEAT-46 AC-14] » |
| AC-15 : « (par `branch:`) » dans `status` | livré | `test/pointer.test.mjs` « actif par le repli, status l’indique « (par `branch:`) »… [FEAT-46 AC-15] » |
| AC-16 : skills `new`, `use`, `plan`, `close` | livré | vérifié par la revue (tranche 5, RD16 à RD19, RD22, RD29) |
| AC-17 : site et README | livré | vérifié par la revue et `npm run build` |
| AC-18 : chantier pointé juste clos | livré | `test/pointer.test.mjs`, quatre tests [FEAT-46 AC-18] dont « un chantier clos pointé cède la place au seul candidat ouvert du repli [FEAT-46 AC-6, AC-18] » |
| AC-19 : pointeur illisible | livré | `test/pointer.test.mjs` « un pointeur illisible vaut un pointeur vide… », « …entrées invalides… », « le démarrage signale un pointeur illisible… » ; `test/pointer-use.test.mjs` « réécrit un pointeur illisible… [FEAT-46 AC-19] » |
| AC-20 : bandeau d'état sans source, plusieurs candidats | livré | `test/band.test.mjs` « ne mentionne pas la source du chantier actif… », « signale plusieurs chantiers candidats en avertissement… [FEAT-46 AC-20] » |

Écarts : AC-20 ajouté par amendement après la fusion de FEAT-44 (bandeau d'état), fusionné avant FEAT-46 sur décision de l'utilisateur ; son test FEAT-44 AC-5 (« (déduit) ») est retiré. Un pointeur en partie invalide garde ses entrées valides (RD3, non prévu par la spec). `parseFrontMatter` change de règle pour `#` (RD11) : il n'ouvre un commentaire qu'en début de valeur ou après une espace. Version 0.15.0 au lieu de 0.14.0, prise par FEAT-44.

## 3. Choix techniques
- Nouveau domaine `pointer` : `lib/pointer.mjs` (résolution, décision de `use`, messages) pur ; `lib/cli/pointer.mjs` (lecture du pointeur et des en-têtes) et `lib/cli/pointer-use.mjs` (commande `use`).
- Ordre de résolution : pointeur, puis repli `branch:` (EPIC sans branche d'intégration exclu), puis chantier clos désigné par le pointeur, sinon aucun. HEAD détachée : aucun chantier actif.
- Un seul message « aucun chantier actif » (`noActiveWorkItemMessage`) pour garde, commandes, `status`, démarrage et bandeau, avec ses variantes HEAD détachée et candidats.
- `use` écrit la spec avant le pointeur, relit le nom de branche par `parseFrontMatter` et refuse s'il ne se relit pas identique (OB2).
- `branch` rejoint les champs réservés à la commande ; une branche distante est comparée sans son remote (`withoutRemote`, partagé par `use` et `list`).
- Rupture voulue, sans compatibilité : un chantier ouvert sans `branch:` n'est plus actif tant qu'on n'a pas lancé `/atelier:use`.

## 4. Éléments de code principaux
- `plugins/atelier/lib/pointer.mjs` : `resolveActiveWorkItem`, `parsePointer`, `decideUse`, `withBranchHeader`, `branchHeaderProblem`, `noActiveWorkItemMessage`, `unattachedWorkItems`, `isOnBranch`.
- `plugins/atelier/lib/cli/pointer.mjs` : `readPointer`, `readSpecHeaders`, `pointerPath`.
- `plugins/atelier/lib/cli/pointer-use.mjs` : `commandUse`.
- `plugins/atelier/lib/cli/next-step.mjs` : `status --json` (`workItemSource`, `candidates`), hook de démarrage (avertissement du pointeur, chantiers à rattacher).
- `plugins/atelier/lib/list-versions.mjs` : `chooseVersion` sur `branch:`.
- `plugins/atelier/lib/band.mjs` : `bandLines` sans source, segment « plusieurs chantiers candidats ».
- `plugins/atelier/skills/use/SKILL.md` ; skills `new`, `plan`, `close` qui appellent `atelier use`.

## 5. Pistes écartées
- Garder la déduction par commits ou nom de branche en dernier recours : ambiguë dès que deux chantiers partagent une branche, et contraire au but d'EPIC-14 (dépôt quelconque, branches imposées).
- Tout ignorer d'un pointeur dès qu'une entrée est invalide (RD3) : une entrée abîmée ferait perdre le chantier actif de toutes les branches.
- Refuser les noms de branche contenant `#` (RD11) : corrigé dans le lecteur d'en-tête plutôt.
- Écriture atomique du pointeur (OD20) : un `use` relancé répare.
- Mention de la source dans le bandeau (AC-20) : pointeur et `branch:` sont deux déclarations explicites, rien à signaler.
- Une sixième tranche pour le bandeau : AC-20 rattaché à la tranche 5 et testé par réouverture pendant la revue du chantier.

## 6. Dette assumée
- (RD30) Le refus « clos » de la garde ne rappelle pas les candidats de la branche ; à reprendre si un cas réel gêne (petit FIX, amendement du message).
- Limites assumées : OD4 (un EPIC sans `type:` dans l'en-tête devient candidat du repli), OD24 (remote dont le nom contient `/`), écriture non atomique du pointeur, `title: "Issue #12"` coupé si le `#` suit une espace (règle de `parseFrontMatter`).
- Exception acceptée : RD6 (imports en double et pointeur fixé en dur dans un helper de test).
- Pour EPIC-14 : FEAT-44 (déjà fusionné) et FEAT-45 doivent lancer `/atelier:use` après avoir fusionné main.

## 7. Suites
- F1 : (RD28, OD7) `workItemIdFromText` n'a plus d'appelant dans `lib/`, seulement dans `test/helpers.mjs` (400 lignes) : le retirer avec la scission de `helpers.mjs` (petit REF).
- F2 : `isEpicHeader` et ses équivalents dupliqués dans plusieurs modules ; à factoriser (petit REF).

## 8. Verdict de revue
Revues : tranche 1 (2), tranche 2 (1), tranche 3 (2), tranche 4 (2), tranche 5 (2), chantier (3, la troisième après la fusion de FEAT-44 et l'amendement AC-20). Aucun bloquant de revue ; OB1 et OB2 de surapprentissage corrigés.
| Point | Traitement |
|---|---|
| OB1, OB2 | corrigé (tranches 1 et 3) |
| OD1 | reporté puis corrigé en tranche 2 (démarrage) |
| OD2, OD3, OD8 | corrigé (tranche 1) |
| OD4, OD5 | écarté (limite connue ; coût négligeable) |
| OD6 | tests rouverts et complétés (839e14e) |
| OD7 | reporté (F1) |
| OD9 à OD11 | corrigé (tranche 2) |
| OD12 | reporté puis test ajouté en tranche 3 |
| OD13 | écarté (message exigé mot pour mot) |
| OD14 à OD19 | corrigé (tranche 3) |
| OD20 | test ajouté ; écriture atomique écartée |
| OD21 | reporté puis corrigé par RD13 |
| OD22 | corrigé (tranche 4) |
| OD23 | reporté puis corrigé en tranche 5 |
| OD24 | écarté (limite documentée) |
| RD1 | test ajouté (f895ac1), reporté de la tranche 1 |
| RD2, RD8 | corrigé (f895ac1), reporté de la tranche 1 |
| RD3, RD4 | corrigé (cf326b6) |
| RD5 | corrigé (3145093), reporté de la tranche 1 |
| RD9, RD10 | corrigé (3145093, ef8dbae), reporté de la tranche 2 |
| RD6 | exception acceptée (Didier, 2026-11-30) |
| RD7 | corrigé (f76393f) |
| RD11 | corrigé (4a1fa30), option choisie par Didier |
| RD12 | corrigé (9d74b8d), reporté de la tranche 3 |
| RD13, RD14 | corrigé, test ajouté (cefe1b8) |
| RD15 | corrigé (24ae8b7) |
| RD16 à RD23 | corrigé (801d1a9) |
| RD24 à RD26 | corrigé (85629cf) |
| RD27, RD29, RD31, RD32 | corrigé (3db7347) |
| RD28 | corrigé pour les exports (3db7347) ; `workItemIdFromText` reporté (F1) |
| RD30 | reporté (dette assumée) |
| RD33, RD34 | corrigé (04c8be4) |
| RD35 | corrigé (81096a5) |
| RD36 | écarté (dates UTC et Paris toutes deux justes) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-01
