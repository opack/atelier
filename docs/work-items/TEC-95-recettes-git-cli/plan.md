# Plan : TEC-95 Sortir les recettes git des skills vers la CLI

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Deux domaines purs et une commande, sans réécrire le gel ni la réouverture. `lib/test-names.mjs` lit les déclarations de test par une lecture lexicale (chaînes, templates et `${}` imbriqués, commentaires, expressions régulières littérales sautés) et rend les déclarations lisibles et les illisibles avec leur motif ; `test/architecture.test.mjs` l'importe à la place de sa `testNames`. `lib/new-tests.mjs` compare les fichiers au point de départ et dans l'arbre de travail (`newTests`) et choisit le point de départ (`testsStartOf`). `atelier new-tests --json` (`lib/cli/new-tests.mjs`) fait les lectures git à `codeRoot` et calcule le merge-base par `baseRefChoiceOf(integrationOfBase(...))`, la règle de base déjà commune à `set-reviewed` et `check-commits`.

Sortie : `{ "testsStart": { "commit", "origin": "reopening|slice_base|merge-base" }, "tests": [{ "file", "name" }], "wholeFiles": [{ "file", "reasons" }], "warning"? }` (`warning` : avertissement de la base, par exemple parent EPIC introuvable, absent sinon) ; en erreur `{ "error": { "reason", "message" } }`, code 2, motifs `default-branch-unknown`, `integration-diverged`, `integration-missing`, `start-not-ancestor`, `start-missing`, `merge-base-missing`, `git`. `--json` seul : la skill est l'unique consommateur.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/test-names.mjs` (nouveau, pur) : lecture lexicale des déclarations.
- `plugins/atelier/lib/new-tests.mjs` (nouveau, pur) : `newTests`, `testsStartOf`.
- `plugins/atelier/lib/tdd.mjs` : lecture du hash qui suit « gel quitté » (`VOCABULARY.amendmentEntries.leftFreeze`), à côté de `reopenTestsEntry` et `isRefreeze`.
- `plugins/atelier/lib/cli/new-tests.mjs` (nouveau) : la commande ; `ls-tree` filtré par `testPaths` puis un seul `cat-file --batch` au point de départ, fichiers suivis et non suivis lus sur le disque, `diff --no-renames --name-only -z`, `\r\n` normalisés.
- `plugins/atelier/lib/cli/common.mjs` : `catFileBatch`, déjà partagée (FEAT-53), réutilisée.
- `plugins/atelier/lib/cli/integration.mjs`, `plugins/atelier/lib/integration.mjs` : `baseRefChoiceOf`, `integrationOfBase`, motif `reason` de `integrationRefChoice` ; messages construits depuis les candidats de la branche par défaut.
- `plugins/atelier/lib/cli/identifiers.mjs`, `plugins/atelier/lib/cli/conventions.mjs` : `BASE_REF_CANDIDATES` exporté et `BASE_REF_CANDIDATE_NAMES` ; message des conventions construit depuis ces candidats.
- `plugins/atelier/lib/spec.mjs` : `ENTRY_START_OPTIONAL_DASH` (début d'entrée d'amendement), lu par `lib/tdd.mjs`.
- `plugins/atelier/lib/cli.mjs` : entrée `new-tests`.
- `plugins/atelier/test/test-names.test.mjs`, `new-tests.test.mjs`, `new-tests-command.test.mjs`, `new-tests-lists.test.mjs` (nouveaux) ; `plugins/atelier/test/architecture.test.mjs` : import au lieu de la copie locale ; `architecture-vocabulary.test.mjs`, `helpers-source.mjs`, `helpers-node-test-recorder.mjs` : lecture des noms partagée.
- `.claude/atelier.json` : délai des contrôles porté à 600 s (oracle de la lecture des noms).
- `plugins/atelier/skills/write-tests/SKILL.md`, `plugins/atelier/agents/test-reviewer.md`, `site/reference/commandes.md`, `site/cycle/tests.md`, `site/fondations/supervision.md` : prose.
- `<dossier du chantier>/adr/00NN-….md` (nouvel ADR proposé, numéro vérifié à l’écriture selon l’ADR 0023) : règle complète de l’ADR 0002 réénoncée, phrase visée changée, « Remplace : 0002 » ; l’ADR 0002 n’est pas modifié (amendement du 2026-12-08, ADR 0014).
- Non touchés : `lib/cli/next-step.mjs`, `lib/band.mjs` (`status` et bandeau inchangés, AC-1).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Lecture lexicale des noms de test (`lib/test-names.mjs`), importée par `test/architecture.test.mjs` ; déclarations illisibles (nom non littéral, `.each`, `t.test` à premier argument littéral, `suite`, imbrication non établie, import de `node:test` renommé ou en espace de noms, texte non refermé) ; test-oracle sur les fichiers de test réels du dépôt — AC couverts : AC-2 — TDD : oui
2. Comparaison pure `newTests` : étiquette, test déplacé de fichier, fichier renommé ou scindé, test passé sous un autre `describe`, test modifié, homonyme, autre langage, fichier inchangé jamais listé ; écart du test figé renommé consigné — AC couverts : AC-2 — TDD : oui
3. Point de départ et commande `atelier new-tests --json` (`testsStart`, origine, erreurs), listes encore vides — AC couverts : AC-1 — TDD : oui
4. Listes réelles de la commande : git et arbre de travail à `codeRoot`, test non commité dans un fichier suivi, fichier non suivi, compagnon, liste vide distincte d'une erreur — AC couverts : AC-2, AC-9 — TDD : oui
5. Prose : `write-tests` (appel de la commande, arrêt en `light` et `minimal`), brief de `test-reviewer`, page de référence ; comparaison règle par règle prose contre code dans `review.md` — AC couverts : AC-3, AC-6, AC-7, AC-8 — TDD : non
6. Inventaire des recettes git dans `decisions.md`, nouvel ADR proposé qui remplace l'ADR 0002 — AC couverts : AC-4, AC-5 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Lecture lexicale désynchronisée (regex, template imbriqué, `\r\n`) : toute fin de lecture anormale met le fichier à relire en entier ; test-oracle sur les fichiers réels en tranche 1 ; normalisation des fins de ligne. Zone à relire ligne à ligne.
- Test déclaré sous un import renommé (`import { it as check }`, `import * as t`) : un import de `node:test` autre que `describe`, `it`, `test` met le fichier à relire en entier (tranche 1).
- Noms de `it` génériques répétés d'un `describe` à l'autre : un vrai test nouveau souvent compté déplacé (côté sûr, plus de décisions en `light` et `minimal`) ; chaque fichier à relire porte son motif.
- Faux positifs `t.test` (`pattern.test('…')`) : fichiers à relire en plus, côté sûr.
- Base différente de la prose : `baseRefOf` se rabat sur `origin/main` puis `main` quand `origin/HEAD` manque (la prose s'arrêtait) et préfère la branche distante (`review` §2 préfère la locale) ; écarts consignés pour AC-6.
- Choix du point de départ (réouverture, regel, hash court ou long) et erreurs git : une exception avalée qui rendrait une liste vide au lieu d'une erreur viole AC-2. Zones à relire ligne à ligne.
- Retrait de lignes dans `test/architecture.test.mjs`, fichier de test figé : possible seulement en tranche 1 (pas de `slice_base`, la garde ne vérifie pas les lignes retirées) ; en tranche 2 ou plus, il faudrait une réouverture.
- Points de spec à trancher par `/atelier:amend` avant la tranche 2 : (A) tests apportés par une fusion de la branche de base après le point de départ, qui passeraient pour nouveaux (parade proposée : compter aussi comme existants les noms présents au merge-base avec la base) ; (B) un test nouveau dans un fichier à relire en entier figure dans les deux listes, et la règle de décision d'AC-7 vaut pour tout le fichier.
