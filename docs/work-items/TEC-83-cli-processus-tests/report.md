# Bilan : TEC-83 CLI dans le processus des tests

## 1. Résumé
Lot 7 d'EPIC-55. Les tests du plugin appellent désormais la CLI dans leur propre processus, par un harnais qui rend la même sortie et le même code que le binaire (`runCli`, `test/helpers.mjs`, sur `test/helpers-cli.mjs`) ; le binaire ne sert plus qu'aux tests de bout en bout. Les fichiers présents au commit de base (`fa25470`) passent de 1 521 à 328 processus `node` ; 1 588 tests sur 1 588 réussissent (base : 1 409), CI verte. Aucun changement dans `lib/` ni `bin/` ; la règle est portée par l'ADR 0033 et citée dans `CLAUDE.md`.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `helpers-cli.test.mjs` : réussite, `process.exit`, `process.exitCode`, exception, sortie d'erreur avant la sortie standard, `fail` rattrapé de `pointer-use`, variable ajoutée et retirée (RD5), chacun comparé au binaire réel |
| AC-2 | livré | `helpers-cli-isolation.test.mjs` : fuites d'état (code de sortie, dossier courant, `CLAUDE_PROJECT_DIR`, variables), retour ou exception après une sortie simulée, refus nommés des commandes qui lisent l'entrée standard ou rendent une promesse, recoupés avec la table des commandes |
| AC-3 | livré | mesure, `npm run measure:tests` au commit `d87d106` (Linux, comptes déterministes) : 328 `node` pour les fichiers présents à `fa25470` (plafond 400 ; 1 521 à la référence `802bfb0`), 1 588 tests réussis sur 1 588 (1 409 à la base), aucun test retiré ; médiane de 3 `npm test` ci-dessous |
| AC-4 | livré (revue) | inventaire de `decisions.md` (2026-12-10, « inventaire des tests de bout en bout gardés sur le binaire »), recoupé par la revue 1 du chantier : `hook-guard`, `hook-gate`, `close-follow-up`, `open`, `overview`, `commitDocsAsync`, `hookIn`, et le lanceur (`helpers-cli.test.mjs`, `windows-launcher`) |
| AC-5 | livré | CI verte sous Node 22 et 24, Linux et les 4 lots Windows sur `d87d106` (run 48539591365), après la correction de RB1 |

Mesures (`npm run measure:tests`, Linux, au commit `d87d106`, main fusionné jusqu'à FEAT-77) :
- `node` : 423 en tout. 328 pour les fichiers présents à `fa25470`. 95 pour les fichiers ajoutés depuis : 67 `checks-reduced` (sondes des contrôles réduits de FEAT-98), 11 `helpers-cli` (comparaisons au binaire de l'AC-1), 8 `overview-follow-ups-command`, 2 `affected-tests`, et 1 pour chacun des 7 autres fichiers (le processus du fichier lui-même). Au commit de la tranche 3, le décompte était 81 fichiers venus de main + 12 du chantier = 93 (détail exact de RD14) ; les 2 de plus viennent des deux fichiers de FEAT-77.
- `git` : 24 182 (23 101 comptés avec les tests, 1 081 lancés par le binaire), contre 22 487 à la référence `802bfb0` : les `git` de la CLI comptent désormais avec ceux des tests (§3 de la spec), et la suite a grandi de 1 403 à 1 588 tests.
- Médiane de 3 `npm test` (`npm run measure:tests -- --suite`) sur le poste de référence d'EPIC-55 : 182 s (190, 171 et 182 s), contre 236 s à la référence `802bfb0`, soit 77 % (cible de l'AC-9 d'EPIC-55 : 80 % au plus). Conditions : commit `4474034` (code de `d87d106`), arbre propre, Node 22.23.1, git 2.45.1.windows.1, Windows_NT 10.0.26300, 12 cœurs ; 1 582 tests, 1 581 réussis, aucun échec (1 588 sous Linux : des tests ne tournent que sur une plateforme). Mesure lancée par Didier le 2026-12-10.
- Pour comparaison, la même médiane dans un conteneur cloud Linux (Node 22.23.5, git 2.43.0, 4 cœurs) : 51 s (51, 51 et 50 s ; 1 588 tests réussis sur 1 588).

Écart : l'AC-3 a été amendé le 2026-12-10 (choix de Didier) pour compter les 400 `node` sur les seuls fichiers présents au commit de base, les fichiers venus de main depuis étant comptés à part ; l'AC-9 d'EPIC-55, qui vise toute la suite, ne tiendra pas en l'état (suite F1).

## 3. Choix techniques
- ADR 0033 : les tests appellent la CLI dans le processus ; le binaire est réservé au bout en bout ; la CLI ne garde aucun état d'un appel de `main` à l'autre.
- `runCli` (`helpers.mjs`) est le seul aiguillage : toute commande dans le processus, sauf `refusedCommands` (`hook-guard`, `hook-gate`, `close-follow-up`, `open`, `overview`), envoyée au binaire sans le signaler (RD8).
- Le harnais simule `process.exit` par une exception sentinelle, retient le premier code, fige la capture, et échoue si `main` rend la main ou lève après une sortie simulée ; `process.exitCode` est remis à zéro avant et après chaque appel.
- Le harnais (`helpers-cli.mjs`) tombe sous `testPaths` : il est commité et figé avec les tests (choix de Didier).
- `environmentChanges(env)` traduit un environnement complet en modifications pour `runCli` (`list-open`, `checks-reduced`).
- `commitDocsAsync` reste sur le binaire : un `git` synchrone dans le processus bloquerait le serveur HTTP local du test.

## 4. Éléments de code principaux
- `plugins/atelier/test/helpers-cli.mjs` : `runInProcess(main, directory, args, { env })`, `atelierBinaryRun(directory, args, { env })`, `refusedCommands`. À lire en premier.
- `plugins/atelier/test/helpers.mjs` : `runCli` et ce qui s'appuie dessus (`atelierRun`, `atelierOk`, `atelier()`), `environmentChanges`.
- `plugins/atelier/test/helpers-companion.mjs` : `atelierWithEnv`, `inClient` passent par `runCli` ; `hookIn` reste sur le binaire.
- `plugins/atelier/test/helpers-cli.test.mjs`, `helpers-cli-isolation.test.mjs` : AC-1 et AC-2.
- `CLAUDE.md`, Conventions : la règle pour les tests à venir.

## 5. Pistes écartées
- Changer `lib/` pour que chaque commande rende sa sortie et son code au lieu de les écrire : refonte de toutes les commandes pour un gain que le harnais obtient sans toucher au code de production (ADR 0033).
- Tout dans le processus, sans bout en bout : le lanceur, l'entrée standard et les codes de sortie réels ne seraient plus vérifiés.
- Débrayage pour commiter le harnais au build, ou FIX d'atelier pour exclure un fichier de `testPaths` : écartés au profit du gel du harnais avec ses tests.
- Un amendement pour corriger le décompte de l'AC-3 d'une unité (RD14) : sans effet sur le plafond.

## 6. Dette assumée
- Un effet de bord sur le disque après une sortie rattrapée par un `catch` reste invisible au harnais ; l'inventaire des 41 `catch` de `lib/cli` n'en trouve aucun pour une commande qui tourne dans le processus (`decisions.md`), et la revue y veille (ADR 0033).
- Pour une commande qui tourne dans le processus, la sortie réelle du binaire (vidage avant `process.exit`, code rendu par le système) n'est vérifiée que par les tests du lanceur (ADR 0033).
- `atelierBin` est défini deux fois, dans `helpers.mjs` et `helpers-cli.mjs` (RD10, exception acceptée).
- La colonne des `git` de la CLI de `measure:tests` tombe presque à 0 : la répartition revient au lot 8 (hors périmètre, §3 de la spec).
- Aucun test ne garde l'absence d'état de la CLI entre deux appels de `main` : la revue en répond (ADR 0033).

## 7. Suites
- F1 : l'AC-9 d'EPIC-55 (400 `node` au plus sur toute la suite) ne tiendra pas : 423 `node` au commit `d87d106`, dont 95 pour les fichiers ajoutés depuis `fa25470`, surtout les 67 sondes de `checks-reduced` (FEAT-98). À arbitrer avant la clôture d'EPIC-55 : amender l'AC-9, ou basculer ces sondes (RD13).
  - faite le 2026-12-24 : l'AC-9 d'EPIC-55 a été amendé le 2026-12-23 (0,36 node par test au plus), et il est tenu à la clôture de l'EPIC : 0,32 (989 pour 3 107 tests)

## 8. Verdict de revue
Revues : tranche 1 en 3 revues (`f9fccd5`, `02362ce`, `3296b13`), tranche 2 en 2 revues (`41b860f`, `cd84050`), tranche 3 en 1 revue (`b8feb60`), chantier en 2 revues (`ea28601`, `66ab79b`) ; commit revu enregistré : `d87d106`. Un seul bloquant (RB1, revue 1 du chantier), traité.

| Point | Traitement |
|---|---|
| RB1. CI rouge : commit racine de la branche orpheline de `new-tests-command` confondu avec celui du dépôt modèle | test ajouté (56f346a), sujet `chore: orphan init` |
| RD1. Commits portant l'identifiant d'EPIC-55 | exception acceptée (Didier) : amendement du parent fait volontairement sur cette branche |
| RD2. Exception après une sortie simulée sans test | test ajouté (4a906f1) |
| RD3. Message du refus d'une commande qui lit l'entrée standard | test ajouté (4a906f1) |
| RD4. Message d'une valeur levée qui n'est pas une `Error` | test ajouté (4a906f1) |
| RD5. `atelierBinaryRun` avec `env` sans test | test ajouté (49b6b60), reporté de la tranche 1 |
| RD6. Fichier de tests à 397 lignes | test ajouté (4a906f1), scission vers `helpers-cli-isolation.test.mjs` |
| RD7. Refus de `close-follow-up` renvoyé vers `hookIn` | test ajouté (919971e) |
| RD8. Commandes refusées routées au binaire sans trace | corrigé (entrée de `decisions.md`) |
| RD9. Paramètre `main` qui masque l'import | corrigé (30f148c) |
| RD10. `atelierBin` défini deux fois | exception acceptée (Didier) : la correction rouvrirait les tests figés de la tranche 1 |
| RD11. Liste de l'entrée RD8 incomplète (`overviewOf`) | corrigé (entrée de `decisions.md` complétée) |
| RD12. `hook-session-start` rangé parmi les commandes qui lisent l'entrée standard | corrigé (b620fb9) |
| RD13. AC-9 d'EPIC-55 hors d'atteinte | reporté (suite F1) |
| RD14. Décompte de l'amendement AC-3 faux d'une unité | exception acceptée (Didier) : sans effet sur le plafond ; détail exact au §2 |
| RD15. AC-5 non prouvé | corrigé (PR #82, CI verte) |
| RD16. En-tête de `checks-reduced.test.mjs` | corrigé (56f346a) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-10
