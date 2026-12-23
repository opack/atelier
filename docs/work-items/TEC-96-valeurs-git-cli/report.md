# Bilan : TEC-96 Valeurs git des skills et du reviewer rendues par la CLI

## 1. Résumé
Les valeurs que les skills et le reviewer tiraient encore de git sont maintenant rendues par la CLI : remote, branche par défaut, bases et EPIC ouverts, état du dépôt, nature d'un diff de spec, mesures de taille et de fusions. Une seule règle désigne le remote et la branche par défaut, sans `origin` en dur (ADR 0028), et la vue d'ensemble la suit aussi (ADR 0041, qui remplace l'ADR 0025). 6 tranches, version 0.31.0, 1 820 tests verts en local.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Tenu : relevé des 15 doublons et règles retenues, première entrée de `decisions.md` (e9e8b15), commitée avant le code | Revue (tranche 1) |
| AC-2 | Tenu : la règle du remote est appliquée par `list --ready`, `check-commits`, `set-reviewed`, `close-check`, `base`, `remote`, `branches`, `new-tests`, `follow-ups close` ; `grep` : seul `DEFAULT_REMOTE` dans `lib/` | `remote.test.mjs`, `remote-git.test.mjs`, `remote-command.test.mjs`, `integration-base*.test.mjs`, `branches-git.test.mjs` |
| AC-3 | Tenu : chaque entrée de l'inventaire de TEC-95 appelle la commande (`remote`, `base`, `use --json`, `repo-state`, `review-measures`) ; `fetch --all` reste en prose, avec sa raison (relevé 9) ; existence d'une branche d'EPIC laissée au jugement de git (RD45) | `integration-base*.test.mjs`, `pointer-use.test.mjs`, `repo-state.test.mjs`, revue du chantier |
| AC-4 | Tenu : `agents/reviewer.md` lit `atelier review-measures --json --base <commit>` | `review-measures.test.mjs` (renommé, ajouté, supprimé, binaire, fusion de la branche par défaut, fusion d'un enfant, base sans ancêtre commun) |
| AC-5 | Tenu : comparaison prose / code avec ses tests dans `review.md` (tranche 2, tranche 5 par RD36, tranches 3 et 4 par RB2) | Revue |
| AC-6 | Local : 1 820 / 1 820 ; CI de la PR à vérifier (Linux et Windows, Node 22 et 24) | `npm test` |
| AC-7 | Tenu : ADR 0028 accepté le 2026-12-10, avec l'ADR 0041 qui remplace l'ADR 0025 (relecture critique AB1) | `atelier adr list` |

Écarts : la tranche 1 (relevé et ADR seuls) a été fusionnée avec l'ex-tranche 2, puisqu'une tranche de documents ne se valide pas (règle FIX-48) : le plan passe à 6 tranches. La forme `atelier base` sans `--json` a été retirée (RD24), avec 5 tests figés convertis. Un test figé de FEAT-100 a été aligné sur l'ADR 0028 (choix Didier).

## 3. Choix techniques
- ADR 0028 : le remote et la branche par défaut d'un dépôt sont désignés par une seule règle de la CLI.
- ADR 0041 : la vue d'ensemble juge dans la branche de base ou de référence, désignée par la règle du remote (remplace l'ADR 0025).
- Trois sorties JSON rangées par usage, plutôt qu'une commande fourre-tout : `atelier remote --json` (fetch, push), `atelier base --json` (bases, points de départ, EPIC ouverts), `atelier repo-state --json` et `atelier review-measures --json`.
- Absence de choix rendue comme une valeur (`remote: null` et la liste des remotes), jamais comme une erreur levée. Seules les commandes qui ont besoin du remote pour juger refusent (RD46).
- Remotes et branche par défaut lus une fois par racine et par appel de `main`, caches vidés à chaque appel (ADR 0033).
- `use --json` : git juge si la spec a changé (`hash-object --path`, filtres CRLF compris), pas une comparaison de texte.

## 4. Éléments de code principaux
- `lib/remote.mjs` : la règle pure (`remoteChoice`, `defaultBranchCandidates`, `remoteRefusalMessage`, `pushPlan`, `defaultBranchUnknownAdvice`). À lire en premier.
- `lib/cli/remote.mjs` : les lectures de git de la règle (`remotesOf`, `remoteOfBranch`, `defaultBranchRemote`, `defaultBranchUnknownDetail`).
- `lib/cli/remote-command.mjs` : `atelier remote --json`.
- `lib/cli/integration.mjs` et `lib/integration.mjs` : `atelier base --json`, `baseRefChoiceOf`, `openIntegrationEpics`, `integrationRefChoice`.
- `lib/repo-state.mjs`, `lib/cli/repo-state.mjs` : `atelier repo-state --json` (`uncommittedCode` selon la règle de `set-reviewed`, `pushed`, configuration du compagnon).
- `lib/review-measures.mjs`, `lib/cli/review-measures.mjs` : mesures du reviewer.
- `lib/pointer.mjs` (`specCommitDecision`), `lib/cli/pointer-use.mjs` : `atelier use --json`.
- Prose : `skills/new`, `use`, `review`, `close`, `plan`, `init`, `follow-ups`, `list`, `write-tests`, `agents/reviewer.md` ; site : `reference/commandes.md`, `reference/limites.md` (« Le remote et la branche par défaut »).

## 5. Pistes écartées
- Une commande fourre-tout `atelier git-values` : elle mêlait quatre domaines dans un module vite au-delà de 400 lignes.
- Demander à l'utilisateur quel remote prendre, ou ajouter une clé de configuration (ADR 0028, RD20, RD5).
- Garder le repli sur les branches locales `main` et `master` quand un remote existe (ADR 0011).
- Faire refuser `set-reviewed` et `close-check` dès que le remote n'est pas choisi (RD46) : plus strict, sans cas réel.
- Un champ d'existence de la branche d'EPIC dans le JSON : git le juge en agissant (RD45).
- Ajouter le remote au modèle de la vue d'ensemble dans ce chantier (RD41) : le renvoi à `list --ready` suffit pour l'instant.

## 6. Dette assumée
- `remote.pushDefault` et `branch.<b>.pushRemote` ne sont pas lus : dans un fork triangulaire, atelier pousse sur le remote suivi (coût de l'ADR 0028).
- `integrationRefChoice` garde `DEFAULT_REMOTE` en valeur par défaut, pour le seul test figé FEAT-47 AC-14.
- `integrationAction('missing')` conseille `git fetch` sans nommer le remote.
- Une branche d'EPIC présente sur plusieurs remotes fait échouer `git switch` (« matched multiple ») sans prose dédiée : l'erreur reste visible.
- `set-reviewed` et `close-check` passent sans vérifier la règle « tranche vide » en tranche 1 quand la branche par défaut est inconnue (RD46).

## 7. Suites
- F1 : ajouter `remote` à la cause `base-unavailable` du modèle de la vue d'ensemble, pour que la page donne la commande complète (RD41 ; sans incrémenter `schemaVersion`, ADR 0024).
- F2 : factoriser le choix de la ref d'une branche d'intégration, codé deux fois (`integrationBase` de `lib/cli/ready.mjs` et `integrationRefs` / `baseRefChoiceOf` de `lib/cli/integration.mjs`), avec un test d'existence injectable ; à faire par TEC-102, qui touche ce code (RD47).
- F3 : la fin de `/atelier:review` doit conseiller de repartir d'un contexte propre, comme `plan` et `write-tests`, et `site/agent/sessions.md` doit lister ces étapes.
- F4 : les commentaires de `lib/relations.mjs`, `lib/overview.mjs`, `lib/cli/merge-commit.mjs` et de `test/branches-remote-proof.test.mjs` et `test/overview-command.test.mjs` citent l'ADR 0025, remplacé par l'ADR 0041.

## 8. Verdict de revue
Revues de tranche : tranche 1 en 4 revues, tranches 2 à 5 en 2 ou 3 revues, tranche 6 en 2 revues ; revue du chantier en 2 revues (la seconde sans point). Un seul bloquant par revue au plus (RB1, RB2), tous deux corrigés.

| Point | Traitement |
|---|---|
| RB1 | corrigé (bcc38a7) : `slice_tdd` de la tranche 1 |
| RB2 | corrigé : relevé AC-5 des tranches 3 et 4 dans `review.md` (83a7e0e) |
| RD1 à RD12 | corrigés (febc089, bcc38a7) : relevé et ADR 0028 de la tranche 1 |
| RD13, RD14 | corrigés (240ca52) |
| RD15 | corrigé (entrée de `decisions.md`) |
| RD16 | test ajouté (cf83737) |
| RD17, RD18 | corrigés (6e7242c, test 6b2845c), reportés de la tranche 1 |
| RD19 | corrigé (927e3d4), reporté de la tranche 3 |
| RD20 | corrigé (c3f5708) |
| RD21 | corrigé (entrée de `decisions.md`) |
| RD22 | corrigé (927e3d4), reporté de la tranche 3 |
| RD23 | corrigé (b0ffdcd, test 830bca8), reporté de la tranche 3 |
| RD24 | corrigé (b0ffdcd, tests 830bca8 et 1e3c512), reporté de la tranche 3 |
| RD25 | corrigé (828a180) |
| RD26 | corrigé (9bb4be5) |
| RD27 | corrigé (47a3209) |
| RD28 | corrigé (e01bc3d), reporté de la tranche 4 |
| RD29, RD30 | corrigés (47a3209) |
| RD31 | corrigé (cd3930a) |
| RD32 | corrigé (e01bc3d), reporté de la tranche 4 |
| RD33, RD34, RD35 | corrigés (824480c) |
| RD36 | corrigé (relevé AC-5 de la tranche 5) |
| RD37 | corrigé (ba5b4b2), reporté de la tranche 5 |
| RD38, RD39 | corrigés (32d98ae) |
| RD40 | test ajouté (`branches-git.test.mjs`) |
| RD41 | corrigé (32d98ae) ; ajout du remote au modèle : suite F1 |
| RD42 | corrigé (32d98ae) |
| RD43 | test ajouté (39844e0) |
| RD44 | corrigé (68e631f) |
| RD45 | corrigé (d35430e, d01d79a) |
| RD46 | corrigé (d01d79a) |
| RD47 | reporté : suite F2, pour TEC-102 |
| RD48 | corrigé (d35430e) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-10
