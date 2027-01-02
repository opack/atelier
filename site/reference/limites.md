# Garanties et limites

atelier est un garde-fou contre l’oubli, pas une barrière. Il empêche de sauter une étape par inadvertance ; il n’empêche pas un agent (ou un humain) décidé à la contourner.

## Garanties d’atelier

- Les **outils d’édition** de l’agent ne peuvent pas écrire de code sans chantier signé, modifier des tests figés, écrire dans l’état d’atelier, modifier les champs réservés de la spec, ni modifier une spec signée sans trace datée dans « Amendements », ni écrire un ADR accepté, remplacé ou rejeté (seul `/atelier:adr` le fait), ni écrire dans les [fichiers de référence](../projet/pret-pour-ia#les-fichiers-de-reference). Voir [Garde d’écriture](./configuration#garde-d-ecriture).
- Le **contrôle de fin de tour** repère, après coup, ce qui a échappé à la garde : du code modifié sans chantier signé, un test figé modifié, des contrôles rouges, un ADR accepté, remplacé ou rejeté modifié.
- La **clôture** refuse un chantier dont du code a changé depuis la revue (commit, fusion, rebase ; hors [montée de version](#la-montee-de-version)), ou dont la spec a été amendée depuis.
- Les **contrôles** ne sont pas relancés sur un état du code déjà vert au niveau complet : `atelier checks`, `close-check`, `set-status done` et le contrôle de fin de tour partagent ce résultat, que donnent aussi les [contrôles lancés à l’identique par l’agent](./configuration#controle-lance-par-l-agent) ; un vert obtenu par une [commande réduite](#la-commande-reduite) ne vaut que pour la fin de tour. L’état est une empreinte git de l’arbre de travail : un changement limité à un fichier ignoré, à la version de Node ou à l’environnement n’est pas vu, y compris à la clôture. `atelier checks --force` relance. Voir aussi [L’enregistrement des verts](#l-enregistrement-des-verts).
- La **trace** (spec, décisions, revue, bilan, commits identifiés) reste dans git, quoi qu’il arrive au plugin.
- Les **relectures prescrites** (spec, tests, surapprentissage d’une tranche en TDD, code, ADR) sont exigées par la commande qui clôt l’étape (`sign`, `freeze-tests`, `set-reviewed`, `adr accept`), à tous les niveaux de supervision et même débrayé, y compris quand l’agent lance la CLI directement, sans skill ni hook. Voir [Des relectures exigées par la CLI](../fondations/supervision#des-relectures-exigees-par-la-cli).

## Limites d’atelier

### Les écritures par le shell

Une commande shell (`sed`, `echo >`, un script) n’est pas interceptée au moment où elle s’exécute. Elle n’est détectée qu’en fin de tour, et rien n’est annulé : l’agent doit le signaler à l’utilisateur, à qui revient la décision.

Par le shell, un agent peut aussi :

- supprimer `.claude/atelier.json`, ce qui désactive les hooks ;
- écrire le débrayage dans `.atelier/bypass.json` ;
- lancer `atelier sign` sans l’accord de l’utilisateur ;
- lancer `atelier adr accept` ou `atelier adr reject` sans l’accord de l’utilisateur.

### Les fichiers de référence

La garde refuse les outils d’édition sur `docs/code-references/` ; elle ne voit pas le shell (une commande, un renommage global). Avec les chemins libres par défaut, ce changement ne compte pas comme du code et la fin de tour ne le signale pas. Ce qui reste :

- dans un projet atelier, la [revue](../cycle/revue#_2-relecture-independante) fait une décision de toute modification du dossier présente dans le diff qu’elle relit. En supervision `minimal`, l’IA tranche cette décision, que l’utilisateur retrouve dans le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions) avant de valider la revue du chantier ;
- dans un [compagnon](../projet/compagnon), le dossier vit dans un autre dépôt, hors du diff que lit le relecteur : une écriture par le shell n’est signalée par rien. L’état git du compagnon la montre.

### Les traces de relecture

La trace d’une relecture prouve qu’une commande d’enregistrement a été lancée pour l’étape en cours, pas que le relecteur a vraiment relu, ni que ses points ont été traités. Elle vise l’oubli, pas la fraude :

- un agent peut lancer `atelier record-review` sans avoir lancé le relecteur : rien ne le détecte, sauf l’absence des points de relecture dans `decisions.md` ou dans la conversation ;
- une retouche de la spec, des tests ou de l’ADR après la relecture n’exige pas de la relancer ;
- en `full`, la relecture des tests par l’utilisateur ne laisse pas de trace : seul le passage de `test-reviewer` est exigé ;
- une section de `review.md` prouve un passage du `reviewer` par sa forme, pas par son contenu ; seuls ses points sont ensuite contrôlés (`set-reviewed`, `close-check`).

### Les ADR

La garde refuse les outils d’édition sur un ADR accepté, remplacé ou rejeté ; elle ne voit pas le shell. Le contrôle de fin de tour signale, sans jamais la défaire, une modification non commitée de ces ADR (ajout, changement, suppression, déplacement). Ce qu’ils ne voient pas :

- une modification d’ADR faite par le shell et commitée dans le même tour : la fin de tour ne la voit plus, seule la revue de l’historique la voit ;
- `atelier adr accept` ou `atelier adr reject` lancé par l’agent sans l’accord de l’utilisateur, comme `atelier sign`. Ce qui en dissuade l’agent : la consigne de `/atelier:adr`, qui exige le « oui » explicite de l’utilisateur, et le commit des chemins touchés, visible dans l’historique et dans la PR ;
- l’identité de celui qui accepte : le nom de l’entrée de trace dans `decisions.md` est [déclaré, non prouvé](#l-identite-du-signataire), et la date est celle du jour.

La fin de tour signale une modification non commitée, mais ne la défait jamais : l’agent la signale à l’utilisateur, la commite si elle vient de `/atelier:adr`, ou ignore le message. Tant que la modification n’est pas commitée, le message revient à chaque nouvel état de l’arbre de travail (en compagnon, celui du compagnon : un changement du seul code du client ne le fait pas revenir ; il n’est pas dit une seule fois pour toutes), comme le message « code sans chantier signé ».

Le numéro d’un ADR est réservé par `atelier adr new` dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs). Un numéro donné hors ligne peut encore être pris deux fois : la [collision](#l-identifiant-non-reserve) est signalée au rattrapage. Elle apparaît aussi à l’acceptation, qui récupère d’abord le remote, si l’autre ADR est visible ; sinon, à la clôture d’un chantier dont l’arbre contient les deux, au plus tard après leur fusion dans la branche par défaut. Elle bloque alors toute clôture jusqu’à ce que l’ADR encore proposé soit recréé sous un numéro libre par `atelier adr new`. Si les deux sont déjà en vigueur, aucune commande ne règle aujourd’hui la collision : un ADR en vigueur ne se modifie pas, et la garde refuse à l’agent de le renommer.

### La branche de base

Les règles sont dans [Branche de base](./configuration#branche-de-base). Leurs limites :

- **Chantier ouvert sur une branche devenue base** : un chantier mené sur `dev` avant `branchBase: "dev"` ne s’y rattache plus. Le déplacer par `/atelier:move <ID> <branche>`.
- **Branche de version sans `branchBase`** : la configuration lue est celle de la copie de travail. Lancés depuis une branche de version dont la configuration ne porte pas la clé, `atelier list --ready`, `overview` et `branches` sont faussés, tant que la clé n’y est pas reportée.
- **Enfant livré sur une autre base** : un EPIC dont un enfant est livré ailleurs que dans la base de l’EPIC ne se clôt qu’après report de cet enfant.
- **Hotfix** : son historique et ses suites, lus dans la base du projet, n’apparaissent qu’après report.
- **EPIC déplacé** : après un `/atelier:move` d’un EPIC livré d’un bloc, `status`, la vue d’ensemble, `list`, `branches` et ce qui tourne à chaque tour peuvent montrer l’ancienne base, prise dans les versions déjà lues. `atelier base --json` donne la branche officielle.
- **Protection et copie périmée** : après un `move`, une ancienne copie de la spec qui déclare encore l’ancienne branche peut lever la protection d’un `branch_base` qui désigne cette branche.
- **`push.default` à `upstream`** : la protection au push suppose une autre valeur. Avec celle-ci, le push depuis une branche locale qui suit une branche protégée part vers cette dernière.
- **Base locale en avance** : une base déclarée se lit sur le remote. Des commits de la branche de base restés en local comptent donc comme du code du chantier.
- **Filtres de branches de la CI** : ils sont à adapter aux bases et à la branche de l’EPIC, les déclencheurs des PR comme les protections de branche.
- **Specs existantes** : une clé inconnue rend une spec illisible, close ou non. Les specs de chaque projet sont à [convertir](./mises-a-jour#mise-a-jour-vers-0-61), et les branches ouvertes auparavant à mettre à niveau.

### Le nettoyage des branches locales

`/atelier:branches` juge chaque branche par son contenu et par le chantier lu dans sa branche de livraison. Ses limites connues :

- un enfant d’un EPIC à branche d’intégration est comparé à la branche de livraison de l’EPIC, pas à la branche de l’EPIC : il reste gardé tant que l’EPIC n’y est pas, et, après une fusion de l’EPIC par squash, quand un enfant suivant a modifié un de ses fichiers ;
- une branche de version supprimée après sa fin de vie ne prouve plus rien : les branches de ses chantiers restent gardées ;
- une fusion par rebase dont la clôture n’est pas le dernier commit de la branche (montée de version ou correction posée après) laisse la branche gardée, avec la même raison ;
- une branche en retard sur une distante déjà élaguée (`[gone]`) reste gardée, avec la raison « fichiers différents » : sans la distante, rien ne prouve que son contenu est livré. La branche se supprime avec git si l’utilisateur sait que le contenu en est livré. `/atelier:list` et `/atelier:follow-ups` lancent `git fetch --all --prune` et élaguent donc ces distantes : lancer `/atelier:branches` avant eux permet de garder la preuve ;
- le verdict vaut au moment où l’utilisateur lance la commande, pas à l’instant de chaque suppression : une branche qui avance entre le jugement et la suppression par `git branch -D` est supprimée sans que son nouveau commit soit jugé ;
- une branche supprimée se restaure par `git branch <nom> <commit>` avec le hash que la commande rapporte, tant que git n’a pas élagué ce commit (`git gc`, en général après quelques semaines).

### La montée de version

Une [montée de version](./configuration#montee-de-version) ne périme pas la revue, et atelier la reconnaît à la forme du changement, sans connaître la version du projet :

- **Dépendance dans un fichier déclaré** : un commit qui change le seul numéro de version d’une dépendance, dans un fichier de `version.files`, passe pour une montée. Préférer déclarer un fichier sans dépendances.
- **Numéro non écrit en clair** : un numéro calculé, sans point, ou accompagné d’autres changements (somme de contrôle, date) n’est pas reconnu. `atelier bump-version` refuse alors la montée et restaure les fichiers.
- **Suffixe après un tiret** : un numéro suivi d’un tiret et d’un texte (`outil-1.2.3-linux.tgz`) est lu comme une préversion. Une montée qui change aussi ce nom est refusée, et un changement du seul suffixe passe pour une montée.
- **Montée déjà faite** : après la revue, tout commit de cette forme fait répondre « déjà montée », y compris une dépendance montée. Une montée s’annule alors par `git reset`, pas par `git revert`.
- **Nouvelle revue après la montée** : une relance de la clôture peut monter une seconde fois, ce qui saute un numéro.
- **Chantiers parallèles** : deux chantiers montés du même cran livrent le même numéro sans conflit de fusion. La [remontée](../cycle/cloture#remonter-apres-la-fusion-d-un-autre-chantier) reste à la main.
- **Remontée depuis un clone neuf** : un chantier clos n’est actif que par un pointeur local, non versionné. Ailleurs (session cloud, autre poste), `atelier bump-version` répond qu’aucun chantier n’est actif et `/atelier:use` refuse un chantier clos. La sortie consiste à lancer la commande de `version.command`, puis à commiter les seuls fichiers de `version.files` avec le sujet d’une montée (`atelier conventions commit chore release <ID> '<version>'`).

La commande `atelier bump-version` a aussi les limites suivantes :

- **Fichier ignoré par git et non suivi** : il n’est ni vu ni restauré, même déclaré dans `version.files`.
- **Fins de ligne** : une restauration peut les normaliser (avec `core.autocrlf`, par exemple).
- **Délai maximal** : il arrête le shell, pas forcément les processus que celui-ci a lancés.
- **Hook git du projet** : un hook qui indexe un fichier pendant le commit l’ajoute au commit de montée, sans que la commande le signale.
- **Restauration impossible** : si la commande de montée crée un dépôt git imbriqué ou remplace un fichier par un dossier, atelier sort en erreur et l’arbre reste modifié.

### Le contrôle avant la fusion

[`atelier check-merge`](./commandes) a ces limites :

- **Blocage selon la CI** : la fusion n’est empêchée que là où le job qui le lance est obligatoire. Ailleurs, par exemple vers une branche `epic/**` non protégée, le résultat n’est qu’indicatif.
- **Base par son nom** : avec un hash au lieu d’un nom de branche, la branche d’intégration d’un EPIC n’est pas reconnue, et la PR d’un enfant est refusée tant que l’EPIC est ouvert.
- **EPIC déplacé** : la branche de l’EPIC se lit dans sa spec à `HEAD`. Après un `move`, une PR d’enfant qui porte l’ancienne copie de l’EPIC est jugée d’après l’ancienne branche.
- **Dossier de chantier renommé ou supprimé** : absent de `HEAD`, il n’est pas jugé.
- **Compagnon** : la CI du dépôt de code ne voit pas les chantiers, le contrôle n’y est pas disponible.

### L’enregistrement des verts

Un contrôle [lancé par l’agent](./configuration#controle-lance-par-l-agent) est jugé sur sa commande, son dossier courant et sa réponse, pas sur les autres conditions de son exécution :

- un fichier modifié par un autre processus pendant la commande n’est pas vu : le vert porte sur l’état final ;
- l’état du shell de l’agent (alias, fonctions, variables exportées comme `NODE_OPTIONS`) n’est pas vu ;
- l’agent et atelier n’utilisent pas forcément le même shell ;
- un contrôle qui contient un `cd` n’est pas reconnu : écrire `(cd app && npm test)`, qui laisse le dossier courant à la racine ;
- exception : un `cd` qui ramène à la racine (`cd .. && X` depuis un sous-dossier direct) est accepté, alors qu’atelier lancerait cette commande depuis la racine, donc ailleurs ;
- un contrôle qui modifie des fichiers du dépôt n’est parfois pas reconnu (clé `bashEditDiff` ajoutée par Claude Code à la réponse), et la fin de tour le relance ;
- une clé de réponse ou un paramètre ajouté par Claude Code éteint la reconnaissance, sans message ;
- une commande lancée sur une autre machine (paramètre `_host`) n’est pas reconnue ;
- Windows n’a pas été essayé ;
- l’outil PowerShell n’est pas pris en compte.

En fin de tour, un échec d’écriture de `gate.json` lève le blocage : le message « contrôle de fin de tour impossible » ne dit pas quel contrôle était rouge.

### La commande réduite

Une [commande réduite](./configuration#commande-reduite-d-un-controle) ne vérifie que ce qu’elle choisit dans la liste des fichiers changés. atelier ne connaît aucun lanceur de tests et ne juge pas cette sélection : sa justesse relève du projet.

- **Un vert réduit ne vaut pas pour `atelier checks`, `close-check` ni `set-status done`** : sur un état vert au niveau réduit, ils lancent les commandes complètes. Il évite seulement de relancer les contrôles en fin de tour sur le même état.
- **Un test que la commande réduite n’a pas sélectionné n’est rattrapé qu’au niveau complet**, à la revue (`atelier checks`) ou à la clôture. D’ici là, l’agent peut finir plusieurs tours sur un état rouge sans le savoir.
- **Le dernier vert, base de la liste, peut être réduit** : une sélection trop étroite à un tour ne se rattrape pas au tour suivant, qui part de cet état.

Pour limiter ce risque, faire lancer à la commande réduite toute la suite dès qu’un fichier partagé change : voir [La commande réduite](../guide/commande-reduite#le-risque-d-une-commande-trop-etroite).

### Le gel des tests précédents

Il compare des lignes : il ne voit ni une assertion ajoutée dans un test existant, ni une assertion supprimée recopiée dans un test neuf. Seule la revue les voit ([Tests](../cycle/tests)).

### La supervision `minimal` et le dossier de décisions

La délégation est appliquée par des consignes aux commandes, pas par une barrière, de même que la règle « seul l’utilisateur change un niveau » : par le shell, l’agent peut lancer `atelier set-supervision` sans son accord, ce que trace `decisions.md`. `atelier check-plan` ne refuse pas une tranche de code sans TDD qui n’en donne pas la raison : le dossier la signale. Le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions) ne montre que ce qui est consigné ou visible dans git ; pour le reste, la revue est la seule parade.

- **Assertions qu’il ne voit pas** : une assertion neutralisée par des lignes ajoutées (un retour anticipé, par exemple) ; un test du projet antérieur au chantier, modifié avant le premier gel des tests de la tranche 1 ; une ligne retirée dont une copie identique est ajoutée ailleurs ; une ligne perdue pendant la revue du chantier quand l’historique d’un clone superficiel s’arrête pendant cette revue.
- **Tranches sans TDD absentes** : la tranche 1, si la branche a ensuite été fusionnée dans la branche par défaut ; les tranches antérieures à un renommage du dossier du chantier ; dans un clone superficiel, une tranche finie avant la limite de l’historique et sortie du TDD sans correction du plan.
- **Historique réécrit** : après une fusion en squash, réouvertures et tranches sont « introuvables » ; le dossier se lit donc avant la fusion.
- **Journal et points** : un `OB` cité nulle part n’y est pas ; un `OB` reporté à une tranche dans `decisions.md` n’est rappelé par aucune commande ; après la seule suppression d’une ligne dans une entrée, le commit cité est antérieur à cette suppression ; un titre qui cite `(Claude)` en code en ligne y figure.
- **Contestation** : quand l’entrée contestée est une perte d’assertion que la correction rétablit, elle quitte le dossier ; le point `RD` et sa correction restent dans `review.md`.
- **Preuves ponctuelles** : une puce sans `fichier › nom` n’est pas signalée comme telle (seules ses lignes perdues le sont) ; un commentaire collé au-dessus d’une preuve sort comme « non rattaché » ; une preuve qui porte le nom d’un groupe de tests exempte le groupe entier ; en C# ou Kotlin compact, un test voisin annoté sur sa propre ligne et collé à la preuve est retiré avec elle sans signalement ; une preuve renommée et affaiblie dans le même changement passe pour retirée.

### La tranche unique « Livrable : sans code »

La déclaration « Livrable : sans code » n’est lue que dans un chantier à plusieurs tranches : pour une tranche unique, `atelier status` propose `/atelier:build` même une fois le document commité, et l’autopilot s’arrête faute de progrès.

### La configuration de Claude Code

`.claude/settings.json` et `.claude/settings.local.json` restent modifiables : `/atelier:init` y déclare le plugin, et ils portent aussi les réglages propres au projet. On peut donc y désactiver le plugin ou ses hooks.

### La version de Claude Code

Le [bandeau d’état](./configuration#bandeau-d-etat) est un *mod* : selon la documentation de Claude Code, les mods demandent la version 2.1.287 ou plus récente dans le terminal, et 2.1.286 ou plus récente dans l’app desktop (qui embarque sa propre copie de Claude Code). Le bandeau a été éprouvé en 2.1.332. Avec une version plus ancienne, il n’y a pas de bandeau ; atelier ne prévoit pas de repli.

Les fils de Projet de claude.ai n’affichent pas les bandeaux des plugins, quelle que soit la version.

### L’autopilot et la version de Claude Code

En mode `step-runner`, l’[autopilot](../agent/autopilot) exige des sous-agents qui invoquent une skill, lancent leurs propres sous-agents (deux niveaux sous la session principale : `step-runner`, puis `implementer`, `reviewer`, `test-writer`…) et se reprennent avec leur historique. Ce qui est éprouvé, en 2.1.346 de Claude Code : l’appel d’une skill par un sous-agent, l’imbrication à deux niveaux et la reprise d’un sous-agent par son identifiant. L’outil de lancement d’un sous-agent s’appelle `Agent` depuis 2.1.63 (`Task` avant). Le mode direct n’exige qu’un niveau (une skill qui lance un sous-agent). Aucun comportement n’est garanti avec une version plus ancienne, et atelier ne prévoit pas de repli.

Le mode `step-runner` demande `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` à 2 ou plus (3 par défaut ; une valeur absente ou qui n’est pas un entier compte pour 3). Certaines sessions cloud la fixent à `1` : un sous-agent n’y a pas l’outil `Agent`. L’autopilot passe alors en [mode direct](../agent/autopilot#le-mode-direct) : il invoque la skill d’étape dans la session principale, dont les sous-agents (`implementer`, `reviewer`, `test-writer`…) restent neufs, un seul niveau en dessous. L’étape elle-même n’a plus de contexte neuf. Un `step-runner` lancé à la main avec l’imbrication coupée refuse l’étape par « Arrêt : », plutôt que de faire lui-même le travail d’`implementer` ou du relecteur.

Pour garder un contexte neuf par étape, régler la profondeur dans `.claude/settings.json` du projet :

```json
{
  "env": {
    "CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH": "3"
  }
}
```

La valeur est une chaîne, et une session neuve est nécessaire pour qu’elle soit prise en compte. Éprouvé en cloud le 2026-12-13 avec Claude Code 2.1.346 : la variable vaut alors 3 et un sous-agent peut lancer un sous-agent ; l’autopilot revient au mode `step-runner`. Claude Code ne documente pas ce réglage. En mode compagnon, c’est un fichier du client qu’atelier n’écrit pas (ADR 0021) : il reste à la charge de l’utilisateur.

### La limite de contexte de l’autopilot

En mode `step-runner`, la session de l’utilisateur ne reçoit que les comptes rendus et les sollicitations de chaque étape ; en [mode direct](../agent/autopilot#le-mode-direct), elle garde la coordination de chaque étape et se remplit plus vite. Sur un très long chantier, elle peut se remplir malgré tout, et aucun seuil n’arrête l’autopilot. La parade consiste à lancer `/clear` (ce que seul l’utilisateur peut faire), puis `/atelier:autopilot`, l’état étant sur le disque. Une étape en cours au moment du `/clear` est relancée : par un sous-agent neuf en mode `step-runner`, dans la session de l’utilisateur par la skill d’étape en mode direct.

### Le pied de réponse

L’option `status_footer` (voir [Statut en fin de réponse](./configuration#statut-en-fin-de-reponse)) a été éprouvée en 2.1.334 de Claude Code. Aucun comportement n’est garanti avec une version plus ancienne, et atelier ne prévoit pas de repli.

Son rendu est éprouvé dans le CLI et dans Orca : le gras et l’italique sont rendus dans les deux, le séparateur est une ligne horizontale dans Orca et reste `---` en texte brut dans le CLI. Le rendu sur claude.ai/code et dans l’app desktop n’est pas éprouvé.

### Le titre de session

L’option `session_title_format` (voir [Titre de session](./configuration#titre-de-session)) a ces limites :

- **`/rename` fait avant la première prise en main** : atelier écrit son titre au premier prompt où un chantier est actif, même si la conversation a déjà un titre, donné par Claude Code ou par l’utilisateur. atelier remplace donc un `/rename` fait avant ce moment ; de même dans une conversation reprise après que 50 autres ont reçu un titre d’atelier, ou après la suppression de `.atelier/session-titles.json`, car atelier ne garde le dernier titre écrit que pour les 50 sessions les plus récentes. Après, un titre donné à la main n’est plus remplacé, sauf si l’utilisateur le rend à atelier par `/rename auto` ; deux titres qui ne diffèrent que par les espaces sont tenus pour identiques.
- **Fils de Projet de claude.ai** : un fil de Projet ignore le titre que rend un hook. atelier détecte ce cas et ajoute à la place, au contexte de l’agent, une ligne invisible pour l’utilisateur : le titre attendu, à appliquer si un outil permet de renommer la conversation et si l’utilisateur ne l’a pas nommée lui-même. Le titre est donc appliqué par l’agent, à son jugement : un fil que l’utilisateur a renommé à la main n’est protégé que par ce jugement, et un titre que l’agent n’applique pas n’est pas redemandé avant le prochain changement de titre. Cette détection repose sur un signal que Claude Code ne documente pas ; s’il disparaît, atelier retombe sur le renommage par le hook, que les fils de Projet ignorent : ils perdent le renommage automatique, sans rien casser d’autre.
- **Sessions cloud** : Claude Code applique le titre que rend un hook dans la session locale, mais pas dans le titre que les apps (Desktop, web, mobile) affichent, et atelier ne peut pas le corriger depuis un hook. atelier détecte une session cloud et ajoute alors, au contexte de l’agent, une ligne invisible pour l’utilisateur : le titre, à appliquer avec l’outil qui renomme la session, s’il y en a un. Le hook garde le titre local, qui sert à reconnaître son dernier titre. Les limites :
  - un titre que l’utilisateur donne par `/rename` ou en renommant la session dans l’app reste protégé : les deux mettent à jour le titre local que lit le hook (observé pour `/rename` avec le plugin publié et Claude Code 2.1.355, pour un renommage dans l’app avec Claude Code 2.1.348) ;
  - un titre que l’agent n’applique pas n’est pas redemandé avant le prochain changement de titre ;
  - une session reprise garde le dernier titre écrit par atelier (`.atelier/session-titles.json`), y compris quand elle reprend sur une autre machine ; seul un conteneur neuf, où le dépôt est cloné à nouveau, le perd, si bien qu’un titre donné à la main y est remplacé à la première prise en main ;
  - le signal de détection est la variable d’environnement `CLAUDE_CODE_REMOTE`, que Claude Code documente ([variables d’environnement](https://code.claude.com/docs/en/env-vars)) ; s’il disparaît, atelier retombe sur le seul renommage par le hook, qui n’atteint pas le titre côté serveur : le titre reste celui de Claude Code, sans rien casser d’autre ;
  - ce contournement vise un défaut de Claude Code ([anthropics/claude-code#104473](https://github.com/anthropics/claude-code/issues/104473)) et sera retiré quand il sera corrigé.
- **Aucune accolade littérale** : dans le format, une accolade ouvre un placeholder ou un groupe ; il n’existe pas de moyen d’en écrire une dans le titre, et un format qui en contient une hors de cet usage est refusé.
- **Une option invisible des commandes de l’agent** : Claude Code ne transmet l’option qu’aux hooks, pas aux commandes que l’agent lance par l’outil Bash ; une skill qui appelle `atelier title` doit passer le format en argument.
- **Version de Claude Code** : selon la documentation de Claude Code, le titre de session rendu par un hook `UserPromptSubmit` (`sessionTitle`) demande la version 2.1.94 ou plus récente. Elle ne date pas le champ `session_title` que reçoit le hook : atelier n’a pas de version minimale établie pour lui, et ne prévoit pas de repli pour une version plus ancienne. Le titre a été éprouvé avec Claude Code 2.1.347, hors session cloud : il est posé au premier prompt, et un titre donné par `/rename` est gardé aux prompts suivants. En session cloud, avec le plugin publié et Claude Code 2.1.355, dans la liste des sessions de l’app Desktop, le titre d’atelier est posé dès le premier prompt d’une session neuve où un chantier est actif et suit les changements d’étape sans `/rename` ; `/rename auto` le rend à atelier au prompt suivant, et un titre que l’utilisateur donne à la main, par `/rename`, reste protégé. Le numéro de lot (`{lot}`) n’a pas encore été observé dans une vraie session.

### L’identité du signataire

Le [nom de l’utilisateur](./configuration#nom-de-l-utilisateur) est déclaré, il ne prouve pas une identité : l’agent a la possibilité technique de lancer `atelier set-user` ou de poser la variable `ATELIER_USER` lui-même, et les commandes ne distinguent pas l’humain de l’agent qui les lance. Dans un environnement cloud partagé par plusieurs personnes, la variable donne le même nom à toutes. La signature atteste un engagement, pas une identité. Ce qui la garantit :

- la consigne de `/atelier:sign`, qui exige le « oui » explicite de l’utilisateur ;
- le commit dédié `sign spec`, visible dans l’historique et dans la PR.

### Le contenu d’un amendement

Le hook vérifie qu’une modification de spec signée laisse une entrée datée, pas que l’entrée décrit bien la modification. C’est le nouvel accord de l’utilisateur, et le commit `amend spec`, qui en jugent. Comme pour `atelier sign`, la commande ne distingue pas l’humain de l’agent qui valide.

### Une signature faite par erreur

Une spec signée ne repasse jamais en brouillon : sinon, il suffirait de la repasser en brouillon pour la modifier librement, puis de la re-signer. Une signature faite par erreur se traite en abandonnant le chantier (`atelier set-status abandoned`), puis en ouvrant un nouveau chantier.

### La version de git

atelier demande git 2.39 ou plus récent : la [preuve de livraison en compagnon](../projet/compagnon#livraison-chez-le-client) simule toutes ses fusions en un seul appel, `git merge-tree --stdin`, apparu dans cette version.

La détection du code du chantier (revue obsolète, tranche vide, prochaine étape) ignore le code que la [base du chantier](./configuration#branche-de-base) apporte par une fusion : seule compte la résolution de la fusion. Ce calcul utilise `git log --diff-merges=remerge`, qui ne garde d’un commit de fusion que ce qui diffère de la fusion automatique ; cette option date de git 2.36.

Sans référence utilisable de la base, ou quand la base contient déjà des commits du chantier depuis le début (branche courante = base, branche déjà fusionnée dans la base, fusion de la base en avance rapide), atelier revient au calcul précédent : une fusion de la base compte alors comme du code du chantier, et rend la revue obsolète.

Ce calcul suppose que la PR du chantier n’est pas fusionnée avant la clôture (voir [Clôture](../cycle/cloture)). Si elle l’est, puis que la branche reçoit par un `git pull` du code commité après la revue depuis un autre poste, ce code peut échapper au contrôle de la revue obsolète.

Seule la base est ignorée (sa branche distante, `origin/main` par exemple, et, pour la branche par défaut ou celle d’un EPIC, la branche locale du même nom) : le code apporté par toute autre branche (la branche par défaut quand elle n’est pas la base, `upstream/main` d’un fork) compte comme du code du chantier.

### Le remote et la branche par défaut

atelier désigne le remote par une seule règle, la même pour toutes ses commandes et ses skills. Les [bases déclarées](./configuration#branche-de-base) se lisent sur le remote de la branche par défaut.

- **Remote d’une branche** (branche courante à pousser ou récupérer, branche d’intégration d’un EPIC à lire) : celui qu’elle suit en local, s’il existe encore ; sinon `origin` ; sinon l’unique remote du dépôt. Une branche d’intégration se lit toujours sur son propre remote, quelle que soit la branche courante.
- **Branche par défaut** : lue sur `origin`, sinon sur l’unique remote : `<remote>/HEAD`, sinon `<remote>/main`, sinon `<remote>/master`. Les branches locales `main` et `master` ne la désignent que dans un dépôt sans aucun remote. Quand la branche par défaut est la base, la revue et le point de départ prennent donc la branche distante, jamais une branche locale en retard ou en avance.

Ce choix a des limites :

- **Plusieurs remotes sans `origin`** : si la branche concernée ne suit aucun d’eux, atelier ne choisit pas à la place de l’utilisateur. `atelier check-commits` et `branches` refusent ; `close-check` refuse la clôture d’un `SPIKE` (base introuvable) et `set-reviewed` la première tranche d’un chantier dont la branche d’intégration ne peut pas être lue ; sinon, ces deux commandes ne vérifient pas ce qui dépend de la base (`close-check` avertit toutefois quand une base déclarée ou d’intégration ne peut pas être lue) ; `atelier base --json` rend l’erreur dans son JSON (`base.error`, code 0) ; `atelier list --ready` avertit et ne juge pas les chantiers concernés ; `atelier status --json` rend `baseBranch: null` quand aucune base n’est déclarée. Ni fetch ni push ne sont faits. Le message nomme les remotes et la façon de trancher : renommer en `origin` celui à utiliser (`git remote rename <remote> origin`) ou, pour une branche lue ou poussée, régler son suivi (`git branch --set-upstream-to=<remote>/<branche> <branche>`). La branche par défaut ignore le suivi : seul le renommage la tranche.
- **Branche par défaut introuvable sur le remote** (ni `<remote>/HEAD`, ni `main`, ni `master`, par exemple une branche par défaut nommée autrement et jamais récupérée) : elle est inconnue, même si une branche locale de ce nom existe. Lancer `git fetch <remote>` puis `git remote set-head <remote> --auto`.

### Le chantier actif par pointeur

Le chantier actif d’une branche vient du pointeur `.atelier/pointer.json` puis de `branch:` (voir [Le chantier actif](../fondations/chantier#le-chantier-actif)). Ce choix a des limites :

- **Pointeur propre à la copie de travail** : un nouveau clone ou un autre poste n’a pas d’entrée. Le repli par `branch:` retrouve le chantier tant que la spec commitée porte la branche ; sinon, `/atelier:use <ID>`.
- **Chantier déplacé alors que son ancienne branche existe encore** : `atelier move` change `branch:` sur la nouvelle branche, mais l’ancienne branche, si elle existe encore, garde son entrée de pointeur et sa version de la spec. La commande avertit ; supprimer l’ancienne branche, ou ne pas reprendre le chantier dessus. `/atelier:branches` la juge en général « gardée » (elle refuse alors de la supprimer) : supprimer cette branche avec git.
- **Branche officielle introuvable, ambiguë ou divergée** : `atelier use` refuse. Introuvable (la branche déclarée a disparu) : `/atelier:move <ID>` depuis une branche qui porte le chantier. Ambiguë (plusieurs branches déclarent le chantier sans que l’une contienne l’autre) ou divergée de son remote : atelier ne fusionne rien, la fusion se fait avec git (ou la branche périmée se supprime avec `/atelier:branches`).
- **Chantier livré dont la branche a été supprimée** : vu depuis une branche qui ne contient pas sa livraison, il est jugé « introuvable » ; le message invite à un `move` inutile, voire impossible depuis une branche protégée.
- **Nouvelle branche supprimée alors que l’ancienne existe** : l’ancienne redevient la branche officielle sans avertissement, dans une version périmée de la spec.
- **`move` ne récupère le remote que sur le chemin « introuvable »** (branche officielle ou cible absente des refs connues, ADR 0052) : quand la branche est trouvée, il ne lit que les refs connues ; depuis une ref distante périmée, ou avec deux `move` concurrents depuis deux clones, il peut rendre la branche ambiguë ; le refus de `use` la signale ensuite.
- **Fork propre au poste** : `use --here` n’écrit que dans le pointeur, non versionné ; ailleurs, le fork se refait par `use --here`. Réintégrer le fork dans la branche officielle est une fusion git ordinaire, hors atelier, et `/atelier:close` refuse de clore depuis un fork.
- **Dépôt superficiel** (clone cloud à historique limité) : la branche officielle se juge par des tests d’ancêtre entre commits ; avec un historique tronqué ils peuvent se tromper, et `use` ou `move` refuser ou choisir à tort. Récupérer l’historique (`git fetch --unshallow`) : le refus de `use`, `use --here` ou `move` qui repose sur un test d’ancêtre (branche ambiguë, divergée, `HEAD` qui ne contient pas la version officielle) le conseille dans un clone superficiel. atelier n’approfondit jamais l’historique de lui-même.
- **Récupération du remote par `use` et `move`** : sur le chemin « introuvable » seulement (chantier absent des refs connues, branche officielle introuvable, cible de `move` absente ou seulement sur un remote écarté), la CLI lance `git fetch --quiet --no-prune <remote>` une fois (sans invite, délai de 60 secondes), avec le remote de la règle du remote, puis relit les refs ; jamais quand tout est trouvé du premier coup, ni sur un `branch:` vide (premier rattachement). Échec ou délai dépassé : refus qui cite la cause, sauf pour le déplacement « remède » de `move`, qui a lieu et la rend en avertissement. Sans remote, aucune récupération ; avec plusieurs remotes sans choix, aucune récupération et le message de la règle du remote. Un clone `--single-branch` ne ramène pas la branche cherchée par ce `git fetch` : le refus reste « introuvable ».
- **Récupération du remote par `overview`** : à chaque lancement, dans les trois modes, `git fetch --quiet --no-prune <remote>` avec le remote de la branche par défaut (sans invite, délai de 60 secondes ; jamais le compagnon). `--json` et `--html` dépendent donc aussi du réseau. Sans élagage, une branche supprimée du remote reste visible tant que le clone n’est pas élagué (`git fetch --prune`). Un clone `--single-branch` reste incomplet sans avertissement : la récupération réussit sans ramener les autres branches. Seul le remote de la règle est récupéré, alors que `/atelier:list` les récupère tous. Un clone superficiel n’est pas approfondi.
- **Entrées de pointeur des branches supprimées** : elles ne sont pas nettoyées. Elles sont inoffensives (une entrée dont le chantier n’existe plus dans l’arbre est ignorée) ; supprimer `.atelier/pointer.json` repart de zéro, le repli par `branch:` reconstruit l’essentiel.
- **Remote dont le nom contient `/`** : `atelier list` compare une branche distante à `branch:` sans son premier segment (`origin/feat/x` devient `feat/x`) ; un remote nommé `team/origin` n’est pas reconnu, et la version affichée retombe sur les règles suivantes. Cas jugé trop marginal pour l’appel git supplémentaire qu’il coûterait.
- **Plusieurs chantiers déclarant la même branche** : aucun n’est choisi par le repli ; `/atelier:use <ID>` tranche, et le pointeur l’emporte ensuite. Une seule PR mêlerait pourtant deux chantiers : mieux vaut une branche par chantier.
- **Chantier clos toujours désigné** : un chantier clos reste le chantier actif de sa branche (code bloqué, motif « clos ») jusqu’au prochain `/atelier:use` ou `/atelier:use --here` sur cette branche (ou `/atelier:new`, qui le lance), ou dès qu’un seul chantier ouvert déclare la branche (le repli passe avant).
- **Renommage de branche** : l’entrée du pointeur et `branch:` gardent l’ancien nom ; lancer `/atelier:move <ID> <nouvelle branche>` (ou `/atelier:move <ID>` depuis la branche renommée) pour déclarer la nouvelle branche officielle.

### Les lots pris en parallèle

Le plan d’un EPIC se lit et s’écrit dans l’arbre courant : `atelier epic-lot` ne voit pas ce que les autres branches y ont inscrit. Deux enfants ouverts en parallèle peuvent donc prendre le même lot, ou un même enfant prendre deux lots sur deux branches. Le conflit n’apparaît qu’à la fusion du plan, que l’utilisateur résout alors à la main. La liste d’`atelier epic-lot` signale les enfants « absent du plan, connu sur : » suivi des branches : ils ont peut-être déjà pris un lot sur leur branche.

### Le travail commencé

Un chantier est commencé quand son plan est accepté (`atelier check-plan`). Pendant sa conception, et tant que son plan n’est pas poussé, `atelier list --ready` le dit encore prêt aux autres clones, qui peuvent le prendre aussi.

### L’identifiant non réservé

Un numéro donné sans réservation (code 3) reste en attente dans le clone : voir [Travailler hors ligne](../fondations/chantier#travailler-hors-ligne). Limites connues :

- un numéro donné hors ligne peut être pris ailleurs avant le rattrapage : la collision est signalée, la renumérotation reste à la main ;
- un chantier ouvert hors ligne dont la branche est poussée par une autre étape reste non réservé jusqu’à la prochaine réservation ou au prochain `atelier reserve --sync` de ce clone ;
- un identifiant repris hors ligne sous un titre modifié depuis sa réservation ressort en collision, à retirer par `atelier reserve --drop` ; deux clones qui prennent le même identifiant sous le même titre ne sont pas départagés, ni deux sessions qui reprennent en même temps le même identifiant réservé ;
- deux worktrees du même clone qui réservent au même moment peuvent écraser le fichier des numéros en attente : un rattrapage peut se perdre ;
- un chantier antérieur au registre n’a pas de commit de réservation : perdu, il ne peut pas être recréé sous son identifiant ;
- un clone resté sur une version d’atelier antérieure à la branche `atelier` numérote d’après l’historique, à côté du registre.

### La vérification des commits

`atelier check-commits` ne vérifie rien sans convention de commit (`commitFormat` à `null`). Avec un modèle sans `<ID>`, il vérifie la forme du sujet, pas le chantier qu’il désigne. Sur une branche partagée (`dev`), il accepte l’identifiant de tout chantier dont `branch:` porte la branche, clos ou non : il ne sait pas attribuer chaque commit à son chantier. Il ne lit que les commits du premier parent depuis la base de la revue et ne vérifie pas les fusions, faites avec le message par défaut de git. Un commit non conforme déjà poussé ne se réécrit pas : il reste dans l’historique, couvert par une exception de revue.

### Le dépôt compagnon

Le compagnon a ses propres limites, détaillées dans [Le dépôt compagnon](../projet/compagnon#limites) : pas de compagnon en session cloud (le scope utilisateur et le registre ne survivent pas à un conteneur neuf), `check-commits` qui vérifie aussi les commits d’autrui sur une branche partagée avec l’équipe du client, une branche d’intégration d’EPIC `epic/<ID>-<slug>` qui laisserait l’identifiant chez le client, des adresses https et ssh qui ne se rapprochent pas chez Azure DevOps et Bitbucket Server (enregistrer les deux), et une [livraison](#la-livraison-en-compagnon) que git ne prouve pas toujours. Un compagnon rangé dans l’arbre du projet ajoute les siennes : une recherche lancée depuis la racine ne voit pas un compagnon ignoré par git, un compagnon jamais poussé disparaît avec la copie qui le contient, des outils qui ne lisent pas l’exclusion de git (`npm pack`, `COPY . .` d’un build Docker, archives, formateurs et linters des contrôles) peuvent l’embarquer, et depuis un worktree lié la sortie d’exclusion du compagnon de la copie principale n’est pas détectée.

### La livraison en compagnon

La [livraison chez le client](../projet/compagnon#livraison-chez-le-client) se prouve par git seul ou se déclare.

« Non prouvée » ne veut pas dire « pas livré ». Cas d’un code livré que git ne reconnaît pas, que `/atelier:delivered` déclare :

- **Code modifié entre la revue et la fusion** : conflit résolu, retouche dans la PR, numéro de version.
- **Autre branche que celle de livraison** : un code fusionné dans `develop`, par exemple, n’est livré qu’une fois arrivé dans la [base du chantier](./configuration#branche-de-base).
- **Fork** : un code fusionné dans le dépôt d’origine n’est pas vu tant qu’il n’atteint pas la branche de livraison, lue sur le [remote retenu](#le-remote-et-la-branche-par-defaut).
- **Squash commun** : de deux chantiers fusionnés en un seul squash, le premier n’est pas prouvé quand le second retouche ses lignes. De même, sur une branche partagée, un chantier n’est prouvé que si le code de ceux qui le précèdent est livré aussi.

Cas d’une livraison non vérifiable, ou d’une recherche qui n’aboutit pas :

- **Hébergeur qui refuse un commit par son hash** : un commit revu absent du clone reste introuvable.
- **Huit commits revus ou plus disparus du remote** : aucun commit absent n’est alors récupéré, même ceux que le remote a encore. Déclarer livrés ces chantiers les retire de la recherche.
- **Clone superficiel** : un chantier ancien peut rester « historique incomplet ». Demander un vieux commit revu télécharge presque tout l’historique, et au-delà de 10 secondes les preuves restantes sont perdues : lancer `git fetch --unshallow`, ou enregistrer les livraisons.
- **Clone partiel** : git demande les commits absents un par un, et la première ouverture peut finir en « délai dépassé ».
- **Très gros dépôt** (100 000 commits et plus de 100 chantiers pas enregistrés) : l’ouverture peut dépasser 10 secondes ; enregistrer les livraisons réduit la recherche.

Autres limites :

- **Pilote de fusion du client** (`merge=ours` dans ses attributs git, par exemple) : il s’applique à la fusion simulée, et un code jamais fusionné peut passer pour livré.
- **Déclaration** : rien ne la vérifie, et aucune commande ne l’annule. Pour corriger une déclaration faite par erreur, retirer à la main la ligne `delivered_at` de la spec, puis commiter et pousser le compagnon.
- **PR du client** : elle n’est pas lue. Rien ne distingue une PR ouverte, fermée sans fusion ou jamais créée.
- **Fichiers laissés dans le dépôt du client** : la recherche ajoute des objets git sans référence, et une récupération coupée laisse un fichier temporaire. `git gc --prune=now` les retire.

### Les incohérences et les worktrees sur un autre lecteur Windows

Dans le JSON de `atelier list --problems` (et la clé `problems` de `atelier overview --json`), un worktree est désigné par un chemin relatif à la racine du dépôt des documents, jamais absolu. En projet comme en compagnon, sous Windows, un worktree qui se trouve sur un autre lecteur que cette racine (`C:` et `D:`, par exemple) n’a pas de chemin relatif : il n’est pas examiné, donc son débrayage n’est pas signalé, et `--problems` le dit par l’avertissement `worktree-other-volume` (sans chemin). Le texte, lui, donne toujours des chemins absolus pour les worktrees examinés.

### L’historique de la vue d’ensemble

L’historique de la page d’`atelier overview` (colonne « Historique » et sous-onglet « Sans chantier ») est reconstruit depuis git et les documents, tels que la copie de travail les connaît :

- **Clone superficiel** (cas par défaut des sessions cloud) : les commits antérieurs à la limite manquent, et des décisions de la période peuvent manquer avec eux. Une décision dont le premier commit connu est à la limite n’est montrée à aucun commit : rien ne prouve qu’elle y a été prise. La page porte la mention « Historique incomplet ». `git fetch --unshallow` récupère les commits manquants.
- **Débrayage attribué à tort dans un clone superficiel** : un débrayage de la branche par défaut, sans identifiant dans son sujet ni décision, peut être rattaché à un chantier, quand cette branche a avancé de plus que la profondeur du clone.
- **Débrayage effacé par un squash** : un débrayage que le message de squash n’a pas repris, et dont la branche est supprimée, n’est plus dans git ; l’historique ne peut pas le montrer.
- **Squash local au message par défaut** : `git merge --squash` avec le message proposé par git indente les messages repris. La ligne ne commence plus par `Atelier-Bypass: `, et le commit de squash n’est pas montré comme débrayage.
- **Première valeur jamais corrigée** : le signataire et le verdict affichés sont ceux du premier commit qui porte la décision. Une correction commitée ensuite n’est pas reprise tant que ce premier commit existe, par exemple un verdict refusé, commité puis remplacé par un verdict accepté.
- **Dossier des chantiers déplacé** : les documents se lisent aux chemins actuels. Le commit du déplacement passe pour le premier de chaque décision antérieure.
- **Adresses** : atelier ne lit aucune adresse de git, et réduit une adresse de forme courante trouvée dans un nom d’auteur à sa partie avant « @ ». Une adresse de forme inhabituelle (`x[bot]@…`, `jean(dev)@…`) y est affichée telle quelle. Le sujet d’un commit, la raison d’un débrayage, le signataire et le verdict sont montrés tels qu’écrits.
- **Compagnon sans branche par défaut du projet** : quand la branche par défaut du dépôt du projet est inconnue, aucun débrayage n’est rattaché par la branche, et la page ne le signale pas.
- **Chantiers masqués** : l’historique d’un chantier clos, livré ou abandonné se lit une fois sa ligne montrée, par la pastille de son état par exemple.
- **Sans JavaScript** : la colonne « Historique », période comprise, n’est pas montrée ; seul « Sans chantier » se lit.
- **Chantiers à l’arrêt sans JavaScript** : l’âge se jugeant à l’affichage, le tableau montre alors tous les chantiers signés, avec la date de leur dernier commit, y compris ceux qui avancent.
- **Navigateurs** : les couleurs des badges des pastilles utilisent les couleurs relatives CSS, et demandent Chrome ou Edge 122, Firefox 128 ou Safari 18 ; un navigateur plus ancien montre les nombres sans le fond de leur badge.
- **Favoris** : conservés par le navigateur (`localStorage`), sous une clé propre à l’emplacement de la page. Ils ne suivent ni un autre navigateur, ni un autre poste, ni une page écrite ailleurs, et disparaissent avec les données de navigation. Un navigateur qui refuse le stockage ne les garde que jusqu’à la fermeture de la page.
- **Liens « Revue » et « Bilan »** : ils mènent aux fichiers de la copie de travail ; une page déplacée ou copiée sur un autre poste les casse, et un fichier présent sur une autre branche seulement n’a pas de lien. Le navigateur montre le Markdown brut, ou propose de le télécharger.
- **Commits sans chantier** : « Sans chantier » les liste tous, sans limite de nombre ni repli. Les réservations de numéros de la branche `atelier` n’y sont lues que si le dépôt connaît cette branche, et se reconnaissent à la seule forme de leur sujet. En compagnon, ceux des deux dépôts se mêlent sans que la page dise de quel dépôt vient chacun.

### Les arguments sous PowerShell et cmd

Sous Windows, PowerShell et cmd lancent `atelier` par son lanceur `bin/atelier.cmd`, qui transmet les arguments à Node par l’intermédiaire de cmd. Comme pour tout lanceur `.cmd` (ceux de npm compris), cmd réinterprète au passage :

- `&`, `|`, `<`, `>` et `^` hors guillemets ;
- les variables `%NOM%`.

Une raison libre (`atelier bypass on`, `atelier set-tdd`, `atelier set-supervision`, `atelier reopen-tests`) qui contient ces caractères peut donc être tronquée. La parade consiste à écrire la raison sans eux, ou à lancer la commande depuis Git Bash. Dans cmd, écrire le nom de la commande entre guillemets (`"atelier" status`) peut aussi faire chercher le script au mauvais endroit : écrire `atelier status`.

### Le modèle et l’effort annoncés

Quand les variables d’environnement `CLAUDE_CODE_EFFORT_LEVEL` ou `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` sont définies, elles l’emportent sur la résolution d’atelier : le modèle ou l’effort annoncé par la commande n’est alors pas celui utilisé.

Un modèle non disponible pour l’organisation de l’utilisateur fait échouer l’appel : la commande s’arrête et indique quoi changer (l’argument, la ligne « Agent » du plan ou l’option).

### La qualité de l’implémentation

En TDD, une implémentation codée en dur passe les tests :

```js
// Test : assert.equal(sum(2, 3), 5)
export const sum = () => 5
```

Aucun hook ne peut le repérer. C’est le rôle du sous-agent `overfit-checker` et de la revue.

## Précautions

- Relire l’historique des commits de chaque PR : un commit `sign spec` que l’utilisateur n’a pas fait, un `Atelier-Bypass` inattendu ou une configuration supprimée se voient.
- Garder la CI comme dernière barrière : elle relance les contrôles hors de portée de l’agent.
- En environnement sensible, limiter aussi les permissions de l’agent (commandes shell autorisées, accès réseau, secrets) : c’est le rôle de Claude Code, pas d’atelier.

## La langue des documents

- La [consigne de langue](./configuration#consigne-de-langue) est donnée au démarrage de la session et par `atelier use`. Après un `git switch` lancé hors d’atelier vers un chantier d’une autre langue, l’agent garde la précédente jusqu’à la session suivante, à `atelier use` ou à une lecture de `atelier status --json`.
- Un titre ou un mot-clé d’une autre langue, ajouté à un document par ailleurs complet ou écrit dans la ligne de fermeture d’une suite, peut être ignoré sans message : une suite fermée à la main dans la mauvaise langue reste ouverte.
- La consigne ne porte pas les phrases que la CLI écrit elle-même (`atelier move`, section « Process ») : pour un terme absent de sa correspondance, elle renvoie au template anglais.
- Les messages d’atelier (CLI, hooks, bandeau, page de la vue d’ensemble) sont en français, quelle que soit la langue des documents.
