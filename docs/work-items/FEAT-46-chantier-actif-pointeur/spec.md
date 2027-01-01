---
id: FEAT-46
type: FEAT
title: Chantier actif par pointeur
status: done
created_at: 2026-11-30
signed_by: Opack
signed_at: 2026-11-30
rel_parent: EPIC-14
branch: feat/FEAT-46-chantier-actif-pointeur
slice_tdd: 
tests_commit: 928285e
slice: work-item
slice_base: 7e2db984572c2e120758ca94553105565282bb97
last_slice: 5
reviewed_commit: a0a4f33702076d47790564b90984c610ff8bfd09
done_at: 2026-12-01
---

# FEAT-46 Chantier actif par pointeur

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 1 d'EPIC-14 (« Travailler avec atelier sur n'importe quel dépôt »), dont le §4 Cadre « Chantier actif » fixe les règles reprises ici. EPIC-17 est clos : les modules de `lib/` qu'il touchait sont libres.

Aujourd'hui, atelier déduit le chantier actif d'une convention (`activeWorkItem`, `lib/cli/identifiers.mjs`) :
1. le nom de la branche, s'il porte un identifiant (`feat/FEAT-12-…`) ;
2. sinon, hors de la branche par défaut, le commit `[<ID>]` le plus récent propre à la branche (TEC-6, lu en `--first-parent` depuis FEAT-21).

Problèmes observés :
- Un dépôt aux conventions différentes (`feature/JIRA-123`, format de commit imposé) ou sans convention n'a aucun chantier reconnu : c'est le verrou du dépôt compagnon (lot 3).
- Une branche ne porte qu'un chantier, sans moyen de choisir entre plusieurs chantiers menés sur `dev`.
- Les heuristiques ont des effets de bord documentés dans `site/reference/limites.md` (« Le chantier déduit des commits ») : identifiant lu par hasard dans un nom de branche imposé (`claude/spike-2-…`), chantier clos qui reste actif après un squash, chantier reconnu seulement après son premier commit `[<ID>]`, d'où la règle « commite et pousse le brouillon tout de suite » de `/atelier:new`.
- `atelier list` (FEAT-35) choisit la version affichée d'un chantier d'après les branches dont le nom porte son identifiant.

Si on ne fait rien : les lots 2 et 3 d'EPIC-14 restent bloqués, et les sessions cloud sur branche imposée gardent leurs contournements.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Résolution du chantier actif**, dans cet ordre (cadre d'EPIC-14) :
1. **Pointeur** : une table `branche → chantier` propre à la copie de travail, dans `.atelier/pointer.json`, jamais versionnée. L'entrée de la branche courante désigne le chantier actif, sauf si ce chantier est clos (`done`, `abandoned`) ou introuvable dans l'arbre courant (pas de dossier, ou dossier sans `spec.md`) : l'entrée vaut alors une absence d'entrée.
2. **Repli** : sans entrée utilisable, le chantier non clos de l'arbre courant dont l'en-tête de spec `branch:` vaut la branche courante, **s'il est unique**. Un EPIC sans branche d'intégration n'est jamais candidat du repli : il ne se mène sur aucune branche, seul le pointeur le rend actif (le temps de sa spec, de son plan, de sa clôture).
3. **Chantier clos désigné** : si ni le pointeur ni le repli ne donnent de chantier, mais que l'entrée du pointeur désigne un chantier clos de l'arbre courant, ce chantier est rendu, clos. Il n'est pas actif au sens de l'écriture : la garde refuse le code avec son message actuel (« X est clos, ouvre un nouveau chantier »). Il reste lisible par `status` (`baseBranch`, prochaine étape « ouvrir la PR ») : la fin de `/atelier:close`, qui lit `baseBranch` après `set-status done` pour choisir la cible de la PR, continue de marcher, parce que la skill lance `atelier use <ID>` au départ. Sans entrée du pointeur, un chantier clos n'est jamais rendu : plusieurs chantiers clos déclarent souvent la même branche.
4. Sinon, **aucun chantier actif**. L'écriture de code est refusée.

Quand aucun chantier n'est actif, un seul message, partagé par la garde, les commandes qui exigent un chantier actif (`requireActiveWorkItem` : `set-tdd`, `review`, `close-check`, `set-status`…) et le hook de démarrage, dit pourquoi : il liste les candidats s'il y en a plusieurs et propose `/atelier:use <ID>` ou `/atelier:new`.

HEAD détachée (rebase en cours, checkout d'un commit) : aucun chantier actif, comme aujourd'hui ; `atelier use` y est refusé.

Pointeur illisible (JSON invalide, contenu inattendu) : traité comme vide, avec un avertissement qui nomme le fichier ; `atelier use` le réécrit. Il ne bloque jamais la garde.

**`branch:`** (en-tête de spec, une seule valeur) : la branche où le chantier est mené, vérité partagée qui voyage avec la spec. Comme `tests_commit`, c'est un champ réservé à la commande : l'agent ne peut pas l'éditer (la garde refuse l'édition, à tous les statuts), seul `atelier use` l'écrit, sans amendement même sur une spec signée. Une nouvelle valeur remplace l'ancienne (le chantier a changé de branche).

**`atelier use <ID>`** et la skill **`/atelier:use <ID>`** (l'utilisateur ne passe pas par le terminal) :
- écrit l'entrée de la branche courante dans le pointeur (les entrées des autres branches restent : changer de branche change de chantier) et `branch: <branche courante>` dans la spec ;
- refuse un chantier clos, un chantier absent de l'arbre courant et une HEAD détachée ;
- refuse de **changer** de chantier (un autre chantier est actif sur la branche) tant que la copie de travail a des modifications de code non commitées, fichiers non suivis compris, hors `freePaths` et hors dossier des chantiers : deux chantiers ne se mènent pas avec du code entremêlé. Sans chantier actif (migration, `/atelier:new`), avec seulement un chantier clos désigné, ou vers le chantier déjà actif, le code non commité ne bloque pas ;
- avertit, sans refuser, si le chantier non clos qu'on quitte sur cette branche a des tests figés (`tests_commit`) sans revue enregistrée (`reviewed_commit`) : sur une branche partagée, un seul chantier à la fois est entre le gel de ses tests et sa revue ;
- avertit, sans refuser, quand `branch:` portait une autre branche qui existe encore (locale ou distante) : le chantier pourrait rester actif là-bas aussi (limite documentée) ;
- la skill commite la spec seule si `branch:` a changé (`docs(work-items): [<ID>] use branch`). Elle la pousse selon les règles de `/atelier:new` §7, sauf sur la branche par défaut : le commit y reste local et la skill le dit (pousser sur la branche par défaut reste interdit). Sur une autre branche partagée (`dev`), elle pousse.

**`/atelier:new`** rend le chantier créé actif par `atelier use <ID>`, juste après avoir écrit la spec ; si `use` refuse, la skill s'arrête et rapporte son message. Il ne lit plus le nom de la branche : la règle « si le nom de la branche courante porte un identifiant » et la raison d'être du commit immédiat sur branche imposée (§3.6) disparaissent ; le push du brouillon, qui réserve l'identifiant, reste.

**Fin des heuristiques** : le nom de branche `<type>/<ID>-<slug>` et les commits `[<ID>]` ne servent plus à trouver le chantier actif. Code et tests de TEC-6 et de sa variante `--first-parent` (FEAT-21) sont retirés, sans lecture de compatibilité. Le nom de branche et les commits `[<ID>]` restent les conventions recommandées dans un projet atelier ; `next-id` continue de lire branches et commits pour éviter les collisions d'identifiants, et la règle « chaque commit porte `[<ID>]` » de la revue ne change pas (le lot 2 la rend configurable).

**EPIC à branche d'intégration** (FEAT-21) : `/atelier:plan` lance `atelier use <ID>` sur la branche d'intégration quand il la pousse, si `branch:` ne la porte pas déjà, puis commite et pousse la spec si `branch:` a changé, avec les règles de `/atelier:use`. Sur cette branche, l'EPIC est actif par le repli (ses enfants y arrivent clos), et la garde y refuse le code comme aujourd'hui. Le nom `epic/<ID>-<slug>` reste calculé par atelier pour la base des enfants, jamais lu pour trouver le chantier actif.

**Clôture** : `/atelier:close` lance `atelier use <ID>` au départ, pour tout chantier : le pointeur le désigne encore après `set-status done`. Pour un EPIC (FEAT-4), la clôture se fait sur une branche `epic/<ID>-<slug>`, réutilisée ou recréée, et `use` est lancé après être passé sur cette branche : l'EPIC y devient actif même s'il n'a pas de `branch:` (EPIC-14, EPIC-40) ou si la branche recréée n'a pas le nom écrit à l'ouverture. Si `branch:` a changé, la skill commite et pousse la spec avec les règles de `/atelier:use`.

**`atelier list`** (FEAT-35) : les règles de version fondées sur le nom des branches s'appuient sur `branch:`.
1. Si la spec de l'arbre courant déclare la branche courante, la version de l'arbre courant est montrée.
2. (inchangée) Chantier clos dans l'arbre courant : l'arbre courant.
3. Sinon, parmi les autres branches, celles dont la version de la spec déclare cette même branche (nom distant comparé sans le préfixe du remote) : la plus récente.
4. et 5. inchangées.

**Migration** : les chantiers ouverts sans `branch:` se rattachent par `/atelier:use <ID>`. Sans chantier actif, le hook de démarrage de session liste les chantiers non clos de l'arbre courant sans `branch:` et propose `/atelier:use <ID>`. Il ignore les EPIC sans branche d'intégration, qui ne se mènent sur aucune branche (voir le repli) : sur `main` de ce dépôt, EPIC-14 et EPIC-40 ne sont pas signalés. FEAT-44 et FEAT-45, en cours sur leurs branches, cessent d'être reconnus dès que le plugin actif est celui qui contient FEAT-46 (le plugin des sessions est celui de `main`) : un `/atelier:use` sur leur branche suffit.

**`atelier status`** : `workItemSource` vaut `pointer`, `header` (repli par `branch:`) ou `null` ; `candidates` liste les candidats quand le repli en trouve plusieurs, et vaut `[]` sinon ; un chantier clos désigné garde sa source. Le texte « (déduit des commits) » disparaît, remplacé par « (par `branch:`) » pour le repli.

**Site** (AC-10 d'EPIC-14) et **README** : `fondations/chantier.md` (« Le chantier actif ») réécrit ; `reference/limites.md` (« Le chantier déduit des commits ») remplacé par les limites du pointeur (dont un chantier déplacé alors que son ancienne branche existe encore) ; `cycle/intention.md` et la page des commandes pour `/atelier:use`. Dans le README : `/atelier:use` dans le tableau des commandes, `branch` dans la liste des champs réservés à la commande, la branche `<type>/<ID>-<slug>` présentée comme une convention que le code ne lit plus. Version du plugin : 0.14.0, montée dans la dernière tranche.

**Hors périmètre** (cadre d'EPIC-14) :
- conventions de branche et de commit déclarées dans la configuration, format de commit vérifié par le reviewer (lot 2) ;
- dépôt compagnon, registre, exclusion par `.git/info/exclude` (lot 3) ;
- nettoyage des entrées de pointeur des branches supprimées, rattachement automatique après un renommage de branche ;
- attribution des commits d'une branche partagée à un chantier (un seul chantier à la fois entre gel et revue sur une branche partagée, voir `atelier use`).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Logique pure nouvelle : résolution (pointeur, repli, candidats), décision de `use` (refus, avertissement), choix des chantiers à signaler au démarrage. Un domaine `pointer` dès le départ (`lib/pointer.mjs`, `lib/cli/pointer.mjs`) ; tests `test/pointer.test.mjs`, scindé en `pointer-<sous-domaine>.test.mjs` au-delà de 400 lignes.
- `lib/cli/identifiers.mjs` : `activeWorkItem` réécrit ; retrait de `branchCommitSubjects`, `workItemIdFromBranchCommits` et, dans `lib/identifiers.mjs`, de `workItemIdFromCommitSubjects` ; `workItemIdFromText` n'est plus appliqué à la branche. Tests correspondants retirés de `identifiers.test.mjs`. Le repli lit les specs de l'arbre courant (`readdir` du dossier des chantiers + en-têtes), sans git.
- Appelants d'`activeWorkItem` : `write-guard`, `stop-hook`, `next-step` (status et démarrage de session), et `requireActiveWorkItem`. Message « aucun chantier actif » commun, produit par une fonction pure.
- `COMMAND_SPEC_FIELDS` (`lib/write-guard.mjs`) : ajout de `branch`.
- `lib/list-versions.mjs` (`chooseVersion`) : règles 1 et 3 sur `branch:` au lieu de `branchNameIdentifiers`.
- `lib/cli.mjs` : commande `use`. Skill nouvelle `skills/use/SKILL.md` ; retouches de `skills/new`, `skills/plan` (EPIC à branche d'intégration), `skills/close` (EPIC), `skills/status` si elle cite la déduction.
- Templates de spec : clé `branch:` ajoutée à l'en-tête (vide, remplie par `atelier use`).
- `.atelier/` est déjà ignoré dans un projet atelier (`/atelier:init`) ; le pointeur y rejoint `bypass.json` et `gate.json`.
- Zones voisines en cours : FEAT-44 (`status --band`, `lib/cli/next-step.mjs`) et FEAT-45 (index, `relations.mjs`) touchent les mêmes fichiers d'entrée : conflits de fusion probables sur `next-step.mjs`, à résoudre par le dernier fusionné.
- Termes lus ou écrits dans les documents (clé `branch`) : clés d'en-tête, pas de titres de section ; le message de commit `use branch` suit les autres messages de skills.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Propositions de cette spec, à confirmer à la relecture (le cadre les laissait à cet enfant) :
- Q1 : une skill `/atelier:use` en plus de la commande, parce que l'utilisateur ne passe pas par le terminal.
- Q2 : `branch:` à une seule valeur, remplacée par `atelier use` (le chantier change de branche), plutôt qu'une liste.
- Q3 : HEAD détachée : aucun chantier actif et `use` refusé (comportement actuel conservé).
- Q4 : un chantier peut être mené sur la branche par défaut (`branch: main`) ; « ne pas travailler sur la branche principale » devient une convention, plus une règle d'atelier. Nécessaire pour un projet sans branches de fonctionnalité (`dev`, AC-2 d'EPIC-14).
- Q5 : la mise à jour de `branch:` par `use` est commitée par la skill (`docs(work-items): [<ID>] use branch`) et poussée, pour qu'une session cloud neuve retrouve le chantier par le repli.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un pointeur dont l'entrée de la branche courante désigne un chantier non clos présent dans l'arbre courant, quand on résout le chantier actif, alors c'est ce chantier, avec `workItemSource: pointer`, même si un autre chantier déclare la branche dans `branch:`.
- [ ] AC-2 : Étant donné un chantier actif par pointeur sur la branche A et un autre sur la branche B, quand on passe de A à B puis qu'on revient sur A, alors le chantier actif est celui de B, puis de nouveau celui de A (AC-3 d'EPIC-14).
- [ ] AC-3 : Étant donné une branche sans entrée dans le pointeur et un seul chantier non clos de l'arbre courant qui la déclare dans `branch:`, quand on résout le chantier actif, alors c'est ce chantier, avec `workItemSource: header` ; des chantiers clos qui déclarent la même branche ne comptent pas, ni un EPIC sans branche d'intégration qui la déclare.
- [ ] AC-4 : Étant donné une branche sans entrée dans le pointeur et deux chantiers non clos qui la déclarent, quand l'agent écrit un fichier de code, ou qu'on lance une commande qui exige un chantier actif (`atelier set-tdd`, par exemple), alors l'écriture ou la commande est refusée avec le même message, qui nomme les deux candidats et propose `/atelier:use <ID>` ; `atelier status --json` donne `workItem: null` et les deux identifiants dans `candidates` (AC-2 d'EPIC-14). Sans candidat, `candidates` vaut `[]`.
- [ ] AC-5 : Étant donné une branche nommée `feat/FEAT-12-budget` dont les commits portent `[FEAT-12]`, sans entrée dans le pointeur ni spec qui la déclare, quand on résout le chantier actif, alors aucun chantier n'est actif ; `workItemIdFromCommitSubjects`, `workItemIdFromBranchCommits` et `branchCommitSubjects` n'existent plus dans `lib/`, et `workItemIdFromText` n'est plus appliqué au nom de la branche. `branchNameIdentifiers` et `commitSubjectIdentifiers` restent, pour `next-id`.
- [ ] AC-6 : Étant donné une entrée du pointeur qui désigne un chantier clos, un chantier introuvable dans l'arbre courant, ou un dossier sans `spec.md`, et un autre chantier non clos qui déclare la branche, quand on résout le chantier actif, alors l'entrée est ignorée et le repli donne cet autre chantier.
- [ ] AC-7 : Étant donné un chantier non clos de l'arbre courant, quand on lance `atelier use <ID>` sur une branche, alors l'entrée de cette branche dans `.atelier/pointer.json` désigne ce chantier, les entrées des autres branches sont intactes, et la spec porte `branch: <branche>` (valeur précédente remplacée, autres lignes de la spec inchangées).
- [ ] AC-8 : Étant donné un chantier clos, un identifiant absent de l'arbre courant, une HEAD détachée, ou un autre chantier actif sur la branche avec un fichier de code modifié ou non suivi non commité, quand on lance `atelier use <ID>`, alors la commande sort en erreur avec un message qui dit pourquoi, sans toucher au pointeur ni à la spec. Ne bloquent pas : une modification limitée aux `freePaths` ou au dossier des chantiers, du code non commité sans chantier actif sur la branche ou avec seulement un chantier clos désigné, ou `use` vers le chantier déjà actif.
- [ ] AC-9 : Étant donné que le chantier actif de la branche a des tests figés (`tests_commit`) sans `reviewed_commit`, quand on lance `atelier use` vers un autre chantier, alors la commande réussit et affiche un avertissement qui nomme le chantier quitté. Étant donné un chantier dont `branch:` porte une autre branche qui existe encore, quand on lance `atelier use` sur la branche courante, alors la commande réussit, remplace `branch:` et avertit en nommant l'ancienne branche.
- [ ] AC-10 : Étant donné une spec, brouillon ou signée, quand l'agent tente d'éditer la valeur de `branch:` avec un outil d'écriture, alors la garde refuse, comme pour `tests_commit` ; quand `atelier use` l'écrit sur une spec signée, aucun amendement n'est exigé, et une édition ultérieure d'une autre partie de la spec n'est pas refusée à cause de cette valeur.
- [ ] AC-11 : Étant donné deux worktrees d'un même dépôt, chacun sur sa branche avec son chantier signé rendu actif par `atelier use`, quand l'agent écrit du code dans chacun, alors la garde applique dans chaque worktree les règles de son propre chantier (AC-1 d'EPIC-14).
- [ ] AC-12 : Étant donné un EPIC à branche d'intégration dont la spec déclare `branch: epic/<dossier>` et dont les enfants fusionnés sont clos, quand on est sur cette branche sans entrée dans le pointeur, alors l'EPIC est actif et la garde refuse l'écriture de code.
- [ ] AC-13 : Étant donné un chantier dont la version d'une autre branche déclare cette branche dans `branch:` (locale, ou distante comparée sans le préfixe du remote), quand on lance `atelier list`, alors la version montrée suit les règles 1 à 5 de la Description, sans aucune lecture d'identifiant dans les noms de branches.
- [ ] AC-14 : Étant donné aucune résolution de chantier actif et, dans l'arbre courant, un FEAT non clos sans `branch:` et un EPIC signé sans branche d'intégration ni `branch:`, quand une session démarre, alors le message du hook propose `/atelier:use <ID>` pour le FEAT et ne cite pas l'EPIC.
- [ ] AC-15 : Étant donné un chantier actif par le repli, quand on lance `atelier status`, alors le texte indique « (par `branch:`) » et ne contient plus « déduit des commits ».
- [ ] AC-16 : Étant donné les skills `new`, `use`, `plan` et `close`, quand on les relit, alors `/atelier:new` appelle `atelier use <ID>` après avoir écrit la spec, s'arrête sur son refus et ne lit plus le nom de la branche ; `/atelier:use` existe, commite la spec quand `branch:` change et la pousse, sauf sur la branche par défaut où le commit reste local et l'utilisateur en est averti ; `/atelier:plan` lance `atelier use <ID>` sur la branche d'intégration d'un EPIC à branche d'intégration ; `/atelier:close` lance `atelier use <ID>` au départ, et pour un EPIC après être passé sur la branche `epic/<ID>-<slug>` ; `plan` et `close` commitent et poussent la spec quand `branch:` change, avec les règles de `/atelier:use`. Vérifié par la revue.
- [ ] AC-17 : Étant donné le site et le README, quand on lance `npm run build` dans `site/`, alors il réussit et le site explique le pointeur, `/atelier:use`, le repli par `branch:`, l'absence de chantier actif, la migration des chantiers ouverts et la limite d'un chantier déplacé ; plus aucune page ni le README ne décrivent la déduction par nom de branche ou par commits ; le README cite `/atelier:use` et range `branch` parmi les champs réservés à la commande (AC-10 d'EPIC-14, partie pointeur). Vérifié par la revue et le build.
- [ ] AC-18 : Étant donné un chantier que l'on vient de passer en `done` par `atelier set-status done`, désigné par le pointeur, sans autre chantier non clos sur la branche, quand on lance `atelier status --json`, alors `workItem` est ce chantier clos avec son `baseBranch`, la prochaine étape propose d'ouvrir la PR, et l'écriture de code est refusée avec le message « clos » de la garde.
- [ ] AC-19 : Étant donné un `.atelier/pointer.json` illisible, quand l'agent écrit un fichier ou qu'on lance `atelier use <ID>`, alors la résolution le traite comme vide (avertissement qui nomme le fichier), la garde décide comme sans pointeur, et `use` réécrit un pointeur valide.
- [ ] AC-20 : Étant donné le bandeau d’état (`atelier status --band`, FEAT-44), quand le chantier actif vient du pointeur ou de `branch:`, alors le segment d’identifiant ne porte aucune mention de source (plus de « (déduit) ») ; quand aucun chantier n’est actif et que `candidates` en compte au moins deux, alors la première ligne porte le segment « plusieurs chantiers candidats » en avertissement à la place de « aucun chantier actif », et la seconde ligne donne la prochaine étape, qui propose `/atelier:use <ID>`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, outil local ; `.atelier/` n'est jamais versionné, la garde continue de refuser son écriture par l'agent.
- Performance : la résolution tourne à chaque écriture (hook de garde, délai 10 s) : le repli lit les en-têtes des specs de l'arbre courant sans git, de l'ordre de 50 chantiers ici ; il ne s'exécute que sans entrée utilisable dans le pointeur.
- Accessibilité : N/A, sorties texte de la CLI.
- Données personnelles : N/A, le pointeur ne contient que des noms de branches et des identifiants.
- Compatibilité : Node ≥ 20, aucune dépendance, Windows compris (chemin du pointeur par `join`). Rupture voulue, sans lecture de compatibilité : un chantier ouvert sans `branch:` n'est plus actif tant qu'on n'a pas lancé `/atelier:use`.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts jetables des tests (`helpers.mjs`) : branches nommées avec et sans identifiant, commits `[<ID>]`, deux worktrees (`git worktree add`), HEAD détachée, specs clos / non clos déclarant la même branche.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-11-30 : relecture de la spec signée par /code-review, avant les tests de la tranche 1 : chantier clos désigné par le pointeur seulement, et `/atelier:close` lance `atelier use` au départ (plusieurs chantiers clos déclarent souvent la même branche) ; `plan` et `close` commitent et poussent `branch:` quand il change ; le repli ignore les EPIC sans branche d'intégration (sinon candidats sur `dev` pendant toute leur vie) ; un chantier clos désigné ne bloque pas `use` ; AC-5 nomme les fonctions retirées ; domaine `pointer` dès le départ (decisions.md). AC-3, AC-5, AC-8, AC-16, AC-18 modifiés.
- 2026-11-30 : tests rouverts (gel quitté : 08eddea) : résolution : chantier clos pointé avec candidats, HEAD détachée, tests unitaires de resolveActiveWorkItem (OD6)
- 2026-11-30 : tests regelés : 839e14e
- 2026-11-30 : tests rouverts (gel quitté : daa80d38b71fc98a415f1d046d34358fec03cc24) : revue 1 RD2 et RD8 : test REF-41 AC-4 qui passe à vide, titres des tests FEAT-4 AC-6 et FEAT-46 AC-19 périmés
- 2026-11-30 : tests regelés : f895ac1
- 2026-11-30 : tests rouverts (gel quitté : 07772e9e2ced5ce0855742f9e2c1dfbdc59dd028) : revue 1 RD5 : tests de HEAD détachée regroupés et réétiquetés
- 2026-11-30 : tests regelés : 3145093
- 2026-11-30 : tests rouverts (gel quitté : 3145093) : contrôle de la tranche 3, OB2 et OD20 : nom de branche qui ne se relit pas dans branch:, refus de changement quand le chantier quitté est actif par le repli
- 2026-11-30 : tests regelés : 7011b11
- 2026-11-30 : tests rouverts (gel quitté : 7011b11) : revue tranche 3 RD11 : # collé à une valeur d'en-tête n'est plus un commentaire, le test OB2 vise une quote finale
- 2026-11-30 : tests regelés : ab12849
- 2026-11-30 : tests rouverts (gel quitté : 6923964) : tranche 4 : deux tests FEAT-35 supposaient qu'une branche portant l'identifiant dans son nom l'emporte ; avec branch: écrit par les helpers, leurs specs doivent déclarer la bonne branche
- 2026-11-30 : tests regelés : 7b57558
- 2026-11-30 : tests rouverts (gel quitté : 7b57558) : revue tranche 4 RD13 et RD14 : titres de tests FEAT-35 sur l'ancienne règle, règle 1 sans test qui discrimine le nom de la branche courante
- 2026-11-30 : tests regelés : cefe1b8
- 2026-11-30 : AC-20 ajouté, bandeau d’état adapté au pointeur : FEAT-44 (fusionné avant FEAT-46, décision Didier) suppose encore la source « commits » ; plus de mention de source, segment d’avertissement pour plusieurs candidats. Accord Didier le 2026-12-01.
- 2026-11-30 : tests rouverts (gel quitté : 7e2db984572c2e120758ca94553105565282bb97) : AC-20 : bandeau d’état adapté au pointeur, test FEAT-44 AC-5 retiré
- 2026-11-30 : tests regelés : 928285e
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
