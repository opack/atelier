# Plan : TEC-83 CLI dans le processus des tests

## Approche
Un nouveau module de test, `test/helpers-cli.mjs`, porte le harnais : `runInProcess(main, directory, args, { env })` reçoit `main` en paramètre (de fausses `main` servent aux cas de l'AC-2), refuse d'abord par une liste fixe `hook-guard`, `hook-gate`, `close-follow-up`, `open` et `overview`, lève une erreur sur un appel réentrant, pose le dossier courant, `CLAUDE_PROJECT_DIR` et les variables données (`undefined` retire la variable par `delete`), capture `process.stdout.write` et `process.stderr.write` (ce qui couvre `console.*`), remplace `process.exit` par une fonction qui retient le premier code, fige la capture et lève une exception sentinelle, puis interprète le retour de `main` : sentinelle, code retenu ; autre exception, son message sur la sortie d'erreur et code 1, comme `bin/atelier` ; retour après une sortie simulée ou promesse, échec du harnais ; sinon `process.exitCode ?? 0`. Un `finally` unique restaure tout et remet `exitCode` à zéro. Il rend `{ status, output, stdout, stderr }`, `output` valant `stdout` puis `stderr`. Un mode binaire (`atelierBinaryRun`) rend la même forme par `spawnSync`, pour l'AC-1 et le bout en bout. Les signatures exportées d'`atelierRun`, `atelierOk` et `atelier()` ne changent pas ; `helpers.mjs` (314 lignes) délègue au harnais, le nouveau code vit dans le nouveau fichier (risque d'EPIC-55 sur `helpers.mjs`). Aucun changement dans `lib/` ni `bin/`.

## Fichiers et couches touchés
- `plugins/atelier/test/helpers-cli.mjs` (nouveau) : le harnais, en processus et en binaire.
- `plugins/atelier/test/helpers-cli.test.mjs` (nouveau, 400 lignes au plus) : AC-1 (commandes réelles comparées au binaire : réussite, `template` inconnu par `process.exit`, `check-spec` par `process.exitCode = 2`, une exception, `use` qui avertit sur la sortie d'erreur, le `fail` rattrapé de `lib/cli/pointer-use.mjs`) et AC-2 (fausses `main`, fuites d'état, refus), plus le recoupement de la liste de refus avec les commandes qui lisent l'entrée standard ou sont `async`.
- `plugins/atelier/test/helpers.mjs` : `atelierRun`, `atelierOk` et `atelier()` (erreur qui porte `status`, `stdout` et `stderr`) délèguent au harnais.
- `plugins/atelier/test/helpers-companion.mjs` : `atelierWithEnv`, `inClient`, `register` et `statusOf` passent les variables à ajouter ou retirer ; `hookIn` reste sur le binaire.
- Fichiers de test qui lancent le binaire eux-mêmes sans lire l'entrée standard : `list-versions`, `new-tests-command`, `new-tests-lists`, `run` de `conventions`, `adr-form` (cas `GIT_TRACE`), `status --json` de `pointer`.
- Restent sur le binaire : les `hook-guard`, `hook-gate` et `close-follow-up` (`identifiers-work-items`, `conventions`, `checks`, `close-spike`, `stop-hook-adr`, `write-guard-adr`, `follow-ups-*`, `pointer`) ; `list-open`, `list-open-exit`, `overview-html` ; `commitDocsAsync` de `commit-docs.test.mjs`.
- `CLAUDE.md` : la règle, avec l'ADR 0033.

## Tranches
1. Le harnais dans le processus et en binaire (`helpers-cli.mjs`, `helpers-cli.test.mjs`), inventaire des 41 `catch` de `lib/cli` consigné au journal — AC couverts : AC-1, AC-2 — TDD : oui
2. Bascule des utilitaires partagés (`helpers.mjs`, `helpers-companion.mjs`), suite verte, compte des `node` relevé — AC couverts : AC-3 — TDD : non
3. Bascule des fichiers de test qui lancent le binaire eux-mêmes, inventaire des tests de bout en bout gardés, `CLAUDE.md`, mesure (`npm run measure:tests`) et CI — AC couverts : AC-3, AC-4, AC-5 — TDD : non

## Risques et points d'attention
- `helpers-cli.mjs`, zone critique : une sortie avalée ou un état qui fuit ferait passer des tests faux sans bruit ; relecture ligne à ligne ; gel de la capture, échec si `main` rend la main après une sortie, `finally` unique.
- Effets de bord après une sortie simulée (un `catch` qui écrit après un `fail` rattrapé) : invisibles pour le harnais ; inventaire des 41 `catch` en tranche 1, consigné au journal (seul cas connu : `pointer-use.mjs`, qui n'écrit rien après le second `fail`).
- Liste de refus figée : un test la recoupe avec les commandes de la table `commands` dont le module lit l'entrée standard ou qui sont `async`.
- Concurrence : aucun fichier n'utilise `concurrency`, chaque fichier tourne dans son processus ; le verrou de réentrance lève une erreur explicite sinon.
- Windows : `process.env` ignore la casse ; ne restaurer que les clés touchées, telles qu'elles étaient ; restaurer le dossier courant avant la suppression des dossiers temporaires.
- Lot 8 : aucun état de module mutable aujourd'hui ; un cache futur se vide à chaque `main` (ADR 0033).
- Conflits avec FEAT-100, FEAT-77 et TEC-96 sur `helpers*.mjs` : `git diff main...HEAD -- plugins/atelier/test/helpers*.mjs` au début de chaque tranche.
- Base de l'AC-3 : `fa25470`, 1 409 tests réussis sur 1 409 (Linux, 2026-12-09).
