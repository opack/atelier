---
id: FEAT-100
type: FEAT
title: Nettoyer les branches locales des chantiers terminés
status: draft
tdd: yes
branch: feat/FEAT-100-nettoyer-branches-locales
created_at: 2026-12-08
signed_by:
signed_at:
rel_parent: EPIC-73
rel_depends_on: FEAT-86
---

# FEAT-100 Nettoyer les branches locales des chantiers terminés

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Quand un chantier est terminé, l'utilisateur supprime son worktree (dans Orca), mais la branche locale reste. Ce dépôt en accumule : au 2026-12-08, `git branch -vv` en montre une vingtaine marquées `[gone]`, dont quinze de chantiers `done` sur la branche par défaut.

Ce n'est pas que du désordre : atelier lit les chantiers sur toutes les branches (`workItemIndex`, `lib/cli/relations.mjs`), et une vieille branche qui porte un ancien `rel_parent` fait apparaître un enfant fantôme à la clôture d'un EPIC.

Les PR sont fusionnées par squash : `git branch -d` refuse la suppression, et `git branch -D` ne protège rien. La sécurité ne peut venir que d'atelier : le statut du chantier sur la branche de référence, et la preuve que le contenu de la branche y est.

L'EPIC-73 a déjà défini quand une ref est supprimable (AC-12) et prévoyait de la signaler seulement (FEAT-91, lot 6), toute suppression étant hors périmètre. Ce chantier porte cette règle, l'étend (exclusions motivées, worktrees, branches sans chantier) et ajoute la suppression sur demande explicite. FEAT-91 se réduira à l'afficher dans `atelier list --problems` et la page (amendement de l'EPIC-73, voir §3).

Consommateurs : l'utilisateur, qui la lance régulièrement à la main ; plus tard l'app de gestion (EPIC-85), par la sortie `--json`.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Commande `atelier branches`.** Par défaut, elle liste chaque branche locale avec son chantier, le statut de ce chantier sur la branche de référence, son verdict et sa raison. Elle ne modifie rien. Trois verdicts : supprimable (nettoyée par `--delete`), supprimable à la main (jamais nettoyée en masse, supprimée seulement si elle est nommée), gardée.

- `--delete` supprime toutes les branches supprimables (`git branch -D`, ou `-d` pour une branche contenue dans la branche de référence), jamais une branche supprimable à la main ; `--delete <branche>…` ne supprime que celles nommées, supprimables ou supprimables à la main (`-D`), et refuse en bloc si l'une est gardée. Le verdict est recalculé au moment de la suppression.
- `--json` rend le même résultat sous une forme stable (`schemaVersion: 1`), avec un code de raison en anglais par branche et le texte en français.

**Branche de référence** : celle de l'EPIC-73 (§4, « Branche de référence ») : `defaultBaseRef` (`origin/HEAD`, puis `origin/main`, `origin/master`, `main`, `master`). Le statut d'un chantier se lit dans l'arbre de cette branche, jamais sur la branche examinée.

**Chantier d'une branche** : celui dont le `branch:`, dans l'arbre de la branche de référence, nomme la branche ; à défaut, celui dont l'identifiant est porté par le nom de la branche selon la convention de branche du projet (`branchFormat`).

**Verdict** : la première règle qui s'applique, dans cet ordre, donne le verdict d'une branche locale :
1. elle est la branche de référence ou la branche courante → gardée ;
2. elle est extraite dans un worktree, y compris un worktree `prunable` (dossier disparu) → gardée, worktree nommé ;
3. elle n'a pas de chantier reconnaissable :
   - supprimable (`-d`) si son dernier commit est contenu dans la branche de référence ;
   - gardée sinon, signalée « sans chantier » ;
4. son chantier est absent de la branche de référence → gardée (chantier jamais fusionné) ;
5. son chantier y est `abandoned` → supprimable à la main, raison « chantier abandonné » : la branche garde la trace d'un chantier écarté, sa suppression est un choix de l'utilisateur, jamais un nettoyage ;
6. son chantier n'y est pas `done` (ouvert) → gardée, avec le statut ;
7. le commit de la branche de référence (premier parent) qui a passé ce chantier à `done` est introuvable → gardée ;
8. un fichier qu'elle modifie depuis sa base commune avec la branche de référence diffère de l'arbre de ce commit → gardée, fichiers nommés ;
9. sinon → supprimable (`-D`), raison « livrée dans <commit> ».

C'est la règle de l'AC-12 de l'EPIC-73, appliquée aux branches locales, enrichie des points 1 à 7.

**Skill `/atelier:branches`** : propose d'abord `git fetch --prune <remote>` (pour que `[gone]` et la branche de référence soient à jour) et `git worktree prune` s'il y a des worktrees `prunable` ; lance la liste ; montre les supprimables et les gardées ; demande confirmation avant `atelier branches --delete`. Chaque étape reste faisable à la main.

**Hors périmètre** :
- la suppression des branches distantes (elles sont lues, jamais supprimées) ;
- le `git fetch` et le `git worktree prune` par la commande elle-même (le skill les propose, l'app de gestion gère ses propres fetchs) ;
- l'affichage dans `atelier list --problems` et la page de la vue d'ensemble (FEAT-91) ;
- la suppression des worktrees ;
- le nettoyage des entrées de pointeur des branches supprimées (hors périmètre d'EPIC-14).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Logique pure : `lib/branches.mjs` (verdict et raison à partir de faits fournis) ; lectures git et suppression : `lib/cli/branches.mjs` ; commande dans `lib/cli.mjs` ; skill `skills/branches/` ; page de référence du site.
- Primitive « commit de la branche de référence, premier parent, qui passe le chantier à `done` » : créée ici, réutilisée par FEAT-90 (lot 5 de l'EPIC-73), qui ne la crée plus.
- Lectures réutilisées : `workItemIndex` (chantiers de chaque ref, `branch:`), `defaultBaseRef`, `catFileBatch`, `atelier conventions` (identifiant depuis un nom de branche).
- Worktrees : `git worktree list --porcelain` (branche extraite, `prunable`).
- Termes des documents via `VOCABULARY`, noms via `FIXED_NAMES`, textes en français, identifiants en anglais.
- Coût : une comparaison de contenu par branche dont le chantier est `done` (borne de l'AC-12).
- **Amendement de l'EPIC-73**, à faire sur sa branche : « Hors périmètre » (la suppression d'une branche sur demande explicite n'en fait plus partie), plan (FEAT-100 avant les lots 5 et 6 ; FEAT-91 dépend de FEAT-100 et n'affiche que son verdict ; la primitive de fusion vient de FEAT-100).
- Montée de version mineure avant fusion (nouvelle commande).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune : les réponses sont dans `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un dépôt avec des branches locales, quand l'utilisateur lance `atelier branches`, alors chaque branche locale apparaît une fois avec son chantier (ou aucun), le statut de ce chantier sur la branche de référence, son verdict et sa raison, et aucune ref ni aucun worktree n'est modifié.
- [ ] AC-2 : Étant donné une branche dont le chantier est `done` sur la branche de référence, fusionné par squash, dont la branche distante est supprimée (`[gone]`), et dont chaque fichier modifié depuis la base commune est identique dans le commit qui a passé le chantier à `done`, quand la commande juge cette branche, alors elle est supprimable, raison « livrée » avec ce commit. Même verdict pour une fusion par commit de fusion et par rebase.
- [ ] AC-3 : Étant donné une branche dont le chantier est `done` sur la branche de référence mais qui porte, après la fusion, un commit modifiant un fichier absent ou différent dans le commit de fusion, quand la commande la juge, alors elle est gardée et la raison nomme les fichiers.
- [ ] AC-4 : Étant donné une branche dont le chantier est signé, ou en brouillon, sur la branche de référence, y compris une branche `[gone]` (cas réel : EPIC-55, EPIC-68), quand la commande la juge, alors elle est gardée avec le statut du chantier, même si la branche elle-même porte une version `done` du chantier.
- [ ] AC-5 : Étant donné une branche d'intégration `epic/…` d'un EPIC non clos sur la branche de référence, quand la commande la juge, alors elle est gardée.
- [ ] AC-6 : Étant donné une branche qui a des commits absents de sa distante et dont le chantier n'est pas `done` sur la branche de référence (cas réel : FEAT-74, 51 commits d'avance), quand la commande la juge, alors elle est gardée.
- [ ] AC-7 : Étant donné une branche dont le chantier est absent de l'arbre de la branche de référence (cas réel : SPIKE-38), quand la commande la juge, alors elle est gardée, raison « chantier absent de la branche de référence ».
- [ ] AC-8 : Étant donné une branche dont le nom ne porte aucun identifiant de chantier et qu'aucun `branch:` ne nomme, quand la commande la juge, alors elle est supprimable par `-d` si son dernier commit est contenu dans la branche de référence, et gardée, raison « sans chantier », sinon.
- [ ] AC-9 : Étant donné la branche de référence, la branche courante, ou une branche extraite dans un autre worktree, y compris un worktree `prunable`, quand la commande les juge, alors elles sont gardées ; la raison d'une branche extraite nomme le worktree et indique s'il est `prunable`.
- [ ] AC-10 : Étant donné une branche dont le chantier est nommé par son seul nom de branche (aucun `branch:` ne la nomme, cas réel : `feat/FEAT-4-bilan-suites`, FEAT-4 ayant `branch: feat/FEAT-4-relations-chantiers-epic`), quand la commande la juge, alors elle est jugée sur ce chantier comme par l'AC-2 ou l'AC-3.
- [ ] AC-11 : Étant donné des branches supprimables, supprimables à la main et gardées, quand l'utilisateur lance `atelier branches --delete`, alors seules les supprimables sont supprimées, chacune rapportée ; avec `--delete <branche>…`, les branches nommées supprimables ou supprimables à la main sont supprimées, et si une branche nommée est gardée ou n'existe pas, rien n'est supprimé et la commande sort en erreur avec sa raison.
- [ ] AC-16 : Étant donné une branche dont le chantier est `abandoned` sur la branche de référence, quand la commande la juge, alors elle est supprimable à la main, raison « chantier abandonné » ; `atelier branches --delete` ne la supprime pas, `atelier branches --delete <cette branche>` la supprime.
- [ ] AC-12 : Étant donné `--json`, quand la commande s'exécute, avec ou sans `--delete`, alors elle écrit un seul objet JSON `schemaVersion: 1` : la branche de référence, et pour chaque branche son nom, son chantier (identifiant et statut sur la branche de référence, ou `null`), son verdict (`deletable`, `manual` ou `kept`), un code de raison stable en anglais, le texte de la raison en français, sa distante (nom, supprimée ou non, commits d'avance) et, avec `--delete`, si elle a été supprimée. Le type est décrit dans `types/`.
- [ ] AC-13 : Étant donné une branche de référence introuvable, ou un projet suivi par un dépôt compagnon, quand l'utilisateur lance la commande, alors rien n'est supprimé, un message clair dit pourquoi la commande n'est pas disponible, et `--json` rend `schemaVersion: 1` avec la raison dans `unavailable`.
- [ ] AC-14 : Étant donné aucune branche locale autre que la branche de référence, quand l'utilisateur lance la commande, alors elle le dit et sort sans erreur.
- [ ] AC-15 : Étant donné le skill `/atelier:branches`, quand l'utilisateur le lance, alors il propose `git fetch --prune` et, s'il y a des worktrees `prunable`, `git worktree prune`, montre la liste, et ne lance `atelier branches --delete` qu'après confirmation explicite. Vérifié par relecture du skill à la revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : une branche gardée par la règle n'est jamais supprimée, quelle que soit l'option ; aucune ref distante n'est modifiée ; seule `--delete` modifie le dépôt.
- Performance : sur ce dépôt (environ 45 branches locales), la liste s'affiche en moins de 5 s ; mesuré à la revue. Comparaison de contenu bornée aux branches dont le chantier est `done`.
- Accessibilité : N/A, sortie texte en terminal et JSON.
- Données personnelles : N/A, aucune donnée lue hors du dépôt ; le JSON ne contient ni auteur ni adresse git.
- Compatibilité : Windows, macOS, Linux ; git ≥ 2.36 (version déjà requise) ; Node ≥ 22.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts de fixture pour : fusion par squash, par commit de fusion, par rebase ; commit postérieur à la fusion ; chantier ouvert `[gone]` ; avance non poussée ; worktree `prunable` ; branche hors convention contenue ou non dans la branche de référence ; deux branches pour un même chantier.

État réel de ce dépôt au 2026-12-08, à confronter à la commande en revue : supprimables attendues EPIC-17, FEAT-27, FEAT-4 (deux branches), FEAT-44, FEAT-46, FEAT-7, FIX-25, FIX-66, TEC-1, TEC-2, TEC-3, TEC-5, TEC-6, TEC-15 (sous réserve de la comparaison de contenu) ; gardées EPIC-55, EPIC-68, EPIC-73 (ouverts, `[gone]`), FEAT-74, FEAT-86 (avance), SPIKE-38 (absent de la branche de référence), FEAT-53 (worktree `prunable`).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
