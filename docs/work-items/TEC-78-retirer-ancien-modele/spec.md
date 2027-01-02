---
id: TEC-78
type: TEC
title: Retirer l'ancien modèle d'avant les tranches
status: done
branch: tec/TEC-78-retirer-ancien-modele
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-08
rel_parent: EPIC-55
rel_origin: TEC-51/F8
reviewed_commit: 5079f4487ab2eb2b8d1a486ff16ae3f29b9fa745
slice: 1
done_at: 2026-12-08
---

# TEC-78 Retirer l'ancien modèle d'avant les tranches

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Retirer de `lib/` l'ancien modèle d'avant les tranches (modèle `legacy` de `sliceState`, SPIKE `legacy` de `isReviewExempt`, sections `## Tour` exemptées de contrôle dans `review-points.mjs`, clé `legacyRound` de `VOCABULARY`) avec les tests qui ne protègent que lui (catégorie B d'EPIC-55), et solder la suite `TEC-51/F8` : entrées d'amendement de `set-tdd` lues dans `VOCABULARY`, dossiers de `/atelier:init` lus dans la configuration.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Lot 3 du plan d'EPIC-55 (AC-2 et une partie de l'AC-1 de l'EPIC). L'ancien modèle n'est plus atteignable : `freeze-tests` et `set-reviewed` écrivent `slice: 1` dès le premier cycle, aucun chantier ouvert sur `main` ni sur les branches distantes n'est dans ce cas (vérifié le 2026-12-08 : seuls des EPIC sont ouverts sur `main`, et aucune branche ne touche `legacy` dans `lib/`), et un chantier clos ne calcule pas d'étape (le seul chemin qui relit un chantier clos, la clôture d'un EPIC à branche d'intégration, est examiné au §4). Le garder coûte un quatrième modèle dans `sliceState`, qui commande la garde, le gel et l'étape suivante, et une dizaine de tests à entretenir. L'ADR 0011 s'applique : pas de lecture d'un ancien format sans cas réel. La suite `TEC-51/F8` relève des mêmes ADR (0009, 0011, 0015) et tient dans le même diff.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
- `lib/slices.mjs` : `sliceState` ne rend plus que `none`, `single` ou `sliced` ; un chantier sans `slice` est en tranche 1, quels que soient `tests_commit`, `reviewed_commit` et les entrées de réouverture ; `facts.reopened`, que seul `sliceState` lisait, sort de `versionFacts` (`work-item-facts.mjs`) et de `list.mjs`, commentaires compris ; `hasReopeningEntry` reste (`checkPlanValues` s'en sert).
- `lib/close.mjs` : `isReviewExempt` sans le cas du SPIKE `legacy` ; commentaires mis à jour.
- `lib/review-points.mjs` : plus de `LEGACY_ROUND` ni de champ `legacy` dans le résultat de `parseReviewPoints` ; un `review.md` à sections `## Tour` est contrôlé comme les autres.
- `lib/vocabulary.mjs` : plus de clé `legacyRound` ; ajout des termes des entrées de `set-tdd` (« TDD de la tranche », « TDD », « activé », « désactivé », à l'emplacement que choisit le plan), lus par `setTddUpdate` (`lib/tdd.mjs`) au lieu d'être écrits en dur.
- `skills/init/SKILL.md` : « Crée `docs/work-items/` et `docs/adr/` » devient la création des dossiers `workItemsDir` et `adrDir` de la configuration écrite au §2. Les skills `new` et `close` lisent déjà `workItemsDirectory` (vérifié le 2026-12-08) ; `decisionsDir` n'existe plus (renommé `adrDir`, ADR 0015).
- Tests de la catégorie B, retirés ou réduits à leurs cas hors ancien modèle, chacun listé au bilan avec sa catégorie : `slices.test.mjs` (« un chantier de l'ancien modèle … est une tranche unique »), `close.test.mjs` (moitié « ancien modèle revu » du test FEAT-7 AC-23, « un SPIKE en TDD de l'ancien modèle se clôt sans revue exigée »), `tdd-slice.test.mjs` (cas « modèle legacy » et assertion `model === 'legacy'` du test FIX-20 AC-4), `list-step.test.mjs` (« ancien modèle : plan à tranches, pas de slice, tests rouverts »), `next-step.test.mjs` (assertion `legacy` du test FIX-26 AC-4), `review-points-checks.test.mjs` (les deux tests « ## Tour » et le test « points B1. contrôlés » qui n'en est que le pendant), `tdd.test.mjs` (l'assertion « pre-0.2.0 format » du test « old format included », dont le nom perd « old format included »). Sont aussi réduits ou renommés, parce qu'ils nomment l'ancien modèle ou s'y appuient : `list-step.test.mjs` (« revue enregistrée : tranche unique, ancien modèle ou revue du chantier faite », cas sans `slice` avec `tests_commit` et `reviewed_commit`), `slices.test.mjs` (« sans champ slice ni trace de l'ancien modèle »), `tdd-slice.test.mjs` (le second test FIX-20 AC-4 « … restent ceux d'avant », sa variable `legacy` ; le cas sans `slice` avec `tests_commit` du test « un chantier repassé en tdd: no après le gel », devenu le doublon du premier). Un test qui garde des cas voit son nom débarrassé de la mention de l'ancien modèle.
- `vocabulary.test.mjs` : l'instantané de `VOCABULARY` (REF-34 AC-3, catégorie D, réduit au lot 6) suit les clés retirées et ajoutées.
- Site : `site/cycle/revue.md` perd la phrase sur les `review.md` aux sections `## Tour`.
- Hors périmètre : les autres tests nommés par l'histoire d'un chantier (« comme avant », etc.) hors des tests ci-dessus, les catégories A, C et D (lots 4 et 6) ; les `review.md` des chantiers clos, laissés tels quels.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Un chantier ouvert sans `slice` avec des tests figés ou une revue (aucun aujourd'hui) serait vu en tranche 1 de son plan au lieu d'une tranche unique : avec un plan à plusieurs tranches, la clôture demanderait la suite du cycle. Rupture voulue (ADR 0011), annoncée au bilan.
- `isReviewExempt` sert aussi à la clôture d'un EPIC à branche d'intégration, pour ses enfants clos (`childReviewsOf`, `lib/cli/close.mjs`) : un enfant SPIKE en TDD de l'ancien modèle cesserait d'être exempté de revue. Vérifié le 2026-12-08 : aucun SPIKE n'a `tdd: yes` dans `docs/work-items/`, le cas n'existe pas.
- Les `review.md` à sections `## Tour` de cinq chantiers clos (TEC-3, FEAT-4, TEC-5, TEC-6, FEAT-7) ne sont relus par aucune commande : aucun effet.
- La suite `TEC-51/F8` est aussi listée par le brouillon d'EPIC-61 (`rel_origin`) : EPIC-61 doit la retirer de ses origines ; à signaler au fil de pilotage.
- Texte des entrées d'amendement de `set-tdd` inchangé.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné `plugins/atelier/lib/`, quand on le lit, alors il ne connaît plus l'ancien modèle : `sliceState` ne rend que `none`, `single` ou `sliced`, `isReviewExempt` n'a plus de cas SPIKE `legacy`, `parseReviewPoints` ne rend plus de champ `legacy` et `reviewPointProblems` contrôle toute section, `VOCABULARY` n'a plus de clé `legacyRound`, les faits de version n'ont plus de `reopened`, et `grep -rnE "'legacy'|\.legacy\b|LEGACY_ROUND|legacyRound" plugins/atelier/lib` ne sort rien ; vérifié en revue.
- AC-2 : Étant donné les tests de la catégorie B listés au §3, quand on lit `plugins/atelier/test/` et le bilan, alors chacun est retiré ou réduit à ses cas hors ancien modèle, sans aucun test d'absence ajouté pour prouver le retrait, chaque test retiré ou renommé étant listé au bilan avec sa catégorie (B, ou D pour l'instantané) ; vérifié en revue.
- AC-3 : Étant donné `setTddUpdate` (`lib/tdd.mjs`), quand on le lit, alors les termes de ses entrées d'amendement viennent de `VOCABULARY` et le texte produit est inchangé pour ses quatre formes (« TDD de la tranche N : activé », « TDD de la tranche N : désactivé », « TDD activé », « TDD désactivé », raison comprise) ; vérifié en revue, qui compare les quatre formes avant et après, et par les tests existants de `set-tdd`, qui passent sans modification.
- AC-4 : Étant donné `skills/init/SKILL.md`, quand on le lit, alors la création des dossiers de chantiers et d'ADR nomme `workItemsDir` et `adrDir` de la configuration, sans chemin en dur ; vérifié en revue.
- AC-5 : Étant donné `site/cycle/revue.md`, quand on le lit, alors il ne parle plus des `review.md` à sections `## Tour` ; vérifié en revue.
- AC-6 : Étant donné la branche du chantier, quand on lance `npm test` et la CI (Node 22 et 24, Linux et Windows), alors tout passe ; la version du plugin monte d'un patch.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Revert du commit de squash de la PR.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: no` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
