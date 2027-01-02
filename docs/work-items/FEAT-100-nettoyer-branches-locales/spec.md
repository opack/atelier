---
id: FEAT-100
type: FEAT
title: Nettoyer les branches locales des chantiers terminés
status: done
branch: feat/FEAT-100-nettoyer-branches-locales
created_at: 2026-12-08
signed_by: Opack
signed_at: 2026-12-08
rel_parent: EPIC-73
rel_depends_on: FEAT-86
slice_tdd: 
tests_commit: 5d8f229
slice: work-item
slice_base: ea39abe79b49715931ef2b4162eed0a2dc6eeb27
last_slice: 5
reviewed_commit: dbf5131f8d892ceab2ffcf649683e0e485e416f3
done_at: 2026-12-10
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

**Commande `atelier branches`.** Par défaut, elle liste chaque branche locale avec son chantier, le statut de ce chantier sur la branche de référence, son verdict et sa raison, triées par verdict (supprimables, supprimables à la main, gardées) puis par nom. Elle ne modifie rien. Trois verdicts : supprimable (nettoyée par `--delete`), supprimable à la main (jamais nettoyée en masse, supprimée seulement si elle est nommée), gardée.

- `--delete` supprime toutes les branches supprimables, jamais une branche supprimable à la main.
- `--delete <branche>…` ne supprime que celles nommées, supprimables ou supprimables à la main ; si l'une est gardée ou n'existe pas, il ne supprime rien (refus en bloc).
- Une branche sans chantier (règle 4) se supprime par `git branch -d`, seconde garde de git sur sa contenance ; une branche livrée (règle 10), livrée par sa distante (règle 9) ou supprimable à la main (règle 6), par `git branch -D`, sa sécurité venant de la règle. Le verdict est recalculé au moment de la suppression.
- Si git refuse une suppression (par exemple `-d`, qui vérifie la distante de la branche, ou `HEAD` si elle n'en a plus, et non la branche de référence), la commande poursuit avec les autres branches, rapporte l'erreur de git pour celle-là et sort en code 1 (SD2).
- `--json` rend le même résultat sous une forme stable (`schemaVersion: 1`, AC-12).

**Branche de référence** : celle de l'EPIC-73 (§4, « Branche de référence ») : `defaultBaseRef` (`origin/HEAD`, puis `origin/main`, `origin/master`, `main`, `master`). Le statut d'un chantier se lit dans l'arbre de cette branche, jamais sur la branche examinée. La **branche par défaut locale** est la branche locale du même nom (`defaultBranchName`), `main` sur ce dépôt.

**Chantier d'une branche** : celui dont le `branch:`, dans l'arbre de la branche de référence, nomme la branche ; à défaut, celui dont l'identifiant est lu dans le nom de la branche par `branchNameIdentifiers` (`lib/identifiers.mjs`, la lecture de `next-id` et `reserves-id`), restreint aux types de chantier d'atelier. Plusieurs chantiers candidats (deux `branch:` qui nomment la branche, ou plusieurs identifiants dans son nom) : chantier ambigu (SD1, SD11).

**Commit de fusion d'un chantier** : le premier commit de la branche de référence, en suivant le premier parent, où la version du chantier, repérée par son identifiant quel que soit son dossier, est `done` (même définition que l'AC-3 de l'EPIC-73 ; SD4).

**Comparaison de contenu** : pour chaque fichier touché par au moins un commit propre à la branche (atteint depuis son dernier commit mais pas depuis la branche de référence ; `git log --raw --no-renames`, les deux chemins d'un renommage comptent), le blob du dernier commit de la branche doit être celui de l'arbre du commit de fusion ; un fichier absent du dernier commit de la branche doit en être absent (SD5). Un fichier rétabli dans son état d'avant ou supprimé de nouveau après la fusion est donc comparé, même s'il ne figure plus dans le diff net depuis la base commune (OB1).

**Verdict** : la première règle qui s'applique, dans cet ordre, donne le verdict d'une branche locale :
1. elle est la branche de référence, la branche par défaut locale ou la branche courante → gardée (SB1) ;
2. elle est extraite dans un worktree, y compris un worktree `prunable` (dossier disparu) → gardée, worktree nommé ;
3. son chantier est ambigu → gardée, chantiers candidats nommés ;
4. elle n'a pas de chantier reconnaissable :
   - supprimable (`-d`) si son dernier commit est contenu dans la branche de référence ;
   - gardée sinon, signalée « sans chantier » ;
5. son chantier est absent de la branche de référence → gardée (chantier jamais fusionné) ;
6. son chantier y est `abandoned` → supprimable à la main, raison « chantier abandonné » : la branche garde la trace d'un chantier écarté, sa suppression est un choix de l'utilisateur, jamais un nettoyage ;
7. son chantier n'y est pas `done` (ouvert) → gardée, avec le statut ;
8. le commit de fusion ou la base commune est introuvable (historique incomplet, clone superficiel) → gardée, raison dédiée ;
9. la comparaison de contenu trouve un fichier différent :
   - supprimable (`-D`) si son dernier commit est un ancêtre de sa distante, que cette distante existe encore (pas `[gone]`) et que la comparaison de contenu appliquée à la distante ne trouve aucun fichier différent, raison « livrée par sa distante <distante> dans <commit> » : la branche est seulement en retard sur une distante dont tout le contenu est livré (RD20) ;
   - gardée sinon, fichiers nommés ;
10. sinon → supprimable, raison « livrée dans <commit> ».

C'est la règle de l'AC-12 de l'EPIC-73, appliquée aux branches locales, enrichie des points 1 à 8 et de la preuve par la distante (règle 9).

**Skill `/atelier:branches`** :
- lit d'abord `atelier branches --json`, puis propose `git fetch --no-prune <remote>` avec le remote qu'elle rend (pour que la branche de référence et les distantes soient à jour ; aucun fetch si elle n'en rend pas), jamais en élaguant (ni `--prune`, ni un réglage `fetch.prune`, que `--no-prune` neutralise), ce qui effacerait la distante dont dépend la preuve de la règle 9, et `git worktree prune` si elle signale des worktrees `prunable` ; il ne choisit lui-même ni le remote ni la présence de worktrees `prunable` (ADR 0026) ;
- relance la liste après ces commandes et montre les supprimables, les supprimables à la main avec, pour chacune, la commande qui la supprime (`atelier branches --delete <branche>`), et les gardées ;
- après confirmation explicite, lance `atelier branches --delete` avec exactement les noms confirmés, jamais `--delete` seul : une branche apparue entre la liste et la suppression n'est pas supprimée sans avoir été montrée (SD8) ;
- la confirmation qu'il propose ne couvre que les supprimables ; une branche supprimable à la main n'est supprimée que si l'utilisateur la nomme lui-même, une à une (SD14).

Chaque étape reste faisable à la main.

**Hors périmètre** :
- la suppression des branches distantes (elles sont lues, jamais supprimées) ;
- le `git fetch` et le `git worktree prune` par la commande elle-même (le skill les propose, l'app de gestion gère ses propres fetchs) ;
- l'affichage dans `atelier list --problems` et la page de la vue d'ensemble (FEAT-91) ;
- la suppression des worktrees ;
- le nettoyage des entrées du pointeur de chantier actif (ADR 0005) qui nomment une branche supprimée : déjà écarté par EPIC-14, inchangé ici ;
- limite connue, sans cas réel (ADR 0011) : un enfant d'un EPIC à branche d'intégration est comparé à la branche de référence, pas à la branche de l'EPIC ; il reste en général gardé, raison « fichiers différents » (SD3) ;
- limite connue : une branche en retard sur une distante déjà élaguée (`[gone]`) reste gardée, raison « fichiers différents » : plus rien dans le dépôt ne prouve que son contenu est livré ; l'utilisateur la supprime avec git s'il le sait (RD20) ; `/atelier:list` et `/atelier:follow-ups` lancent `git fetch --all --prune` et élaguent ces distantes : la limite le dit, ces skills restent inchangés (OD20) ;
- limite connue : une fusion par rebase dont la clôture n'est pas le dernier commit de la branche (montée de version ou correction posée après) laisse la branche gardée, raison « fichiers différents » (SD5).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Logique pure : `lib/branches.mjs` (verdict et raison à partir de faits fournis) ; lectures git et suppression : `lib/cli/branches.mjs` ; commande dans `lib/cli.mjs` ; type `types/branches.d.ts` ; skill `skills/branches/` ; page de référence du site.
- Primitive « commit de fusion d'un chantier » (§2) : créée ici, réutilisée par FEAT-90 (lot 5 de l'EPIC-73), qui ne la crée plus.
- Reprise de FEAT-86 (lot 1 de l'EPIC-73, d'où `rel_depends_on`) : la projection de l'index des chantiers sur une ref, pour lire le statut sur la branche de référence sans recoder cette lecture ; et son ADR 0025, qui remplace l'ADR 0001 et dont la borne de coût (au plus un appel git par ref rattachée à un chantier `done`) rend la comparaison de contenu conforme (SD7).
- Lectures réutilisées : `workItemIndex` (chantiers de chaque ref, `branch:`), `defaultBaseRef`, `defaultBranchName`, `branchNameIdentifiers`, `catFileBatch`.
- Worktrees : `git worktree list --porcelain` (branche extraite, `prunable`).
- Termes des documents via `VOCABULARY`, noms via `FIXED_NAMES`, textes en français, identifiants en anglais.
- **Amendement de l'EPIC-73**, à faire sur sa branche avant la fusion de FEAT-100 (vérifié à la revue de FEAT-100, AC-18) : « Hors périmètre » (la suppression d'une branche sur demande explicite n'en fait plus partie) ; AC-12 (il renvoie à la règle de FEAT-100, qui juge aussi les branches sans chantier et lit le chantier dans le nom de branche) ; écart au plan, noté dans le `decisions.md` de l'EPIC, dont le plan reste tel quel (FEAT-100 avant les lots 5 et 6 ; FEAT-91 dépend de FEAT-100 et n'affiche que son verdict ; la primitive de fusion vient de FEAT-100) (SD6).
- Montée de version mineure avant fusion (nouvelle commande).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune : les réponses sont dans `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un dépôt avec des branches locales, quand l'utilisateur lance `atelier branches`, alors chaque branche locale apparaît une fois avec son chantier (ou aucun), le statut de ce chantier sur la branche de référence, son verdict et sa raison, triées par verdict puis par nom, et aucune ref ni aucun worktree n'est modifié.
- [ ] AC-2 : Étant donné une branche dont le chantier est `done` sur la branche de référence, fusionné par squash, dont la branche distante est supprimée (`[gone]`), et que la comparaison de contenu trouve identique au commit de fusion, quand la commande juge cette branche, alors elle est supprimable, raison « livrée » avec ce commit. Même verdict pour une fusion par commit de fusion, et pour une fusion par rebase dont la clôture est le dernier commit de la branche.
- [ ] AC-3 : Étant donné une branche dont le chantier est `done` sur la branche de référence mais qui porte, après la fusion, un commit qui modifie, ajoute ou supprime un fichier d'une façon absente du commit de fusion, ou qui le renomme, quand la commande la juge, alors elle est gardée et la raison nomme les fichiers.
- [ ] AC-4 : Étant donné une branche non extraite dont le chantier est signé, ou en brouillon, sur la branche de référence, y compris une branche `[gone]` (fixture du cas d'EPIC-55 et EPIC-68, dont la distante a été supprimée à la fusion de leur PR de spec), quand la commande la juge, alors elle est gardée avec le statut du chantier, même si la branche elle-même porte une version `done` du chantier.
- [ ] AC-5 : Étant donné une branche d'intégration `epic/…` d'un EPIC non clos sur la branche de référence, quand la commande la juge, alors elle est gardée.
- [ ] AC-6 : Étant donné une branche non extraite qui a des commits absents de sa distante et dont le chantier n'est pas `done` sur la branche de référence (fixture), quand la commande la juge, alors elle est gardée.
- [ ] AC-7 : Étant donné une branche dont le chantier est absent de l'arbre de la branche de référence (cas réel : SPIKE-38), quand la commande la juge, alors elle est gardée, raison « chantier absent de la branche de référence ».
- [ ] AC-8 : Étant donné une branche dont le nom ne porte aucun identifiant de chantier et qu'aucun `branch:` ne nomme, quand la commande la juge, alors elle est supprimable si son dernier commit est contenu dans la branche de référence (cas réel : `opack/feat-new-work-item`), et gardée, raison « sans chantier », sinon (cas réel : `opack/Atelier`). Un identifiant qui n'est pas d'un type de chantier d'atelier (`feature/JIRA-123`) ne fait pas un chantier.
- [ ] AC-9 : Étant donné la branche par défaut locale non extraite (cas réel : `main`, contenue dans `origin/main`), la branche courante, ou une branche extraite dans un autre worktree, y compris un worktree `prunable`, quand la commande les juge, alors elles sont gardées ; la raison d'une branche extraite nomme le worktree et indique s'il est `prunable`.
- [ ] AC-10 : Étant donné une branche dont le chantier est nommé par son seul nom de branche (aucun `branch:` ne la nomme, cas réel : `feat/FEAT-4-bilan-suites`, FEAT-4 ayant `branch: feat/FEAT-4-relations-chantiers-epic`), quand la commande la juge, alors elle est jugée sur ce chantier comme par l'AC-2 ou l'AC-3.
- [ ] AC-11 : Étant donné des branches supprimables, supprimables à la main et gardées, quand l'utilisateur lance `atelier branches --delete`, alors seules les supprimables sont supprimées, chacune rapportée ; avec `--delete <branche>…`, les branches nommées supprimables ou supprimables à la main sont supprimées, et si une branche nommée est gardée ou n'existe pas, rien n'est supprimé et la commande sort en code 1 avec la raison de chaque branche refusée.
- [ ] AC-12 : Étant donné `--json`, quand la commande s'exécute, avec ou sans `--delete`, alors elle écrit un seul objet JSON `schemaVersion: 1`, décrit par `types/branches.d.ts` : la branche de référence ; le remote à récupérer pour la mettre à jour (celui de la branche de référence, `null` si elle est locale) ; les worktrees `prunable` (liste vide s'il n'y en a pas) ; pour chaque branche son nom, son chantier (`null` sans chantier reconnaissable, sinon son identifiant et son statut sur la branche de référence, `null` s'il en est absent), son verdict (`deletable`, `manual` ou `kept`), un code de raison pris dans une liste fermée, une valeur par issue du verdict (règle 2 : worktree présent ou `prunable` ; règle 4 : contenue ou non), énumérée dans le type, le texte de la raison en français, sa distante (`null` sans distante configurée, sinon son nom, si elle est supprimée et le nombre de commits d'avance, `null` quand elle est supprimée) et, avec `--delete`, `deleted` et l'`error` de git en cas d'échec ; en cas de refus en bloc, un champ `refused` liste les branches refusées.
- [ ] AC-13 : Étant donné une branche de référence introuvable, ou un projet suivi par un dépôt compagnon, quand l'utilisateur lance la commande, alors rien n'est supprimé, un message clair dit pourquoi la commande n'est pas disponible, et `--json` rend `schemaVersion: 1` avec la raison dans `unavailable`.
- [ ] AC-14 : Étant donné aucune branche supprimable, quand l'utilisateur lance la commande sans option ou avec `--delete` sans nom de branche, alors elle le dit, ne supprime rien et sort en code 0.
- [ ] AC-15 : Étant donné le skill `/atelier:branches`, quand l'utilisateur le lance, alors il propose `git fetch <remote>`, sans `--prune`, avec le remote rendu par `atelier branches --json` (aucun fetch s'il est `null`) et, si la commande signale des worktrees `prunable`, `git worktree prune`, sans déduire lui-même ces valeurs de git, montre la liste avec la commande qui supprime chaque branche supprimable à la main, et ne lance `atelier branches --delete` qu'après confirmation explicite, avec exactement les noms confirmés ; sa confirmation ne couvre que les supprimables, une branche supprimable à la main n'étant supprimée que nommée par l'utilisateur. Vérifié par relecture du skill à la revue.
- [ ] AC-16 : Étant donné une branche dont le chantier est `abandoned` sur la branche de référence, quand la commande la juge, alors elle est supprimable à la main, raison « chantier abandonné » ; `atelier branches --delete` ne la supprime pas, `atelier branches --delete <cette branche>` la supprime.
- [ ] AC-17 : Étant donné une branche dont le chantier est `done` sur la branche de référence mais dont le commit de fusion ou la base commune est introuvable (historique superficiel), quand la commande la juge, alors elle est gardée avec une raison qui le dit, sans erreur. Étant donné une branche au chantier ambigu (deux `branch:` la nomment, ou son nom porte deux identifiants de chantier), elle est gardée, chantiers candidats nommés. Étant donné un chantier dont le dossier a été renommé après la fusion, le commit de fusion est trouvé par l'identifiant.
- [ ] AC-18 : Étant donné la revue de FEAT-100, quand elle valide la fusion, alors l'amendement de l'EPIC-73 décrit au §3 (hors périmètre, AC-12) est signé sur la branche de l'EPIC et l'écart au plan est noté dans son `decisions.md`. Vérifié à la revue.
- [ ] AC-19 : Étant donné un `git branch -d` ou `-D` refusé par git pendant `--delete`, quand la commande s'exécute, alors les autres branches sont traitées, l'erreur de git est rapportée pour la branche refusée et la commande sort en code 1.
- [ ] AC-20 : Étant donné une branche locale dont le chantier est `done` sur la branche de référence et que la comparaison de contenu trouve différente du commit de fusion, quand la commande la juge, alors elle est supprimable, raison « livrée par sa distante » avec la distante et le commit de fusion, et `--delete` la supprime par `git branch -D`, si son dernier commit est un ancêtre de sa distante, que la distante existe encore et que la comparaison de contenu appliquée à la distante ne trouve aucun fichier différent ; elle reste gardée, raison « fichiers différents », si la distante est supprimée (`[gone]`), si la branche porte un commit absent de sa distante, ou si la distante elle-même porte un fichier différent du commit de fusion.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : une branche gardée par la règle n'est jamais supprimée, quelle que soit l'option ; ni la branche de référence, ni la branche par défaut locale, ni la branche courante ; aucune ref distante n'est modifiée ; seule `--delete` modifie le dépôt.
- Performance : sur ce dépôt (environ 45 branches locales), la liste s'affiche en moins de 5 s ; mesuré à la revue. Comparaison de contenu bornée aux branches dont le chantier est `done`.
- Accessibilité : N/A, sortie texte en terminal et JSON.
- Données personnelles : N/A, aucune donnée lue hors du dépôt ; le JSON ne contient ni auteur ni adresse git.
- Compatibilité : Windows, macOS, Linux ; git ≥ 2.36 (version déjà requise) ; Node ≥ 22.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts de fixture pour : fusion par squash, par commit de fusion, par rebase ; commit postérieur à la fusion (modification, ajout, suppression, renommage) ; chantier ouvert `[gone]` ; avance non poussée ; worktree `prunable` ; branche par défaut locale non extraite ; branche hors convention contenue ou non dans la branche de référence ; deux branches pour un même chantier ; chantier ambigu ; dossier renommé après la fusion ; historique superficiel ; suppression refusée par git.

État réel de ce dépôt au 2026-12-08 (après fetch, `origin/main` à `b1af9dd`), confronté à la commande en revue. Chaque écart est un défaut de la commande ou une erreur de cette liste, à trancher en revue, jamais une réserve ; une branche dont le worktree a disparu ou dont le chantier a changé de statut d'ici la revue se rejuge selon les règles :
- supprimables attendues : EPIC-17, FEAT-27, FEAT-4 (deux branches), FEAT-44, FEAT-46, FEAT-7, FIX-25, FIX-66, TEC-1, TEC-2, TEC-3, TEC-5, TEC-6, TEC-15 (chantier `done`, contenu livré) ; `opack/bandeau-de-statut-dans-les-messages`, `opack/feat-new-work-item` (sans chantier, contenues) ;
- gardées attendues : `main` (branche par défaut locale) ; EPIC-55, EPIC-68, EPIC-73, FEAT-86 (extraites dans un worktree) ; FEAT-53 (extraite dans un worktree `prunable`) ; SPIKE-38 (absent de la branche de référence) ; `opack/Atelier` (sans chantier, non contenue) ;
- jugée sur son contenu, sans verdict figé : FEAT-74 (`done` sur la branche de référence depuis #65 ; gardée tant que son worktree existe) ;
- toute autre branche : verdict justifié par sa raison, vérifié en revue.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-09 : le remote à récupérer et les worktrees `prunable` sont rendus par `atelier branches --json` (AC-12) et le skill s'en sert au lieu de les déduire de git (§2, AC-15), pour se conformer à l'ADR 0026, accepté après la signature, qui interdit à un skill de déduire une valeur de git.
- 2026-12-09 : le §3 cite l'ADR 0025, qui remplace l'ADR 0001 ; l'AC-18 vise l'écart au plan noté dans le `decisions.md` de l'EPIC-73, et non une modification de son plan, qu'un EPIC ne modifie pas après coup. Signalé par le planner à la conception.
- 2026-12-09 : tests rouverts (gel quitté : 7b56ac8) : OD1 : un identifiant en minuscules lu après un tiret du slug ne fait pas un chantier
- 2026-12-09 : tests regelés : 4dc01e4
- 2026-12-09 : la comparaison de contenu (§2) porte sur les fichiers touchés par les commits propres à la branche, et non plus sur le diff net depuis la base commune, qui laissait passer un fichier rétabli ou supprimé de nouveau après la fusion, contrairement à l'AC-3 (OB1 de la vérification de surapprentissage de la tranche 2).
- 2026-12-09 : tests rouverts (gel quitté : 490fe8c) : OB1 : un fichier rétabli ou supprimé de nouveau après la fusion doit être comparé
- 2026-12-09 : tests regelés : f4b360f
- 2026-12-09 : tests rouverts (gel quitté : f4b360f) : OB2 : un merge de la branche de référence dans la branche ne fait pas comparer les fichiers qu’il apporte
- 2026-12-09 : tests regelés : 25f8fc8
- 2026-12-09 : tests rouverts (gel quitté : 25f8fc8) : revue 1 de la tranche 2 : RB1 (changements d'un commit de fusion de la branche perdus au parsing) et RD2 (chemins illisibles par cat-file jugés identiques)
- 2026-12-09 : tests regelés : 171cf90
- 2026-12-09 : tests rouverts (gel quitté : 171cf90) : vérification de surapprentissage après la revue 1 de la tranche 2 : OD7 (sous-module supprimé par la branche jugé identique), OD8 (nom de fichier hors UTF-8 jugé identique), ligne inconnue de cat-file --batch-check
- 2026-12-09 : tests regelés : 42f3cb6
- 2026-12-09 : tests rouverts (gel quitté : 42f3cb6) : revue 2 de la tranche 2 : RD4 (chemin commençant par un saut de ligne ou contenant \x01 jugé identique)
- 2026-12-09 : tests regelés : dcac810
- 2026-12-10 : règle 9 et AC-20 ajouté : une branche en retard sur sa distante, quand cette distante existe encore et passe la comparaison de contenu, est supprimable (« livrée par sa distante ») ; le skill propose `git fetch <remote>` sans `--prune` (§2, AC-15), qui effaçait cette preuve ; limite ajoutée au hors périmètre pour une distante déjà élaguée. Pourquoi : la confrontation au §7 (RD20 de la revue du chantier, 62 branches du poste de Didier) garde 17 branches de chantiers `done` : la branche locale est en retard sur sa distante (travail poussé depuis une autre copie, PR fusionnée par squash), et 16 d'entre elles ont leur pointe dans la tête de leur PR. Les branches de ce dépôt dont la distante est déjà élaguée restent gardées.
- 2026-12-10 : tests rouverts (gel quitté : ea39abe79b49715931ef2b4162eed0a2dc6eeb27) : revue du chantier, RD20 : AC-20 (branche en retard sur sa distante, livrée par sa distante)
- 2026-12-10 : tests regelés : 71e3bbf
- 2026-12-10 : tests rouverts (gel quitté : 71e3bbf) : build AC-20 : OB3 (branche qui suit une branche locale, plantage) et OD19 (branche égale à sa distante, contenu différent)
- 2026-12-10 : tests regelés : 77d4ce2
- 2026-12-10 : hors périmètre : la limite de la distante élaguée nomme `/atelier:list` et `/atelier:follow-ups`, qui élaguent d'office (`git fetch --all --prune`). Pourquoi : OD20 du contrôle de surapprentissage de l'AC-20 ; documenter plutôt que retirer `--prune` de ces skills, qui toucherait d'autres usages (choix de Didier, suite au bilan).
- 2026-12-10 : tests rouverts (gel quitté : 77d4ce2) : revue 2 du chantier, RB2 : un seul git log par ref sur les deux passages de la comparaison (ADR 0025)
- 2026-12-10 : tests regelés : 5d8f229
- 2026-12-10 : §2 : la règle 9 (livrée par sa distante) se supprime par `git branch -D` et enrichit l'AC-12 d'EPIC-73 ; la skill propose `git fetch --no-prune <remote>`, pour qu'un réglage `fetch.prune` n'élague pas non plus. Pourquoi : RD25 et RD26 de la revue 2 du chantier (choix de Didier) ; l'AC-15 (« sans `--prune` ») est inchangé.
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
