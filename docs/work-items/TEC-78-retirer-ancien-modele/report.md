# Bilan : TEC-78 Retirer l'ancien modèle d'avant les tranches

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
Lot 3 d'EPIC-55 : `lib/` ne connaît plus le modèle d'avant les tranches (FEAT-7) : plus de modèle `legacy` dans `sliceState`, plus d'exemption de revue pour un SPIKE de ce modèle, plus d'exemption de contrôle pour les `review.md` à sections `## Tour`. Les tests de catégorie B qui ne protégeaient que lui sont retirés ou réduits. La suite `TEC-51/F8` est soldée (termes de `set-tdd` dans `VOCABULARY`, dossiers de `/atelier:init` lus dans la configuration). Version 0.23.1, aucun changement visible pour l'utilisateur.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : `lib/` ne connaît plus l'ancien modèle | livré | revue 1 (grep vide, appelants de `sliceState`, `isReviewExempt`, `parseReviewPoints`, `versionFacts` vérifiés) |
| AC-2 : tests de catégorie B retirés ou réduits, listés au bilan, aucun test d'absence | livré | revue 1 (liste ci-dessous vérifiée sur le diff) |
| AC-3 : termes de `setTddUpdate` dans `VOCABULARY`, texte inchangé | livré | revue 1 (quatre formes comparées) ; `tdd-slice.test.mjs` (forme « TDD de la tranche N : désactivé ») |
| AC-4 : `/atelier:init` crée `workItemsDir` et `adrDir` de la configuration | livré | revue 1 |
| AC-5 : le site ne parle plus des sections `## Tour` | livré | revue 1 (`site/cycle/revue.md`) |
| AC-6 : `npm test` et CI verts, version + patch | livré | `npm test` (1268 tests), CI de la PR ; 0.23.1 |

Tests retirés, réduits ou renommés (AC-2) :
- Catégorie B :
  - `slices.test.mjs` : retiré « un chantier de l'ancien modèle (tests_commit, reviewed_commit, tests rouverts ou regelés) est une tranche unique, quel que soit le plan [FEAT-7 AC-4] » ; renommé « sans champ slice ni trace de l'ancien modèle, … » en « sans champ slice, la tranche en cours est la 1 [FEAT-7 AC-3] ».
  - `close.test.mjs` : réduit et renommé « clôture possible avec la revue du chantier à jour, et pour un chantier de l'ancien modèle revu » en « clôture possible avec la revue du chantier à jour [FEAT-7 AC-23] » ; retiré « un SPIKE en TDD de l'ancien modèle se clôt sans revue exigée [FEAT-7 AC-25] ».
  - `tdd-slice.test.mjs` : premier test FIX-20 AC-4 réduit (cas « modèle legacy » et « modèle legacy sans TDD », assertion `model === 'legacy'`) ; second test FIX-20 AC-4 renommé « … restent ceux d'avant » en « … suivent le tdd du chantier » (variable `legacy` devenue `withoutPlan`) ; « un chantier repassé en tdd: no après le gel … » réduit de son cas sans `slice`.
  - `list-step.test.mjs` : retiré « ancien modèle : plan à tranches, pas de slice, tests rouverts … [FEAT-35 AC-7] » ; réduit et renommé « revue enregistrée : tranche unique, ancien modèle ou revue du chantier faite » en « revue enregistrée : tranche unique ou revue du chantier faite » (cas FIX-23 retiré, FEAT-25 gardé : voir `decisions.md`).
  - `next-step.test.mjs` : réduit et renommé « chantier single et legacy, … » en « chantier single, … [FIX-26 AC-4] ».
  - `review-points-checks.test.mjs` : retirés les deux tests « ## Tour » et « un review.md aux autres sections, sans aucun RB/RD mais avec des points B1., est contrôlé » [TEC-15 AC-7] (le contrôle des points `B1.` reste couvert).
  - `tdd.test.mjs` : réduit et renommé « recognizes a refreeze after a reopening, old format included » en « recognizes a refreeze after a reopening » (assertion « pre-0.2.0 format » retirée).
- Catégorie D : `vocabulary.test.mjs`, l'instantané de REF-34 AC-3 perd `legacyRound` et reçoit les quatre clés de `amendmentEntries`.

## 3. Choix techniques
- Un chantier sans `slice` est en tranche 1 de son plan, quels que soient `tests_commit`, `reviewed_commit` et les réouvertures (ADR 0011 : pas de lecture d'un ancien format sans cas réel).
- Termes de `set-tdd` sous `VOCABULARY.amendmentEntries` (`sliceTdd`, `tdd`, `enabled`, `disabled`), à côté des autres termes d'entrées d'amendement (ADR 0009 ; `decisions.md`).

## 4. Éléments de code principaux
- `lib/slices.mjs` : `sliceState` (modèles `none`, `single`, `sliced`).
- `lib/close.mjs` : `isReviewExempt`.
- `lib/review-points.mjs` : `parseReviewPoints` rend `{ sections }`, `reviewPointProblems` sans exemption.
- `lib/tdd.mjs` : `setTddUpdate`, `freezeTestsValues` (`model !== 'none'`).
- `lib/work-item-facts.mjs` et `lib/list.mjs` : plus de `reopened` dans les faits de version.

## 5. Pistes écartées
- Garder le cas FEAT-25 de `list-step` hors liste comme FIX-23 : écarté, il couvre une tranche unique revue avec un plan (`decisions.md`).

## 6. Dette assumée
- Un chantier ouvert sans `slice` avec des tests figés ou une revue serait vu en tranche 1 de son plan : aucun n'existe, rupture voulue (ADR 0011).
- Les `review.md` à sections `## Tour` de TEC-3, FEAT-4, TEC-5, TEC-6 et FEAT-7, clos, ne passeraient plus le contrôle des points ; aucune commande ne les relit.

## 7. Suites
- F1 : tester les quatre formes des entrées d'amendement de `set-tdd` (« TDD de la tranche N : activé / désactivé », « TDD activé / désactivé ») : seule « … : désactivé » de tranche est couverte (RD4).
- F2 : retirer `TEC-51/F8` du `rel_origin` d'EPIC-61, soldée par TEC-78.
  - faite le 2026-12-08 : TEC-51/F8 retirée du rel_origin d'EPIC-61 (spec brouillon du 2026-12-08)

## 8. Verdict de revue
Revue 1 (02fd215) : aucun bloquant, quatre points à discuter. Revue 2 (dbb2014) : aucun point. Revue enregistrée au commit 5079f44.

| Point | Traitement |
|---|---|
| RD1. Commentaire d'`isRefreeze` sur le format pré-0.2.0 | corrigé (b763a1a) |
| RD2. Décisions de l'implémentation non consignées | corrigé (dbb2014) |
| RD3. Filtre `['single', 'sliced']` hérité de l'ancien modèle | corrigé (b763a1a) |
| RD4. Trois formes de `set-tdd` sans test | reporté (suite F1) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-08
