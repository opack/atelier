# Bilan : FEAT-114 Monter la version à la clôture

## 1. Résumé
`/atelier:close` monte la version du projet, selon une politique déclarée dans `.claude/atelier.json` (clé `version`) ou l'argument donné pour ce chantier. Cette montée ne périme plus la revue. `atelier check-merge`, lancé par la CI, refuse la fusion du code d'un chantier pas encore clos.

Livré en cinq tranches, toutes relues. Deux points ne se constatent qu'après ce bilan : la montée de FEAT-114 lui-même (à la clôture) et l'étape de CI (sur sa PR).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : clé `version` invalide signalée, aucun commit neutre | livré | `version-bump.test.mjs` (9 tests, dont « status signale… » et « close-check le signale… ») ; `version-bump-decision.test.mjs` › « refuse une clé version dont … est invalide », « refuse une clé version invalide même quand il n'y aurait rien à monter » |
| AC-2 : un seul commit, des seuls fichiers montés | livré | `version-bump-command.test.mjs` › « un seul commit, des seuls fichiers montés », « monte et commite dans le dépôt de code… » |
| AC-3 : changement hors règle refusé et restauré ; commit de la commande nommé et laissé | livré | `version-bump-command.test.mjs` › « refuse et restaure quand la commande du projet change … », « garde les accents du message… », « refuse, en le nommant et sans le défaire, un commit fait par la commande du projet » |
| AC-4 : commande en échec, sans effet ou trop longue | livré | `version-bump-command.test.mjs` › quatre tests « sort en erreur… » |
| AC-5 : fichier déclaré déjà modifié | livré | `version-bump-command.test.mjs` › « refuse sans lancer la commande du projet quand un fichier déclaré est déjà modifié » |
| AC-6 : politique, `none`, niveau, clé absente, argument inconnu | livré | `version-bump-decision.test.mjs` › six tests, dont « sans argument, monte au cran de la politique du projet » et « refuse un argument inconnu… » |
| AC-7 : `SPIKE` et `EPIC` | livré | `version-bump-decision.test.mjs` › « rien à monter sans argument, et un niveau est refusé… » |
| AC-8 : chantier `done`, « déjà montée », montée reçue par fusion, `draft` et `abandoned` | livré | `version-bump-decision.test.mjs` › six tests. Le refus de `draft` et `abandoned` avec `none` n'a pas de test (RD6) |
| AC-9 : un commit neutre garde la revue à jour | livré | `version-bump-neutral.test.mjs` › « la revue reste à jour… » (quatre tests), « close-check et set-status done acceptent une montée de version après la revue » |
| AC-10 : tout autre changement périme la revue | livré | `version-bump-neutral.test.mjs` › « la revue est périmée… » (quatre tests), « close-check et set-status done refusent un autre champ modifié… », « seul un fichier changé par des commits neutres et par aucun autre est écarté… » |
| AC-11 : le commit reste du code pour la tranche, la garde TDD et l'étape suivante | livré | `version-bump-neutral.test.mjs` › « l'étape suivante compte la montée… », « une tranche dont le seul commit est une montée… », « une montée de version dans un fichier de test figé… » |
| AC-12 : `check-merge --base <ref>` | livré | `check-merge.test.mjs` (16 titres de test) ; 45 dernières fusions de `main` rejouées en revue : 44 acceptées, une refusée à raison (#58, montée sans chantier) |
| AC-13 : la skill monte après un `close-check` vert, avant `set-status done` | livré | relecture de la skill (revue 1 de la tranche 5) |
| AC-14 : étape de CI sur les PR | livré, à constater | étape relue et commande essayée en dépôt jetable ; à constater sur la PR de ce chantier |
| AC-15 : ce dépôt déclare la clé, `CLAUDE.md` à jour, montée `minor` | livré, montée à la clôture | relecture ; la montée est faite après le verdict et se lit dans le commit `chore(release)` |
| AC-16 : site | livré | relecture, `npm run build` et contrôle des liens verts |

Écarts par rapport à la spec signée, tous amendés avec accord : un commit de fusion n'est jamais neutre, un EPIC à branche d'intégration encore `signed` est refusé, rien n'est restauré quand la commande du projet a commité elle-même, une montée reçue par fusion ne compte pas.

## 3. Choix techniques
- ADR 0045 : une revue se prouve par l'historique git ; seule une montée de version déclarée ne la périme pas.
- La neutralité se juge sur le contenu du diff, commit par commit, jamais sur le sujet du commit : une montée faite à la main compte aussi.
- Le diff est lu octet par octet ; le message de refus, lui, vient d'une lecture en UTF-8.
- L'exclusion vaut pour le seul jugement de la revue (`reviewFacts`) : `codeFilesSince` n'est pas touché.
- `bump-version` compare deux instantanés de l'arbre, pris par un index séparé (`.atelier/bump-index`), et ne restaure que les chemins touchés.
- Atelier ne calcule aucune version : il lance la commande du projet et contrôle ce qu'elle a changé.
- Une clé `version` invalide est un avertissement de `close-check` et un refus de `bump-version`.
- `check-merge` lit le statut dans `HEAD`, pas sur le disque, et exige `--base`.

## 4. Éléments de code principaux
- `plugins/atelier/lib/version-bump.mjs` : validation de la clé, neutralité d'un diff, décision (politique, type, statut). À lire en premier.
- `plugins/atelier/lib/cli/version-bump.mjs` : commande `bump-version`, instantané, restauration, commits neutres depuis la revue.
- `plugins/atelier/lib/check-merge.mjs` et `lib/cli/check-merge.mjs` : décision et commande `check-merge`.
- `plugins/atelier/lib/cli/review.mjs` : `reviewFacts` écarte les commits neutres.
- `plugins/atelier/lib/cli/slices.mjs` : `codeCommitsWithFilesSince`, lecteur unique du log par commit, partagé avec le jugement des livrables d'une tranche.
- `plugins/atelier/skills/close/SKILL.md` : argument, étape de montée, remontée après `done`.
- `.github/workflows/tests.yml` : étape `check-merge` du job `tests`.

## 5. Pistes écartées
- Exempter les fichiers de version en entier : du code échapperait à la revue.
- Monter avant le bilan ou avant `close-check` : un refus laisserait une version déjà montée, ou la monterait deux fois.
- Un simple avertissement avant une fusion prématurée : il ne retient pas une fusion faite depuis GitHub.
- Restaurer quand la commande du projet a commité : l'ancienne version réapparaîtrait par-dessus ce commit.
- `git checkout --theirs` pour la remontée avec conflit : il efface sans bruit les autres changements du fichier (RD7).
- Faire retrouver un chantier clos par `bump-version` dans un clone neuf : trop lourd pour un échec visible et contournable (RD12).

## 6. Dette assumée
Limites acceptées, décrites dans `site/reference/limites.md` :
- La montée d'une dépendance dans un fichier déclaré passe pour une montée de version.
- Un numéro suivi d'un tiret et d'un texte est lu comme une préversion (OD2).
- Après la revue, une montée annulée par `git revert` fait répondre « déjà montée » (OD10).
- Une nouvelle revue après la montée peut faire monter deux fois : un numéro est sauté (M5).
- Un hook git du projet peut ajouter un fichier au commit de montée sans être signalé (OD7).
- Une restauration impossible laisse l'arbre modifié, avec une erreur (OD6).
- Dans un clone neuf, la remontée après `done` se fait sans `bump-version`, donc sans ses contrôles (RD12).
- `check-merge` n'est qu'indicatif vers `epic/**`, et indisponible en compagnon.

## 7. Suites
- F1 : deux chantiers parallèles montés du même cran livrent le même numéro sans conflit de fusion, et rien ne le signale (M6). `check-merge` pourrait avertir quand la base a déjà pris le numéro, c'est-à-dire quand aucun fichier de `version.files` ne figure dans le diff net de la PR.

## 8. Verdict de revue
Onze revues : tranches 1, 2, 3 et 5 en deux passages, tranche 4 en un, chantier en deux (la dernière sur 88753c0). Aucun bloquant.

| Point | Traitement |
|---|---|
| RD1. Fichier écarté sans preuve qu'une montée l'explique | corrigé (602e282), test ajouté (b023e37) |
| RD2. Deux lectures presque identiques du même `git log` | corrigé (602e282) |
| RD3. `patchOf` recopie `gitRaw` | corrigé (602e282) |
| RD4. Deux règles consignées sans test | test ajouté (b023e37) |
| RD5. Accents corrompus dans le message de refus | corrigé (174e1e8), test ajouté (97f9575) |
| RD6. AC-8 et le §2 en retard sur le code | spec amendée (dedae9e) |
| RD7. Remontée avec conflit : modification effacée sans bruit | corrigé (751d4e9) |
| RD8. Remontée sans rappel de pousser | corrigé (751d4e9) |
| RD9. Ancienne consigne dans `bump-version.mjs` | corrigé (751d4e9) |
| RD10. Sujet du commit d765925 sans `[FEAT-114]` | exception acceptée par l'utilisateur : contenu juste, commit déjà poussé |
| RD11. Mention de la montée perdue à la fusion de `main` | corrigé (4b92922) |
| RD12. Remontée impossible depuis un clone neuf | corrigé (4b92922) : sortie documentée |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
