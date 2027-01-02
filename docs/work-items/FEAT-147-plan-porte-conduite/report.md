# Bilan : FEAT-147 Le plan porte la conduite du chantier : plan obligatoire, TDD et supervision par tranche

## 1. Résumé
La spec dit ce qui est attendu, le plan dit comment on s'y prend : le TDD et la supervision se déclarent désormais au plan, tranche par tranche, et un plan accepté est obligatoire pour tous les types de chantiers. Tous suivent le même cycle, `SPIKE` compris.
Livré avec la CLI, les hooks, les skills, les agents, six ADR et le site. C'est une rupture de format : tout chantier ouvert est à reprendre selon « Mise à jour vers 0.59 » du site.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Livré | `next-step-command.test.mjs`, `list-step.test.mjs`, `band.test.mjs`, `review-sections.test.mjs`, `[FEAT-147 AC-1]` |
| AC-2 | Livré | `write-guard-plan.test.mjs`, `[FEAT-147 AC-2]` |
| AC-3 | Livré | `next-step-command.test.mjs`, `close-spike.test.mjs`, `autopilot.test.mjs`, `slices-criteria.test.mjs`, `[FEAT-147 AC-3]` |
| AC-4 | Livré | `plan-supervision.test.mjs`, `[FEAT-147 AC-4]` |
| AC-5 | Livré | `plan-supervision.test.mjs`, `[FEAT-147 AC-5]` |
| AC-6 | Livré | `plan-supervision.test.mjs`, `[FEAT-147 AC-6]` |
| AC-7 | Livré | `agent-settings.test.mjs`, `[FEAT-147 AC-7]` |
| AC-8 | Livré | `review-points-validation-command.test.mjs`, `[FEAT-147 AC-8]` |
| AC-9 | Livré | `supervision.test.mjs`, `[FEAT-147 AC-9]` |
| AC-10 | Livré | `supervision.test.mjs`, `[FEAT-147 AC-10]` |
| AC-11 | Livré | `tdd-slice.test.mjs`, `tdd-language.test.mjs`, `decisions.test.mjs`, `[FEAT-147 AC-11]` |
| AC-12 | Livré | `decisions.test.mjs`, `[FEAT-147 AC-12]` |
| AC-13 | Livré | `spec-fields.test.mjs`, `[FEAT-147 AC-13]` |
| AC-14 | Livré | `spec-fields.test.mjs`, `write-guard.test.mjs`, `[FEAT-147 AC-14]` |
| AC-15 | Livré | `next-step-supervision.test.mjs`, `autopilot-supervision.test.mjs`, `[FEAT-147 AC-15]` |
| AC-16 | Livré | `write-guard-slice-fields.test.mjs`, `[FEAT-147 AC-16]` |
| AC-17, AC-18 | Livré | Revue de la tranche 6 |
| AC-19, AC-20 | Livré | Revue de la tranche 7 |
| AC-21 | Livré | Revues des tranches 6, 7 et 8 |
| AC-22 | Livré | Revue de la tranche 8 ; ADR 0071 à 0076 acceptés, EPIC-68 amendé (bd552f6) |
| AC-23 | Livré | `plan-supervision.test.mjs`, `[FEAT-147 AC-23]` |
| AC-24 | Livré | `plan-supervision.test.mjs`, `[FEAT-147 AC-24]` |

Écarts :
- Ajout à la spec : `schemaVersion` de la vue d'ensemble passe à 6, parce qu'un chantier n'est plus commencé avant l'acceptation de son plan (RB1, `decisions.md`, 2026-12-31).
- Ajout à la spec : la section « Process » du `CLAUDE.md` des projets exige le plan accepté (RD25).
- Tests existants : ceux qui décrivaient l'ancien modèle ont été adaptés ou retirés dans les réouvertures des tranches 2 à 5 (`decisions.md`, 2026-12-28 au 2026-12-30). Ceux de FEAT-143, FEAT-146 et FEAT-151 l'ont été pendant les fusions de `main`.

## 3. Choix techniques
- ADR 0071 : la conduite se décide au plan, tranche par tranche, jamais dans la spec (remplace l'ADR 0063).
- ADR 0072 : en tranche TDD, les hooks appliquent la phase.
- ADR 0073 : trois niveaux de supervision, une seule table qui dit qui décide (remplace l'ADR 0064).
- ADR 0074 : un relecteur relit les tests avant leur gel, à tous les niveaux.
- ADR 0075 : une revue se prouve par l'historique git (remplace l'ADR 0045).
- ADR 0076 : une spec signée ne change que par un amendement daté (remplace l'ADR 0012).
- Le plan est accepté quand `atelier check-plan` a écrit le niveau de la tranche en cours dans l'en-tête : `needsPlan` ne lit rien d'autre, sauf pour un `EPIC` (`decisions.md`, 2026-12-28).
- Toute clé d'en-tête inconnue est refusée, sans reconnaître l'ancien format pour lui-même (`decisions.md`, 2026-12-30).

## 4. Éléments de code principaux
- `lib/slices.mjs` : lecture du plan. `planProblems` le contrôle, `needsPlan` dit s'il reste à faire, `checkPlanValues` ce que `check-plan` écrit, `conductGaps` les écarts avec le plan.
- `lib/supervision.mjs` : `supervisionInForce` (niveau en vigueur), `wishedSupervision` (niveau souhaité), `conductChangeRefusal` (refus communs à `set-supervision` et `set-tdd`).
- `lib/cli/supervision.mjs`, `lib/cli/tdd.mjs` : `commandSetSupervision` et `commandSetTdd`, qui s'inscrivent dans `decisions.md` par `lib/cli/decisions-log.mjs`.
- `lib/spec-fields.mjs` : les clés d'en-tête connues et le signalement des autres.
- `lib/slices-delivered.mjs` : ce que livre une tranche, sorti de `slices.mjs`.
- `skills/plan/SKILL.md`, `agents/planner.md` : découpage, niveau souhaité, accord sur les écarts.
- `site/fondations/supervision.md`, `site/cycle/debrayage.md` : la règle pour l'utilisateur.

## 5. Pistes écartées
- Un plan allégé pour les petits chantiers : un second chemin contournerait un défaut du planner au lieu de le corriger.
- Trois chantiers au lieu d'un : les mêmes textes seraient réécrits et le format changerait trois fois.
- Laisser l'IA durcir seule un niveau (FEAT-132) : un seul principe suffit, tout écart demande l'accord de l'utilisateur.
- Garder le niveau souhaité dans le plan : il y est déjà traduit tranche par tranche.
- Garder le `SPIKE` sans TDD hors du cycle : un plan minimal suffit à l'y faire entrer.

## 6. Dette assumée
- `check-plan` ne refuse pas une tranche de code sans TDD qui n'en donne pas la raison ; le dossier de décisions la signale.
- Une parenthèse oubliée après la raison d'un niveau passe sans erreur (OD2).
- `set-reviewed` passe à la revue du chantier si le plan n'a plus de tranche lisible ; `check-plan` le signale (OD3). FEAT-134 prévoit de le refuser.
- Des lignes de test perdues pendant la revue du chantier figurent au dossier de décisions sans le rendre à présenter en `light` et `full` (D13).
- Après `set-tdd no`, le nouveau message du dossier ne s'affiche que si le plan déclare « TDD : oui » (RD4).

## 7. Suites
- F1 : refuser un argument inconnu de `/atelier:plan` (par exemple `ligth`), aujourd'hui ignoré avec un avertissement, alors que l'ADR 0073 demande une erreur (RD21).
- F2 : faire accepter par `atelier check-commits` le commit qui amende un `EPIC` depuis la branche d'un de ses enfants (RD24).
- F3 : reconnaître une tranche unique déclarée « sans livrable de code » (`sliceIsDeclaredNoCode`) : `atelier status` y propose `/atelier:build` une fois le document commité, et l'autopilot s'arrête (RD20).
- F4 : revoir l'objectif « moins de cinq minutes de surcoût » de `site/cycle/correction.md`, le plan étant désormais obligatoire pour une correction.
- F5 : reprendre les chantiers ouverts de ce dépôt, `EPIC` compris, selon « Mise à jour vers 0.59 » du site.
  - faite le 2027-01-01 : tous les chantiers ouverts sont repris, EPIC compris, FEAT-152 en dernier.
- F6 : amender EPIC-68 : AC-7 et « Coût en code » ne disent pas tout ce qui est livré, le renvoi à l'ADR 0006 est dépassé, la clé `tdd` est à retirer.
  - faite le 2026-12-31 : amendement d'EPIC-68 : AC-7, « Coût en code », renvois aux ADR et clé tdd (EPIC-68, 2026-12-31)

## 8. Verdict de revue
Onze revues, toutes validées : une par tranche (huit), puis trois du chantier (la première avant la fusion de `main`, les deux autres sur les corrections et les fusions de FEAT-143, FEAT-151 et FEAT-146). Un bloquant, corrigé.

| Point | Traitement |
|---|---|
| RB1 | corrigé (be4e5ff) |
| RD1 | corrigé (b4d8c7f) |
| RD2 | corrigé (51dfb68) |
| RD3 | corrigé (a3f717c) |
| RD4, RD5 | corrigé (d9f3284) |
| RD6 | corrigé (2fe00c8) |
| RD7 | corrigé (513897e, 2fe00c8) |
| RD8, RD9, RD10, RD11, RD12 | corrigé (ebc5395) |
| RD13, RD14, RD15, RD16, RD17, RD18, RD19, RD20 | corrigé (2f4b0b0) |
| RD21 | corrigé (4a3bb27), refus de l'argument en suite F1 |
| RD22, RD23, RD25 | corrigé (c2e7c21) |
| RD24 | exception acceptée (Opack) : commit bd552f6 hors convention, demandé par l'AC-22 ; suite F2 |
| RD26 | corrigé (be4e5ff) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-31
