# Bilan : FEAT-82 Supervision minimal

## 1. Résumé
En supervision `minimal`, l'IA conduit désormais un chantier de la spec signée à la revue du chantier : elle valide le plan et les tranches, tranche les décisions, les bloquants et les assertions figées. L'utilisateur garde la signature, les amendements, les ADR, le TDD du chantier, la validation de la revue du chantier et la clôture. Avant cette validation, `atelier decisions` lui montre ce que l'IA a tranché à sa place.

Livré en dix tranches, toutes relues. **Aucun vrai chantier n'a encore été mené en `minimal`** : la CLI est testée et son enchaînement a été déroulé à la main, mais la conduite des skills et des sous-agents n'est vérifiée que par relecture (F1).

## 2. Livré vs spécifié
Les tests sont dans `plugins/atelier/test/` et portent l'étiquette `[FEAT-82 AC-x]`.

| Critère | Statut | Test |
|---|---|---|
| AC-1 : l'IA valide une revue de tranche dont chaque point est traité | livré | `review-points-validation.test.mjs`, `review-points-validation-command.test.mjs` |
| AC-2 : ce qui attend encore en `minimal` | livré | `review-points-validation.test.mjs` |
| AC-3 : la revue du chantier revient à l'utilisateur | livré | `review-points-validation-command.test.mjs` |
| AC-4 : dossier dans l'ordre, avec raison et commit | livré | `decisions.test.mjs`, `decisions-entries.test.mjs`, `decisions-slices.test.mjs`, `decisions-frozen-tests.test.mjs`, `decisions-proofs.test.mjs` |
| AC-5 : défauts signalés, jamais omis | livré | `decisions-entries.test.mjs`, `decisions-commits.test.mjs`, `decisions-slices.test.mjs`, `decisions-shallow.test.mjs`, `decisions-proofs.test.mjs`, `decisions-frozen-tests.test.mjs` |
| AC-6 : assertions figées modifiées ou retirées | livré | `decisions-frozen-tests.test.mjs`, `decisions-proofs.test.mjs` |
| AC-7 : tranches sans TDD qui modifient du code | livré | `decisions-slices.test.mjs` |
| AC-8 : commit de la forme actuelle | livré | `decisions-commits.test.mjs` |
| AC-9 : dossier vide et refus | livré | `decisions.test.mjs` |
| AC-10 : compagnon | livré | `decisions-companion.test.mjs` |
| AC-11 : skill `plan` | livré | revues de la tranche 7 |
| AC-12 : colonne `minimal` appliquée par les skills et les agents | livré | revues des tranches 7 à 9 ; inventaire des sollicitations refait à la revue du chantier |
| AC-13 : dossier présenté avant la validation, contestation | livré | revues de la tranche 9 ; `decisions-contested.test.mjs` |
| AC-14 : sollicitations complètes, annonce de `sign` et `signature.md` | livré | revues des tranches 7 à 10 |
| AC-15 : site et note de version | livré | revues de la tranche 10 et du chantier ; construction du site verte |
| AC-16 : ADR qui remplace l'ADR 0006 | livré | ADR 0063, accepté par l'utilisateur le 2026-12-24 (« Claude » au journal est le nom git de la session) |
| AC-17 : conduite de l'autopilot en session cloud | livré | constat ci-dessous |
| AC-18 : qui a validé chaque revue | livré | lignes `- Validée par :` de `review.md`, reprises au §8 |

**Conduite de l'autopilot (AC-17, FEAT-79/F2).** Mode `direct`, `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` à 1 face au seuil 2. Il a mené le chantier du plan à la validation de la revue du chantier : les étapes se sont enchaînées dans la session, et il s'est arrêté pour les amendements, les ADR, les décisions de l'utilisateur et la clôture. Le chantier a traversé une compaction de la session sans perdre l'étape en cours. Un oubli : RD3, reporté à la tranche 9, n'a pas été transmis au relecteur ; la CLI l'a signalé et la validation a attendu.

**Durée d'`atelier decisions` (OD10)** : 4,0 s sous Windows, mesurée deux fois par l'utilisateur sur ce chantier de dix tranches, pour moins de 5 s attendues ; environ 1 s sous Linux.

**Reste à faire avant la fusion** : vérifier qu'aucun chantier du projet en compagnon n'est signé `minimal`, car il changerait de conduite à la mise à jour.

La spec a été amendée trois fois, avec accord : alignement sur FEAT-81 et manques relevés à la conception, puis deux fois l'AC-5 sur les preuves ponctuelles que rien ne cite.

Écarts au plan : lecture des réouvertures dans un module à part ; `planner`, `step-runner`, `autopilot`, `spec-ref.md`, `spec-tec.md` et trois pages du site modifiés sans être prévus ; version montée à la clôture et non en tranche 10.

## 3. Choix techniques
- ADR 0063 : qui décide du TDD selon la supervision (remplace l'ADR 0006).
- ADR 0064 : supervision par chantier et table « qui décide quoi » (remplace l'ADR 0036).
- Le dossier se calcule à la demande, sans fichier, à partir de `review.md`, `decisions.md`, de la spec, du plan et de git.
- Les bornes d'une tranche passée se lisent dans l'historique de `spec.md`, sans champ nouveau.
- Les assertions perdues se comparent entre deux gels par la CLI, jamais d'après ce que l'IA déclare.
- Ce que la commande ne sait pas lire ou attribuer figure avec un défaut : signaler en trop plutôt qu'omettre.
- La délégation tient par des consignes aux skills, sans barrière dans le code (ADR 0004).

## 4. Éléments de code principaux
- `plugins/atelier/lib/decisions.mjs` : assemblage, ordre et rendu du dossier. À lire en premier.
- `plugins/atelier/lib/decisions-entries.mjs` : journal, points `OB`, marqueur `(Claude)`.
- `plugins/atelier/lib/decisions-slices.mjs`, `decisions-frozen-tests.mjs` : tranches sans TDD, réouvertures et assertions perdues.
- `plugins/atelier/lib/decisions-proofs.mjs` : preuves ponctuelles et lignes qui partent avec elles ; la partie la plus délicate.
- `plugins/atelier/lib/cli/decisions.mjs` : lectures du disque et de git.
- `plugins/atelier/lib/review-points-validation.mjs` : qui valide une revue, `minimal` compris.
- `plugins/atelier/skills/review/SKILL.md` : traitement des points, présentation du dossier, contestation.
- `site/fondations/supervision.md` : la table et ce qui arrête encore.

## 5. Pistes écartées
- Un fichier de dossier dans le chantier : il doublerait les documents et git, et finirait par s'en écarter.
- Demander à l'IA de déclarer les assertions qu'elle modifie : un oubli resterait invisible là où la garantie baisse.
- Exclure du dossier les tranches d'un chantier signé `tdd: no` : contraire au cadre de l'EPIC ; une ligne groupée suffit.
- Attendre FEAT-81 avant tout code : les tranches 1 à 5 n'avaient aucun fichier commun avec lui.
- Des tests sur les textes des skills : ils figeraient des formulations.

## 6. Dette assumée
- Une assertion neutralisée par des lignes ajoutées (retour anticipé) échappe au dossier ; la revue reste la seule parade.
- Les autres limites du dossier (clone superficiel, historique réécrit, preuves ponctuelles, `OB` cité nulle part) sont publiées dans « Garanties et limites » du site.
- Un bloquant requalifié par l'IA sort « non marqué Claude » : la forme `requalifié (RD2)` ne porte pas d'auteur.
- Le retrait d'une preuve ponctuelle donne souvent une entrée de plus pour ses imports.
- Sous Windows, la marge sur les 5 s est faible : la commande lance 138 appels à git sur ce chantier, et un chantier plus long peut les dépasser.
- Rien dans le code n'impose la forme `reporté (Claude, tranche N, pourquoi)` ; seule la skill `review` la prescrit.

## 7. Suites
- F1 : mener un premier chantier réel en `minimal`, petit de préférence, par `/atelier:autopilot` : l'AC-10 d'EPIC-68 l'exige avant la clôture de l'EPIC. Y vérifier qu'aucune question ne sort de « Ce qui arrête encore » et que le dossier suffit pour valider.
- F2 : retirer du site les autres constats d'essai (« Éprouvé en… » de `limites.md`, renvoi d'`autopilot.md`), en gardant la version de Claude Code requise : le site présente la méthode, pas un état des lieux.

## 8. Verdict de revue
Vingt revues : deux par tranche, sauf une seule pour les tranches 3 et 4, et deux pour le chantier.

| Portée | Validée par |
|---|---|
| Tranches 1 et 2 | utilisateur (un point l'attendait) |
| Tranches 3 à 10 | IA (supervision `light`, aucun point n'attendait l'utilisateur) |
| Chantier | utilisateur |

| Point | Traitement |
|---|---|
| RB1. Deux termes français écrits en dur, contre l'ADR 0009 | corrigé (c48dc28) |
| RD1. L'ADR 0064 perd une règle de l'ADR 0036 | corrigé (08b7ffd) |
| RD2. La CLI dit que des points attendent l'utilisateur en `minimal` | corrigé (c4bcf13) |
| RD3. Un report écrit par l'IA peut être mal lu | corrigé (942527a), reporté de la tranche 1 |
| RD4. Référence qui en préfixe une autre, sans test | test ajouté (f68033b) |
| RD5. Trois règles de lecture des preuves sans test | test ajouté (36e410f) |
| RD6. Consignation annulée des décisions « sans rien changer » | corrigé (63ada1e) |
| RD7. Choix de l'IA présentés comme tranchés avec l'utilisateur | corrigé (63ada1e) |
| RD8. Tranche sans TDD toujours annoncée comme un choix de l'utilisateur | corrigé (63ada1e) |
| RD9. Changement du TDD d'une tranche unique non expliqué | corrigé (63ada1e) |
| RD10. Deux phrases de `build` contraires à `minimal` | corrigé (431ef40) |
| RD11. « Test à revoir » toujours renvoyé à l'utilisateur | corrigé (431ef40) |
| RD12. Modifier un test ancien dans une tranche sans TDD | corrigé (ad634d9), choix de l'utilisateur |
| RD13. Forme de requalification limitée à `RB` | corrigé (204920c) |
| RD14. Raison fausse après une revue refaite | corrigé (204920c) |
| RD15. `sign` omet une partie de ce que garde l'utilisateur en `light` | corrigé (204920c) |
| RD16. Règle du commit sans question sans sa limite à `light` | corrigé (8d63a10) |
| RD17. Limite du premier gel décrite par un cas impossible | corrigé (8d63a10) |
| RD18. « Réouverture impossible » fausse dans une tranche numérotée | corrigé (8d63a10, 08aa432) |
| RD19. Plafond de deux revues contredit | corrigé (8d63a10) |
| RD20. Deux phrases oublient une règle de `minimal` | corrigé (8d63a10) |
| RD21. Mode direct dit « pas éprouvé » sur le site | corrigé (08aa432), mention supprimée, choix de l'utilisateur |
| RD22. Deux restes de code en double | corrigé (fe4c7f9) |
| RD23. Liste des fichiers du plan inexacte | corrigé (a98055c, 85064d7) |
| RD24. Trois phrases du site inexactes | corrigé (ade8f09) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-24
