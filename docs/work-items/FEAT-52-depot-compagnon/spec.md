---
id: FEAT-52
type: FEAT
title: Dépôt compagnon
status: signed
tdd: yes
branch: feat/FEAT-52-depot-compagnon
created_at: 2026-12-02
rel_parent: EPIC-14
rel_depends_on: FEAT-46, FEAT-47
rel_origin: FEAT-47/F4
signed_by: Opack
signed_at: 2026-12-02
slice_tdd: no
tests_commit: 
slice: 10
slice_base: 8b236922f3a711601f42b83e782e93d28a645944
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

**Le compagnon.** Un dépôt git, un par mission, qui a la forme d'un projet atelier sans code : `.claude/atelier.json` à sa racine, `workItemsDir` et `decisionsDir` relatifs à elle. Il reste sur une seule branche. Il n'a aucun état local : pointeur, débrayage et état du hook de fin restent dans `.atelier/` de chaque copie de travail du projet. Il ne peut être ni le dossier du projet, ni un dossier à l'intérieur de celui-ci, ni un dossier qui le contient.

**Le registre.** Un fichier JSON de l'utilisateur, `~/.claude/atelier/companions.json` (sous `CLAUDE_CONFIG_DIR` quand cette variable est définie), qui associe des clés de remote à des chemins absolus de compagnons. La clé est l'URL normalisée du remote : hôte et chemin, sans schéma, sans identifiant, mot de passe ni port, sans `.git` ni `/` final, sans tenir compte de la casse (`https://github.com/Client/App.git`, `git@github.com:client/app.git` et `ssh://git@github.com:22/client/app` donnent `github.com/client/app`). Seule la clé est stockée et affichée, jamais l'URL brute, qui peut porter un jeton. Un remote qui est un chemin local (`/srv/git/app.git`, `C:\…`, `file://…`) n'a pas de clé : il ne peut pas être enregistré, avec un message. Plusieurs clés peuvent mener au même compagnon (alias) : relancer `/atelier:init` dans un clone dont l'URL n'est pas reconnue l'ajoute. Pour retirer une entrée, on édite le fichier (documenté) : aucune commande de désinscription. Un registre illisible (JSON invalide, lecture impossible) n'est jamais lu comme vide : c'est une erreur, signalée comme un compagnon inutilisable. Dans un projet atelier, le registre ne sert qu'à l'avertissement du démarrage de session : une erreur de lecture y est signalée sans rien bloquer.

**Trouver le compagnon.** Par ordre :
1. un `.claude/atelier.json` dans le dépôt du projet : projet atelier, racines confondues. Si un compagnon est aussi enregistré pour l'un de ses remotes, il est ignoré et le démarrage de session le dit ;
2. sinon, le registre, interrogé avec la clé de **chaque** remote du dépôt (pas seulement celui de la branche courante, pour qu'un fork avec `origin` et `upstream` retrouve son compagnon sur toutes ses branches). Plusieurs compagnons différents trouvés : erreur claire, qui les nomme. Un seul : c'est le compagnon ;
3. sinon, atelier reste muet comme aujourd'hui.

Un compagnon enregistré mais inutilisable (dossier absent, pas un dépôt git, sans `.claude/atelier.json`, registre illisible, plusieurs compagnons) n'est jamais une raison de se taire : le démarrage de session donne le motif et propose `/atelier:init` ; la garde refuse l'écriture de code avec ce motif, comme elle refuse sur toute erreur dès qu'un compagnon est enregistré ; les commandes de la CLI sortent en erreur avec ce motif, sauf `atelier status` (et `--json`, `--band`), qui le rend dans sa sortie pour que `/atelier:init` et le bandeau puissent l'afficher. Un dossier lancé comme projet alors qu'il figure comme compagnon dans le registre fait dire au démarrage de session de lancer Claude dans le dossier du projet.

**Installer : variante compagnon de `/atelier:init`.**
- Sur un dépôt sans configuration ni compagnon enregistré, `/atelier:init` demande si le dépôt accueille les fichiers d'atelier (installation actuelle) ou s'il faut un compagnon. Pour un compagnon, il demande son emplacement : un dossier existant qui a la forme d'un compagnon, ou un dossier à créer (`git init`, `.claude/atelier.json`, dossiers des chantiers et des décisions, commit d'installation). Un emplacement dans le projet, ou qui contient le projet, est refusé.
- Il détecte les contrôles du projet (`checks`), qui s'exécutent dans le dépôt du projet, comme l'installation actuelle.
- Il écrit dans la configuration du compagnon `branchFormat` et `commitFormat` explicitement : les conventions du client qu'il détecte (noms de branches, sujets de `git log`, hook commitlint), validées par l'utilisateur, sinon `null`. Une clé absente vaudrait la convention d'atelier, qui laisserait `[<ID>]` chez le client. Un ticket du client (`JIRA-123`) n'est jamais traduit en `<ID>` : l'identifiant d'atelier n'a rien à faire dans ses branches ni dans ses commits. Il propose un modèle sans `<ID>` (ou `null`) et prévient si l'utilisateur tient à garder `<ID>`.
- Il enregistre le compagnon dans le registre (en fusionnant avec les entrées existantes, une clé déjà présente étant remplacée), puis configure la copie de travail : exclusion de `.atelier/` dans le fichier d'exclusion de git (`git rev-parse --git-path info/exclude`, commun aux worktrees), et de `.claude/settings.local.json` s'il n'est pas déjà ignoré ; accès au compagnon par `permissions.additionalDirectories` dans `.claude/settings.local.json`, fusionné avec l'existant. Un `.claude/settings.local.json` versionné par le client ou illisible est refusé avec un message, sans rien écrire. Il n'écrit rien d'autre dans le dépôt du projet : ni `CLAUDE.md`, ni `.gitignore`, ni `.claude/settings.json`.
- Il dit ensuite de relancer la session (ou d'ajouter le dossier par `/add-dir`) : l'accès au compagnon écrit pendant la session peut ne pas y valoir.
- Le plugin doit être activé au scope utilisateur : `/atelier:init` le vérifie et, sinon, donne la commande à lancer, sans l'exécuter.
- Dans une copie neuve (clone ou worktree) d'un dépôt dont le compagnon est enregistré, `/atelier:init` ne configure que la copie, sans redemander l'emplacement. Relancé sur une copie configurée, il ne change rien. Sur un compagnon inutilisable (dossier déplacé ou supprimé), il redemande l'emplacement, remplace l'entrée du registre et met à jour `additionalDirectories`.
- Un dépôt sans remote, ou dont les remotes sont des chemins locaux, ne peut pas être enregistré : le message le dit et propose d'ajouter un remote.

**Créer `.atelier/`.** Avec un compagnon, toute création de `.atelier/` (pointeur, débrayage, état du hook de fin, état du hook d'arrêt) passe par un même utilitaire qui pose d'abord son exclusion dans le fichier d'exclusion de git, de façon idempotente, que `/atelier:init` ait été lancé dans la copie ou non.

**Démarrage de session.** Avec un compagnon, le hook de démarrage :
- nomme le compagnon et son emplacement ;
- si la copie n'est pas configurée (exclusion de `.atelier/` absente, ou compagnon absent de `additionalDirectories`), demande de lancer `/atelier:init` ;
- si le dépôt du projet versionne `.claude/settings.local.json` (atelier n'y écrit jamais), la copie compte comme configurée dès que `.atelier/` est exclu, et le démarrage rappelle de donner l'accès au compagnon par `/add-dir`, jamais `/atelier:init`, avant comme après l'exclusion ;
- injecte la section Process rendue pour la configuration du compagnon (`renderProcessSection`), qui tient lieu de section du `CLAUDE.md` : le dossier des chantiers y est le chemin absolu dans le compagnon, et une ligne dit que les documents se commitent par la CLI, dans le compagnon ;
- puis donne l'état du chantier actif, comme aujourd'hui.

`atelier check-process` n'a pas de sens dans un compagnon (aucun `CLAUDE.md` à vérifier) : il le dit et sort en erreur.

**`atelier status --json`.** Il donne les deux racines (chemins absolus), le mode (projet atelier ou compagnon), l'état de la copie (configurée ou non) et, le cas échéant, le motif d'un compagnon inutilisable ; le dossier du chantier y est un chemin absolu, dans les deux modes. Les skills y prennent les chemins des documents.

**Garde d'écriture.** Les règles d'aujourd'hui s'appliquent, chacune à sa racine :
- Une spec du compagnon est protégée comme une spec du projet : modification d'une spec signée refusée sans amendement, changement par l'agent des champs réservés à la CLI refusé. Son historique se lit dans le compagnon.
- L'état d'atelier reste interdit à l'agent : `.atelier/**` de la copie, la configuration d'atelier (le `.claude/atelier.json` du compagnon, même à sa création quand le compagnon est inutilisable ; dans le projet, sa création aussi, qui ferait basculer le mode et laisserait un fichier chez le client) et le registre des compagnons (le vider rendrait atelier muet sur le dépôt).
- Les autres fichiers du compagnon sont libres, sauf les `sensitivePaths`.
- Dans le dépôt du projet, `sensitivePaths` et `testPaths` de la configuration du compagnon s'appliquent. Tout autre fichier est du code, sauf `.claude/settings.local.json` et les `freePaths` que la configuration du compagnon déclare explicitement : les `freePaths` par défaut (`docs/**`, `CLAUDE.md`, `README.md`…) ne s'appliquent pas aux fichiers du client, qui sont des livrables.
- Un fichier hors des deux racines : comportement actuel.

**Lire.** Tout ce qui concerne les chantiers se lit dans le compagnon : dossiers, historique des specs et des revues, identifiants pris par `next-id` (dossiers, sujets de commit et branches du compagnon seulement : les `[FIX-3]` du client ne comptent plus), relations, `list`, `follow-ups`, dépendances et enfants vérifiés par `close-check`. Le code, les tests, leurs commits, la branche, les contrôles et les plages de revue (`tests_commit`, `slice_base`, `reviewed_commit`) se lisent dans le dépôt du projet.

Les contrôles qui croisent l'historique de la spec et celui du code dans un même dépôt ont un équivalent explicite :
- **Amendement depuis la revue.** Aujourd'hui, la spec est relue telle qu'elle était dans `reviewed_commit`. Dans un compagnon, ce commit du projet ne contient pas la spec : `set-reviewed` enregistre aussi le commit du compagnon au moment de la revue (champ d'en-tête écrit par la CLI), et la comparaison se fait avec la spec de ce commit. Un amendement commité dans le compagnon après la revue rend la revue périmée, comme dans un projet atelier.
- **Commits du chantier (`check-commits`).** Sa plage commence aujourd'hui au commit qui a ajouté la spec, absent du dépôt du projet. Dans un compagnon, elle part du point où la branche quitte sa base (`git merge-base` avec la base de la revue) ; les commits d'autrui sur une branche partagée y sont donc vérifiés (limite documentée).

**Commiter les documents.** Les skills ne composent plus les commits de documents eux-mêmes, et un test d'architecture le garantit pour toute skill future : une commande de la CLI commite les documents d'un chantier là où ils vivent.
- Elle prend les fichiers à commiter explicitement, tous dans le dossier du chantier (par exemple la spec seule pour une signature ; un ADR proposé y vit aussi, selon le modèle d'ADR de FEAT-53) ; un chemin hors du dossier du chantier est refusé. Le commit ne nomme que ces chemins, jamais tout l'index.
- Dans un projet atelier, le sujet suit `commitFormat` comme aujourd'hui. Dans un compagnon, il suit toujours la convention d'atelier (`docs(work-items): [<ID>] <description>`), quel que soit `commitFormat`, qui ne régit que les commits du dépôt du projet.
- Dans un compagnon, elle pousse ensuite la branche courante du compagnon vers son remote (remote suivi, sinon `origin`, sinon l'unique ; aucun remote : rien), sans invite (aucune demande d'identifiants ne bloque) et avec un délai borné ; jamais de pull ni de rebase. Un push refusé ou expiré donne un avertissement, le commit reste, et la commande sort avec le code 0. Dans un projet atelier, le push reste fait par les skills selon les règles de `/atelier:new`.
- Un commit bloqué par un autre (`index.lock` du compagnon pris par une autre session) est signalé clairement.

**Dans le dépôt du projet, rien d'atelier.** Avec un compagnon :
- `/atelier:new` crée ou garde la branche du projet, mais ne la pousse pas pour réserver l'identifiant : c'est le push du compagnon qui le réserve, et `atelier conventions reserves-id` répond oui ;
- un EPIC (sans code) se clôt dans le compagnon, sans branche ni PR dans le projet ;
- un SPIKE se clôt dans le compagnon, sans PR dans le projet : son code est jeté et ses documents sont déjà dans le compagnon. `close-check` juge son code sur le seul dépôt du projet (tout fichier de son diff net y est du code ou un autre fichier, aucun dossier du compagnon n'y compte) et accepte un SPIKE qui n'a aucun commit dans le projet.

**Clore.** Dans un compagnon, `done` veut dire « clos par atelier » : revue faite, bilan écrit, verdict donné. Il ne dit rien de la fusion chez le client, qu'atelier ne suit pas. La clôture demande le lien de la PR du client s'il y en a une et l'écrit dans le bilan. La PR proposée au client ne cite ni atelier, ni l'identifiant du chantier (sauf si `commitFormat` le porte), ni les documents du compagnon.

**ADR.** Les décisions de ce chantier qui dépassent le chantier deviennent des ADR, écrits selon le modèle d'ADR en vigueur (FEAT-53 : ADR proposé dans le dossier du chantier, déplacé dans `docs/decisions/` à son acceptation) et numérotés à la suite du dernier numéro pris sur toutes les branches (`docs/decisions/` et dossiers d'ADR des chantiers) au moment de leur écriture : les deux racines et le registre, le sens de `done` dans un compagnon (qui complète l'ADR 0001, statut jugé dans l'arbre courant), le format des commits du compagnon. À la clôture, le bilan réexamine l'ADR 0011 (pas de rétrocompatibilité tant qu'atelier ne sert à aucun projet réel) et un nouvel ADR le remplace si la réponse change.

**Documenter.** Le site explique le compagnon : quand l'utiliser, le registre (alias, retrait d'une entrée à la main), où lancer Claude, l'activation au scope utilisateur, `/atelier:init` dans une copie neuve ou après un déplacement du compagnon, les commits du compagnon, le sens de `done`, et les limites (session cloud, branche partagée avec l'équipe du client, nom de la branche d'intégration d'un EPIC, URL https et ssh qui ne se rapprochent pas chez Azure DevOps et Bitbucket Server : enregistrer les deux par alias).

**Hors périmètre.**
- Le compagnon en session Claude Code cloud : le scope utilisateur et le registre ne survivent pas à un conteneur neuf. Documenté comme limite.
- Un EPIC à branche d'intégration dans un compagnon : son nom `epic/<ID>-<slug>`, imposé par atelier et retrouvé par ce nom, laisserait l'identifiant chez le client. Rien ne le refuse ; c'est une limite documentée, et le correctif (branche d'intégration nommée selon `branchFormat` ou par l'utilisateur, retrouvée par le `branch:` de l'EPIC, aussi utile dans un projet atelier) devient une suite du bilan, à traiter avant le premier EPIC d'intégration chez un client. Un EPIC sans branche d'intégration fonctionne dans un compagnon.
- Une commande de désinscription du registre, et la normalisation propre à un hébergeur (Azure DevOps, Bitbucket Server).
- Un même compagnon utilisé depuis plusieurs machines : il n'est jamais tiré, et deux copies divergeraient.
- Le partage du compagnon avec l'équipe du client, et plusieurs projets par compagnon (hors périmètre d'EPIC-14).
- Le passage d'un projet du mode compagnon au mode projet atelier, ou l'inverse.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Racines : `findProjectRoot` et `loadConfig` (`lib/cli/common.mjs`) deviennent une résolution des deux racines, faite une fois par commande ou hook ; normalisation de l'URL du remote et lecture du registre en fonctions pures (nouveau domaine, par exemple `lib/companion.mjs` et `lib/cli/companion.mjs`).
- Tous les lecteurs qui joignent `projectRoot` et `workItemsDir` ou lancent git sur les documents : `identifiers`, `pointer`, `relations`, `list`, `follow-ups`, `close`, `review` (`reviewFacts` relit la spec à `reviewed_commit`), `tdd` (historique de `tests_commit` dans la spec), `spec`, `conventions` (`check-commits` coupe sa plage au commit qui a ajouté la spec), `write-guard`, `next-step` (démarrage de session, `directory` relatif au projet dans `status --json`). À inventorier au plan : chaque appel git doit viser le bon dépôt.
- Créations de `.atelier/` : `lib/cli/pointer-use.mjs`, `lib/cli/write-guard.mjs` (débrayage), `lib/cli/checks.mjs` (état du hook de fin), `lib/cli/stop-hook.mjs`.
- `nonCodePaths` (`lib/common.mjs`), `decideWrite` (`lib/write-guard.mjs`) et le `catch` de `hookGuard` (qui ne refuse aujourd'hui que si `.claude/atelier.json` est dans le projet).
- Bandeau (`hooks/band.mjs`) : il passe `env: { CLAUDE_PROJECT_DIR }` à `atelier status --band` ; vérifier au plan que `HOME` et `CLAUDE_CONFIG_DIR` restent transmis, sinon il lit un autre registre.
- Skills : `init` (variante compagnon), `new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`, `follow-ups` (commits de documents par la CLI, chemins des documents donnés par `status --json`) ; agents qui lisent les documents par chemin relatif.
- Les tests figés des chantiers précédents appellent des fonctions avec `projectRoot` : garder ces signatures valides pour un projet atelier (aucune ligne de test figé ne change).
- Site : `projet/installation.md`, `reference/configuration.md`, `reference/limites.md`, `reference/commandes.md`, et une page sur le compagnon.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Nom et forme des commandes de la CLI (configuration du compagnon et de la copie, commit des documents) et nom du champ d'en-tête qui enregistre le commit du compagnon à la revue : à trancher au plan.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné les URL `https://github.com/Client/App.git`, `git@github.com:client/app.git`, `ssh://git@github.com:22/client/app/` et `https://user:secret@github.com/client/app`, quand on les normalise, alors elles donnent toutes `github.com/client/app` ; `https://gitlab.com/client/app` et `https://github.com/client/app2` donnent d'autres clés ; `/srv/git/app.git`, `C:\repos\app` et `file:///srv/git/app.git` n'ont pas de clé.
- [ ] AC-2 : Étant donné un dépôt sans `.claude/atelier.json` dont un remote est enregistré dans le registre vers un compagnon valide, quand on lance `atelier status --json` dans le dépôt, dans un autre clone (remote en ssh au lieu de https) ou dans un worktree, alors atelier est installé, le mode est « compagnon », la racine du code est la copie de travail, la racine d'atelier est le compagnon (chemins absolus), le dossier du chantier actif est un chemin absolu dans le compagnon, le dossier des chantiers (`workItemsDirectory`) est un chemin absolu dans le compagnon, et les chantiers listés sont ceux du compagnon ; dans un projet atelier, le dossier du chantier et le dossier des chantiers sont aussi des chemins absolus ; dans les deux modes, ces deux dossiers sont écrits avec des `/`, sur tous les systèmes.
- [ ] AC-3 : Étant donné un dépôt avec deux remotes (`origin` non enregistré, `upstream` enregistré) et une branche qui suit `origin`, quand on lance `atelier status --json`, alors le compagnon est trouvé ; quand les deux remotes mènent à deux compagnons différents, alors c'est une erreur qui les nomme.
- [ ] AC-4 : Étant donné un dépôt qui a son `.claude/atelier.json` et un compagnon enregistré pour son remote, quand on lance une commande ou que la session démarre, alors les deux racines sont le dépôt, et le démarrage de session signale que le compagnon enregistré est ignoré.
- [ ] AC-5 : Étant donné un dépôt sans configuration ni compagnon enregistré, ou un dépôt sans remote, quand les hooks tournent, alors ils restent muets comme aujourd'hui.
- [ ] AC-6 : Étant donné un registre qui contient déjà une entrée, quand on enregistre un compagnon par la CLI pour un autre dépôt, puis de nouveau pour le même dépôt vers un autre dossier, alors le registre (sous `CLAUDE_CONFIG_DIR` quand il est défini) garde l'autre entrée et remplace la sienne, et ne contient aucune URL brute ; l'enregistrement est refusé avec un message pour un dépôt sans remote ou aux seuls remotes locaux, et pour un compagnon égal au projet, situé dans son arbre ou qui le contient.
- [ ] AC-7 : Étant donné un compagnon enregistré dont le dossier est absent, n'est pas un dépôt git ou n'a pas de `.claude/atelier.json`, ou un registre au JSON invalide, quand la session démarre, que l'agent écrit un fichier de code, qu'on lance une commande de la CLI ou `atelier status --json`, alors le démarrage donne le motif et propose `/atelier:init`, la garde refuse l'écriture avec ce motif, la commande sort en erreur avec ce motif, et `status --json` le rend dans sa sortie sans sortir en erreur, et le bandeau l'affiche. Étant donné un projet atelier et un registre au JSON invalide, quand on lance une commande ou qu'on écrit du code, alors rien n'est bloqué et seul le démarrage de session signale l'erreur du registre. Étant donné une erreur quelconque de la garde avec un compagnon enregistré, alors l'écriture est refusée.
- [ ] AC-8 : Étant donné un dossier qui figure comme compagnon dans le registre, quand la session y démarre, alors le hook dit de lancer Claude dans le dossier du projet.
- [ ] AC-9 : Étant donné un dépôt dont le compagnon est enregistré et une copie neuve non configurée, quand la session démarre, alors le hook nomme le compagnon et demande `/atelier:init` ; après la configuration de la copie par la CLI, le fichier d'exclusion de git contient une seule ligne pour `.atelier/` (et pour `.claude/settings.local.json` s'il n'était pas déjà ignoré), `.claude/settings.local.json` donne le compagnon dans `permissions.additionalDirectories` en gardant ses autres réglages, `git status` du projet est vide, et le hook ne demande plus `/atelier:init`. Relancée, la configuration ne change aucun fichier. Avec un `.claude/settings.local.json` versionné ou au JSON invalide, elle refuse avec un message et n'écrit rien.
- [ ] AC-10 : Étant donné un compagnon et une copie jamais configurée, quand `atelier use <ID>`, le débrayage, le hook de fin ou le hook d'arrêt crée `.atelier/`, alors l'exclusion de `.atelier/` est posée avant, une seule fois, dans le fichier d'exclusion commun (`git rev-parse --git-path info/exclude`), y compris depuis un worktree ; dans un projet atelier, rien n'est écrit dans ce fichier.
- [ ] AC-11 : Étant donné un compagnon et un chantier signé actif, quand l'agent modifie la spec signée sans entrée d'amendement, alors la garde refuse comme dans un projet atelier ; après que la CLI a écrit `tests_commit` dans la spec sans commit, une édition de l'agent qui ajoute une entrée d'amendement est acceptée et une édition qui change `tests_commit` est refusée ; quand l'agent écrit `plan.md` ou une décision du compagnon, alors elle accepte ; quand il modifie le `.claude/atelier.json` du compagnon, ou le crée alors que le compagnon est inutilisable, ou qu'il modifie le registre des compagnons, alors elle refuse.
- [ ] AC-12 : Étant donné un compagnon sans `freePaths` déclarés et aucun chantier actif, quand l'agent écrit `README.md`, `docs/guide.md` ou `CLAUDE.md` dans le dépôt du projet, alors la garde refuse (ce sont des fichiers de code) ; `.atelier/x` et la création de `.claude/atelier.json` dans le projet sont refusés comme état d'atelier ; `.claude/settings.local.json` est accepté ; avec `"freePaths": ["docs/**"]` dans la configuration du compagnon, `docs/guide.md` est accepté ; un fichier du projet qui correspond aux `sensitivePaths` du compagnon est refusé, et un fichier de tests au sens de ses `testPaths` suit les règles des tests figés.
- [ ] AC-13 : Étant donné un compagnon qui contient FEAT-1 et FEAT-2, et un dépôt du projet dont les commits et les branches portent `[FEAT-9]` et `feat/FEAT-12-x`, quand on lance `atelier next-id FEAT`, alors il rend `FEAT-3` ; `atelier conventions reserves-id FEAT-3` y répond oui, quels que soient `branchFormat` et `commitFormat`.
- [ ] AC-14 : Étant donné un compagnon, quand on mène par la CLI un chantier TDD complet (création et `atelier use`, signature, tests figés, implémentation, `set-reviewed` de la tranche puis du chantier, `close-check`, `set-status done`), alors chaque étape donne le même résultat que dans un projet atelier, `git status` du dépôt du projet ne montre que le code et les tests du chantier, aucun commit du dépôt du projet ne touche un fichier d'atelier, et la spec, la revue et le bilan sont commités dans le compagnon.
- [ ] AC-15 : Étant donné un compagnon et une revue de chantier enregistrée par `set-reviewed`, quand un amendement est ensuite commité dans la spec du compagnon, alors la revue est périmée (`reviewState` : `stale`) et `close-check` la refuse ; sans amendement, elle est à jour (`current`).
- [ ] AC-16 : Étant donné un compagnon dont `commitFormat` est `<ID>: <description>`, et une branche du projet partie de sa base (le `merge-base` avec la base de la revue) avec deux commits conformes et un non conforme, quand on lance `atelier check-commits`, alors il liste le seul commit non conforme et sort avec le code 2 ; avec `commitFormat` à `null`, il sort avec le code 0.
- [ ] AC-17 : Étant donné un compagnon où l'ADR d'un autre chantier est modifié et ajouté à l'index, quand on commite par la CLI la spec du chantier actif, alors le commit ne contient que la spec et son sujet est `docs(work-items): [<ID>] <description>` même avec `commitFormat` à `null` ou `<ID>: <description>` ; l'autre ADR reste modifié et dans l'index ; un chemin passé en argument hors du dossier du chantier est refusé. Dans un projet atelier, la même commande suit `commitFormat` et ne pousse rien.
- [ ] AC-18 : Étant donné un compagnon qui a un remote, quand la CLI commite des documents, alors elle pousse la branche courante du compagnon ; sans remote, elle ne pousse rien ; un push refusé, ou qui demanderait des identifiants, donne un avertissement sans attendre, le commit reste et la commande sort avec le code 0.
- [ ] AC-19 : Étant donné les skills et les agents, quand les tests d'architecture tournent, alors aucun ne commite un document de chantier autrement que par la commande de commit des documents (ni `git add` ou `git commit` sur un chemin de document, ni `atelier conventions commit docs work-items`) ; une skill ajoutée plus tard qui le ferait fait échouer le test.
- [ ] AC-20 : Étant donné un compagnon, quand la session démarre, alors le contexte injecté contient la section Process rendue pour sa configuration, avec le chemin absolu du dossier des chantiers dans le compagnon, les conventions déclarées et la ligne sur les commits de documents par la CLI ; dans un projet atelier, il ne la contient pas. `atelier check-process` dans un compagnon sort en erreur avec un message.
- [ ] AC-21 : Étant donné un projet atelier, quand on lance la suite de tests existante, alors elle passe sans qu'aucune ligne d'un test figé ait changé, sauf celles qui lisent un format que cette spec change volontairement (le dossier du chantier, absolu et écrit avec des `/` selon AC-2), retouchées par une réouverture des tests.
- [ ] AC-22 : Étant donné la skill `/atelier:init`, quand on la relit (vérifié en revue), alors sa variante compagnon demande l'emplacement du compagnon sauf s'il est déjà enregistré et utilisable (elle le redemande quand le motif porte sur l'emplacement, et fait réparer le compagnon enregistré sinon), peut créer un compagnon neuf, détecte les contrôles du projet, écrit `branchFormat` et `commitFormat` explicitement (conventions du client validées, sans traduire un ticket du client en `<ID>`, sinon `null`), vérifie l'activation au scope utilisateur sans l'exécuter, dit de relancer la session ou d'utiliser `/add-dir`, et n'écrit rien dans un fichier versionné du dépôt du projet.
- [ ] AC-23 : Étant donné les skills et les agents, quand on les relit (vérifié en revue), alors aucun ne lit ni n'écrit un document de chantier par un chemin relatif au dossier courant ; dans un compagnon, `/atelier:new` ne pousse pas la branche du projet, la clôture d'un EPIC ne crée ni branche ni PR dans le projet, celle d'un SPIKE aucune PR dans le projet, et `/atelier:close` demande le lien de la PR du client, l'écrit dans le bilan, et propose une PR qui ne cite ni atelier, ni les documents du compagnon, ni l'identifiant du chantier sauf si `commitFormat` le porte.
- [ ] AC-24 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et explique le compagnon (quand l'utiliser, registre et alias, retrait d'une entrée, où lancer Claude, scope utilisateur, `/atelier:init` dans une copie neuve ou après un déplacement, commits du compagnon, sens de `done`) et ses limites (session cloud, branche partagée avec l'équipe du client, nom de la branche d'intégration d'un EPIC, Azure DevOps et Bitbucket Server), en vouvoyant le lecteur (vérifié en revue).
- [ ] AC-25 : Étant donné la clôture du chantier, quand on relit `docs/decisions/` et le bilan (vérifié en revue), alors les nouveaux ADR, écrits selon le modèle d'ADR en vigueur et numérotés à la suite du dernier numéro pris sur toutes les branches, énoncent les deux racines et le registre, le sens de `done` dans un compagnon (en complément de l'ADR 0001) et le format des commits du compagnon, et le bilan dit si l'ADR 0011 tient encore (un nouvel ADR le remplace sinon).
- [ ] AC-26 : Étant donné un compagnon dont la `decisionsDir` est `docs/decisions` et un SPIKE revu, quand on lance `atelier close-check`, alors un fichier du projet sous `docs/decisions/` modifié par le SPIKE est signalé comme tout autre fichier de son diff net (jamais pris pour un document du chantier), et un SPIKE sans aucun commit dans le projet n'est pas refusé pour cette raison.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le registre ne contient que des clés normalisées (jamais l'URL brute, qui peut porter un jeton) et des chemins locaux. L'agent ne peut modifier ni l'état d'atelier ni la configuration du compagnon. atelier n'écrit jamais dans un fichier versionné du client ; l'accès au compagnon passe par `additionalDirectories` de Claude Code, rien de plus large.
- Performance : la résolution des racines lit un petit fichier JSON et lance au plus deux commandes git ; le hook de garde reste sous son délai de 10 s.
- Accessibilité : N/A, sortie texte de la CLI et des hooks, inchangée dans sa forme.
- Données personnelles : le registre et `settings.local.json` contiennent des chemins de la machine de l'utilisateur ; ni l'un ni l'autre n'est versionné.
- Compatibilité : Windows, macOS, Linux (chemins absolus Windows dans le registre et `additionalDirectories`, casse ignorée là où le système l'ignore) ; Node ≥ 20, aucune dépendance ; projets atelier existants inchangés.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-02 : manques relevés à la conception, validés par Didier : un registre illisible ne bloque rien dans un projet atelier (seul le démarrage le signale) ; un compagnon qui contient le projet est refusé comme celui qui y est contenu ; la plage de `check-commits` en compagnon part du `merge-base` avec la base ; le bandeau affiche le motif d'un compagnon inutilisable (AC-6, AC-7, AC-16). La commande de commit des documents ne prend plus d'ADR en option : selon le modèle d'ADR de FEAT-53, un ADR proposé vit dans le dossier du chantier ; les ADR de ce chantier suivent ce modèle et leur numéro est vérifié sur toutes les branches (AC-17, AC-25).
- 2026-12-02 : tests rouverts (gel quitté : 38edef7) : revue 1 de la tranche 1 (RD3) : tests des garde-fous OB1, OD3, OD4, RB1, RD1, RD2
- 2026-12-02 : tests regelés : 2cc5a24
- 2026-12-02 : tests rouverts (gel quitté : ca3b191256d6d9ade71cdcd5a53d7e95835d16a7) : revue 3 de la tranche 1 (RD6 reporté, RD5) : test du chemin relatif sous un projet atteint par un lien, message d'un chemin irrésoluble, fusion du double import node:fs
- 2026-12-02 : tests regelés : 5ea7b70
- 2026-12-02 : AC-21 tolère la retouche d'un test figé qui lit un format que la spec change volontairement (le dossier du chantier, absolu dans `status --json` selon AC-2 : test TEC-39 de `identifiers-work-items.test.mjs`), parce qu'AC-2 et AC-21 se contredisaient (choix de Didier, tranche 2).
- 2026-12-02 : tests rouverts (gel quitté : 5ea7b70) : amendement d'AC-21 : le test TEC-39 lit le dossier du chantier, désormais absolu (AC-2)
- 2026-12-02 : tests regelés : e00ef18
- 2026-12-02 : tests rouverts (gel quitté : e00ef18) : contrôle de surapprentissage de la tranche 2 : cas OD5, OD7, OD8, OD10, OD14
- 2026-12-02 : tests regelés : c91d14f
- 2026-12-02 : tests rouverts (gel quitté : c91d14f) : revue 1 de la tranche 2 : RD8 (Claude lancé dans un sous-dossier), RD9 (racines imbriquées), RD13 b f g
- 2026-12-02 : tests regelés : 0b91f2d
- 2026-12-02 : tests rouverts (gel quitté : 0b91f2d) : revue 2 de la tranche 2 : RD14, le cas « égal » doit être refusé comme racines imbriquées
- 2026-12-02 : tests regelés : ea41a4c
- 2026-12-02 : le registre des compagnons est un état d'atelier interdit à l'agent, et la création du `.claude/atelier.json` d'un compagnon inutilisable est refusée (OB3 et OD15 du contrôle de surapprentissage de la tranche 3, choix de Didier) (AC-11).
- 2026-12-02 : tests rouverts (gel quitté : 360ef5c) : contrôle de surapprentissage de la tranche 3 : OB2 (compagnon inutilisable et dépôt entier), OB3 et OD15 (configuration du compagnon et registre), OD18 (lien symbolique du projet)
- 2026-12-02 : tests regelés : 8105acc
- 2026-12-02 : tests rouverts (gel quitté : 8105acc) : relance du contrôle de surapprentissage de la tranche 3 : OD20 (lien symbolique entre le compagnon et le projet)
- 2026-12-02 : tests regelés : 53636f6
- 2026-12-03 : tests rouverts (gel quitté : aecc35d) : OB4, OD29, OD31 du contrôle de surapprentissage de la tranche 5 : démarrage en compagnon avec une convention invalide, chemin absolu de la configuration dans la section injectée, ligne qui nomme le compagnon
- 2026-12-03 : tests regelés : cb732f4
- 2026-12-03 : démarrage de session avec un `.claude/settings.local.json` versionné par le dépôt du projet : copie configurée dès que `.atelier/` est exclu, rappel de `/add-dir` au lieu de `/atelier:init` (RD22 de la tranche 4 et 5D1, choix de Didier ; RD25 de la revue 1 de la tranche 5).
- 2026-12-03 : clôture d'un SPIKE en compagnon : aucune PR dans le projet, `close-check` juge la livraison sur le seul dépôt du projet (sans y appliquer les dossiers du compagnon) et accepte un SPIKE sans commit dans le projet (AC-26 ajouté, AC-23 complété), parce que le contrôle de livraison du SPIKE (FIX-54) appliquait au dépôt du client les dossiers du compagnon et refusait un SPIKE de pure recherche (RD28 de la revue 1 de la tranche 6, choix de Didier ; correction et tests en tranche 8).
- 2026-12-04 : tests rouverts (gel quitté : 0b5d643) : OD44 de la tranche 7 : tests du push par ssh (OB5), du HEAD détaché (OD40), du message « rien à commiter » (OD43) et unitaire de pushRemote
- 2026-12-04 : tests regelés : 1de2cdb
- 2026-12-04 : tests rouverts (gel quitté : 0c137a4) : revue 1 tranche 8, RD32 et RD35 (a) : workItem.directory avec des barres obliques et champ workItemsDirectory dans status --json
- 2026-12-04 : AC-2 précise que les chemins de `status --json` (`codeRoot`, `atelierRoot`, dossier du chantier actif et nouveau champ `workItemsDirectory`, dossier des chantiers) sont absolus et écrits avec des `/`, et AC-21 étend sa tolérance aux trois lignes des tests figés qui comparent le dossier du chantier (`companion-roots.test.mjs`, `next-step-companion.test.mjs`), parce que le dossier du chantier sortait avec des barres obliques inverses sous Windows, que les skills l'insèrent dans des commandes shell, et que les skills lisaient un `workItemsDir` que `status --json` ne donne pas (RD32 et RD35 de la revue 1 de la tranche 8, choix de Didier).
- 2026-12-05 : AC-2 restreint l'écriture avec des `/` au dossier du chantier actif et au dossier des chantiers, sans `codeRoot` ni `atelierRoot`, qui gardent la forme de leur source, parce que les écrire aussi avec des `/` aurait retouché une dizaine de lignes de tests figés hors de la tolérance d'AC-21, alors que les skills n'insèrent dans leurs commandes que ces deux dossiers et citent les racines entre guillemets (RD32 de la revue 1 de la tranche 8, choix de Didier).
- 2026-12-04 : tests regelés : d601874
- 2026-12-05 : AC-22 ne fait redemander l'emplacement que si le motif d'un compagnon inutilisable porte sur l'emplacement (dossier introuvable, pas un dépôt git, plusieurs compagnons, chemin non absolu, compagnon non distinct du projet, ou dossier enregistré par erreur selon l'utilisateur) ; sinon (sous-dossier, configuration absente ou illisible, registre illisible, accès refusé), la skill fait réparer le compagnon enregistré, parce que redemander l'emplacement pouvait pointer le registre sur un compagnon vide et faire perdre de vue les chantiers et identifiants existants (RD40 de la revue 1 et RD49 de la revue 2 de la tranche 9, choix de Didier).
