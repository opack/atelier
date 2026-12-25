# Bilan : TEC-80 Retirer les tests de chantier restants

## 1. Résumé
Les derniers tests de chantier des catégories A (preuves de migration, moitiés négatives) et D (instantanés du vocabulaire) d'EPIC-55 sont retirés de `plugins/atelier/test/`, hors lot 4, et les tests et `describe` nommés par l'histoire d'un chantier sont renommés par ce qu'ils vérifient. Seuls des fichiers de test changent (25 fichiers, +64 −338 lignes) ; `npm test` passe (1336 tests). Ce lot 6 solde l'AC-1 d'EPIC-55.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | tenu | liste ci-dessous ; tests ajoutés : `vocabulary.test.mjs` « the criteria section of each type is one of the sections of that type [TEC-80 AC-1] », `spec.test.mjs` « finds every required section of the untouched template of each type [TEC-80 AC-1] » |
| AC-2 | tenu (CI de la PR à constater) | moitiés positives citées ci-dessous |
| AC-3 | tenu | aucun test d'absence ajouté : les deux tests ajoutés vérifient un contrat positif |
| AC-4 | tenu | recensement sur `main` 8eda450, ci-dessous |
| AC-5 | tenu | `common.test.mjs` « escapeRegExp makes a RegExp match its text literally », retiré de `vocabulary.test.mjs` |

**AC-1 et AC-2 : catégorie A, retirés ou réduits** (moitié positive gardée par) :
- `migration.test.mjs` supprimé (3 tests, TEC-37 AC-5) : preuves de migration pures, aucun comportement.
- `architecture-old-names.test.mjs` supprimé (2 tests, TEC-39 AC-5) : idem ; les noms fixes restent gardés par `architecture-names.test.mjs`.
- `identifiers-work-items.test.mjs` « la clé chantiersDir n'est plus lue » retiré : « sans clé workItemsDir, atelier lit docs/work-items ».
- `criteria.test.mjs` « les anciennes formes ne sont plus lues comme des critères » retiré : « les critères AC-n se lisent en tête d'élément de liste… » ; « l'ancien segment « CA couverts » ne couvre rien » retiré : `plan.test.mjs` [FIX-20 AC-11] (« sans AC couvert ») ; « une section qui ne porte que des CA-n est signalée » réécrit en « une section sans critère numéroté est signalée… ».
- `architecture-names.test.mjs` : les deux tests de configuration par défaut perdent leur moitié `chantiersDir` / `decisionsDir` et la gardent sur `docs/work-items` et `docs/adr`.
- `identifiers.test.mjs` : « status --json porte workItem et workItemSource » perd « pas chantier ni chantierSource ».
- `review-names.test.mjs` : les deux tests de `revue.md` gardent la lecture de `review.md` (et `review-points-reading.test.mjs` pour `reviewText` null) ; « template revue et template bilan échouent » réécrit en « un template inconnu échoue » (amendement du 2026-12-09).
- `architecture.test.mjs` : règle `RETIRED_CRITERION_ID` retirée ; « une ancienne forme est refusée » réduit en « une étiquette finale en AC-n est acceptée, un AC-n ailleurs ou en minuscules est refusé ».
- `pointer.test.mjs` « les fonctions de déduction par nom de branche et par commits n'existent plus » retiré (RB1) : « ni le nom de la branche ni les commits [<ID>] ne rendent un chantier actif » du même fichier, et les tests de `branchNameIdentifiers` et `commitSubjectIdentifiers` de `identifiers.test.mjs`.

**AC-1 et AC-2 : catégorie D, `vocabulary.test.mjs`** (comportement gardé par) :
- Instantanés des sections par type et de `REQUIRED_SECTIONS` retirés : `spec.test.mjs` (template intact, spec complète, critères numérotés), `spec-ellipsis.test.mjs`, et le test de contrat ajouté (RD1).
- Instantané des autres clés de la spec retiré : `spec.test.mjs`, `tdd-slice.test.mjs`, `plan.test.mjs`, `docs-process.test.mjs`, `review-points-*.test.mjs`, `follow-ups-*.test.mjs`, `band.test.mjs`, `next-step-supervision.test.mjs`.
- Instantané des termes d'un ADR retiré : `adr-new.test.mjs`, `adr-accept.test.mjs`, `adr-companion.test.mjs`.
- Doublons retirés : `isTreatment` (`review-points-checks.test.mjs` [TEC-15 AC-4]), `parseReviewPoints` (`review-points-reading.test.mjs` [TEC-15 AC-12]).
- Ordre des traitements : vérifié désormais sur les clés (« the treatment keywords keep their order, which the displayed list follows »).

**AC-1 : renommages** (étiquettes inchangées) :
- Tranche 3, liste du §3 (9 tests, 3 `describe`) : `band-mod-footer` (« comme avant »), `next-step` (« comme avant », deux « texte actuel »), `tdd-slice`, `checks`, `review` (« comme aujourd'hui »), `identifiers` (deux « legacy prefixes included ») ; `describe` de `list-open`, `list-versions` (« cases deferred… ») et `plan` (« complements »).
- Tranche 4, recensement de l'AC-4 (4 tests, 5 `describe`) : `merged-code` (« le calcul actuel »), `review` (« les refus actuels »), `list-versions` (« ne la fait plus choisir »), `band-mod-footer` (« ancien tableau ») ; `describe` de `list-step`, `review-companion`, `adr-companion`, `next-step-companion`, `pointer` (RB2, RD3).

**AC-4 : recensement** sur `main` 8eda450 (après TEC-95), hors lot 4 : `grep` des tests étiquetés TEC-37, TEC-39, REF-41, REF-34 et FEAT-53, puis `grep -iE` des noms sur « plus », « ancien », « avant », « actuel », « aujourd'hui », « legacy », « deferred », « complement », « CA-n », « V-n », anciens noms de fichiers et de clés. Résultat : aucun test A ni D restant ; les tests étiquetés par les chantiers de migration vérifient un comportement positif ; les candidats gardés et leurs raisons sont dans `decisions.md` (« FIXED_NAMES porte exactement la liste fermée », « une origine historique », les « n'est plus signé »… qui décrivent un état).

Écarts : le plan annonçait « onze » noms en tranche 3, erreur de compte (la spec en liste 9) ; le recensement initial avait manqué un test A et cinq `describe`, rattrapés en tranche 4 (RB1, RB2).

## 3. Choix techniques
- Quatre tranches, `architecture.test.mjs` et le recensement en dernier, après la fusion de TEC-95 qui touchait le même fichier.
- Un test réduit garde son étiquette d'origine : la moitié qui reste relève toujours de l'AC cité.
- Le recensement de l'AC-4 se fait à la main, pas par un test (ce serait un test d'absence, interdit par l'AC-3).
- Les `describe` qui nomment un comportement et ne citent une revue qu'entre parenthèses restent (exception du §3).

## 4. Éléments de code principaux
Aucun code du plugin. Les deux tests ajoutés sont les seuls à lire : `plugins/atelier/test/vocabulary.test.mjs` (invariant des critères) et `plugins/atelier/test/spec.test.mjs` (contrat template ↔ sections exigées).

## 5. Pistes écartées
- Reporter le retrait dans `architecture.test.mjs` en suite : l'AC-1 d'EPIC-55 serait resté ouvert.
- Un test qui chercherait les formes retirées pour prouver le recensement : test d'absence.
- Retoucher les noms qui contiennent « chantier » en anglais (`stop-hook`, `tdd`) : la règle des identifiants ne vise que le code.

## 6. Dette assumée
- Les noms de tests qui citent un point de revue entre parenthèses (une trentaine) restent : exception du §3.
- Pas de montée de version du plugin : aucun fichier exécuté par le plugin ne change (spec §4, accord de Didier le 2026-12-09).

## 7. Suites
Aucune.

## 8. Verdict de revue
Revues de tranche : tranche 1 (1 revue, aucun point), tranche 2 (3 revues), tranche 3 (1 revue, aucun point), tranche 4 (3 revues) ; revue du chantier (1 revue, aucun point, commit 7c320a4).

| Point | Traitement |
|---|---|
| RD1. Plus aucun test ne relie les sections exigées de TEC, REF et SPIKE à leur template | corrigé (f103ee6), spec amendée (ec1214b) |
| RD2. Le test de contrat reste vert si le message « absente » de checkSpec change | corrigé (7efc0ad) |
| RB1. Test A oublié au recensement (`pointer.test.mjs`) | corrigé (f578ea9) |
| RB2. Cinq `describe` nommés par l'histoire oubliés au recensement | corrigé (f578ea9) |
| RD3. Deux `describe` renommés citent un sujet absent de leurs tests | corrigé (e9cc787) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-09
