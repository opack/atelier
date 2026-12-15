# Bilan : FEAT-111 Compagnon à n'importe quel emplacement, y compris dans le projet

## 1. Résumé
Le compagnon (documents d'atelier hors du git du projet) peut désormais vivre dans un dossier du projet que git ignore, `.atelier/companion/` de la copie principale par défaut, en plus d'un emplacement à côté du projet. La CLI prépare l'emplacement (`atelier companion prepare`), crée le squelette (`create`) ou clone un compagnon existant (`clone`), refuse les emplacements dangereux, et distingue partout la racine du code de la racine d'atelier. Livré en 7 tranches, TDD, version 0.36.0, ADR 0039 accepté (remplace 0016).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 enregistrement d'un compagnon ignoré dans le projet | livré | `companion-tree.test.mjs` |
| AC-2 refus d'un dossier non ignoré et des emplacements interdits, casse | livré (amendé le 2026-12-15, RD28) | `companion-tree-places.test.mjs`, `companion-place.test.mjs`, `companion-tree.test.mjs` |
| AC-3 compagnon de l'arbre qui cesse d'être ignoré : inutilisable | livré | `companion-tree-places.test.mjs`, `companion-place.test.mjs`, `companion-tree.test.mjs` |
| AC-4 préparation de l'emplacement (défaut copie principale, exclusion ancrée) | livré | `companion-prepare.test.mjs` |
| AC-5 garde : spec signée du compagnon de l'arbre protégée | livré | `write-guard-companion-tree.test.mjs` |
| AC-6 fichiers du compagnon jamais comptés comme code | livré | `stop-hook`, `review-companion`, `checks`, `conventions-companion`, `follow-ups-companion`, `common`, `companion-tree-code` |
| AC-7 configuration de la copie qui contient le compagnon | livré | `companion-copy.test.mjs`, `next-step-companion.test.mjs` |
| AC-8 worktree lié : comportement inchangé | livré | `companion-copy.test.mjs`, `next-step-companion.test.mjs`, `write-guard-companion-tree.test.mjs` |
| AC-9 clonage borné, sans invite, identifiants masqués | livré | `companion-clone.test.mjs`, `companion-clone-ssh.test.mjs`, `remote.test.mjs` |
| AC-10 consignes de `/atelier:init` en compagnon | livré | `docs.test.mjs` |
| AC-11 site, ADR 0039 accepté, 0016 remplacé | livré, vérifié en revue | revue du chantier ; `npm run build` du site réussi ; `atelier adr list` (0039 en vigueur, 0016 dans `superseded/`) |
| AC-12 création du squelette par la CLI, échec sans reste | livré | `companion-create.test.mjs` |

Écarts : spec amendée en cours de route (ordre de `prepare` RD9, refus de `create` RD10/RD18, clonage refusant comme `create`, supervision passée à light après la tranche 2, message d'AC-2 RD28), chaque fois avec l'accord de Didier.

## 3. Choix techniques
- ADR 0039 : le compagnon tient les documents d'atelier hors du git du projet, à côté du projet ou dans un dossier qu'il ignore (remplace 0016).
- « Ignoré » jugé par git (`check-ignore` sur `./<chemin>/` depuis la racine canonique) ; un fait que git ne peut établir vaut refus.
- Exclusion posée seulement dans `info/exclude`, ligne ancrée, sauf si une source indépendante de la branche couvre déjà le dossier.
- Règle d'emplacement pure (`placementProblem`), faits collectés à part (`placementOf`), jugée aussi contre la copie principale depuis un worktree lié.
- Racine d'atelier testée avant celle du code pour un compagnon dans l'arbre ; mode compagnon lu dans la configuration.
- Création et clonage par la CLI (configuration sur l'entrée standard), jamais par l'outil d'écriture de l'agent.
- Environnement des commandes git distantes par la fonction pure `remoteEnvironment` (ordre ssh, `BatchMode`, bornes de lenteur au clonage).

## 4. Éléments de code principaux
- `lib/companion-place.mjs` : `placementProblem`, `mainCopyOf`, `defaultCompanionPlace`, `anchoredExcludeLine`.
- `lib/cli/companion-place.mjs` : faits de git (`ignoredByGit`, `repositoryLayout`, `pathspec`), `placementOf`, `registrationProblem`.
- `lib/cli/companion-prepare.mjs` : `atelier companion prepare`.
- `lib/cli/companion-create.mjs` : `atelier companion create` et `clone` (`cloneCompanion`, `CLONE_LIMIT_MS`, `emptiedPlace`).
- `lib/companion.mjs` (`insideTree`, `copyState`), `lib/cli/companion-roots.mjs` (`companionInTree`, résolution des deux racines).
- `lib/remote.mjs` : `remoteEnvironment`, `maskedAddress`, `NO_PROMPT_ENV`.
- `lib/common.mjs` : `projectDocumentPath`.
- `skills/init/SKILL.md` (variante compagnon C1 à C7), `site/projet/compagnon.md`.

## 5. Pistes écartées
- Statu quo de l'ADR 0016 (compagnon toujours hors de l'arbre) ; compagnon dans `.atelier/` lui-même ; documents ignorés sans git (ADR 0039).
- Faire poser l'exclusion par `register` : un enregistrement reste une écriture du registre seule.
- Créer le compagnon par l'outil d'écriture de l'agent : la garde le refuserait dans l'arbre.
- Aligner dès maintenant `create` et `clone` sur la sévérité de `prepare` (OD26, OD47) : hors tranche, en suite.
- Hors périmètre : un compagnon par worktree, le déplacement outillé d'un compagnon existant (marche manuelle documentée).

## 6. Dette assumée
- Depuis un worktree lié, un compagnon de la copie principale qui cesse d'être ignoré n'est pas détecté (limite documentée).
- Un lien de l'arbre vers l'extérieur est refusé : un compagnon FEAT-52 de ce type devient inutilisable (cas très rare, RD4).
- Pas de copie principale pour un sous-module ou un dossier git séparé : l'emplacement par défaut est refusé, un emplacement explicite est demandé.
- La commande `git clone` à lancer à la main ne protège que les espaces (`$`, `"`, `&` non protégés).
- Un secret qui contient un `/`, `?`, `#` ou une espace bruts n'est pas masqué (git le lit alors comme un chemin).
- Un `.claude/settings.local.json` créé après `setup` dans une copie qui contient le compagnon apparaît non suivi (RD8, option B réduite).
- `lib/common.mjs` est à 400 lignes, `test/commit-docs.test.mjs` à 397, `test/companion-tree-places.test.mjs` à 390 : le prochain ajout scinde.
- Plusieurs commits de la branche portent l'ID du parent EPIC-14 (exception RD2).

## 7. Suites
- F1 : `atelier check-commits` accepte un commit de documents qui porte l'ID du parent (`rel_parent`) (RD2).
- F2 : aligner `create` et `clone` sur `prepare` (refus et souplesses identiques) (OD26, OD47).
- F3 : `atelier companion prepare` dit si l'emplacement est dans l'arbre du projet et s'il a posé une exclusion ; la skill init s'y fie au lieu de juger le chemin elle-même (RD32, ADR 0026).
- F4 : la skill init prévient, en proposant `.atelier/companion/`, du risque d'emporter le compagnon dans un artefact du client (`npm pack`, `COPY . .`) ; seuls le site et les contrôles le disent.
- F5 : tester l'acceptation d'un ADR dans un compagnon rangé dans l'arbre (AC-5 ne couvre que la spec).
- F6 : en mode compagnon, fusionner les deux `rev-parse` par hook (`repositoryRoots`, `repositoryLayout`).
- F7 : retirer les imports inutilisés de `test/companion-tree-code.test.mjs` (reste de RD7) à la prochaine réouverture.

## 8. Verdict de revue
Revues des tranches 1 à 7 validées (tranche 4 par l'IA en supervision light, les autres par Didier), puis revue du chantier (deux revues : 0 bloquant) validée par Didier le 2026-12-15, commit revu 70a2480.

| Point | Traitement |
|---|---|
| RD1 | corrigé (6cc6272) |
| RD2 | exception acceptée (Didier, 2026-12-10) : commits de documents d'EPIC-14 ; suite F1 |
| RD3 | corrigé (17418e9) |
| RD4 | corrigé (fc88f32) : limite documentée |
| RD5 | corrigé (d87a8f5), reporté de la tranche 2 |
| RD6 | corrigé (937a8f3) |
| RD7 | corrigé (abb8e03), reporté de la tranche 3 |
| RD8 | corrigé (ffcf6f7) |
| RD9 | spec amendée (72942d2) |
| RD10 | corrigé (cfcfc04) |
| RD11 | corrigé (5a8bdf7) |
| RD12 | corrigé (8d32806), reporté de la tranche 5 |
| RD13 | corrigé (01feba2) |
| RD14 | corrigé (01feba2), test ajouté (d50cd88) |
| RD15 | corrigé (01feba2) |
| RD16 | corrigé (01feba2) |
| RD17 | corrigé (17bca23) |
| RD18 | spec amendée (d7018dd) |
| RD19 | corrigé (2d47240) |
| RD20 | corrigé (2d47240) |
| RD21 | corrigé (c9d0ada), reporté de la tranche 6 |
| RB1 | corrigé (30c4650) |
| RD22 | corrigé (2537ed9) |
| RD23 | corrigé (2537ed9) |
| RD24 | corrigé (2537ed9) |
| RD25 | corrigé (2537ed9) |
| RD26 | corrigé (2537ed9) |
| RD27 | corrigé (30c4650) |
| RD28 | spec amendée (d608138), corrigé (3514fb4) |
| RD29 | corrigé (354c7b6) |
| RD30 | corrigé (2f664d4) |
| RD31 | corrigé (354c7b6) : build du site et mesure consignés |
| RD32 | reporté : suite F3 |
| RD33 | test ajouté (c69c7a0) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-15
