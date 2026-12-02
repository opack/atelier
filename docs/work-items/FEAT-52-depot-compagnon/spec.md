---
id: FEAT-52
type: FEAT
title: Dépôt compagnon
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: feat/FEAT-52-depot-compagnon
created_at: 2026-12-02
rel_parent: EPIC-14
rel_depends_on: FEAT-46, FEAT-47
rel_origin: FEAT-47/F4
signed_by:
signed_at:
---

# FEAT-52 Dépôt compagnon

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Depuis FEAT-46 et FEAT-47 (lots 1 et 2 d'EPIC-14), atelier trouve le chantier actif sans convention de nommage et suit les conventions de branche et de commit du projet. Mais il n'a toujours qu'une racine, celle du dépôt où Claude est lancé : configuration (`.claude/atelier.json`), chantiers, décisions, état local et section Process du `CLAUDE.md` y sont lus et écrits. Sans `.claude/atelier.json`, `loadConfig` rend `null` et tous les hooks se taisent.

Conséquence : sur un dépôt où l'on n'a pas le droit d'ajouter des fichiers (mission chez un client), on travaille sans le cadre, ou on pollue le dépôt du client. Les AC-4, AC-5 et AC-6 d'EPIC-14 restent inatteignables, et avec eux la raison d'être de l'EPIC.

Concerne : un développeur qui mène des chantiers atelier sur le dépôt d'un client, seul, sur sa machine.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Le cadre « Dépôt compagnon » d'EPIC-14 (§4) s'applique tel quel ; cette section précise ce qu'il laisse à l'enfant.

**Deux racines, un seul mode.** atelier distingue la racine du code (`codeRoot`, le dépôt où Claude est lancé) et la racine d'atelier (`atelierRoot`, où vivent configuration, chantiers et décisions). Elles sont confondues dans un projet atelier, séparées dans un compagnon. Pointeur, garde, gel des tests, revue et clôture se comportent de la même façon dans les deux cas : seul l'emplacement des fichiers change.

**Le compagnon.** Un dépôt git, un par mission, qui a la forme d'un projet atelier sans code : `.claude/atelier.json` à sa racine, `workItemsDir` et `decisionsDir` relatifs à elle. Il reste sur une seule branche. Il n'a aucun état local : pointeur, débrayage et état du hook de fin restent dans `.atelier/` de chaque copie de travail du projet.

**Trouver le compagnon.** Par ordre :
1. un `.claude/atelier.json` dans le dépôt du projet : projet atelier, racines confondues. Si un compagnon est aussi enregistré pour ce dépôt, il est ignoré et le démarrage de session le dit ;
2. sinon, le registre utilisateur (`~/.claude/atelier/companions.json`, sous `CLAUDE_CONFIG_DIR` quand il est défini), indexé par l'URL normalisée du remote du projet : hôte et chemin, sans schéma, sans identifiant ni port, sans `.git` ni `/` final, sans tenir compte de la casse (`https://github.com/Client/App.git`, `git@github.com:client/app.git` et `ssh://git@github.com:22/client/app` donnent la même clé). Le remote est choisi par la règle de `/atelier:new` (remote suivi, puis `origin`, puis l'unique) ;
3. sinon, atelier reste muet comme aujourd'hui.

Un compagnon enregistré mais inutilisable (dossier absent, pas un dépôt git, sans `.claude/atelier.json`) n'est jamais une raison de se taire : le démarrage de session le dit, la garde refuse l'écriture de code avec le même message, et les commandes de la CLI sortent en erreur.

**Installer : variante compagnon de `/atelier:init`.**
- Sur un dépôt sans configuration ni compagnon enregistré, `/atelier:init` demande si le dépôt accueille les fichiers d'atelier (installation actuelle) ou s'il faut un compagnon. Pour un compagnon, il demande son emplacement : un dossier existant qui a la forme d'un compagnon, ou un dossier à créer (`git init`, `.claude/atelier.json`, dossiers des chantiers et des décisions, commit d'installation).
- Il écrit dans la configuration du compagnon `branchFormat` et `commitFormat` explicitement : les conventions du client qu'il détecte (noms de branches, sujets de `git log`, hook commitlint), validées par l'utilisateur, sinon `null`. Une clé absente vaudrait la convention d'atelier, qui laisserait `[<ID>]` chez le client.
- Il enregistre le compagnon dans le registre, puis configure la copie de travail : exclusion de `.atelier/` dans le fichier d'exclusion de git (`git rev-parse --git-path info/exclude`, commun aux worktrees), et de `.claude/settings.local.json` s'il n'est pas déjà ignoré ; accès au compagnon par `permissions.additionalDirectories` dans `.claude/settings.local.json` (fusionné avec l'existant). Il n'écrit rien d'autre dans le dépôt du projet : ni `CLAUDE.md`, ni `.gitignore`, ni `.claude/settings.json`.
- Le plugin doit être activé au scope utilisateur : `/atelier:init` le vérifie et, sinon, donne la commande à lancer, sans l'exécuter.
- Dans une copie neuve (clone ou worktree) d'un dépôt dont le compagnon est enregistré, `/atelier:init` ne configure que la copie, sans redemander l'emplacement. Relancé sur une copie configurée, il ne change rien.
- Un dépôt sans remote ne peut pas être enregistré : le message le dit et propose d'ajouter un remote.

**Créer `.atelier/`.** Avec un compagnon, toute création de `.atelier/` (pointeur, débrayage, état du hook de fin) pose d'abord son exclusion dans le fichier d'exclusion de git, de façon idempotente, que `/atelier:init` ait été lancé dans la copie ou non.

**Démarrage de session.** Avec un compagnon, le hook de démarrage :
- nomme le compagnon et son emplacement ;
- si la copie n'est pas configurée (exclusion de `.atelier/` absente, ou compagnon absent de `additionalDirectories`), demande de lancer `/atelier:init` ;
- injecte la section Process rendue pour la configuration du compagnon (`renderProcessSection`), qui tient lieu de section du `CLAUDE.md` ;
- puis donne l'état du chantier actif, comme aujourd'hui.

**Garde d'écriture.**
- Une spec du compagnon est protégée comme une spec du projet : modification d'une spec signée refusée sans amendement, champs écrits par la CLI (`branch:`, `tests_commit`…) acceptés. Son historique se lit dans le compagnon.
- Les autres fichiers du compagnon sont libres, sauf les `sensitivePaths`.
- Dans le dépôt du projet, tout fichier est du code sauf `.atelier/**` et `.claude/settings.local.json`, ainsi que les `freePaths` que la configuration du compagnon déclare explicitement : les `freePaths` par défaut (`docs/**`, `CLAUDE.md`, `README.md`…) ne s'appliquent pas aux fichiers du client, qui sont des livrables.
- Un fichier hors des deux racines : comportement actuel.

**Lire.** Tout ce qui concerne les chantiers se lit dans le compagnon : dossiers, historique des specs et des revues, identifiants pris par `next-id` (dossiers, sujets de commit et branches du compagnon seulement : les `[FIX-3]` du client ne comptent plus), relations, `list`, `follow-ups`, dépendances et enfants vérifiés par `close-check`. Le code, les tests, leurs commits, la branche, les contrôles et les plages de revue (`tests_commit`, `slice_base`, `reviewed_commit`) se lisent dans le dépôt du projet. Un contrôle qui croisait l'historique de la spec et celui du code dans le même dépôt donne, sur une branche dédiée au chantier, le même résultat que dans un projet atelier.

**Commiter les documents.** Les skills ne composent plus les commits de documents eux-mêmes, et un test d'architecture le garantit pour toute skill future : une commande de la CLI commite les documents d'un chantier là où ils vivent, en nommant ses chemins (le dossier du chantier, et les ADR qu'il crée), jamais tout l'index ; dans un projet atelier, elle suit `commitFormat` comme aujourd'hui. Dans un compagnon, le sujet suit toujours la convention d'atelier (`docs(work-items): [<ID>] <description>`), quel que soit `commitFormat`, qui ne régit que les commits du dépôt du projet. Le compagnon est poussé après chaque commit quand il a un remote (même règle que `/atelier:new`), jamais tiré ni rebasé ; un échec de push est signalé sans bloquer.

**Clore.** Dans un compagnon, `done` veut dire « clos par atelier » : revue faite, bilan écrit, verdict donné. Il ne dit rien de la fusion chez le client, qu'atelier ne suit pas. La clôture demande le lien de la PR du client s'il y en a une et l'écrit dans le bilan. La PR proposée au client ne cite ni atelier, ni l'identifiant du chantier (sauf si `commitFormat` le porte), ni les documents du compagnon.

**ADR.** Les décisions de ce chantier qui dépassent le chantier (deux racines, registre, sens de `done` dans un compagnon, format des commits du compagnon) deviennent des ADR à partir de 0014. À la clôture, le bilan réexamine l'ADR 0011 (pas de rétrocompatibilité tant qu'atelier ne sert à aucun projet réel) et un nouvel ADR le remplace si la réponse change.

**Documenter.** Le site explique le compagnon : quand l'utiliser, le registre, où lancer Claude, l'activation au scope utilisateur, `/atelier:init` dans une copie neuve, le sens de `done`, et les limites (session cloud, branche partagée avec l'équipe du client).

**Hors périmètre.**
- Le compagnon en session Claude Code cloud : le scope utilisateur et le registre ne survivent pas à un conteneur neuf. Documenté comme limite.
- Un EPIC à branche d'intégration dans un compagnon : son nom `epic/<ID>-<slug>`, imposé par atelier et retrouvé par ce nom, laisserait l'identifiant chez le client. Rien ne le refuse ; c'est une limite documentée, et le correctif (branche d'intégration nommée selon `branchFormat` ou par l'utilisateur, retrouvée par le `branch:` de l'EPIC, aussi utile dans un projet atelier) devient une suite du bilan, à traiter avant le premier EPIC d'intégration chez un client. Un EPIC sans branche d'intégration fonctionne dans un compagnon.
- Le déplacement d'un compagnon ou le changement d'URL du remote : on relance `/atelier:init`. Aucune commande de désinscription.
- Le partage du compagnon avec l'équipe du client, et plusieurs projets par compagnon (hors périmètre d'EPIC-14).
- Le passage d'un projet du mode compagnon au mode projet atelier, ou l'inverse.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Racines : `findProjectRoot` et `loadConfig` (`lib/cli/common.mjs`) deviennent une résolution des deux racines, faite une fois par commande ou hook ; normalisation de l'URL du remote et lecture du registre en fonctions pures (nouveau domaine, par exemple `lib/companion.mjs` et `lib/cli/companion.mjs`).
- Tous les lecteurs qui joignent `projectRoot` et `workItemsDir` ou lancent git sur les documents : `identifiers`, `pointer`, `relations`, `list`, `follow-ups`, `close`, `review`, `tdd`, `spec`, `conventions` (`check-commits` coupe sa plage au commit qui a ajouté la spec), `write-guard`, `next-step` (démarrage de session). À inventorier au plan : chaque appel git doit viser le bon dépôt.
- Créations de `.atelier/` : `lib/cli/pointer-use.mjs`, `lib/cli/write-guard.mjs` (débrayage), `lib/cli/checks.mjs` (état du hook de fin).
- `nonCodePaths` (`lib/common.mjs`) et `decideWrite` (`lib/write-guard.mjs`) : chemins libres selon la racine.
- Skills : `init` (variante compagnon), `new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`, `follow-ups` (commits de documents par la CLI, chemins des documents donnés par `status --json`) ; agents qui lisent les documents par chemin relatif.
- Les tests figés des chantiers précédents appellent des fonctions avec `projectRoot` : garder ces signatures valides pour un projet atelier (aucune ligne de test figé ne change).
- Site : `projet/installation.md`, `reference/configuration.md`, `reference/limites.md`, `reference/commandes.md`, et une page sur le compagnon.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Plage de `check-commits` dans un compagnon : elle commence aujourd'hui au commit qui a ajouté la spec, absent du dépôt du projet. Partir de la base, ou d'un commit du projet enregistré à l'ouverture du chantier (par `atelier use`) : à trancher au plan.
- Nom et forme des commandes de la CLI (configuration du compagnon et de la copie, commit des documents) : à trancher au plan.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné les URL `https://github.com/Client/App.git`, `git@github.com:client/app.git`, `ssh://git@github.com:22/client/app/` et `https://user@github.com/client/app`, quand on les normalise, alors elles donnent toutes `github.com/client/app` ; `https://gitlab.com/client/app` et `github.com/client/app2` donnent d'autres clés.
- [ ] AC-2 : Étant donné un dépôt sans `.claude/atelier.json` dont le remote est enregistré dans le registre vers un compagnon valide, quand on lance `atelier status --json` dans le dépôt, dans un autre clone (remote en ssh au lieu de https) ou dans un worktree, alors atelier est installé, la racine du code est la copie de travail, la racine d'atelier est le compagnon, et les chantiers listés sont ceux du compagnon.
- [ ] AC-3 : Étant donné un dépôt qui a son `.claude/atelier.json` et un compagnon enregistré pour son remote, quand on lance une commande ou que la session démarre, alors les deux racines sont le dépôt, et le démarrage de session signale que le compagnon enregistré est ignoré.
- [ ] AC-4 : Étant donné un dépôt sans configuration ni compagnon enregistré, ou un dépôt sans remote, quand les hooks tournent, alors ils restent muets comme aujourd'hui ; quand on demande d'enregistrer un compagnon pour un dépôt sans remote, alors c'est refusé avec un message qui propose d'ajouter un remote.
- [ ] AC-5 : Étant donné un compagnon enregistré dont le dossier est absent, n'est pas un dépôt git ou n'a pas de `.claude/atelier.json`, quand la session démarre, que l'agent écrit un fichier de code ou qu'on lance une commande de la CLI, alors le démarrage le dit, la garde refuse l'écriture avec ce même motif, et la commande sort en erreur avec ce motif.
- [ ] AC-6 : Étant donné un dépôt dont le compagnon est enregistré et une copie neuve non configurée, quand la session démarre, alors le hook nomme le compagnon et demande `/atelier:init` ; après la configuration de la copie, le fichier d'exclusion de git contient une seule ligne pour `.atelier/` (et pour `.claude/settings.local.json` s'il n'était pas déjà ignoré), `.claude/settings.local.json` donne le compagnon dans `permissions.additionalDirectories` en gardant ses autres réglages, `git status` du projet est vide, et le hook ne demande plus `/atelier:init`. Relancée, la configuration ne change aucun fichier.
- [ ] AC-7 : Étant donné un compagnon et une copie jamais configurée, quand `atelier use <ID>`, le débrayage ou le hook de fin crée `.atelier/`, alors l'exclusion de `.atelier/` est posée avant, une seule fois, dans le fichier d'exclusion commun (`git rev-parse --git-path info/exclude`), y compris depuis un worktree ; dans un projet atelier, rien n'est écrit dans ce fichier.
- [ ] AC-8 : Étant donné un compagnon et un chantier signé actif, quand l'agent modifie la spec signée dans le compagnon sans amendement, alors la garde refuse comme dans un projet atelier ; quand la CLI y écrit `branch:` ou `tests_commit`, alors elle accepte ; quand l'agent écrit `plan.md` ou une décision du compagnon, alors elle accepte.
- [ ] AC-9 : Étant donné un compagnon sans `freePaths` déclarés et aucun chantier actif, quand l'agent écrit `README.md`, `docs/guide.md` ou `CLAUDE.md` dans le dépôt du projet, alors la garde refuse (ce sont des fichiers de code) ; quand il écrit `.atelier/x` ou `.claude/settings.local.json`, alors elle accepte ; avec `"freePaths": ["docs/**"]` dans la configuration du compagnon, `docs/guide.md` est accepté.
- [ ] AC-10 : Étant donné un compagnon qui contient FEAT-1 et FEAT-2, et un dépôt du projet dont les commits et les branches portent `[FEAT-9]` et `feat/FEAT-12-x`, quand on lance `atelier next-id FEAT`, alors il rend `FEAT-3`.
- [ ] AC-11 : Étant donné un compagnon, quand on mène par la CLI un chantier TDD complet (création et `atelier use`, signature, tests figés, implémentation, `set-reviewed` de la tranche puis du chantier, `close-check`, `set-status done`), alors chaque étape donne le même résultat que dans un projet atelier, `git status` du dépôt du projet ne montre que le code et les tests du chantier (et rien sous `.atelier/` ni `.claude/`), aucun commit du dépôt du projet ne touche un fichier d'atelier, et la spec, la revue et le bilan sont commités dans le compagnon.
- [ ] AC-12 : Étant donné un compagnon où un fichier d'un autre chantier est modifié et ajouté à l'index, quand on commite les documents du chantier actif par la CLI, alors le commit ne contient que les chemins du chantier (son dossier et ses ADR) et son sujet est `docs(work-items): [<ID>] <description>` même avec `commitFormat` à `null` ou `<ID>: <description>` ; l'autre fichier reste modifié et dans l'index. Dans un projet atelier, la même commande suit `commitFormat`.
- [ ] AC-13 : Étant donné un compagnon qui a un remote, quand la CLI commite des documents, alors elle pousse le compagnon ; sans remote, elle ne pousse rien ; un push refusé est signalé et le commit reste.
- [ ] AC-14 : Étant donné un compagnon, quand la session démarre, alors le contexte injecté contient la section Process rendue pour sa configuration (conventions déclarées comprises) ; dans un projet atelier, il ne la contient pas.
- [ ] AC-15 : Étant donné les skills et les agents, quand les tests d'architecture tournent, alors aucun ne commite un document de chantier autrement que par la commande de commit des documents (ni `git add` ou `git commit` sur un chemin de document, ni `atelier conventions commit docs work-items`) ; une skill ajoutée plus tard qui le ferait fait échouer le test.
- [ ] AC-16 : Étant donné un projet atelier, quand on lance la suite de tests existante, alors elle passe sans qu'aucune ligne d'un test figé ait changé.
- [ ] AC-17 : Étant donné la skill `/atelier:init`, quand on la relit (vérifié en revue), alors sa variante compagnon demande l'emplacement du compagnon sauf s'il est déjà enregistré, peut créer un compagnon neuf, écrit `branchFormat` et `commitFormat` explicitement (conventions du client validées, sinon `null`), vérifie l'activation au scope utilisateur sans l'exécuter, et n'écrit rien dans un fichier versionné du dépôt du projet.
- [ ] AC-18 : Étant donné les skills et les agents, quand on les relit (vérifié en revue), alors aucun ne lit ni n'écrit un document de chantier par un chemin relatif au dossier courant ; `/atelier:close`, dans un compagnon, demande le lien de la PR du client, l'écrit dans le bilan, et propose une PR qui ne cite ni atelier, ni les documents du compagnon, ni l'identifiant du chantier sauf si `commitFormat` le porte.
- [ ] AC-19 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et explique le compagnon (quand l'utiliser, registre, où lancer Claude, scope utilisateur, `/atelier:init` dans une copie neuve, commits du compagnon, sens de `done`) et ses limites (session cloud, branche partagée avec l'équipe du client, nom de la branche d'intégration d'un EPIC), en vouvoyant le lecteur (vérifié en revue).
- [ ] AC-20 : Étant donné la clôture du chantier, quand on relit `docs/decisions/` et le bilan (vérifié en revue), alors les ADR à partir de 0014 énoncent les deux racines, le registre, le sens de `done` dans un compagnon et le format des commits du compagnon, et le bilan dit si l'ADR 0011 tient encore (un nouvel ADR le remplace sinon).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le registre ne contient que des URL et des chemins locaux, aucun secret. atelier n'écrit jamais dans un fichier versionné du client ; l'accès au compagnon passe par `additionalDirectories` de Claude Code, rien de plus large.
- Performance : la résolution des racines lit un petit fichier JSON et lance au plus deux commandes git ; le hook de garde reste sous son délai de 10 s.
- Accessibilité : N/A, sortie texte de la CLI et des hooks, inchangée dans sa forme.
- Données personnelles : le registre et `settings.local.json` contiennent des chemins de la machine de l'utilisateur ; ni l'un ni l'autre n'est versionné.
- Compatibilité : Windows, macOS, Linux (chemins absolus Windows dans le registre et `additionalDirectories`, casse ignorée là où le système l'ignore) ; Node ≥ 20, aucune dépendance ; projets atelier existants inchangés.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
