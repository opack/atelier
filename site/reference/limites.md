# Garanties et limites

atelier est un **garde-fou contre l’oubli, pas une barrière**. Il empêche de sauter une étape par inadvertance ; il n’empêche pas un agent (ou un humain) décidé à la contourner.

## Ce qu’atelier garantit

- Les **outils d’édition** de l’agent ne peuvent pas écrire de code sans chantier signé, modifier des tests figés, écrire dans l’état d’atelier, modifier les champs réservés de la spec, ni modifier une spec signée sans trace datée dans « Amendements », ni écrire un ADR accepté, remplacé ou rejeté (seul `/atelier:adr` le fait). Voir [Garde d’écriture](./configuration#garde-d-ecriture).
- Le **contrôle de fin de tour** repère, après coup, ce qui a échappé à la garde : du code modifié sans chantier signé, un test figé modifié, des contrôles rouges, un ADR accepté, remplacé ou rejeté modifié.
- La **clôture** refuse un chantier dont du code a changé depuis la revue (commit, fusion, rebase), ou dont la spec a été amendée depuis.
- Les **contrôles** ne sont pas relancés sur un état du code déjà vert au niveau complet : `atelier checks`, `close-check`, `set-status done` et le contrôle de fin de tour partagent ce résultat ; un vert obtenu par une [commande réduite](#la-commande-reduite) ne vaut que pour la fin de tour. L’état est une empreinte git de l’arbre de travail : un changement limité à un fichier ignoré, à la version de Node ou à l’environnement n’est pas vu, y compris à la clôture. `atelier checks --force` relance.
- La **trace** (spec, décisions, revue, bilan, commits identifiés) reste dans git, quoi qu’il arrive au plugin.

## Ce qu’atelier ne garantit pas

### Les écritures par le shell

Une commande shell (`sed`, `echo >`, un script) n’est pas interceptée au moment où elle s’exécute. Elle n’est détectée **qu’en fin de tour**, et **rien n’est annulé** : l’agent doit vous le signaler, et c’est à vous de décider.

Par le shell, un agent peut aussi :

- supprimer `.claude/atelier.json`, ce qui désactive les hooks ;
- écrire le débrayage dans `.atelier/bypass.json` ;
- lancer `atelier sign` sans votre accord ;
- lancer `atelier adr accept` ou `atelier adr reject` sans votre accord.

### Les ADR

La garde refuse les outils d’édition sur un ADR accepté, remplacé ou rejeté ; elle ne voit pas le shell. Le contrôle de fin de tour signale, sans jamais la défaire, une modification **non commitée** de ces ADR (ajout, changement, suppression, déplacement). Ce qu’ils ne voient pas :

- une modification d’ADR faite par le shell **et commitée** dans le même tour : la fin de tour ne la voit plus, seule la revue de l’historique la voit ;
- `atelier adr accept` ou `atelier adr reject` lancé par l’agent sans votre accord, comme `atelier sign`. Ce qui l’en dissuade : la consigne de `/atelier:adr`, qui exige votre « oui » explicite, et le commit des chemins touchés, visible dans l’historique et dans la PR ;
- l’identité de celui qui accepte : le nom de l’entrée de trace dans `decisions.md` vient de `git config user.name`, et la date est celle du jour. **La trace atteste un engagement, pas une identité.**

La fin de tour **signale** une modification non commitée, mais ne la défait jamais : l’agent vous la signale, la commite si elle vient de `/atelier:adr`, ou ignore le message. Tant que la modification n’est pas commitée, le message revient à chaque nouvel état de l’arbre de travail (en compagnon, celui du compagnon : un changement du seul code du client ne le fait pas revenir ; il n’est pas dit une seule fois pour toutes), comme le message « code sans chantier signé ».

La numérotation ne voit que l’arbre courant et les branches déjà récupérées dans le dépôt local : une branche jamais poussée depuis un autre poste peut porter le même numéro. La collision apparaît à l’acceptation si l’autre branche a été récupérée entre-temps ; sinon, à la clôture d’un chantier dont l’arbre contient les deux ADR, au plus tard après leur fusion dans la branche par défaut. Elle bloque alors toute clôture jusqu’à ce que l’ADR encore proposé soit recréé sous un numéro libre (`atelier adr new`). Si les deux sont déjà en vigueur, aucune commande ne règle aujourd’hui la collision : un ADR en vigueur ne se modifie pas, et la garde refuse à l’agent de le renommer.

### Le nettoyage des branches locales

`/atelier:branches` juge chaque branche par son contenu et par le chantier lu sur la branche de référence. Ses limites connues :

- un enfant d’un EPIC à branche d’intégration est comparé à la branche de référence, pas à celle de l’EPIC : il reste en général gardé, avec la raison « fichiers différents » ;
- une fusion par rebase dont la clôture n’est pas le dernier commit de la branche (montée de version ou correction posée après) laisse la branche gardée, avec la même raison ;
- une branche en retard sur une distante déjà élaguée (`[gone]`) reste gardée, avec la raison « fichiers différents » : sans la distante, rien ne prouve que son contenu est livré. Supprimez-la avec git si vous savez son contenu livré. `/atelier:list` et `/atelier:follow-ups` lancent `git fetch --all --prune` et élaguent donc ces distantes : lancez `/atelier:branches` avant eux pour garder la preuve ;
- le verdict vaut au moment où vous lancez la commande, pas à l’instant de chaque suppression : une branche qui avance entre le jugement et la suppression par `git branch -D` est supprimée sans que son nouveau commit soit jugé ;
- une branche supprimée se restaure par `git branch <nom> <commit>` avec le hash que la commande rapporte, tant que git n’a pas élagué ce commit (`git gc`, en général après quelques semaines).

### La commande réduite

Une [commande réduite](./configuration#commande-reduite-d-un-controle) ne vérifie que ce qu’elle choisit dans la liste des fichiers changés. atelier ne connaît aucun lanceur de tests et ne juge pas cette sélection : sa justesse relève du projet.

- **Un vert réduit ne vaut pas pour `atelier checks`, `close-check` ni `set-status done`** : sur un état vert au niveau réduit, ils lancent les commandes complètes. Il évite seulement de relancer les contrôles en fin de tour sur le même état.
- **Un test que la commande réduite n’a pas sélectionné n’est rattrapé qu’au niveau complet**, à la revue (`atelier checks`) ou à la clôture. D’ici là, l’agent peut finir plusieurs tours sur un état rouge sans le savoir.
- **Le dernier vert, base de la liste, peut être réduit** : une sélection trop étroite à un tour ne se rattrape pas au tour suivant, qui part de cet état.

Pour limiter ce risque, faites lancer à la commande réduite toute la suite dès qu’un fichier partagé change : voir [La commande réduite](../guide/commande-reduite#le-risque-d-une-commande-trop-etroite).

### Le gel des tests précédents

Il compare des lignes : il ne voit ni une assertion ajoutée dans un test existant, ni une assertion supprimée recopiée dans un test neuf. Seule la revue les voit ([Tests](../cycle/tests)).

### La configuration de Claude Code

`.claude/settings.json` et `.claude/settings.local.json` restent modifiables : `/atelier:init` y déclare le plugin, et ils portent aussi les réglages propres au projet. On peut donc y désactiver le plugin ou ses hooks.

### La version de Claude Code

Le [bandeau d’état](./configuration#bandeau-d-etat) est un *mod* : selon la documentation de Claude Code, les mods demandent la version 2.1.287 ou plus récente dans le terminal, et 2.1.286 ou plus récente dans l’app desktop (qui embarque sa propre copie de Claude Code). Le bandeau a été éprouvé en 2.1.332. Avec une version plus ancienne, il n’y a pas de bandeau ; atelier ne prévoit pas de repli.

Les fils de Projet de claude.ai n’affichent pas les bandeaux des plugins, quelle que soit la version.

### L’autopilot et la version de Claude Code

En mode `step-runner`, l’[autopilot](../agent/autopilot) exige des sous-agents qui invoquent une skill, lancent leurs propres sous-agents (deux niveaux sous la session principale : `step-runner`, puis `implementer`, `reviewer`, `test-writer`…) et se reprennent avec leur historique. Ce qui est éprouvé, en 2.1.346 de Claude Code : l’appel d’une skill par un sous-agent, l’imbrication à deux niveaux et la reprise d’un sous-agent par son identifiant. L’outil de lancement d’un sous-agent s’appelle `Agent` depuis 2.1.63 (`Task` avant). Le mode direct n’exige qu’un niveau (une skill qui lance un sous-agent) ; cette capacité est éprouvée en 2.1.346 (session cloud du 2026-12-13), mais le mode direct lui-même n’a pas encore été éprouvé de bout en bout. Aucun comportement n’est garanti avec une version plus ancienne, et atelier ne prévoit pas de repli.

Le mode `step-runner` demande `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` à 2 ou plus (3 par défaut ; une valeur absente ou qui n’est pas un entier compte pour 3). Certaines sessions cloud la fixent à `1` : un sous-agent n’y a pas l’outil `Agent`. L’autopilot passe alors en [mode direct](../agent/autopilot#le-mode-direct) : il invoque la skill d’étape dans la session principale, dont les sous-agents (`implementer`, `reviewer`, `test-writer`…) restent neufs, un seul niveau en dessous. L’étape elle-même n’a plus de contexte neuf. Un `step-runner` lancé à la main avec l’imbrication coupée refuse l’étape par « Arrêt : », plutôt que de faire lui-même le travail d’`implementer` ou du relecteur.

Pour garder un contexte neuf par étape, réglez la profondeur dans `.claude/settings.json` du projet :

```json
{
  "env": {
    "CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH": "3"
  }
}
```

La valeur est une chaîne, et une session neuve est nécessaire pour qu’elle soit prise en compte. Éprouvé en cloud le 2026-12-13 avec Claude Code 2.1.346 : la variable vaut alors 3 et un sous-agent peut lancer un sous-agent ; l’autopilot revient au mode `step-runner`. Claude Code ne documente pas ce réglage. En mode compagnon, c’est un fichier du client qu’atelier n’écrit pas (ADR 0021) : il reste à votre charge.

### La limite de contexte de l’autopilot

L’autopilot garde dans votre session les comptes rendus de chaque étape. Sur un très long chantier, elle peut se remplir malgré tout, et aucun seuil n’arrête l’autopilot. La parade : `/clear` (que seul vous pouvez lancer), puis `/atelier:autopilot`, l’état étant sur le disque. Une étape en cours au moment du `/clear` est relancée par un sous-agent neuf.

### Le pied de réponse

L’option `status_footer` (voir [Statut en fin de réponse](./configuration#statut-en-fin-de-reponse)) a été éprouvée en 2.1.334 de Claude Code. Aucun comportement n’est garanti avec une version plus ancienne, et atelier ne prévoit pas de repli.

Son rendu est éprouvé dans le CLI et dans Orca : le gras et l’italique sont rendus dans les deux, le séparateur est une ligne horizontale dans Orca et reste `---` en texte brut dans le CLI. Le rendu sur claude.ai/code et dans l’app desktop n’est pas éprouvé.

### L’identité du signataire

`atelier sign` renseigne `signed_by` avec `git config user.name`. La commande ne distingue pas l’humain de l’agent qui la lance. **La signature atteste un engagement, pas une identité.** Ce qui la garantit :

- la consigne de `/atelier:sign`, qui exige votre « oui » explicite ;
- le commit dédié `sign spec`, visible dans l’historique et dans la PR.

### Le contenu d’un amendement

Le hook vérifie qu’une modification de spec signée laisse une entrée datée, pas que l’entrée décrit bien la modification. C’est votre nouvel accord, et le commit `amend spec`, qui en jugent. Comme pour `atelier sign`, la commande ne distingue pas l’humain de l’agent qui valide.

### Une signature faite par erreur

Une spec signée ne repasse jamais en brouillon : sinon, il suffirait de la repasser en brouillon pour la modifier librement, puis de la re-signer. Une signature faite par erreur se traite en abandonnant le chantier (`atelier set-status abandoned`), puis en ouvrant un nouveau chantier.

### La version de git

La détection du code du chantier (revue obsolète, tranche vide, prochaine étape) ignore le code que la branche par défaut apporte par une fusion : seule compte la résolution de la fusion. Ce calcul utilise `git log --diff-merges=remerge`, qui ne garde d’un commit de fusion que ce qui diffère de la fusion automatique : c’est pourquoi atelier demande git 2.36 ou plus récent, la version qui l’a introduit.

Sans référence connue de la branche par défaut, ou quand la branche par défaut contient déjà des commits du chantier depuis le début (branche courante = branche par défaut, branche déjà fusionnée dans `main`, fusion de `main` en avance rapide), atelier revient au calcul précédent : une fusion de la branche par défaut compte alors comme du code du chantier, et rend la revue obsolète.

Ce calcul suppose que la PR du chantier n’est pas fusionnée avant la clôture (voir [Clôture](../cycle/cloture)). Si elle l’est, puis que la branche reçoit par un `git pull` du code commité après la revue depuis un autre poste, ce code peut échapper au contrôle de la revue obsolète.

Seule la branche par défaut (`origin/main` et `main`, par exemple) est ignorée : le code apporté par une autre branche d’intégration (`develop`, `upstream/main` d’un fork) compte comme du code du chantier.

### Le chantier actif par pointeur

Le chantier actif d’une branche vient du pointeur `.atelier/pointer.json` puis de `branch:` (voir [Le chantier actif](../fondations/chantier#le-chantier-actif)). Ce choix a des limites :

- **Pointeur propre à la copie de travail** : un nouveau clone ou un autre poste n’a pas d’entrée. Le repli par `branch:` retrouve le chantier tant que la spec commitée porte la branche ; sinon, `/atelier:use <ID>`.
- **Chantier déplacé alors que son ancienne branche existe encore** : `atelier use` sur une autre branche réécrit `branch:`, mais l’ancienne branche, si elle existe encore, garde son entrée de pointeur et sa version de la spec. La commande avertit ; supprimez l’ancienne branche, ou ne reprenez pas le chantier dessus.
- **Entrées de pointeur des branches supprimées** : elles ne sont pas nettoyées. Elles sont inoffensives (une entrée dont le chantier n’existe plus dans l’arbre est ignorée) ; supprimer `.atelier/pointer.json` repart de zéro, le repli par `branch:` reconstruit l’essentiel.
- **Remote dont le nom contient `/`** : `atelier list` compare une branche distante à `branch:` sans son premier segment (`origin/feat/x` devient `feat/x`) ; un remote nommé `team/origin` n’est pas reconnu, et la version affichée retombe sur les règles suivantes. Cas jugé trop marginal pour l’appel git supplémentaire qu’il coûterait.
- **Plusieurs chantiers déclarant la même branche** : aucun n’est choisi par le repli ; `/atelier:use <ID>` tranche, et le pointeur l’emporte ensuite. Une seule PR mêlerait pourtant deux chantiers : préférez une branche par chantier.
- **Chantier clos toujours désigné** : un chantier clos reste le chantier actif de sa branche (code bloqué, motif « clos ») jusqu’au prochain `/atelier:use` sur cette branche (ou `/atelier:new`, qui le lance), ou dès qu’un seul chantier ouvert déclare la branche (le repli passe avant).
- **Renommage de branche** : l’entrée du pointeur et `branch:` gardent l’ancien nom ; relancez `/atelier:use <ID>` sur la branche renommée.

### L’identifiant non réservé

Le commit poussé du brouillon réserve l’identifiant parce que `atelier next-id` le lit, après un `git fetch`, dans les noms de branche et les sujets de commit. Il ne le lit que dans une branche qui porte l’identifiant en tête d’un segment (`feature/FEAT-12-export`, pas `feature/export-FEAT-12`) et dans un sujet conforme au `commitFormat` déclaré, ou entre crochets (`[FEAT-12]`). Avec une branche sans identifiant (branche imposée, `branchFormat` sans `<ID>`) et un `commitFormat` sans `<ID>` ou à `null`, le push ne réserve rien : `/atelier:new` vous prévient (`atelier conventions reserves-id`). Seul le dossier du chantier, une fois fusionné dans une branche que les autres récupèrent, réserve alors le numéro ; un chantier ouvert ailleurs entre-temps peut prendre le même.

### La vérification des commits

`atelier check-commits` ne vérifie rien sans convention de commit (`commitFormat` à `null`). Avec un modèle sans `<ID>`, il vérifie la forme du sujet, pas le chantier qu’il désigne. Sur une branche partagée (`dev`), il accepte l’identifiant de tout chantier dont `branch:` porte la branche, clos ou non : il ne sait pas attribuer chaque commit à son chantier. Il ne lit que les commits du premier parent depuis la base de la revue et ne vérifie pas les fusions, faites avec le message par défaut de git. Un commit non conforme déjà poussé ne se réécrit pas : il reste dans l’historique, couvert par une exception de revue.

### Le dépôt compagnon

Le compagnon a ses propres limites, détaillées dans [Le dépôt compagnon](../projet/compagnon#limites) : pas de compagnon en session cloud (le scope utilisateur et le registre ne survivent pas à un conteneur neuf), `check-commits` qui vérifie aussi les commits d’autrui sur une branche partagée avec l’équipe du client, une branche d’intégration d’EPIC `epic/<ID>-<slug>` qui laisserait l’identifiant chez le client, des adresses https et ssh qui ne se rapprochent pas chez Azure DevOps et Bitbucket Server (enregistrez les deux), et `done` qui ne dit rien de la fusion chez le client.

### Les arguments sous PowerShell et cmd

Sous Windows, PowerShell et cmd lancent `atelier` par son lanceur `bin/atelier.cmd`, qui transmet les arguments à Node par l’intermédiaire de cmd. Comme pour tout lanceur `.cmd` (ceux de npm compris), cmd réinterprète au passage :

- `&`, `|`, `<`, `>` et `^` hors guillemets ;
- les variables `%NOM%`.

Une raison libre (`atelier bypass on`, `atelier set-tdd no`, `atelier reopen-tests`) qui contient ces caractères peut donc être tronquée. Écrivez-la sans eux, ou lancez la commande depuis Git Bash. Dans cmd, écrire le nom de la commande entre guillemets (`"atelier" status`) peut aussi faire chercher le script au mauvais endroit : écrivez `atelier status`.

### Le modèle et l’effort annoncés

Quand les variables d’environnement `CLAUDE_CODE_EFFORT_LEVEL` ou `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` sont définies, elles l’emportent sur la résolution d’atelier : le modèle ou l’effort annoncé par la commande n’est alors pas celui utilisé.

Un modèle non disponible pour votre organisation fait échouer l’appel : la commande s’arrête et indique quoi changer (l’argument ou l’option).

### La qualité de l’implémentation

En TDD, une implémentation codée en dur passe les tests :

```js
// Test : assert.equal(sum(2, 3), 5)
export const sum = () => 5
```

Aucun hook ne peut le repérer. C’est le rôle du sous-agent `overfit-checker` et de la revue.

## En pratique

- Relisez l’historique des commits de chaque PR : un commit `sign spec` que vous n’avez pas fait, un `Atelier-Bypass` inattendu ou une configuration supprimée se voient.
- Gardez la **CI** comme dernière barrière : elle relance les contrôles hors de portée de l’agent.
- En environnement sensible, limitez aussi les **permissions** de l’agent (commandes shell autorisées, accès réseau, secrets) : c’est le rôle de Claude Code, pas d’atelier.
