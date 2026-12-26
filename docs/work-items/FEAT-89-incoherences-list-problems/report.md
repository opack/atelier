# Bilan : FEAT-89 Incohérences des chantiers dans atelier list

## 1. Résumé
`atelier list --problems` (texte et `--json`) et la section « Incohérences » de la vue d'ensemble (clé `problems` du modèle) signalent quatre familles d'incohérences, sans rien bloquer : doublons, chantiers à l'arrêt ou à branche introuvable, débrayages de tous les worktrees, écarts entre le plan d'un EPIC et les `rel_parent` de ses enfants.
Pour l'utilisateur d'atelier (lot 4 d'EPIC-73 : AC-13, AC-14 partie locale, AC-15, AC-16 de l'EPIC). La page reçoit son premier JavaScript, qui juge l'arrêt à l'affichage (ADR 0034, accepté).
État final : 8 tranches revues, revue du chantier validée sur c21bc5f, version 0.34.0, 2175 tests verts.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 contrat `--problems --json` = clé `problems` d'`overview`, refus des options | livré | `test/problems-command.test.mjs`, `list-output`, `problems-stale-command`, `problems-bypasses-command`, `problems-epic-plans-base` (10 tests) |
| AC-2 « aucune incohérence » (texte et page) | livré | `test/problems-command.test.mjs`, `overview-page-problems.test.mjs` (8 tests) |
| AC-3 doublon dans un même arbre | livré | `test/problems-duplicates.test.mjs` (4 tests) |
| AC-4 doublon de numéro | livré | `test/problems-duplicates.test.mjs` (4 tests) |
| AC-5 doublon de branche | livré | `test/problems-duplicates.test.mjs` (7 tests) |
| AC-6 faux doublons écartés | livré | `test/problems-duplicates.test.mjs` (4 tests) |
| AC-7 ancien avertissement remplacé par la ligne de renvoi | livré | `test/problems-command.test.mjs`, `ready-git.test.mjs` (5 tests) |
| AC-8 arrêt au seuil, `staleDays` | livré | `test/problems-stale.test.mjs`, `problems-stale-command.test.mjs` (6 tests) |
| AC-9 date la plus récente entre locale et distante | livré | idem (5 tests) |
| AC-10 branche introuvable, chantiers non commencés | livré | idem (4 tests) |
| AC-11 EPIC jugé sur ses enfants | livré | `test/problems-stale.test.mjs` (8 tests) |
| AC-12 `staleDays` invalide | livré | `test/problems-stale*.test.mjs`, `overview-page.test.mjs` (6 tests) |
| AC-13 script de page sans import, arrêt jugé à l'affichage | livré | `test/overview-script.test.mjs`, `overview-script-mark.test.mjs`, `overview-page-problems.test.mjs` (10 tests) |
| AC-14 débrayages de chaque worktree | livré | `test/problems-bypasses.test.mjs`, `problems-bypasses-command.test.mjs` (13 tests) |
| AC-15 débrayage oublié | livré | idem (7 tests) |
| AC-16 `bypass.json` illisible | livré | idem (4 tests) |
| AC-17 écarts plan d'EPIC ↔ enfants | livré | `test/epic-lots-codes.test.mjs`, `problems-epic-plans.test.mjs`, `problems-epic-plans-command.test.mjs` (18 tests) |
| AC-18 lot à plusieurs chantiers | livré | `test/epic-lots-codes.test.mjs`, `problems-epic-plans.test.mjs` (2 tests) |
| AC-19 plans non vérifiés, plan invalide, lu dans la branche de base | livré | `test/epic-lots-codes.test.mjs`, `problems-epic-plans*.test.mjs`, `remote.test.mjs` (21 tests) |
| AC-20 compagnon | livré | un test par famille dans `problems-duplicates`, `problems-stale-command`, `problems-bypasses-command`, `problems-epic-plans-command` |
| AC-21 section de la page, ordre et échappement | livré | `test/overview-escape.test.mjs`, `overview-page-problems.test.mjs` (8 tests) |
| AC-22 coût git constant, au plus +2 | livré | `test/problems-epic-plans-command.test.mjs` (1 test) |
| AC-23 skills et site | livré | revue (tranche 8, chantier) et `npm run build` dans `site/` (RD35) |

Écarts (tous par amendement daté de la spec) :
- Plan invalide aligné sur le contrôle de FEAT-108 : liste fermée de problèmes en codes ; une double citation reste un écart croisé (2026-12-11).
- Renvois à l'ADR 0025 remplacés par l'ADR 0041, et §3 qui nomme les appels git réels (RD21, RD27).
- Le worktree hors de tout chemin relatif (autre lecteur Windows) sort du modèle, avec un avertissement `worktree-other-volume` (RB1), au lieu de la limite documentée d'abord choisie (OD18).
- Avertissement `no-reference-branch` ajouté quand un EPIC à vérifier n'a pas de branche de référence (OD33).

Mesure de référence (§7 de la spec), consignée le 2026-12-13 sur ce dépôt (clone complet, 39 branches distantes par remote, un worktree) : `atelier list --problems` lance 8 appels git contre 6 pour `atelier list` (+2 : `worktree list`, `git remote`), en 280 à 340 ms contre 215 à 225 ms. Résultat : aucune incohérence, 16 chantiers commencés jugés.

## 3. Choix techniques
- ADR 0034 : le JavaScript de la page vit dans des modules de `lib/` sans import, partagés avec la CLI et embarqués fonction par fonction ; une règle partagée n'est écrite que là.
- ADR 0024 : section `problems` de premier niveau, en codes, sans chemin absolu ; `schemaVersion` reste 1.
- ADR 0041 et 0028 : plan d'un EPIC lu dans sa branche de base (intégration, sinon référence) ; branche de référence déduite des refs déjà lues (`defaultBranchAmong`) pour tenir +2 appels.
- ADR 0026 : logique pure dans `lib/problems*.mjs`, lectures (worktrees, `bypass.json`) dans `lib/cli/problems.mjs`.
- `stale` liste tous les chantiers commencés avec leur date ; le jugement se refait à l'affichage de la page.
- Un seul comparateur « numéro puis identifiant » (`compareWorkItemIds`), un seul lecteur de `git worktree list -z` (`parseWorktrees`, dans `lib/common.mjs`, partagé avec `atelier branches`).

## 4. Éléments de code principaux
- `plugins/atelier/lib/problems.mjs` : `problemsSection` (assemble les familles), `duplicateProblems`, `staleProblems`, `staleDaysOf`, `bypassProblems`, `modelWorktrees`, `formatProblems` et textes.
- `plugins/atelier/lib/problems-epic-plans.mjs` : `epicChildProblems` (famille 4), `epicPlanRefs`, `formatEpicPlanProblem`.
- `plugins/atelier/lib/epic-lots.mjs` : `lotsOfPlan`, lecteur en codes du tableau de lots (sur `readLotsTable` de FEAT-108).
- `plugins/atelier/lib/cli/problems.mjs` : `problemsInputs` (worktrees, `bypass.json`, refs du projet en compagnon).
- `plugins/atelier/lib/overview-script.mjs` : `isStale`, `haltedWorkItems`, `markHalted`, embarqués dans la page ; `lib/overview-page-problems.mjs` : rendu de la section.
- `plugins/atelier/types/overview.d.ts` : `ProblemsSection` et ses entrées.

## 5. Pistes écartées
- Dater aussi la branche `epic/<dossier>` d'un EPIC à branche d'intégration pour l'arrêt (RD42) : test figé AC-11 à réécrire.
- `referenceBranchRef` pour la branche de référence : 3 appels git, au-delà du plafond de l'AC-22.
- Garder un chemin absolu de worktree dans le modèle (`worktree: null` + chemin pour le texte), ou remplacer l'ADR 0024 (RB1).
- Un script de page écrit à part, un framework, ou la lecture du module sur le disque (ADR 0034).
- Une page de site dédiée aux incohérences : la ligne de la commande suffit.

## 6. Dette assumée
- AC-22 est au plafond (+2 appels git) : toute lecture de plus pour `--problems` devra en retirer une.
- Un débrayage posé sur un HEAD détaché (`branch: "HEAD"`) est toujours « oublié : branche introuvable » (OD16) ; le texte ne dit jamais « actif » (OD17).
- Un chantier re-rattaché par `/atelier:use` alors que l'ancienne branche existe apparaît en doublon de branche jusqu'à la suppression manuelle de celle-ci (OD4, documenté).
- Un EPIC dont seule la branche d'intégration est indisponible n'est pas vérifié, sans avertissement (OD33).
- Le test RD28 porte l'étiquette AC-17 au lieu d'AC-19 (RD30).
- `gitProcessesOf` existe en deux copies dans les tests ; `lib/overview-page.mjs` (386 lignes), `lib/epic-lots.mjs` (364) et `lib/problems.mjs` (362) approchent la limite de 400.

## 7. Suites
- F1 : un EPIC imbriqué sans branche d'intégration sous un EPIC qui en a une lit son plan dans la branche de référence, alors que ses enfants fusionnent dans la branche de l'ancêtre : décider la base de son plan, avec amendement d'une spec (OD34 ; aucun cas dans ce dépôt).
- F2 : le test d'absence d'import ne lit que `lib/overview-script.mjs`, et le test qui exécute le script de page ne reconstruit pas `isStale` : couvrir chaque module et chaque fonction embarqués, comme l'exige l'ADR 0034 (relecture de l'ADR, AD2 et AD6).

## 8. Verdict de revue
Revues de tranche : tranche 1, 2 revues (RD1 à RD5) ; tranche 2, 2 revues (RD6 à RD8) ; tranche 3, 2 revues (RD9 à RD12) ; tranche 4, 2 revues (RD13 à RD16) ; tranche 5, 2 revues (RD17, RD18) ; tranche 6, 1 revue (RD19 à RD21) ; tranche 7, 2 revues (RD22 à RD30) ; tranche 8, 2 revues (RD31 à RD37). Revue du chantier : revue 1 (RB1, RD38 à RD42), revue 2 (RD43, RD44). Commit revu : c21bc5f. Relecture de l'ADR 0034 : AB1, AD1 à AD6 corrigés (F2 pour les tests).

| Point | Traitement |
|---|---|
| RB1. Chemin absolu d'un worktree dans le modèle (autre lecteur Windows, ADR 0024) | corrigé (7921331), tests 236a700 |
| RD1. Test du compagnon trop faible, étiqueté AC-5 | corrigé (039fabd), reporté de la tranche 1 |
| RD2. Règle « version qui porte le chantier » en double | corrigé (bdf77b3) |
| RD3. Commentaire de `buildWorkItemIndex` divergent de FEAT-88 | corrigé (bdf77b3) |
| RD4. Titre de `decisions.md` resté en marqueurs | corrigé (5a55001) |
| RD5. Commit f582848 au sujet `[EPIC-73]` | exception acceptée par Didier le 2026-12-10 : `commit-docs` n'accepte que les documents du chantier nommé |
| RD6. Ligne de renvoi de `list` qui calcule toute la section | corrigé (7122c96) |
| RD7. Ordre des doublons non défini | corrigé (b8788a7), reporté de la tranche 2 |
| RD8. Accord fautif « portée » | corrigé (7122c96) |
| RD9. `wipLimit` affiché sans guillemets par la page | corrigé (790f20d), reporté de la tranche 3 |
| RD10. Map `byId` indexée par numéro | corrigé (ada2c40) |
| RD11. Apostrophe droite | corrigé (ada2c40) |
| RD12. Arguments de `for-each-ref` en double | corrigé (ada2c40) |
| RD13. `realpathSync` au lieu de `canonicalPath` | corrigé (4c329aa) |
| RD14. Chemin de `bypass.json` en dur, `absolute` par défaut | corrigé (4c329aa) |
| RD15. Chantiers d'un débrayage en ordre lexical | corrigé (4c329aa), test bdc8805 |
| RD16. Texte en compagnon non testé | test ajouté (bdc8805) |
| RD17. Amorce du script jamais exécutée | test ajouté (cd5135f) |
| RD18. `ageInDays` embarquée sans appel | corrigé (1f715a0) |
| RD19. Cumul de deux codes non testé | corrigé (80c4bf6), reporté de la tranche 6 |
| RD20. `epicPlans` typé `unknown[]` | corrigé (85fdea7), reporté de la tranche 6 |
| RD21. Renvois à l'ADR 0025 | spec amendée (f890211), reporté de la tranche 6 |
| RD22. « Plan non vérifié » et « EPIC pas clos » en double | corrigé (6279f6a) |
| RD23. Regex de `shortRefName` recopiée | corrigé (6279f6a) |
| RD24. `integrationBase` exportée sans usage | corrigé (6279f6a) |
| RD25. Commentaires de contrat inexacts | corrigé (6279f6a) |
| RD26. Test « refs divergées » ambigu | test ajouté (6f83890) |
| RD27. §3 sans `git remote` ni appels d'intégration | spec amendée (6034f71) |
| RD28. Lot sans ordre étiqueté « plan » | corrigé (6279f6a), test 6f83890 |
| RD29. Commentaire de `lotProblemText` déplacé | corrigé (a294c05) |
| RD30. Test RD28 étiqueté AC-17 | exception acceptée par Didier le 2026-12-13 : rouvrir le gel pour une étiquette coûte plus que le défaut |
| RD31. Texte OD4 inexact | corrigé (233f2bd) |
| RD32. Sortie des avertissements mal décrite | corrigé (233f2bd) |
| RD33. Métadonnées des skills sans les incohérences | corrigé (233f2bd) |
| RD34. `parseWorktrees` importé par réexportation | corrigé (233f2bd) |
| RD35. Build du site non tracé | corrigé (7075432) |
| RD36. Prénom réel dans un exemple de skill | corrigé (233f2bd) |
| RD37. `/atelier:branches` décrit comme jugeant les branches distantes | corrigé (719b3b7) |
| RD38. Comparateur « numéro puis identifiant » en quatre copies | corrigé (7921331) |
| RD39. Commentaire de `problemsInputs` incomplet | corrigé (7921331) |
| RD40. `TEXTS.warnings['invalid-stale-days']` jamais affiché | corrigé (7921331) |
| RD41. ADR 0034 contredit par la règle d'âge en double | corrigé (597223f) |
| RD42. Option d'intégration jugée de deux façons | corrigé (7921331) |
| RD43. Commentaire de `problemsSection` | corrigé (b9cf055) |
| RD44. Virgule manquante sur le site | corrigé (b9cf055) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-13
