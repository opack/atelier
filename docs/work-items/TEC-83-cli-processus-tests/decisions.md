# Décisions : TEC-83 CLI dans le processus des tests

## 2026-12-09 : les tests appellent la CLI dans le processus, le binaire est réservé au bout en bout
- Contexte : 1 385 lancements de `bin/atelier` sur 1 521 `node` ; l'AC-9 d'EPIC-55 vise 400 `node` au plus ; la règle s'impose à chaque test à venir et au lot 8 (cache limité à une commande).
- Écarté : la consigner seulement dans `CLAUDE.md`, parce que la défaire coûterait l'essentiel du gain de l'AC-9 et que le lot 8 doit respecter l'absence d'état entre deux appels de `main`.
- Conséquence : `CLAUDE.md` cite l'ADR (amendement du 2026-12-09).
- Portée : projet, ADR 0033

## 2026-12-09 : base de l'AC-3 au commit de signature
- Contexte : « au moins autant de tests réussis qu'au commit de base » demandait un commit nommé.
- Écarté : la base de fusion avec `main`, parce qu'elle bouge à chaque fusion de `main` dans la branche.
- Conséquence : base `fa25470`, 1 409 tests réussis sur 1 409 sous Linux.

## 2026-12-09 : `commitDocsAsync` reste sur le binaire
- Contexte : ce test fait tourner un serveur HTTP local dans le processus du test ; un `git` synchrone lancé dans le processus le bloquerait.
- Écarté : l'amendement de la spec, parce que l'AC-4 vérifie déjà en revue les tests gardés sur le binaire.
- Conséquence : il figure dans l'inventaire des tests de bout en bout gardés (tranche 3).

## 2026-12-09 : découpage en trois tranches, TDD pour le harnais seul
- Contexte : plan d'EPIC-55, lot 7 (« TDD : oui pour le harnais, non pour la bascule »).
- Écarté : une tranche unique, trop grosse pour une revue utile ; le TDD pour la bascule, dont la preuve est la suite existante qui reste verte.
- Conséquence : tranches 2 et 3 en « TDD : non ».

## 2026-12-10 : choix d'implémentation du harnais (tranche 1)
- Contexte : décisions rendues par implementer pour `test/helpers-cli.mjs`.
- Une commande refusée l'est avant le verrou de réentrance, donc avant toute modification d'état.
- `process.exit()` sans argument retient `process.exitCode ?? 0`, comme Node ; `process.exitCode` est remis à `undefined` au début de l'appel (un code laissé par un appel précédent ne devient pas le status) et dans le `finally`.
- Une exception autre que la sortie simulée, levée après une sortie simulée, fait échouer le harnais au lieu de rendre en silence le code retenu : le binaire se serait arrêté avant.
- Une promesse rendue par `main` reçoit un gestionnaire de rejet vide avant l'échec du harnais, pour éviter un rejet non géré.
- Écarté : réparer l'état d'une `main` asynchrone ; ces commandes passent par `atelierBinaryRun`.

## 2026-12-10 : inventaire des 41 `catch` de `lib/cli` (risque du plan)
- Contexte : un `catch` qui rattrape la sortie simulée (`process.exit` remplacé) peut agir là où le binaire se serait arrêté. Règle de recensement : un `catch` dont le `try` atteint un `fail` ou `process.exit`.
- 36 `catch` n'ont aucune sortie dans leur `try` (git, JSON, lecture, écriture) : `common` 23, 45, 73, 109, 121 ; `checks` 45, 84, 94 ; `companion-roots` 18, 54, 74, 94, 118, 131, 150, 156 ; `follow-ups` 53 ; `close` 68 ; `pointer` 32, 58 ; `review` 73 ; `tdd` 102, 174 ; `integration` 106 ; `identifiers` 104 ; `new-tests` 55, 114 ; `next-step` 35, 51, 243 ; `write-guard` 73, 145. Parmi eux, ceux qui changent l'erreur en donnée et laissent la commande continuer (`review` 73, `close` 68, `integration` 106, `new-tests` 114) seraient à revoir si un `fail` entrait un jour dans leur `try` (relecture overfit-checker, OD3).
- 6 `catch` sortent eux-mêmes après une exception ordinaire (`review` 113, `conventions` 103, `companion` 44, 54, 120, 142) : leur `try` ne sort pas, même comportement qu'au binaire.
- 3 `catch` peuvent rattraper la sortie simulée : `pointer-use` 63 (ressort par `fail` : premier message et premier code gardés, comme au binaire, couvert par un test de l'AC-1) ; `overview` 33 et `stop-hook` 24 (le second écrit puis rend la main), dont les commandes sont refusées dans le processus.
- Conséquence : aucune commande exécutable dans le processus n'écrit sur le disque après une sortie simulée ; un retour ou une exception après une sortie simulée fait échouer le harnais.

## 2026-12-10 : le harnais rejoint les tests figés
- Contexte : `test/helpers-cli.mjs` tombe sous le motif `plugins/atelier/test/**` de `testPaths` : la garde refuse son écriture pendant l'implémentation et `atelier tests-changed` le signale, ce que la revue refuse.
- Écarté : le débrayage pour ce seul commit (`tests-changed` et la revue le signaleraient encore) ; un FIX d'atelier pour exclure un fichier de `testPaths` avant de continuer (TEC-83 attendrait).
- Conséquence : tests rouverts, le harnais est commité et figé avec ses tests (choix de Didier) ; la tranche 1 n'a plus de code au build, la revue porte sur le harnais.

## 2026-12-10 : points de surapprentissage de la tranche 1
- OD1 (verrou de réentrance jamais relâché si le dossier courant a disparu) : corrigé, l'état d'origine se lit avant de prendre le verrou et le `finally` le relâche en premier ; test ajouté (sauté sous Windows, qui refuse de supprimer le dossier courant).
- OD2 (code de sortie non normalisé) : le harnais échoue sur un code qui n'est pas un entier de 0 à 255, au lieu d'imiter la normalisation du binaire. `process.exitCode = '2'` n'est pas visé : Node 22 le convertit déjà en nombre.
- OD3 (inventaire des `catch`) : consigné ci-dessus.
- OD4 (tests trop faibles) : tests ajoutés pour l'échec de la pose (dossier absent, variable impossible), `process.exit` sans code ou à 0 après `exitCode`, les écritures de `Buffer`, d'`Uint8Array` et avec rappel, et le message des échecs du harnais.

## 2026-12-10 : les utilitaires partagés envoient les commandes refusées au binaire (revue 1 de la tranche 2, RD8)
- Contexte : `runCli` (`test/helpers.mjs`), seul aiguillage des utilitaires partagés, lance dans le processus toute commande sauf celles de `refusedCommands` (`hook-guard`, `hook-gate`, `close-follow-up`, `open`, `overview`), qu'il passe à `atelierBinaryRun` sans le signaler.
- Tests concernés au commit 41b860f : `overview` par `inClient` dans `overview-companion.test.mjs` (lignes 31, 38 et 60) et `overview-contract.test.mjs` (ligne 93) ; `overview --json` par `overviewOf` (`helpers-overview.mjs`, bâti sur `atelierWithEnv`) dans `overview-command.test.mjs` (lignes 25, 130 et 145) et `overview-contract.test.mjs` (lignes 35 et 83). Les autres commandes refusées passent déjà par le binaire en direct (`hookIn`, `spawnSync`, `execFileSync`). La règle vaut pour tout utilitaire bâti sur `runCli`, `atelierWithEnv` ou `inClient` (revue 2, RD11).
- Conséquence : l'inventaire de l'AC-4 (tranche 3) compte ces lancements du binaire avec les appels directs, en cherchant aussi les commandes refusées passées aux utilitaires partagés.

## 2026-12-10 : choix de la bascule des fichiers de test (tranche 3)
- Contexte : décisions rendues par implementer pour la bascule des lancements directs du binaire.
- `environmentChanges(env)` (`test/helpers.mjs`) traduit un environnement complet en modifications pour `runCli` (`undefined` pour une variable absente, `CLAUDE_PROJECT_DIR` compris) : `list-open` et `checks-reduced` passent un environnement complet, et `open` reçoit ainsi du binaire exactement cet environnement, `PATH` compris. Écarté : garder un `spawnSync` direct pour `open`, inutile ; réécrire `withoutProjectDirectory`, appelé dans le corps des tests.
- `list-versions` : seule la ligne de lancement de `list --json` change dans le corps du test, ses assertions restent telles quelles. Écarté : un utilitaire local, qui changeait la même ligne.
- `adr-form` : `GIT_TRACE` passe par l'environnement de `runCli` ; les `git` lancés dans le processus en héritent, le compte est le même que par le binaire (6 et 6).
- `checks-reduced` : `checks` passe dans le processus ; `hook-gate` reste un `spawnSync` avec son entrée standard.
- RD5 (reporté de la tranche 1) : test ajouté dans `helpers-cli.test.mjs`, `atelierBinaryRun` et `runInProcess` comparés avec une variable ajoutée (`CLAUDE_CONFIG_DIR` vers un registre illisible) et une retirée (`CLAUDE_PROJECT_DIR`, lancé d'un sous-dossier). Écarté : `CLAUDE_PROJECT_DIR` vers un chemin inexistant, variable que `runCli` pose déjà.

## 2026-12-10 : inventaire des tests de bout en bout gardés sur le binaire (AC-4)
- Contexte : l'AC-4 se vérifie en revue ; recensement au commit de la tranche 3, appels directs et commandes refusées passées aux utilitaires partagés (entrée RD8 ci-dessus).
- `hook-guard` (entrée standard) : `conventions`, `identifiers-work-items`, `pointer`, `write-guard-adr` en direct ; `write-guard-companion`, `adr-companion`, `companion-roots`, `review-companion` par `hookIn`.
- `hook-gate` (entrée standard) : `checks`, `close-spike`, `stop-hook-adr`, `checks-reduced` en direct ; `write-guard-companion`, `adr-companion`, `companion-copy`, `companion-roots` par `hookIn`.
- `hook-session-start` ne lit pas l'entrée standard et tourne dans le processus (`next-step`, `next-step-supervision` par `atelierOk`) ; ses appels de `companion-roots` et `next-step-companion` par `hookIn` passent par le binaire par choix de bout en bout du hook (correction RD12 de la revue 1 de la tranche 3).
- `close-follow-up` (texte sur l'entrée standard) : `follow-ups-close-command`, `follow-ups-companion`.
- `open` (`main` asynchrone) : `list-open`, `list-open-exit`.
- `overview` (`main` asynchrone) : `overview-html` en direct ; `overview-command`, `overview-contract`, `overview-follow-ups-command` par `overviewOf` ; `overview-companion`, `overview-contract`, `overview-follow-ups-command` par `inClient`.
- `commit-docs` par `commitDocsAsync` (`commit-docs`), serveur HTTP local dans le processus du test.
- Le lanceur : `helpers-cli.test.mjs` compare chaque cas de l'AC-1 au binaire réel (sortie, code de sortie) ; `windows-launcher` vérifie `bin/atelier.cmd`.
- Conséquence : plus aucun lancement direct du binaire pour une commande que le processus peut porter.

## 2026-12-10 : relecture de l'ADR 0033 avant acceptation (AD1 à AD4)
- Contexte : relecture critique avant `/atelier:adr`, aucun bloquant, quatre points à discuter, tous corrigés (accord Didier).
- AD1 : l'absence d'état de la CLI entre deux appels de `main` devient une règle de la Décision (module, `process.env`, dossier courant, écouteurs ; cache dans la portée d'un appel ou vidé au début de chaque appel ; gardée par la revue, pas par un test).
- AD2 : la Décision désigne le harnais partagé (aujourd'hui `runCli`, `test/helpers.mjs`) au lieu de figer `helpers-cli.mjs`, et dit que le harnais doit rendre la même sortie et le même code que le binaire.
- AD3 : conséquence négative ajoutée : la sortie réelle du binaire n'est plus vérifiée que par les tests du lanceur pour les commandes qui tournent dans le processus.
- AD4 : le besoin d'un processus séparé est défini (boucle d'événements à garder libre, signal, environnement impossible à porter dans le processus, bout en bout d'un hook).

## 2026-12-10 : ADR 0033 acceptée par Claude
