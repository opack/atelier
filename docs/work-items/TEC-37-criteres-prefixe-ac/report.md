# Bilan : TEC-37 Préfixe AC pour les critères d'acceptation

## 1. Résumé
Les critères d'acceptation s'écrivent `AC-n` (*Acceptance Criterion*) au lieu de `CA-n`, et les anciennes vérifications `V-n` disparaissent : le code ne lit plus que `AC-n`, à travers un seul module pur, `lib/criteria.mjs`. Tests, spec et plan des chantiers ouverts (EPIC-14, EPIC-17), templates, skills, agents, `CLAUDE.md`, `README.md` et site sont migrés ; le site gagne une page de nomenclature des identifiants. 606 tests verts, version 0.10.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : critères d'une spec lus en `AC-n`, toute casse ; `CA` et `V` ignorés | Livré | `test/criteria.test.mjs` (2 tests `[TEC-37 AC-1]`) |
| AC-2 : `check-spec` accepte `AC-1` / `ac-1`, signale une section en `CA` avec un message qui cite `AC-1, AC-2…` | Livré | `test/criteria.test.mjs` (2 tests `[TEC-37 AC-2]`) |
| AC-3 : `AC couverts : AC-1, AC-2` lu dans le plan ; `CA couverts` ne couvre rien et `check-plan` le signale | Livré | `test/criteria.test.mjs` (2 tests `[TEC-37 AC-3]`) |
| AC-4 : étiquette finale `[<ID> AC-n]` acceptée ; `CA`, `V`, `AC` hors étiquette, ellipse et minuscules refusés | Livré | `test/architecture.test.mjs` (1 test `[TEC-37 AC-4]`) |
| AC-5 : plus de `CA-n`, `V-n` ni « CA couverts » dans les tests et les spec / plan d'EPIC-14 et d'EPIC-17, entrées d'amendement datées | Livré, test plus étroit que la migration (OD9, accepté) | `test/migration.test.mjs` (3 tests `[TEC-37 AC-5]`) |
| AC-6 : plus de `CA`, `CA-n` ni `V-n` dans templates, skills, agents, `lib/`, hooks, `bin/`, `CLAUDE.md`, `README.md` et site | Livré | `test/docs.test.mjs` (1 test `[TEC-37 AC-6]`) |
| AC-7 : page de nomenclature, barre latérale, dix identifiants, forme `FEAT-12/AC-2`, renvois du glossaire | Livré | `test/docs.test.mjs` (2 tests `[TEC-37 AC-7]`) |
| AC-8 : `npm test`, deux `claude plugin validate`, `npm run build` du site, version mineure | Livré | Vérifié à la main à la revue du chantier : 606 tests verts, validations et build OK, 0.9.0 → 0.10.0 |

Écarts par rapport à la spec signée :
- Amendement du 2026-11-28 (tranche 1, OB1 / OD2) : pas d'exception pour un `AC-n` suivi d'une ellipse dans un nom de test, étiquette en minuscules refusée.
- Amendement du 2026-11-28 (tranche 3, demande de Didier) : le site ne mentionne plus les anciennes formes `CA-n` et `V-n`, la trace reste dans ce chantier ; un identifiant cité depuis un autre chantier s'écrit `<ID>/<code>` (`FEAT-12/AC-2`), comme les suites (`FIX-22/F1`).
- `lib/criteria.mjs` importe `CHANTIER_TYPES` de `common.mjs`, alors que le plan le voulait sans import de `lib/` (OD1).

## 3. Choix techniques
- Un seul module, `lib/criteria.mjs`, porte le préfixe `AC` et ses expressions (identifiant, critère en tête de liste, étiquette finale) ; `slices.mjs`, `spec.mjs` et `architecture.test.mjs` l'importent. Le libellé « AC couverts » reste dans `VOCABULARY` (REF-34) : le code est neutre, le libellé se traduira.
- Aucune double lecture `CA` / `AC` : aucune commande ne relit un chantier clos, et `CA` n'existe dans aucun autre projet.
- Lecture insensible à la casse dans la spec et le plan ; étiquette des tests en majuscules.
- Expressions globales à état gardées privées derrière `criterionIds` et `listedCriteria` (RD1).
- Migration des tests par un script rejouable, `migrate-tests.mjs`, relu par la revue de la tranche 1.
- Les mentions historiques de `V-n` dans la spec d'EPIC-17 sont reformulées plutôt qu'exclues d'AC-5.

## 4. Éléments de code principaux
- `plugins/atelier/lib/criteria.mjs` : à lire en premier, tout le préfixe y est.
- `plugins/atelier/lib/spec.mjs` et `lib/slices.mjs` : lecture des critères d'une spec et de la couverture des tranches.
- `plugins/atelier/test/architecture.test.mjs` : règle de l'étiquette finale des noms de test.
- `site/reference/nomenclature.md` : la règle des identifiants (une lettre par information, initiale anglaise, codes jamais traduits) et la forme `<ID>/<code>`.
- `docs/chantiers/TEC-37-criteres-prefixe-ac/migrate-tests.mjs` : la migration des tests, rejouable.

## 5. Pistes écartées
- Double lecture `CA` / `AC` : du code sans appelant.
- Rédiger ce chantier en `CA` pour que `check-plan` passe à l'amorçage : ses propres tests devaient porter `[TEC-37 AC-n]`.
- Recopier la liste des types de chantier dans `criteria.mjs` (OD1) : elle divergerait.
- Amender AC-5 pour exclure les mentions historiques d'EPIC-17 : une exception au test durerait plus longtemps que l'histoire qu'elle protège.
- Ouvrir un FIX avant de valider la tranche 2 refusée « tranche vide » : il aurait cassé l'enchaînement TEC-37, TEC-39, REF.
- Une note « Anciennes formes » sur le site : retirée à la demande de Didier, le site est la doc de la méthode.

## 6. Dette assumée
- Le test d'AC-5 ne voit ni `CA-x` ni « CA globaux » et ne vérifie pas la conservation des numéros (OD9, accepté tel quel par Didier) ; sans suite tant qu'aucune autre migration de ce genre n'est prévue.
- Les chantiers ouverts ailleurs au moment de la fusion doivent, en fusionnant `main`, amender leur spec et rouvrir leurs tests pour passer en `AC-n` ; TEC-39 est le premier concerné.
- Les sessions sur ce dépôt n'écrivent `AC-n` qu'une fois le plugin mis à jour depuis `main` (0.10.0).

## 7. Suites
- F1 : `set-reviewed` refuse « tranche vide » une tranche TDD dont le livrable n'est qu'un document de `docs/chantiers/` (tranche 2, en-tête écrit à la main avec l'accord de Didier). À corriger : l'accepter, ou faire signaler ce cas par `check-plan` dès l'étape plan.
- F2 : `checkSpec` accepte une section de critères qui ne fait que citer un `AC-n` ailleurs que dans un élément de liste (« voir AC-2 de FEAT-3 »), alors que `specCriteria` n'en tire aucun critère (OD4, reporté). L'aligner sur `listedCriteria`.
- F3 : `highestChantierNumber` prend toujours un `AC-27` pour un identifiant de chantier, comme il prenait `CA-27` : bug déjà noté dans le hors-périmètre d'EPIC-17 (FIX isolé).

## 8. Verdict de revue
Revues : tranche 1 (2 revues), tranche 2 (1, enregistrée à la main), tranche 3 (2), chantier (1). Aucun point bloquant sur tout le chantier.

| Point | Traitement |
|---|---|
| RD1. Expressions globales à état (`lastIndex`) exportées par `criteria.mjs` | corrigé (89bb58d) |
| RD2. La nomenclature dit tous les numéros continus et jamais réutilisés | corrigé (89b0363) |
| RD3. La ligne `AC-n` oublie la section de critères d'un FIX | corrigé (89b0363) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-11-28
