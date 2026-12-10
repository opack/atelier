# Bilan : FEAT-100 Nettoyer les branches locales des chantiers terminés

## 1. Résumé
`atelier branches` juge chaque branche locale (supprimable, supprimable à la main, gardée, avec sa raison) et `--delete` supprime les supprimables ou les branches nommées ; la skill `/atelier:branches` propose le fetch, montre la liste et ne supprime qu'après confirmation. Une branche n'est supprimable que sur une preuve de contenu (ADR 0029), y compris quand la branche locale est seulement en retard sur sa distante. Cinq tranches, trois revues du chantier, version 0.30.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `branches-git.test.mjs` (chaque branche une fois, triées, aucune ref touchée) |
| AC-2 | livré | `merge-commit.test.mjs` (squash, commit de fusion, rebase, distante supprimée) |
| AC-3 | livré | `merge-commit.test.mjs`, `common.test.mjs` (fichier modifié, ajouté, supprimé, rétabli, renommé après la fusion) |
| AC-4 | livré | `branches.test.mjs`, `branches-git.test.mjs` (signé ou brouillon, `[gone]` compris) |
| AC-5 | livré | `branches.test.mjs` (branche d'intégration d'EPIC non clos) |
| AC-6 | livré | `branches.test.mjs`, `branches-git.test.mjs` (commits non poussés) |
| AC-7 | livré | `branches.test.mjs`, `branches-git.test.mjs` (chantier absent) |
| AC-8 | livré | `branches.test.mjs`, `branches-git.test.mjs` (sans chantier, contenue ou non) |
| AC-9 | livré | `branches.test.mjs`, `branches-git.test.mjs` (référence, défaut, courante, worktrees) |
| AC-10 | livré | `branches.test.mjs`, `branches-git.test.mjs` (chantier lu dans le nom) |
| AC-11 | livré | `branches.test.mjs`, `branches-delete.test.mjs` (suppression, refus en bloc) |
| AC-12 | livré | `branches.test.mjs`, `branches-git.test.mjs`, `branches-delete.test.mjs` (contrat JSON, `types/branches.d.ts`) |
| AC-13 | livré | `branches-git.test.mjs` (référence introuvable, compagnon) |
| AC-14 | livré | `branches-git.test.mjs`, `branches-delete.test.mjs` (aucune supprimable) |
| AC-15 | livré | vérifié par relecture de la skill aux revues 1 à 3 du chantier (`git fetch --no-prune`, confirmation, noms exacts) |
| AC-16 | livré | `branches.test.mjs`, `branches-delete.test.mjs` (chantier abandonné) |
| AC-17 | livré | `branches.test.mjs`, `merge-commit.test.mjs` (historique incomplet, chantier ambigu, dossier renommé) |
| AC-18 | livré | vérifié à la revue : amendement de l'AC-12 d'EPIC-73 (PR #68, #69, puis 8ad7d9d pour RD21) |
| AC-19 | livré | `branches-delete.test.mjs` (`-d` ou `-D` refusé par git) |
| AC-20 | livré | `branches.test.mjs`, `branches-remote-proof.test.mjs` (livrée par sa distante, `[gone]`, en avance, distante modifiée, distante locale, un seul `git log` par ref) |

Écarts : l'AC-20 a été ajouté pendant la revue du chantier (RD20), après la confrontation au dépôt réel (§7) : 17 branches livrées étaient gardées parce que la branche locale était en retard sur sa distante. Atelier ne sachant pas rouvrir une tranche après `slice: chantier`, il a été traité dans la revue du chantier (réouverture des tests, build). Le §7 (« fichiers différents ») de la spec date d'avant l'AC-20.

## 3. Choix techniques
- ADR 0029 : une branche ne se déclare supprimable que sur la preuve que son contenu est dans la branche de référence (dernier commit contenu, comparaison fichier par fichier au commit de fusion, ou ancêtre d'une ref qui le prouve), jamais sur le seul statut `done`.
- ADR 0025 (exception de coût) : une comparaison de contenu par ref rattachée à un chantier `done`, chaque ref lue une fois (cache partagé entre les deux passages, RB2).
- Fichiers comparés : ceux que touchent les commits propres de la branche (amendement OB1), pas le diff net ; un fichier illisible par `cat-file` (sous-module, saut de ligne, hors UTF-8) compte comme différent.
- Suppression : `-d` pour une branche sans chantier contenue (garde de git), `-D` pour une branche livrée, livrée par sa distante ou abandonnée ; table fermée qui lève sur une raison inconnue, drapeaux calculés avant la première suppression.
- Contrat JSON `schemaVersion: 1` (`types/branches.d.ts`), codes de raison fermés ; un code ajouté (`delivered-upstream`) ne change pas la version (ADR 0024 par analogie).
- « Dernier commit ancêtre de sa distante » lu dans `upstream:track` (`ahead` 0, pas `[gone]`) ; la ref de la distante lue dans `%(upstream)` (OB3 : une branche peut suivre une branche locale).
- La skill propose `git fetch --no-prune` : élaguer, même par `fetch.prune`, effacerait la preuve par la distante.

## 4. Éléments de code principaux
- `plugins/atelier/lib/branches.mjs` : règles du verdict (`judgeBranch`, dix règles dans l'ordre), chantier d'une branche, cibles de suppression, sorties texte.
- `plugins/atelier/lib/cli/branches.mjs` : `atelier branches` (lecture de git, deux passages de comparaison, `--delete`).
- `plugins/atelier/lib/merge-commit.mjs` et `lib/cli/merge-commit.mjs` : commit de fusion d'un chantier, comparaison de contenu (`contentDeliveries`, cache par ref).
- `plugins/atelier/types/branches.d.ts` : contrat JSON.
- `plugins/atelier/skills/branches/SKILL.md`, `site/reference/commandes.md`, `site/reference/limites.md`.

## 5. Pistes écartées
- Le statut `done` seul, ou `git branch -d` seul (inopérant avec le squash) : ADR 0029.
- Le diff net depuis la base commune : ne voit pas un fichier rétabli après la fusion (OB1).
- `-d` pour une branche livrée par sa distante (git revérifierait l'ancêtre) : gain théorique (OD21).
- Retirer `--prune` de `/atelier:list` et `/atelier:follow-ups` : touche d'autres usages, mis en suite (OD20).
- Réécrire le sujet du commit 8ad7d9d (`[EPIC-73]`) : périmerait les revues (RD27).

## 6. Dette assumée
- Le verdict vaut au moment de la commande : une branche qui avance entre le jugement et `git branch -D` est supprimée sans que son nouveau commit soit jugé (OD12, `limites.md`).
- Une fusion par rebase suivie d'un commit laisse la branche gardée (SD5) ; un enfant d'un EPIC à branche d'intégration est comparé à la branche de référence (SD3).
- Une branche en retard sur une distante déjà élaguée reste gardée (`limites.md`).
- Un fichier résolu par une fusion de la branche en gardant la version d'un seul parent n'est comparé que si un autre commit propre le touche (`--diff-merges=combined`, ADR 0029).
- Une branche égale à sa distante, de contenu différent, refait une comparaison inutile (OD22).
- Le choix de `-D` pour `delivered-upstream` n'est observable par aucun test : seule la table fermée le garantit.

## 7. Suites
- F1 : `/atelier:list` et `/atelier:follow-ups` lancent `git fetch --all --prune` et effacent les distantes qui prouvent une branche « livrée par sa distante » : décider s'ils doivent cesser d'élaguer (OD20).
- F2 : atelier ne sait pas rouvrir une tranche après la revue du chantier (`slice: chantier`) : une correction de fond trouvée à ce stade (RD20) se traite dans la revue elle-même ; prévoir une commande pour rouvrir une tranche.
- F3 : rejouer la confrontation §7 de l'AC-20 sur un clone complet du poste de l'utilisateur : les 16 branches en retard sur la tête de leur PR doivent sortir « livrée par sa distante ».
- F4 : `/supprimée/` dans `branches-delete.test.mjs` reconnaît aussi « non supprimée » : l'ancrer à la prochaine réouverture de ces tests (OD16).

## 8. Verdict de revue
Revues : tranche 1 (1), tranche 2 (3), tranche 3 (1), tranche 4 (3), tranche 5 (4), chantier (3). Aucun bloquant ouvert.

| Point | Traitement |
|---|---|
| RB1 | corrigé (5322765), test ajouté (171cf90) |
| RB2 | corrigé (3ed1e8d), test 5d8f229, ligne « Coût » de l'ADR 0029 |
| RD1 | exception acceptée (Didier, 2026-12-09) : étiquettes AC-16/AC-17 sur deux tests |
| RD2 | corrigé (5322765), tests ajoutés (171cf90, 42f3cb6) |
| RD3 | corrigé (e37f8f4) |
| RD4 | corrigé (3ee355f), tests ajoutés (dcac810) |
| RD5 | corrigé (3ee355f) |
| RD6 | corrigé (81d156d), reporté de la tranche 3 |
| RD7 | corrigé (6fd7d78) |
| RD8 | corrigé (dac19da) |
| RD9 | corrigé (dac19da) |
| RD10 | corrigé (dac19da) |
| RD11 | corrigé (b71f60a) |
| RD12 | corrigé (1b3ea22) |
| RD13 | corrigé (1b3ea22) |
| RD14 | corrigé (1b3ea22) |
| RD15 | corrigé (1b3ea22) |
| RD16 | corrigé (1b3ea22) |
| RD17 | corrigé (aa77b73) |
| RD18 | corrigé (aa77b73) |
| RD19 | corrigé (d4bdb7b) |
| RD20 | corrigé (d89f7c1), après spec amendée (a35e739) et tests 71e3bbf, 77d4ce2 |
| RD21 | corrigé (8ad7d9d, amendement de l'AC-12 d'EPIC-73) |
| RD22 | exception acceptée (Didier, 2026-12-10) : login de dépôt dans les fixtures |
| RD23 | corrigé (3cc97ee) |
| RD24 | corrigé (3ed1e8d) |
| RD25 | spec amendée (§2, accord de Didier) |
| RD26 | corrigé (3ed1e8d) |
| RD27 | exception acceptée (Didier, 2026-12-10) : sujet `[EPIC-73]` du commit 8ad7d9d |
| RD28 | corrigé (2e99dab) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-10
