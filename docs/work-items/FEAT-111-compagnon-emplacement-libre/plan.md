# Plan : FEAT-111 Compagnon à n'importe quel emplacement, y compris dans le projet

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

La racine d'atelier est testée avant celle du code (`locateFile`) : un fichier du compagnon rangé dans le projet est un document d'atelier, les autres chemins `.atelier/**` restent de l'état. Une règle pure d'emplacement (`placementProblem`, nouveau `lib/companion-place.mjs`, faits collectés par `lib/cli/companion-place.mjs` : arbre, `git check-ignore -v`, `.atelier` lui-même, dossier git, worktrees liés, fichiers suivis, liens entre racine et compagnon) sert à `register`, à la préparation et à la résolution ; la copie principale vient d'une fonction pure `mainCopyOf`. Le mode compagnon se lit dans la configuration (`config.mode`) au lieu d'être déduit d'un dossier de chantier hors du projet. Trois sous-commandes de la CLI (ADR 0026) : `atelier companion prepare`, `create` (configuration sur l'entrée standard, robuste aux guillemets des contrôles) et `clone` (sans invite, 60 s, via `NO_PROMPT_ENV` et `runGit` déplacés de `commit-docs.mjs` vers `lib/cli/common.mjs`).

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/companion.mjs` : ordre de `locateFile`, `decideRoots` (compagnon dans l'arbre ignoré ou inutilisable), `copyState` et `copyNotice` avec `inTree`.
- `plugins/atelier/lib/companion-place.mjs` (nouveau, pur) : `placementProblem`, `mainCopyOf`, ligne d'exclusion ancrée, masquage des identifiants d'une adresse.
- `plugins/atelier/lib/cli/companion-place.mjs` (nouveau) : collecte des faits d'emplacement.
- `plugins/atelier/lib/cli/companion-prepare.mjs` (nouveau) : `prepare` (hors de `companion-place.mjs` : cycle d'import avec `companion-roots.mjs`, voir decisions.md).
- `plugins/atelier/lib/cli/companion-create.mjs` (nouveau) : `create` et `clone`.
- `plugins/atelier/lib/cli/companion.mjs`, `lib/cli/companion-roots.mjs`, `lib/cli/next-step.mjs` : `register`, `setup`, résolution, `copyConfigured`, démarrage.
- `plugins/atelier/lib/cli/conventions.mjs`, `slices.mjs`, `close.mjs`, `follow-ups.mjs` : mode compagnon lu dans la configuration.
- `plugins/atelier/lib/cli/commit-docs.mjs` → `lib/cli/common.mjs` : `NO_PROMPT_ENV`, `runGit` avec délai.
- `plugins/atelier/skills/init/SKILL.md` : emplacement par défaut, `prepare`, `create`, `clone`, rappel du remote, contrôles qui parcourent tout le dossier, plus de `git add -A`.
- Tests (nouveaux, rien n'est ajouté à `companion-roots.test.mjs` ni à `write-guard-companion.test.mjs`, proches de 400 lignes) : `test/companion-place.test.mjs`, `test/companion-tree.test.mjs`, `test/companion-create.test.mjs`, `test/docs-companion.test.mjs`.
- Site : `site/projet/compagnon.md`, `site/reference/commandes.md`, `site/reference/configuration.md`, `site/projet/installation.md`, `site/reference/limites.md`.
- `plugins/atelier/.claude-plugin/plugin.json` : `npm run version:minor` en dernière tranche.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. Enregistrer et résoudre un compagnon ignoré dans l'arbre (`register` accepte un dossier ignoré et refuse un dossier non ignoré ; résolution d'un compagnon ignoré, ou inutilisable quand il ne l'est plus, motif avec « distinct ») — AC couverts : AC-1, AC-2, AC-3 — TDD : oui
2. Emplacements interdits et projet déplacé (`placementProblem`, `mainCopyOf`, `.atelier` lui-même, dossier git, fichiers suivis, liens, worktree lié, casse ; motif d'un compagnon introuvable qui propose `register`) — AC couverts : AC-2, AC-3 — TDD : oui
3. Racine d'atelier d'abord : garde, listes de code et mode compagnon lu dans la configuration — AC couverts : AC-5, AC-6 — TDD : oui
4. Configuration de la copie dans l'arbre et worktree lié (`copyState`, `copyNotice`, `setup`, démarrage) — AC couverts : AC-7, AC-8 — TDD : oui
5. Préparation de l'emplacement et squelette d'un compagnon neuf (`atelier companion prepare`, `atelier companion create`) — AC couverts : AC-4, AC-12 — TDD : oui
6. Clonage d'un compagnon existant (`atelier companion clone`) — AC couverts : AC-9 — TDD : oui
7. Skill `/atelier:init`, site et version minor — AC couverts : AC-10, AC-11 — TDD : oui

## Risques et points d'attention
<!-- - risque : parade -->

- Garde : l'ordre des racines ne doit pas libérer `.atelier/**` hors du compagnon : tests positifs et négatifs en tranche 3, relecture ligne à ligne.
- Retrait d'un clone ou d'une création ratée : ne vider qu'un dossier vérifié vide avant l'opération, jamais un chemin calculé autrement ; sous Windows, `rmSync` avec `maxRetries` et un message qui nomme le dossier à vider.
- `git check-ignore -v` rend la dernière règle qui décide (un `.gitignore` passe avant `info/exclude`) : une ligne ancrée peut s'ajouter en plus, sans danger et sans doublon ; une négation est rattrapée par le second jugement.
- `git check-ignore` à travers un lien sort en erreur : traiter l'erreur comme un refus, jamais comme « ignoré ».
- Tests figés de FEAT-52 : aucun à modifier ; `companion-roots.test.mjs` l. 316-337 exige « distinct » et le chemin dans le motif, l. 141-187 le chemin du dossier absent ; `companion.test.mjs` l. 103, 161, 173 gardent leurs refus (le contrôle « non ignoré » doit marcher sur un chemin absent) ; `inTree` vaut `false` par défaut pour `companion-copy` et `next-step-companion`.
- Tranche 3 : une partie des tests de listes de code passe dès l'écriture (git ne liste pas un dossier ignoré) : le signaler au gel, et tester aussi `notes/companion/` pour ne pas être masqué par `nonCodePaths`.
- `findProjectRoot` après un `cd` dans le compagnon le prend pour un projet atelier : la skill passe par `git -C` et des chemins absolus.
- Tranche 3 : ranger d'abord les tests des emplacements interdits par comportement (RD5 de la revue de la tranche 2, voir decisions.md).
- Tranche 4 : ranger d'abord par domaine, à l'identique, les tests de `companion-tree-code.test.mjs` (RD7 de la revue de la tranche 3, voir decisions.md).
- Tranche 6 : ranger d'abord, à l'identique, les tests de `companion-prepare.test.mjs` et `companion-create.test.mjs` par comportement (describe sans OD, imports fusionnés) ; le test `[x]` en double ne se retire qu'avec l'accord de Didier (RD12 de la revue 1 de la tranche 5, voir decisions.md).
- Tranche 7 : écrire dans les limites du site qu'un compagnon atteint par un lien de l'arbre du projet vers l'extérieur est refusé et se réenregistre par son chemin réel (RD4).
- Tranche 7 : élargir la limite du site (projet/compagnon.md) : une commande ssh qui n'est pas OpenSSH, en `core.sshCommand` comme en `GIT_SSH_COMMAND`, fait échouer le push et le clonage (OD33 de la tranche 6, voir decisions.md).
- Tranche 7 : ranger d'abord, à l'identique, les tests du clonage par comportement (`companion-clone-arguments.test.mjs` réparti entre un fichier des commandes ssh et `companion-clone.test.mjs`, imports inutilisés retirés, `preparedProject` partagé, refus de `create` réunis) (RD21 de la revue 1 de la tranche 6, voir decisions.md).
- Adapter un contrôle du client (SD17) se fait dans les `checks` de la configuration du compagnon, jamais dans un fichier du client.
- Coût des tests : CLI dans le processus (ADR 0033) sauf `create` (entrée standard) ; surveiller `npm run measure:tests`.
- ADR 0039 : accepté par `/atelier:adr` avant la clôture, hors tranche.
