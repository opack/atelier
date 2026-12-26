# Bilan : FEAT-109 Rendre les relectures obligatoires

## 1. Résumé
La CLI exige désormais le passage de chaque relecteur prescrit : `sign` (spec-critic), `freeze-tests` (test-reviewer), `set-reviewed` (overfit-checker en TDD, section de revue de la portée en cours, nouvelle revue après une revue du chantier périmée) et `adr accept` (spec-critic en mode ADR) refusent en code 2 sans trace. La trace est une date posée dans l'en-tête de la spec par `atelier record-review`, que les skills lancent juste après chaque passage ; la garde d'écriture protège ces champs. test-reviewer relit les tests à tous les niveaux de supervision. Livré en 10 tranches, version 0.33.0, ADR 0035 et 0036 acceptés.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 enregistrement de la trace de spec | livré | `review-traces.test.mjs` |
| AC-2 `sign` refuse sans trace | livré | `review-traces-sign.test.mjs`, `review-traces.test.mjs` |
| AC-3 spec relue puis retouchée : signature acceptée | livré | `review-traces-sign.test.mjs` |
| AC-4 refus de `record-review` hors de propos | livré | `review-traces.test.mjs` |
| AC-5 trace remplacée sans doublon | livré | `review-traces.test.mjs` |
| AC-6 `freeze-tests` refuse sans trace des tests | livré | `review-traces-freeze.test.mjs`, `review-traces.test.mjs` |
| AC-7 traces effacées au passage de tranche | livré | `review-traces-freeze.test.mjs` |
| AC-8 traces effacées par `reopen-tests` | livré | `review-traces-freeze.test.mjs` |
| AC-9 `set-reviewed` refuse une tranche TDD sans overfit-checker | livré | `review-traces-set-reviewed.test.mjs` |
| AC-10 trace overfit non exigée hors TDD et en revue du chantier | livré | `review-traces-set-reviewed.test.mjs` |
| AC-11 section de revue de la portée exigée | livré | `review-sections.test.mjs` |
| AC-12 sections d'autres portées ignorées | livré | `review-sections.test.mjs` |
| AC-13 portées « chantier » (tranche unique) et « ensemble » (EPIC) | livré | `review-sections.test.mjs` |
| AC-14 titre de revue mal formé refusé | livré | `review-sections.test.mjs` |
| AC-15 `adr accept` exige la trace de l'ADR | livré | `review-traces-adr.test.mjs`, `review-traces.test.mjs` |
| AC-16 débrayage sans effet sur les gardes | livré | `review-traces-sign`, `-freeze`, `-set-reviewed`, `-adr`, `review-sections.test.mjs` |
| AC-17 SPIKE sans TDD et EPIC : trace de spec exigée, `close-check` inchangé | livré | `review-traces-sign.test.mjs`, `close.test.mjs` |
| AC-18 `nextStep` et `nextCommand` selon la trace manquante | livré | `next-step-review-traces.test.mjs` |
| AC-19 skills, agent test-reviewer, modèle `review.md` | livré | vérifié par revue (tranche 10, revues du chantier) |
| AC-20 site | livré | vérifié par revue |
| AC-21 ADR 0035 et 0036 acceptés | livré | `close-check` |
| AC-22 revue du chantier périmée : section postérieure exigée | livré | `review-sections-stale.test.mjs`, `review-companion.test.mjs` |
| AC-23 champs de trace protégés par la garde d'écriture | livré | `write-guard-review-traces.test.mjs` |

Écarts : AC-22 amendé en tranche 7 (8b13ac2 : « postérieur » défini par l'ascendance, contrôle seulement si HEAD diffère du `reviewed_commit`, hash seul). FEAT-77 AC-3 remplacé sur un point : un chantier à tranche unique titre ses revues « chantier » (RD27, `decisions.md`).

## 3. Choix techniques
- ADR 0035 : une relecture prescrite est exigée par la CLI.
- ADR 0036 : la supervision se règle par chantier, se fige à la signature, et le relecteur de tests relit à tous les niveaux (remplace 0019).
- Trace = date (ou numéro d'ADR) dans quatre champs de l'en-tête de la spec (`spec_reviewed_at`, `tests_reviewed_at`, `overfit_checked_at`, `adrs_reviewed`), écrite par `atelier record-review` seule, effacée par `reopen-tests` et le passage de tranche ; elle prouve au moins un passage, ni contenu ni traitement des points.
- Enregistrement par une commande lancée par la skill, pas par un hook (les hooks ne tournent pas dans les fils de Projet).
- Un seul prédicat de trace présente (`hasTrace`) et un seul lecteur de titres de revue (`reviewTitleScope`, `currentReviewScope`), partagé avec `review-points-validation` de FEAT-77.
- Les refus n'indiquent jamais la commande d'enregistrement, seulement le relecteur et la skill (RD11, RD31) : la commande serait un raccourci vers une trace sans relecture.
- Le raccourci overfit de `/atelier:build` ne saute `implementer` que si la CLI dit le code de la tranche commité (`codeCommitted: true`), hors revue du chantier (RD30, RD33).

## 4. Éléments de code principaux
- `plugins/atelier/lib/review-traces.mjs` : règles de trace (`REVIEWER_FIELDS`, `hasTrace`, `reviewTraces`, refus de `record-review`, `signTraceRefusal`, `freezeTraceRefusal`, `reviewTraceRefusal`, `adrTraceRefusal`, `ERASED_TEST_TRACES`) ; E/S dans `lib/cli/review-traces.mjs`.
- `plugins/atelier/lib/review-sections.mjs` : titres `## Revue N : <portée> : <date>`, section de la portée en cours, revue périmée (AC-22).
- Gardes branchées dans `lib/cli/spec.mjs` (sign), `lib/tdd.mjs` et `lib/cli/tdd.mjs` (gel, effacements), `lib/review.mjs` (`setReviewedRefusal`), `lib/cli/adr.mjs` (accept).
- `lib/next-step.mjs` : libellés et `nextCommand` selon la trace manquante ; `head` et `reviewTraces` dans `status --json`.
- `lib/write-guard.mjs` : champs de trace dans `COMMAND_SPEC_FIELDS`.
- Skills `sign`, `write-tests`, `build`, `adr`, `review`, agent `test-reviewer`, modèle `review.md`.

## 5. Pistes écartées
- Un EPIC : un seul mécanisme sert toutes les étapes.
- Preuve du traitement des points ou archive des relectures : l'oubli n'en demande pas tant.
- Hook `SubagentStop`, seul ou en secours d'une commande : inopérant dans les fils de Projet.
- Comparer des dates ou une empreinte de la spec : fragile, remplacé par l'effacement des traces.
- Trace d'un ADR dans l'ADR (figé une fois accepté) ou dans `decisions.md` (ADR 0003).
- Un champ de trace composé unique : plus lourd à protéger et à effacer.
- Lire aussi les titres de revue sans portée de FEAT-77 : deux formes, contraire à l'ADR 0011.
- Un champ « code depuis le début de la tranche » dans `status --json` pour le raccourci overfit (RD30, RD33) : interface publique pour un cas rare.

## 6. Dette assumée
- La trace vise l'oubli, pas la fraude : un `record-review` lancé sans passage du relecteur n'est pas détecté.
- RD19 : HEAD revenu sur un ancêtre du `reviewed_commit` (compagnon, `git reset`) mène à un refus sans issue ; exception acceptée par Didier, limite consignée dans `decisions.md`.
- `review-points-validation.mjs` reconstruit « tranche N » à partir de la portée lue, troisième construction de cette chaîne ; sans effet.
- La relecture humaine des tests en `full` ne se prouve pas : seule celle de test-reviewer laisse une trace.

## 7. Suites
- F1 : après un passage d'overfit-checker sans code commité depuis le gel, `nextCommand` reste `/atelier:build` (`codeCommitted: false`, `lib/next-step.mjs`) alors que la skill renvoie à `/atelier:review` ; libellé seulement, `set-reviewed` accepte.

## 8. Verdict de revue
Revues de tranche : tranche 1 (3 revues), 2 (2), 3 (2), 4 (1), 5 (2), 6 (3), 7 (2), 8 (1), 9 (2), 10 (2) ; revue du chantier : 2 revues (2026-12-13), enregistrée au commit 0767075. Aucun point bloquant de revue de code.

| Point | Traitement |
|---|---|
| RD1 | corrigé (c9cdbe2) |
| RD2 | corrigé (c9cdbe2) |
| RD3 | corrigé (c9cdbe2) |
| RD4 | corrigé (7917c9a) |
| RD5 | corrigé (27dd4dd) |
| RD6 | corrigé (27dd4dd) |
| RD7 | corrigé (27dd4dd, 650bffb) |
| RD8 | corrigé (650bffb) : limite documentée |
| RD9 | corrigé (27dd4dd) |
| RD10 | corrigé (06c7d68) |
| RD11 | corrigé (06c7d68) |
| RD12 | corrigé (73d0e0c), reporté de la tranche 3 |
| RD13 | corrigé (6b75a51), reporté de la tranche 4 |
| RD14 | corrigé (6780d86) |
| RD15 | corrigé (01774a4) |
| RD16 | corrigé (75f9aae) |
| RD17 | corrigé (fd44297) |
| RD18 | corrigé (fd44297) |
| RD19 | exception acceptée (Didier) |
| RD20 | corrigé (d9038ec) |
| RD21 | corrigé (6b75a51), reporté de la tranche 9 |
| RD22 | corrigé (6b75a51), reporté de la tranche 9 |
| RD23 | corrigé (871ded6), condition reprise par RD30 et RD33 |
| RD24 | corrigé (871ded6) |
| RD25 | corrigé (871ded6) |
| RD26 | corrigé (871ded6) |
| RD27 | corrigé (decisions.md, plan.md) |
| RD28 | corrigé (1e45e4f) |
| RD29 | corrigé (1e45e4f) |
| RD30 | corrigé (c06e935) |
| RD31 | corrigé (c06e935, 209722e) |
| RD32 | corrigé (3c24f70) |
| RD33 | corrigé (63b50d3) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-13
