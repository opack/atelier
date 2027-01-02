# Le dépôt compagnon

Sur un dépôt où l’utilisateur n’a pas le droit d’ajouter des fichiers (la mission chez un client), atelier garde ses fichiers dans un **dépôt compagnon** : un dépôt git à part, un par dépôt du projet (ses clones, worktrees et forks compris). Le dépôt du client ne reçoit rien d’atelier. Le compagnon peut vivre à n’importe quel emplacement, y compris dans l’arbre du projet : `.atelier/companion/`, que git ignore, est l’emplacement proposé par défaut.

## Choix entre compagnon et projet atelier

- **Compagnon** : le dépôt n’appartient pas à l’utilisateur, ou l’équipe ne veut pas des chantiers, des décisions et de la configuration d’atelier dans son historique. L’utilisateur mène les chantiers seul, sur sa machine.
- **Projet atelier** (installation habituelle, voir [Installer atelier](./installation)) : le dépôt accueille les fichiers d’atelier. Choisir cette voie dès que c’est possible : un seul dépôt, rien à enregistrer.

Les deux modes se comportent de la même façon (pointeur, garde d’écriture, gel des tests, revue, clôture). Seul l’emplacement des fichiers change.

## Les deux racines

atelier distingue deux racines :

- la **racine du code** : le dépôt du projet, celui où Claude est lancé. Le code, les tests, la branche, les contrôles et les plages de revue (`tests_commit`, `slice_base`, `reviewed_commit`) y sont lus ;
- la **racine d’atelier** : le compagnon. La configuration (`.claude/atelier.json`), les chantiers (spec, plan, décisions, revue, bilan) et les ADR y vivent, avec leur historique git.

Dans un projet atelier, les deux racines sont le même dossier. `atelier status --json` donne les deux (`codeRoot`, `atelierRoot`), le mode (`project` ou `companion`) et l’état de la copie de travail.

Le compagnon reste sur une seule branche. Il n’a aucun état local : le pointeur, le débrayage et l’état du hook de fin restent dans le dossier `.atelier/` de chaque copie de travail du projet. Il peut être dans l’arbre du projet (à condition que git l’ignore et qu’aucun fichier suivi n’y soit), ou hors du projet. atelier refuse le dossier du projet lui-même, `.atelier/` lui-même, un dossier qui contient le projet, un worktree lié ou le dossier git du projet, un dossier de l’arbre qui contient des fichiers suivis, et un emplacement atteint par un lien (voir les limites).

## Le registre

atelier retrouve le compagnon d’un projet par un registre, `~/.claude/atelier/companions.json` (sous `CLAUDE_CONFIG_DIR` quand cette variable est définie). C’est un objet JSON qui associe une **clé de remote** au chemin absolu d’un compagnon :

```json
{
  "github.com/client/app": "/home/vous/missions/client-app-atelier"
}
```

La clé est l’adresse du remote réduite à l’hôte et au chemin, sans schéma, identifiant, mot de passe ni port, sans `.git` ni `/` final, sans tenir compte de la casse : `https://github.com/Client/App.git`, `git@github.com:client/app.git` et `ssh://git@github.com:22/client/app` donnent toutes `github.com/client/app`. Seule la clé est écrite, jamais l’adresse brute, qui peut porter un jeton. Un remote qui est un chemin local (`/srv/git/app.git`, `C:\…`, `file://…`) n’a pas de clé : un dépôt sans autre remote ne peut pas être enregistré.

atelier interroge le registre avec la clé de chaque remote du dépôt, pas seulement celui de la branche courante : un fork avec `origin` et `upstream` retrouve son compagnon sur toutes ses branches. Deux remotes qui mènent à deux compagnons différents sont une erreur, qui les nomme.

### Alias

Plusieurs clés peuvent mener au même compagnon. Relancer `/atelier:init` dans un clone dont l’adresse n’est pas reconnue ajoute la sienne. L’utilisateur peut aussi demander à l’agent de lancer `atelier companion register "<chemin-du-compagnon>"` depuis le dépôt du projet : la commande ajoute les clés de tous ses remotes, en gardant les autres entrées et en remplaçant celles qui existent déjà. Elle juge la place du dossier (lien, arbre du projet, fichiers suivis, exclusion) et refuse une place interdite, mais ne vérifie pas qu’il a la forme d’un compagnon : si ce n’en est pas un utilisable, `atelier status` le signale ensuite.

### Retirer une entrée

Il n’y a pas de commande de désinscription : ouvrir `companions.json` et supprimer la ligne. Sans entrée, atelier est de nouveau muet sur ce dépôt. Un registre qui n’est pas du JSON valide n’est jamais lu comme vide : c’est une erreur, signalée au démarrage de session ; le corriger à la main.

## Installer

Dans une session Claude Code ouverte sur le dépôt du projet :

```text
/atelier:init
```

Sur un dépôt sans configuration ni compagnon enregistré, `init` demande si le dépôt accueille les fichiers d’atelier ou s’il faut un compagnon. Pour un compagnon, il :

1. demande l’emplacement, `.atelier/companion/` dans le projet par défaut, et si le compagnon est neuf, à cloner ou déjà présent. Il le prépare avec `atelier companion prepare [<emplacement>]` (le dossier est créé et, dans l’arbre du projet, une ligne d’exclusion ancrée est posée dans `info/exclude` s’il le faut) ;
2. détecte les contrôles du projet (ils s’exécutent dans le dépôt du projet) : à adapter si le compagnon est dans l’arbre (voir les limites) ;
3. écrit `branchFormat` et `commitFormat` explicitement : les conventions du client qu’il détecte, validées par l’utilisateur, sinon `null`. Un ticket du client (`JIRA-123`) n’est jamais traduit en identifiant d’atelier, qui n’a rien à faire dans ses branches ni dans ses commits. Puis, avec la configuration ainsi construite :
   - compagnon neuf : `atelier companion create <emplacement>` écrit tout le squelette (dépôt git, configuration lue sur l’entrée standard, dossiers des chantiers et des ADR, commit d’installation). Le compagnon neuf n’a aucun remote : lui en donner un par `git -C "<compagnon>" remote add origin <url>`, puis pousser ;
   - compagnon existant à cloner : `atelier companion clone <adresse> <emplacement>` ;
   - compagnon déjà présent sur le disque : il est simplement enregistré ;
4. enregistre le compagnon dans le registre ;
5. configure la copie de travail : `.atelier/` (et `.claude/settings.local.json` s’il n’est pas déjà ignoré) est exclu dans le fichier d’exclusion de git (`info/exclude`, commun aux worktrees), et le compagnon est ajouté à `permissions.additionalDirectories` de `.claude/settings.local.json`. Pour un compagnon dans l’arbre du projet, atelier ne crée pas `.claude/settings.local.json` (le compagnon est déjà dans le dossier du projet) : sans ce fichier, rien n’est exclu ni annoncé ; un fichier présent et non suivi reste exclu. Si Claude Code le crée plus tard, il apparaît non suivi dans `git status` jusqu’à un `atelier companion setup` (lancé par l’utilisateur ou demandé à l’agent), et un `git add -A` pourrait le commiter : nommer les chemins à ajouter.

`git status` du projet reste vide : `init` n’écrit ni `CLAUDE.md`, ni `.gitignore`, ni `.claude/settings.json`. Si le client versionne `.claude/settings.local.json` (hors compagnon dans l’arbre du projet, où atelier n’y écrit pas), atelier n’y écrit pas : l’accès au compagnon se donne alors à chaque session par `/add-dir "<chemin-du-compagnon>"`.

Relancer ensuite la session (ou, hors compagnon dans l’arbre du projet, ajouter le dossier par `/add-dir`) : l’accès écrit pendant la session peut ne pas y valoir.

### Dossier de lancement de Claude

Claude se lance à la racine du dépôt git du projet, jamais dans le compagnon : le compagnon est un dossier de documents. Lancé dans un dossier enregistré comme compagnon, le démarrage de session dit de lancer Claude dans le projet. Lancé dans un sous-dossier du projet, le compagnon est déclaré inutilisable, avec la racine où relancer : Claude Code lit `.claude/settings.local.json` dans le dossier de lancement, et la garde ne protégerait plus le reste du dépôt. Une session lancée dans un sous-dossier du compagnon n’est pas reconnue comme une session compagnon : le démarrage ne le signale pas.

### Activer le plugin au scope utilisateur

Sans fichier d’atelier dans le projet, rien ne déclare le plugin au projet (`.claude/settings.json`) : il doit être activé au **scope utilisateur**, c’est-à-dire installé par `claude plugin install atelier@atelier` sans option de projet (voir [Installer atelier](./installation)). `/atelier:init` le vérifie dans les réglages utilisateur et, sinon, donne à l’utilisateur la commande à lancer, sans l’exécuter. Un plugin chargé par `--plugin-dir` n’y apparaît pas : la vérification le signale à tort comme absent.

### Copie neuve ou compagnon déplacé

- **Clone ou worktree neuf** d’un dépôt dont le compagnon est enregistré : le démarrage de session nomme le compagnon et demande `/atelier:init`. Dans ce cas, `init` ne configure que la copie (exclusions, accès), sans redemander l’emplacement. Relancé sur une copie déjà configurée, il ne change rien.
- **Compagnon déplacé ou supprimé** : le démarrage de session donne le motif et propose `/atelier:init`. Quand le motif porte sur l’emplacement (dossier introuvable, pas un dépôt git…), `init` redemande l’emplacement, remplace l’entrée du registre et met à jour `additionalDirectories` (hors compagnon dans l’arbre du projet, où `setup` n’écrit pas ce fichier ; l’ancien chemin y reste : à retirer à la main si besoin). Pour une configuration absente ou illisible, il la fait réparer par l’utilisateur, sans rien réenregistrer, afin de ne pas pointer sur un compagnon vide.

Un compagnon inutilisable n’est jamais une raison de se taire : la garde refuse d’écrire du code avec le motif, et les commandes sortent en erreur avec lui (sauf `atelier status`, qui le rend dans sa sortie et dans le bandeau).

## Cycle d’un chantier en compagnon

Le cycle d’un chantier est inchangé. Ce qui change :

- **Le démarrage de session** nomme le compagnon et injecte la section « Process » rendue pour sa configuration, à la place de celle du `CLAUDE.md` : le dossier des chantiers y est le chemin absolu dans le compagnon. La section est dans la [langue du projet](../reference/configuration#langue-des-documents), que donne la clé `language` de la configuration du compagnon ; avec une langue inconnue ou une convention refusée, « Section Process non rendue : … » la remplace. `atelier check-process`, sans `CLAUDE.md` à vérifier, n’a pas de sens et sort en erreur.
- **La garde d’écriture** applique ses règles à chaque racine. Dans le compagnon, la spec signée est protégée comme dans un projet atelier, et la configuration du compagnon est interdite à l’agent. Le registre l’est aussi, comme partout où la garde tourne. Dans le dépôt du projet, tout fichier est du code (livrable du client), sauf `.claude/settings.local.json` et les `freePaths` que la configuration du compagnon déclare explicitement : `README.md` et `docs/` du client ne sont pas libres par défaut. Les `sensitivePaths` et `testPaths` du compagnon s’y appliquent.
- **Les [fichiers de référence](pret-pour-ia#les-fichiers-de-reference)** vivent dans le compagnon (`docs/code-references/` à sa racine). L’utilisateur les commite et les pousse lui-même : `atelier commit-docs` ne prend pas ce dossier. Le même chemin dans le dépôt du client garde les règles ordinaires. Une copie tirée du code du client sort de son dépôt : s’assurer d’en avoir le droit.
- **Les numéros** de chantier et d’ADR se réservent dans la [branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs) du compagnon, sur son remote ; un numéro en attente est noté dans le dossier git du compagnon. Le dépôt du projet ne reçoit ni branche, ni commit, ni fichier, et les `[FIX-3]` du client sont ignorés.
- **Les [preuves ponctuelles](../cycle/tests#tests-du-projet-et-tests-de-chantier)** suivent la même règle : la preuve vit dans la suite du projet, puis en est retirée. Son nom, son commit et son résultat ne sont écrits que dans les documents du compagnon ; sa ligne `- AC-x : fichier › nom du test` du `plan.md` est annotée « preuve retirée, voir decisions.md ». Ni le test, ni le commit de retrait, ni la PR ne citent le chantier.
- **`atelier check-commits`** juge les commits du chantier depuis le point où la branche du projet quitte sa base, et non depuis le commit qui a ajouté la spec : celle-ci n’est pas dans le dépôt du projet.
- **`atelier close-check`** n’exige pas de commit propre à un SPIKE dans le projet : son travail vit dans le compagnon. Tout le diff du projet est jugé, sans exempter les dossiers des chantiers ni des ADR, qui sont ceux du compagnon : un fichier du client sous `docs/adr/` est jugé comme tout fichier du projet : du code à retirer, ou une suite Fn s’il est dans les `freePaths` déclarés.
- **Les ADR** vivent dans le compagnon : les commandes `atelier adr` y travaillent (numérotation, dossier, `decisions.md`) et rendent des chemins absolus, que `atelier commit-docs` accepte tels quels. La garde et la fin de tour ne protègent que les ADR du compagnon : un `docs/adr/` du client reste du code. `atelier close-check` juge les ADR du compagnon.
- **`/atelier:new`** crée ou garde la branche du projet, sans la pousser : la réservation et le brouillon ne partent que vers le compagnon.

## Les commits du compagnon

Les skills ne composent pas eux-mêmes les commits de documents : `atelier commit-docs <ID> '<description>' <fichier>…` commite les seuls fichiers nommés (tous dans le dossier du chantier ou celui des ADR), là où ils vivent. Il ne commite jamais tout l’index : ce qui est déjà ajouté pour autre chose reste ajouté.

- **Sujet** : dans un compagnon, toujours `docs(work-items): [<ID>] <description>`, quel que soit `commitFormat`. Ce format ne régit que les commits du dépôt du projet, où le client impose ses conventions. Dans un projet atelier, le sujet suit `commitFormat`.
- **Push** : dans un compagnon, la commande pousse ensuite la branche courante sous son propre nom, sur le remote de la [règle du remote](../reference/limites#le-remote-et-la-branche-par-defaut) (remote suivi, sinon `origin`, sinon l’unique remote ; aucun remote, rien ; plusieurs remotes sans `origin` ni suivi, ou HEAD détachée : rien, avec un avertissement qui dit quoi régler), sans invite d’identifiants et avec un délai de 8 secondes. Jamais de pull ni de rebase. Un push refusé ou expiré donne un avertissement : le commit reste, la commande sort avec le code 0. Dans un projet atelier, la commande ne pousse rien : le push reste fait par les skills.
- **Verrou** : un commit bloqué par une autre session git sur le compagnon (`index.lock`) est signalé clairement ; le verrou ne se supprime que si aucune autre session ne tourne.

À la revue, `atelier set-reviewed` enregistre aussi le commit du compagnon (`reviewed_companion_commit`). Un amendement commité dans le compagnon après la revue la rend périmée, comme dans un projet atelier.

## Changer de branche en compagnon

La branche officielle d’un chantier est le `branch:` de sa spec dans le compagnon ; les branches elles-mêmes (existence, bascule, création) sont celles du projet. `/atelier:use <ID>` bascule le projet sur cette branche (si elle manque au projet, la CLI récupère le remote du projet, une fois, puis relit ; jamais le compagnon, dont elle ne lit que l’arbre de travail ; `/atelier:move` fait de même) ; `/atelier:use <ID> --here` mène le chantier sur la branche courante du projet, sans fast-forward. Les deux refusent quand la branche locale et sa distante ont divergé dans le projet : fusionner la distante dans la locale. `/atelier:move <ID> [branche]` écrit `branch:` et `decisions.md` dans le compagnon ; il pousse d’abord la branche du projet, puis commite et pousse le compagnon (`atelier commit-docs`). Si `HEAD` du projet ne contient pas la pointe de l’ancienne branche officielle, `move` rend le fast-forward quand c’est possible, et refuse sinon. Un chantier absent du compagnon est refusé : vérifier l’identifiant ou mettre le compagnon à jour.

## Sens de « done » dans un compagnon

`done` veut dire clos par atelier : revue faite, bilan écrit, verdict donné. Il ne dit rien de la fusion chez le client : la [livraison](#livraison-chez-le-client) se suit à part. À la clôture, `/atelier:close` demande le lien de la PR du client, s’il y en a une, et l’écrit dans le bilan. Rien de ce qu’atelier propose au dépôt du client (branche, commits et leur contenu, PR) ne cite atelier, les documents du compagnon ou l’identifiant du chantier, sauf ce que portent les conventions déclarées pour le client (`branchFormat`, `commitFormat`) ; voir l’ADR 0021.

Un écart est connu et attend sa suite : en compagnon, le débrayage ajoute encore le trailer `Atelier-Bypass:` aux commits du client.

Les tests du projet n’y portent aucune étiquette `[<ID> AC-x]` : le lien entre un test et son critère s’écrit dans le `plan.md` du chantier, sous le tableau de la tranche, une ligne `- AC-x : fichier › nom du test` par couple test ↔ critère, commitée dans le compagnon. Le dépôt du client reste neutre : les descriptions des commits de code qui lui sont envoyés décrivent le comportement et ne citent aucun identifiant du compagnon (`AC-x`, point de revue).

Un EPIC sans branche d’intégration se clôt sans branche ni PR dans le projet. Un SPIKE se clôt sur sa propre branche du projet, sans PR.

## Livraison chez le client

Dans la page de `/atelier:overview`, un chantier `done` est « Livré » quand sa livraison est enregistrée, quand git la prouve, ou quand il n’a rien à livrer (SPIKE, EPIC sans branche d’intégration). Sinon il reste « Clos » et attend sa livraison. Livré ou non, une dépendance est levée à `done`.

Aucun geste de plus que dans un projet atelier n’est nécessaire : clore, créer la PR, la faire fusionner. La preuve ne demande que git, chez tout hébergeur.

### La preuve par git

Le code d’un chantier est livré quand fusionner son commit revu (`reviewed_commit`) dans sa branche de livraison n’y changerait rien. Cette branche est la [base du chantier](../fondations/chantier#la-base-d-un-chantier), lue dans le dépôt du projet ; pour l’enfant d’un EPIC livré d’un bloc, c’est celle où l’EPIC est livré. Un `branchBase` de la configuration désigne une branche du dépôt du projet, jamais du compagnon. La fusion est simulée : ni branche, ni index, ni fichier du client n’est touché.

- La preuve compare le contenu, pas l’historique : elle vaut après une fusion simple, un squash ou un rebase, quels que soient le nom de la branche et le message.
- Elle s’applique aussi aux états passés de la branche de livraison, depuis le départ du chantier : un code livré puis retouché ou annulé par le client reste livré.
- Elle exige tout le code revu : une fusion partielle, ou faite avant la fin du chantier, ne le livre pas.
- Le code ajouté après la clôture n’y entre pas : un complément à suivre passe par un nouveau chantier (`rel_origin`).

`atelier overview` cherche la preuve après avoir récupéré le remote du projet, pour les seuls chantiers clos sans `delivered_at` qui ont du code à livrer. Un commit revu absent du clone est demandé au remote par son hash, sans créer de référence, si cette récupération a abouti. La recherche est limitée à 10 secondes.

| Réponse de git | État | Signalement |
|---|---|---|
| Fusionner n’ajouterait rien | Livré | livraison à enregistrer |
| Fusionner changerait quelque chose, ou serait en conflit | Clos | livraison non prouvée |
| Pas de réponse : commit revu introuvable, branche de livraison introuvable ou inconnue, historique incomplet, délai dépassé, échec de git | Clos | livraison non vérifiable, avec la cause |

Quand la branche de livraison est introuvable, la preuve ne se cherche dans aucune autre : le chantier reste en attente de livraison jusqu’à ce qu’elle soit prouvée ou [enregistrée](#enregistrer-une-livraison), même si une branche de version a été supprimée.

« Non prouvée » ne veut pas dire « pas livré » : voir les [limites de la livraison](../reference/limites#la-livraison-en-compagnon).

### Enregistrer une livraison

La vue d’ensemble n’écrit rien dans les documents. Après la page, la skill propose en une ligne d’enregistrer les livraisons que git prouve, et n’écrit que sur un oui.

`/atelier:delivered <ID>…` déclare un ou plusieurs chantiers livrés, sans chercher de preuve : c’est le recours quand git ne prouve pas la livraison. La date d’enregistrement est écrite dans la clé `delivered_at` de la spec, commitée et poussée dans le compagnon ; le statut reste `done`, et rien n’est écrit chez le client. La preuve n’est alors plus cherchée : « Livré » ne dépend plus du commit revu ni du réseau.

Sur une phrase qui affirme une livraison, Claude invoque aussi la skill, qui propose l’enregistrement des chantiers clos pas encore enregistrés et n’écrit que sur un oui explicite.

## Déplacer un compagnon vers `.atelier/companion/`

atelier ne déplace pas un compagnon existant à la place de l’utilisateur. Pour le ranger sous `.atelier/companion/` de la copie principale du projet, à la main :

1. déplacer le dossier du compagnon (`mv`), compagnon à jour et commité : son historique git le suit ;
2. lancer `atelier companion prepare` : la commande accepte le dossier existant et pose, s’il le faut, l’exclusion dans `info/exclude` ;
3. enregistrer le nouvel emplacement : `atelier companion register "<projet>/.atelier/companion"` remplace l’entrée du registre ;
4. retirer l’ancien chemin de `permissions.additionalDirectories` dans `.claude/settings.local.json` (celui de la copie principale, et celui de chaque worktree lié qui l’a gardé dans le sien) : dans la copie principale, le compagnon est maintenant dans le dossier du projet et `atelier companion setup` ne lui en ajoute plus ; dans chaque worktree lié, relancer `/atelier:init`, qui y ajoute le nouveau chemin ;
5. relancer `/atelier:init` pour vérifier la copie.

## Limites

- **Le registre est protégé partout où la garde tourne.** La garde refuse toute écriture du registre par les outils d’édition de Claude Code : projet atelier, dépôt où atelier est muet, session hors de tout dépôt git, compagnon utilisable ou non, même en débrayage. Seul l’utilisateur le modifie, à la main, ou par `/atelier:init` et `atelier companion register`. Limite : une écriture faite par une commande (Bash, PowerShell), un terminal ou un script n’est pas vue par la garde ; en cas de doute, relire `companions.json`.
- **Compagnon inutilisable : protection partielle.** Quand le compagnon est inutilisable (plusieurs compagnons, sous-dossier, configuration absente…), la garde refuse tout le dépôt du projet, le registre et le `.claude/atelier.json` des compagnons candidats, mais pas le reste des compagnons candidats : leurs specs signées n’y sont plus protégées. Avec un registre ou un compagnon illisible, rien n’est protégé côté compagnon.
- **Alias d’URL de git.** `url.<base>.insteadOf` n’est pas appliqué (un appel git de plus par remote) : un clone dont le remote est écrit avec un alias d’URL ne retrouve pas son compagnon. L’enregistrer par alias (`atelier companion register`).
- **`.claude/settings.local.json` avec BOM.** Il est refusé comme du JSON invalide, et `init` n’y écrit rien : retirer le BOM.
- **Session cloud.** Le scope utilisateur et le registre ne survivent pas à un conteneur neuf : le compagnon n’est pas retrouvé en session Claude Code cloud.
- **Branche partagée avec l’équipe du client.** Dans un compagnon, `atelier check-commits` part du point où la branche du projet quitte sa base : sur une branche que l’équipe du client alimente aussi, il vérifie leurs commits en plus de ceux de l’utilisateur. Le partage du compagnon lui-même avec l’équipe n’est pas prévu.
- **Un EPIC à branche d’intégration.** `/atelier:plan` propose pour sa branche `epic/<ID>-<slug>`, qui laisserait l’identifiant chez le client ; rien ne la refuse. Un autre nom est admis, seul le `branch:` de l’EPIC comptant : le choisir selon les usages du client. Un EPIC sans branche d’intégration fonctionne.
- **Azure DevOps et Bitbucket Server.** Leurs adresses https et ssh ne se rapprochent pas (le chemin n’est pas le même) : enregistrer les deux, par alias.
- **Plusieurs machines.** Le compagnon n’est jamais tiré : deux copies divergeraient.
- **Tranche « Livrable : sans code ».** Dans un compagnon, cette déclaration du plan est ignorée : les documents du chantier vivent dans le compagnon, `atelier set-reviewed` refuse comme « tranche vide » toute tranche sans commit de code dans le projet.
- **Pas de passage d’un mode à l’autre**, ni de plusieurs projets dans un même compagnon.
- **Un compagnon atteint par un lien est refusé.** Un compagnon hors du projet qu’on atteint par un lien de l’arbre du projet (`<projet>/notes` vers `/ailleurs/compagnon`) est refusé, avec le motif qui demande d’écrire le chemin réel. Un compagnon enregistré ainsi se réenregistre par son chemin réel (`atelier companion register "<chemin-réel>"`).
- **Une commande ssh qui n’est pas OpenSSH** (`plink`), en `core.sshCommand` comme en `GIT_SSH_COMMAND`, fait échouer le push du compagnon (avertissement, le commit reste local) et son clonage : atelier y ajoute `-o BatchMode=yes` pour ne jamais attendre une invite.
- **Une recherche depuis la racine du projet ne voit pas un compagnon ignoré.** ripgrep et les outils qui respectent l’exclusion de git sautent un dossier ignoré quand on cherche depuis la racine, mais le lisent quand on le vise : pour chercher dans le compagnon, le viser explicitement.
- **Un compagnon jamais poussé se perd avec la copie qui le contient.** Supprimer ou recloner le projet le fait disparaître (`git clean -fdx` l’épargne, seul `-ffdx` l’efface). Lui donner un remote et le pousser : `/atelier:init` le rappelle à l’utilisateur.
- **Des outils du client ne lisent pas l’exclusion de git** et peuvent embarquer un compagnon placé dans l’arbre : `npm pack`, `COPY . .` d’un build Docker, archives. Les formateurs et linters lancés par les contrôles sont dans le même cas (voir la limite suivante).
- **Depuis un worktree lié, la sortie d’exclusion n’est pas détectée.** Si le compagnon de la copie principale cesse d’être ignoré (ligne d’exclusion retirée), un worktree lié ne le voit pas : la détection se fait à la prochaine commande lancée dans la copie principale.
- **Un compagnon dans un sous-module du projet** n’est pas pris en charge.
- **Les contrôles qui parcourent tout le dossier** (`prettier --check .`, `eslint .`) parcourent aussi un compagnon placé dans l’arbre du projet. Les adapter dans les `checks` de la configuration du compagnon, jamais dans un fichier du client.
- **Un dépôt sans copie principale** (dépôt nu, dossier git séparé de sa copie de travail, sous-module) n’a pas d’emplacement par défaut : en donner un à `atelier companion prepare`.
- **`create` et `clone` sont plus souples que `prepare`.** Appelées directement, `atelier companion create` et `atelier companion clone` acceptent encore un chemin de l’arbre contenant un caractère de motif déjà ignoré par une règle plus large, et un dossier ignoré par le seul `.gitignore` du projet (dont l’exclusion dépend de la branche) : toujours passer par `prepare` d’abord, comme le fait `/atelier:init`.
