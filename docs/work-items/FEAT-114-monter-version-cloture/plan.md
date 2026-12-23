# Plan : FEAT-114 Monter la version à la clôture

## Approche
Trois briques, chacune en module pur et module d'entrées / sorties (ADR 0026) :
1. **Neutralité** : une fonction pure lit le diff d'un commit et rend `{ from, to }` ou la raison du refus. `reviewFacts` garde son appel à `codeFilesSince` ; un second `git log` (hash, parents, fichiers) ne part que si la clé `version` est valide et qu'un des fichiers trouvés est dans `files`, et écarte les commits neutres un par un. `codeFilesSince` n'est pas touché, ce qui garantit AC-11 ; sans clé `version`, ni le comportement ni le coût ne changent.
2. **`bump-version`** : la même fonction juge le changement avant le commit, sur le diff entre deux arbres git pris avant et après la commande du projet par un index séparé (modèle : `workingTreeId`, `lib/cli/checks.mjs`). Cet instantané donne la liste des fichiers touchés, le diff à juger et la source de la restauration ; `git status` et des empreintes demanderaient plus de code pour le même résultat.
3. **`check-merge`** : un `git diff` depuis la merge-base, une lecture groupée des specs dans `HEAD`, une décision pure.

## Fichiers et couches touchés
- `plugins/atelier/lib/version-bump.mjs` (nouveau, pur) : validation de la clé, neutralité d'un diff, décision (politique, type, statut)
- `plugins/atelier/lib/cli/version-bump.mjs` (nouveau) : commits neutres depuis un commit, commande `bump-version`
- `plugins/atelier/lib/check-merge.mjs`, `lib/cli/check-merge.mjs` (nouveaux) : décision et commande `check-merge`
- `plugins/atelier/lib/cli/review.mjs` : `reviewFacts` écarte les commits neutres
- `plugins/atelier/lib/slices.mjs`, `lib/cli/slices.mjs` : lecture des commits avec hash et parents ; `codeFilesSince` inchangé
- `plugins/atelier/lib/cli/next-step.mjs`, `lib/cli/close.mjs` : signalement de la clé invalide, sur le modèle de `checksProblems` (hors `--band` et hors hook)
- `plugins/atelier/lib/cli/checks.mjs` : extraction du lancement d'une commande du projet (shell, délai, sortie tronquée), partagé avec `bump-version`
- `plugins/atelier/lib/cli.mjs` : deux entrées dans la table
- `plugins/atelier/skills/close/SKILL.md`, `skills/review/SKILL.md`, `templates/report.md` : étape de montée, phrases devenues fausses
- `.github/workflows/tests.yml`, `.claude/atelier.json`, `CLAUDE.md`, `README.md` : ce dépôt
- `site/` : les cinq pages d'AC-16, et `cycle/revue.md` si elle dit que tout commit périme la revue

À réutiliser : `resolveTemplate`, `buildCommitSubject`, `catFileBatch`, `workItemIdFromDirectoryName`, `hasIntegrationBranch`, `integrationBranchName`, `mergeBaseOf`, `reviewCodeFiles`, `samePath`. Ne pas ajouter `version` à `DEFAULT_CONFIG` : son absence a un sens.

## Tranches
1. Clé `version` (validation pure, signalée par `status` et `close-check`, jamais par un hook) et commit neutre exclu du seul jugement de la revue — AC couverts : AC-1, AC-9, AC-10, AC-11 — TDD : oui
2. `bump-version <level>` : lancement de la commande du projet, contrôle, commit ciblé, restauration — AC couverts : AC-2, AC-3, AC-4, AC-5 — TDD : oui
3. `bump-version` : politique, `none`, clé absente ou invalide, `SPIKE` et `EPIC`, « déjà montée », chantier `done`, refus sur `draft` et `abandoned` — AC couverts : AC-1, AC-6, AC-7, AC-8 — TDD : oui
4. `check-merge --base <ref>` — AC couverts : AC-12 — TDD : oui
5. Skill `close` et gabarit du bilan, ce dépôt (clé `version`, étape de CI, `CLAUDE.md`, `README.md`), site — AC couverts : AC-13, AC-14, AC-15, AC-16 — TDD : non

## Risques et points d'attention
- Tranches 1 (neutralité) et 2 (restauration), à relire ligne à ligne : une neutralité trop large fait échapper du code à la revue, une restauration fautive perd du travail non commité.
- Tranche 1, lecture du diff : `git diff-tree -p -U0 --no-renames --no-ext-diff --no-textconv` ; compter les lignes d'après les en-têtes `@@`, pas d'après les préfixes ; non neutres : changement de mode, fichier ajouté ou supprimé, binaire, saut de ligne final modifié, passage CRLF / LF ; comparer des numéros entiers (`1.2.3` n'est pas dans `11.2.3`).
- Tranche 1, tests : ceux d'AC-11 et une partie d'AC-10 passent avant l'implémentation (non-régression), à annoncer au relecteur de tests. AC-11 se teste sur `codeCommitted`, pendant une tranche, sans commit revu : après le commit revu, un commit neutre laisse la revue à jour (AC-9).
- Tranche 2, commande qui commite elle-même (`npm version` crée un commit et un tag) : comparer `HEAD` avant et après, sortir en erreur en nommant le commit, ne jamais réécrire l'historique ; le site recommande `--no-git-tag-version`.
- Tranche 2, `git commit` refusé (hook du projet, fusion en cours, signature) : restaurer aussi ; si la commande a indexé des fichiers de `files`, restaurer l'index.
- Tranche 2, limites à documenter : les fichiers ignorés par git ne sont pas vus ; une restauration peut normaliser les fins de ligne ; le délai maximal tue le shell, pas forcément ses processus enfants (comme `checks`).
- Tranche 4 : amender d'abord la spec (EPIC à branche d'intégration encore `signed`, références d'ADR), voir `decisions.md`.
- Tranche 5, `.claude/atelier.json` : l'agent ne peut pas modifier ce fichier ; l'utilisateur ajoute la clé à la main, avant la revue du chantier (le fichier compte comme du code).
- Tranche 5, CI : passer `github.base_ref` par une variable d'environnement, jamais dans le texte de `run:` (l'exemple du site aussi). Le job `tests` reste rouge sur la PR tant que le chantier n'est pas clos : c'est voulu.
- Tranche 5, skill `close` : rappeler les valeurs admises de l'argument dès le départ (la CLI reste juge) ; si `bump-version` échoue, ne pas passer à `set-status done`. Remontée après `done` avec conflit : si le conflit ne porte que sur la ligne de version, `git merge --abort`, puis `git merge -X theirs`, et relancer `bump-version` (RD7).
- Tranche 5, `reference/limites.md` : dire aussi qu'un numéro suivi d'un tiret et d'un texte (`outil-1.2.3-linux.tgz`) est lu comme une préversion (OD2).
- Tranche 5, `reference/limites.md` : dire aussi qu'un hook git du projet qui indexe un fichier l'ajoute au commit de montée, sans que `bump-version` le signale (OD7).
- Tranche 5, `reference/limites.md` : reprendre les limites de la tranche 2 ci-dessus (fichier ignoré et non suivi ni vu ni restauré, même déclaré ; fins de ligne normalisées avec `core.autocrlf` ; processus enfant qui survit au délai).
- Tranche 5, `reference/configuration.md` : ajouter `bump-index` au tableau du contenu de `.atelier/`, à côté de `gate-index`.
- Tranche 5, `reference/limites.md` : dire aussi qu'après la revue, une montée s'annule par `git reset` et non par `git revert`, et qu'une dépendance montée dans un fichier déclaré fait répondre « déjà montée » (OD10).
- Tranche 5, skill `close` : sans argument reçu, lancer `bump-version` sans argument, jamais avec une chaîne vide, refusée comme niveau inconnu.
- Tranche 5, `reference/configuration.md` : documenter la clé `versionProblems` de `status --json`, comme `checksProblems` (revue 1).
- Tranche 5, `reference/commandes.md` et `projet/installation.md` : `--base` de `check-merge` attend un nom de branche (`origin/main`), pas un hash.
- AC-14 et la fin d'AC-15 ne se vérifient que sur la PR et à la clôture : la revue du chantier le note.
- Clôture de FEAT-114 : après la montée, lancer aussi `set-status done` et tout `close-check` par la CLI de la branche (`node plugins/atelier/bin/atelier …`) ; celle de `main` (ADR 0008) verrait la montée comme du code et refuserait.
- Coût : la montée change l'arbre, donc `set-status done` relance tous les contrôles (ADR 0027).
