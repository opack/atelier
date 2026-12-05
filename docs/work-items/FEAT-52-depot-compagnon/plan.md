# Plan : FEAT-52 Dépôt compagnon

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Les deux racines sont résolues une fois par commande ou hook (`resolveRoots`, décision pure `decideRoots`) : `.claude/atelier.json` du projet, sinon le registre interrogé avec la clé de chaque remote (`git config --get-regexp '^remote\..*\.url$'`), sinon rien. La configuration résolue porte `atelierRoot` : toutes les fonctions gardent leur signature `(projectRoot, config)`, `projectRoot` étant la racine du code, et les lectures de documents passent par `atelierRootOf(projectRoot, config)` (`config.atelierRoot ?? projectRoot`). Les tests figés restent valides sans changer une ligne. Écarté : un objet `roots` à la place de `projectRoot` partout, diff énorme et tests figés cassés.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/companion.mjs` (nouveau, pur) : `remoteKey(url)`, `parseRegistry(text)`, `mergeRegistry(entries, keys, path)`, `decideRoots(...)`, `locateFile(roots, filePath)`, `copyState(excludeText, settings, companionPath)`, `withExcludeLine(text, line)`, `withAdditionalDirectory(settings, path)`.
- `lib/cli/companion.mjs` (nouveau) : chemin du registre (`CLAUDE_CONFIG_DIR` ou `~/.claude`, puis `atelier/companions.json`), lecture des remotes, `resolveRoots`, `ensureAtelierDirectory`, commandes `atelier companion register <chemin>` (clés de tous les remotes, alias) et `atelier companion setup` (copie de travail, idempotente).
- `lib/cli/commit-docs.mjs` (nouveau) : `atelier commit-docs <ID> '<description>' <fichier du chantier>…` ; push du compagnon sans invite (`GIT_TERMINAL_PROMPT=0`, `GCM_INTERACTIVE=never`, ssh `BatchMode=yes` ajouté à une `core.sshCommand` existante), délai d'environ 15 s, avertissement et code 0 en cas d'échec.
- `lib/cli/common.mjs` : `findProjectRoot`, `loadConfig`, `requireConfig` passent par `resolveRoots` ; `requireConfig` sort en erreur avec le motif d'un compagnon inutilisable.
- `lib/write-guard.mjs` : `decideWrite` reçoit la racine du fichier et le mode ; `lib/common.mjs` : `nonCodePaths` selon le mode ; `lib/cli/write-guard.mjs` : spec commitée lue dans le compagnon, `catch` de `hookGuard` qui refuse dès qu'un compagnon est enregistré.
- `lib/docs.mjs`, `lib/cli/docs.mjs` : section Process rendue pour un compagnon (chemin absolu, ligne sur les commits par la CLI) ; `check-process` en erreur en mode compagnon.
- `lib/band.mjs` : segment du motif d'un compagnon inutilisable.
- Lecteurs (racine visée par chaque appel) :

| Fichier | Fonction | Racine |
|---|---|---|
| `lib/cli/identifiers.mjs` | `findWorkItemDirectory`, `readWorkItem`, `collectUsedIdentifiers` (`next-id`) | atelier |
| `lib/cli/identifiers.mjs` | `currentBranch`, `defaultBaseRef` | code |
| `lib/cli/pointer.mjs` | `readSpecHeaders` | atelier |
| `lib/cli/pointer.mjs`, `pointer-use.mjs` | pointeur (`.atelier/`) | code |
| `lib/cli/relations.mjs` | `workItemIndex` (refs et arbres) | atelier |
| `lib/cli/list.mjs`, `list-open.mjs`, `follow-ups.mjs` | dossiers et refs des chantiers | atelier |
| `lib/cli/spec.mjs` | `updateSpec`, `check-spec` | atelier |
| `lib/cli/tdd.mjs` | historique de `tests_commit` dans la spec | atelier |
| `lib/cli/tdd.mjs` | fichiers de tests depuis `tests_commit` | code |
| `lib/cli/review.mjs` | spec à `reviewed_companion_commit` | atelier |
| `lib/cli/review.mjs` | code depuis `reviewed_commit` | code |
| `lib/cli/close.mjs` | `review.md` et bilan non commités | atelier |
| `lib/cli/close.mjs`, `checks.mjs` | code non commité, contrôles | code |
| `lib/cli/conventions.mjs` | `check-commits` (plage depuis le `merge-base`), `reserves-id` (oui en compagnon) | code |
| `lib/cli/next-step.mjs` | `status --json` (`mode`, `codeRoot`, `atelierRoot`, `copyConfigured`, `companionProblem`, `ignoredCompanion`, dossier absolu), `--band`, démarrage de session | les deux |
| `lib/cli/checks.mjs`, `stop-hook.mjs`, `write-guard.mjs` (débrayage), `pointer-use.mjs` | création de `.atelier/` par `ensureAtelierDirectory` | code |

- `COMMAND_SPEC_FIELDS` : `reviewed_companion_commit`, écrit par `set-reviewed` en mode compagnon seulement.
- `lib/cli.mjs` : table des commandes.
- Skills `init`, `new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`, `follow-ups` ; agents `reviewer`, `implementer`, `overfit-checker`, `spec-critic`, `planner`.
- Tests, nouveaux fichiers seulement (400 lignes au plus) : `companion.test.mjs`, `companion-roots.test.mjs`, `companion-copy.test.mjs`, `write-guard-companion.test.mjs`, `next-step-companion.test.mjs`, `review-companion.test.mjs`, `conventions-companion.test.mjs`, `commit-docs.test.mjs`, `companion-flow.test.mjs`, `architecture-commits.test.mjs` ; `test/helpers-companion.mjs` (compagnon et registre sous un `CLAUDE_CONFIG_DIR` temporaire, leurres `docs/work-items/FEAT-9-x` et commits `[FEAT-9]` dans le projet). `helpers.mjs` n'est pas touché.
- Site : nouvelle page `site/projet/compagnon.md`, `projet/installation.md`, `reference/configuration.md`, `reference/limites.md`, `reference/commandes.md`, barre latérale ; README si la méthode y est touchée ; ADR selon le modèle de FEAT-53 ; `plugin.json` 0.18.0 → 0.19.0.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Clé de remote et registre : `remoteKey`, lecture et fusion du registre, `atelier companion register` — AC couverts : AC-1, AC-6 — TDD : oui
2. Deux racines et lectures dans le compagnon : `resolveRoots`, `atelierRoot`, tous les lecteurs de la table, `status --json`, erreurs des commandes, `next-id`, `reserves-id`, segment du bandeau, essai réel de l'environnement du bandeau — AC couverts : AC-2, AC-3, AC-5, AC-7, AC-13, AC-21 — TDD : oui
3. Garde d'écriture à deux racines : `locateFile`, `decideWrite` par racine, spec commitée lue dans le compagnon, refus sur erreur ; `nonCodePaths` selon le mode aussi pour `reviewCodeFiles` (`close-check`, `set-reviewed`), `decideUse` et le hook d'arrêt, sans les `freePaths` par défaut ni `workItemsDir/**` côté projet (OD6 de la tranche 2) — AC couverts : AC-7, AC-11, AC-12 — TDD : oui
4. Copie de travail et `.atelier/` : `atelier companion setup` et ses refus, `ensureAtelierDirectory` aux quatre créations, worktree — AC couverts : AC-9, AC-10 — TDD : oui
5. Démarrage de session et section Process : compagnon nommé, invitation à `/atelier:init`, section Process injectée, compagnon ignoré (la partie `status --json` d'AC-4 est testée depuis la tranche 2 : tester ici le démarrage de session, RD11), lancement depuis le compagnon, `check-process` en erreur — AC couverts : AC-4, AC-7, AC-8, AC-9, AC-20 — TDD : oui
6. Revue et commits du chantier : `reviewed_companion_commit`, `reviewFacts` et `close-check` en compagnon, plage de `check-commits` — AC couverts : AC-15, AC-16 — TDD : oui
7. Commit des documents : `atelier commit-docs` (chemins du chantier seulement, sujet selon le mode, push borné et sans invite, `index.lock` signalé) — AC couverts : AC-17, AC-18 — TDD : oui
8. Skills par la CLI et parcours complet : test d'architecture des commits de documents, parcours CLI complet en compagnon (qui passe par chaque lecteur déplacé en tranche 2 : `close-check`, `reopen-tests`, `follow-ups`, `list --open`, `set-reviewed`, leurres compris ; OD13), skills et agents réécrits vers `commit-docs` et `status --json`, chemins de spec affichés par `sign` et `set-status` absolus en compagnon (OD9), indication de commit de `set-reviewed` vers `commit-docs` en compagnon (RD29 de la tranche 6), `close-check` d'un SPIKE en compagnon jugé sur le seul dépôt du projet (RD28 de la tranche 6), tests reportés d'OD37 (tranche 6) — AC couverts : AC-14, AC-19, AC-23, AC-26 — TDD : oui
9. `/atelier:init` variante compagnon (texte de la skill, vérifié en revue ; l'agent n'écrit jamais le `.claude/atelier.json` d'un compagnon enregistré, RD16 de la tranche 3 : il écrit celui d'un compagnon neuf avant de l'enregistrer, et fait écrire par l'utilisateur celui d'un compagnon déjà enregistré) — AC couverts : AC-22 — TDD : non
10. Autres skills en mode compagnon : `new`, `use` et `sign` (refus de signer) sans push du projet (RD33 de la tranche 8), clôture d'EPIC sans branche d'intégration sans branche ni PR dans le projet (EPIC à branche d'intégration : PR neutre, RD55 et RD60 de la revue), clôture d'un SPIKE sans PR dans le projet, `close` (lien de la PR du client, PR neutre, commit de l'ADR proposé dans le compagnon, RD38 de la tranche 8), `init` : commit dans le compagnon de la configuration réécrite par l'utilisateur pour un compagnon enregistré « sans .claude/atelier.json » (idée de la revue 4 de la tranche 9) — AC couverts : AC-23 — TDD : non
11. Site, ADR, README et version 0.19.0 — AC couverts : AC-24, AC-25 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Un lecteur oublié lit le mauvais dépôt sans erreur visible : table ci-dessus, leurres dans le dépôt du projet des tests (tranches 2 et 8).
- Garde d'écriture, zone de sécurité : relecture ligne à ligne (casse, chemins Windows, lien symbolique, `freePaths` explicites seulement côté projet, refus sur erreur).
- Tests qui liraient le vrai registre de la machine : chaque nouveau test fixe `CLAUDE_CONFIG_DIR` dans un dossier temporaire ; en mode projet, le registre ne sert qu'à l'avertissement du démarrage, donc les tests figés ne sont pas touchés.
- Environnement du bandeau (`hooks/band.mjs` passe `env: { CLAUDE_PROJECT_DIR }`) : si le moteur remplace l'environnement, `CLAUDE_CONFIG_DIR` est perdu ; essai réel en tranche 2, amendement ou limite documentée sinon (le mod reste sans logique, ADR 0002).
- Push qui bloque : variables sans invite, délai, `stdin` ignoré ; testé contre un serveur local qui répond 401.
- `.claude/settings.local.json` : fusion sans perte, refus d'un fichier versionné ou illisible, testés.
- Windows : chemins absolus et `samePath` ; non testable ici, à signaler en revue.
- Tranche 2 trop grosse : la scinder (2a résolution et `status --json`, 2b lecteurs) à la reconception si sa revue dépasse 15 minutes.
- ADR : modèle de FEAT-53 (en cours) ; numéros vérifiés sur toutes les branches avant d'écrire.
- La version se monte dans la tranche 11, avant la revue du chantier.
