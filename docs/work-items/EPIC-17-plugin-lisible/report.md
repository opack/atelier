# Bilan : EPIC-17 Un plugin qui reste lisible en grandissant

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
<!-- 3 lignes : ce qui a été fait, pour qui, état final. -->

Le code et les tests du plugin sont rangés par domaine : `lib/<domaine>.mjs` (logique pure), `lib/cli/<domaine>.mjs` (entrées / sorties), `test/<domaine>.test.mjs`. Aucun fichier ne dépasse 400 lignes, et chaque test issu d'un critère porte son étiquette `[<ID> AC-x]`. Le process tient ce rangement de lui-même : des tests d'architecture font échouer la suite, les skills et le reviewer appliquent les règles chez les utilisateurs, et le gel des tests ne pénalise plus un test seulement déplacé. Sept enfants, tous `done` ; 663 tests verts sur `main` (0.13.0).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : tests par domaine, 400 lignes au plus, aucun `describe` à identifiant, étiquette finale `[<ID> AC-x]`, plus de `V-x` | tenu (REF-16, migration `AC` par TEC-37) | `test/architecture.test.mjs` « ce dépôt respecte toutes les règles [REF-29 AC-4] » ; plus gros fichier : `test/helpers.mjs`, 383 lignes |
| AC-2 : `lib/` découpé par domaine, pur et entrées / sorties séparés, 400 lignes au plus | tenu (REF-29 ; `core.mjs` supprimé par REF-36) | `test/architecture.test.mjs` [REF-29 AC-4] ; plus gros module : `lib/review-points.mjs`, 318 lignes |
| AC-3 : `write-tests` et `build` disent de ranger par domaine et d'étiqueter, repli en commentaire ; `build` range le code | tenu (FIX-42) | `test/docs-placement.test.mjs` [FIX-42 AC-4, AC-5] |
| AC-4 : le reviewer signale le passage des 400 lignes ou un second domaine, sans remarque répétée sur un fichier déjà trop long | tenu avec écart (FIX-42) | `test/docs-placement.test.mjs` [FIX-42 AC-6] |
| AC-5 : `freeze-tests` accepte un test seulement déplacé, refuse le reste ; le reviewer ne le signale pas | tenu (FEAT-43) | `test/tdd-freeze.test.mjs` [FEAT-43 AC-1 à AC-5] ; `test/docs.test.mjs` [FEAT-43 AC-6] |
| AC-6 : `check-spec` exige un `AC-x` pour TEC et REF ; templates | tenu (code : FIX-42, aussi pour EPIC ; templates : TEC-37) | `test/spec.test.mjs` [FIX-42 AC-1, AC-2, AC-3] |
| AC-7 : test d'architecture (taille, `describe`, étiquettes) | tenu (REF-29) | `test/architecture.test.mjs` [REF-29 AC-4] |

Écart sur l'AC-4 : un fichier déjà au-delà de 400 lignes est signalé quand une tranche le fait grossir, et seulement alors (RD21 de FIX-42). L'AC-4 l'exemptait à chaque tranche ; l'exemption ne vaut plus que pour une tranche qui ne le fait pas grossir. Voir `decisions.md`, 2026-11-30.

## 3. Choix techniques
<!-- Les décisions structurantes, une ligne chacune. -->

Prévu (`plan.md`) confronté au réalisé :

| Lot prévu | Réalisé | Statut |
|---|---|---|
| 1. Tests par domaine (REF) | REF-16 | done |
| 2. `lib/` par domaine + test d'architecture (REF) | REF-29 | done |
| 3. Règles de rangement, d'étiquetage, de numérotation (FIX) | FIX-42 | done |
| 4. Gel tolérant un test déplacé (FEAT) | FEAT-43 | done |
| hors plan : vocabulaire des documents (lot 5) | REF-34 | done |
| hors plan : suppression de la façade `core.mjs` | REF-36 | done |
| hors plan : identifiants du code en anglais | REF-41 | done |

Hors EPIC mais décisifs : TEC-37 (préfixe `AC`, livre les templates de l'AC-6 et migre la spec de l'EPIC) et TEC-39 (`docs/work-items/`, noms de fichiers en anglais).

Écarts consignés dans `decisions.md` :
- Lot 3 scindé en un FIX (consignes, `check-spec`) et un FEAT (gel) (2026-11-22).
- Test d'architecture en fin de lot 2, pas dans REF-16 (2026-11-22).
- Façade `core.mjs` gardée par REF-29, puis supprimée par REF-36 une fois les branches anciennes fusionnées (2026-11-24).
- Lot 5 ajouté : REF-34 regroupe le vocabulaire lu par le code (2026-11-25), puis passe avant les lots 3 et 4 (2026-11-26).
- REF-41 ajouté : identifiants du code en anglais, après TEC-39 et avant les lots 3 et 4 (2026-11-27).
- Lots 3 et 4 en parallèle (2026-11-29).
- AC-4 tenu avec écart (2026-11-30).

## 4. Éléments de code principaux
<!-- Points d'entrée, modules / composants / fonctions créés ou modifiés, avec leur rôle. Ce qu'un nouveau venu doit lire en premier. -->

- `CLAUDE.md` § Structure et Conventions : la carte du rangement.
- `plugins/atelier/test/architecture*.test.mjs` : les règles qui font échouer la suite (taille, noms de tests, imports, vocabulaire, noms fixes, identifiants anglais).
- `plugins/atelier/lib/vocabulary.mjs` (termes lus dans les documents) et `FIXED_NAMES` dans `lib/common.mjs` (noms de fichiers et de dossiers).
- `plugins/atelier/agents/reviewer.md` et `skills/write-tests`, `skills/build` : les règles appliquées chez les utilisateurs.
- `plugins/atelier/lib/tdd.mjs` : le gel qui distingue un test déplacé d'un test modifié.

## 5. Pistes écartées
<!-- Ce qui a été envisagé ou essayé puis abandonné, et pourquoi. -->

- Un seul FIX pour les lots 3 et 4 : texte de skills et algorithme de diff dans une PR trop lourde.
- Garder `core.mjs` comme façade durable : elle aurait survécu sans usager.
- Laisser le vocabulaire et les identifiants français à EPIC-14 : ses chantiers seraient nés sur des noms à renommer.
- Un test d'architecture chez les utilisateurs : chez eux, les règles passent par les skills et le reviewer (hors périmètre de la spec).

## 6. Dette et suites
<!-- Ce qui reste à faire, raccourcis assumés, chantiers à ouvrir. -->

Reprises des bilans des enfants, encore ouvertes :
- FIX-42 F1 : `overfit-checker` et `close/SKILL.md` exigent encore un test par AC, même pour un critère vérifié hors test (petit FIX).
- FIX-42 F4 : motifs faibles de `test/docs-placement.test.mjs` (mots-clés plutôt que consignes précises).
- FEAT-43 F1 : la lecture des en-têtes de diff est dupliquée entre `unmatchedRemovedLines` et `testFilesChangedByWorkItem` (petit REF).
- REF-29 : les tests qui créent des dépôts jetables héritent de `GIT_DIR`, `GIT_WORK_TREE` ou `GIT_INDEX_FILE` (idée de FIX).
- `test/helpers.mjs` (383 lignes) et `test/tdd.test.mjs` (387) approchent du seuil : le prochain chantier qui les fait grossir les scinde.

Suites traitées ici : FIX-42 F3 (AC-4, `decisions.md` 2026-11-30) et FEAT-43 F2 (lots en parallèle, `decisions.md` 2026-11-29).

## 7. Verdict de revue
<!-- Repris de review.md : revues de tranche et du chantier, puis un point par identifiant (RB1, RD1…) avec son traitement final, exceptions acceptées comprises. -->

EPIC sans branche d'intégration : pas de revue d'ensemble ; chaque enfant a eu la sienne.

- Verdict : accepté
- Validé par : Didier
- Date : 2026-11-30
