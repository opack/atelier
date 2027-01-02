# L’autopilot

`/atelier:autopilot` lance les commandes d’étape à la place de l’utilisateur : `plan`, `write-tests`, `build`, `review`, tranche après tranche, jusqu’au prochain moment qui revient à l’utilisateur. Il ne répond jamais à la place de celui-ci : les décisions restent dans les skills d’étape, qui lui soumettent comme d’habitude celles que la [supervision](../fondations/supervision) lui réserve.

## Un axe indépendant de la supervision

Deux réglages, qui se cumulent :

- la [supervision](../fondations/supervision) (`full`, `light`, `minimal`) décide quelles questions reviennent à l’utilisateur ;
- l’autopilot décide qui tape les commandes.

Aucun niveau de supervision n’est réservé à l’autopilot, et l’autopilot n’allège aucune question.

| Supervision | Sans autopilot | Avec autopilot |
|---|---|---|
| `full` | L’utilisateur tape chaque commande d’étape et décide de tout, y compris de la relecture des tests et de chaque validation. | L’utilisateur lance l’autopilot une fois, puis répond à tout sans taper de commande d’étape : l’autopilot pose chaque question à son tour. |
| `light` | L’utilisateur tape chaque commande d’étape, mais ne décide que de la spec, du plan, des décisions à trancher et de la revue du chantier. | L’utilisateur lance l’autopilot une fois : l’autopilot avance seul sur ce que l’IA valide, et l’utilisateur ne répond qu’aux décisions. |
| `minimal` | L’utilisateur tape chaque commande d’étape, mais ne décide que de la spec et de la revue du chantier, sur le dossier de décisions. | L’utilisateur lance l’autopilot et se comporte en product owner : il signe la spec, puis valide la revue du chantier. |

À tous les niveaux, la signature, l’acceptation d’un ADR, l’amendement de la spec et la clôture restent des commandes que l’utilisateur tape : l’autopilot s’arrête devant chacune et la lui nomme. Un ADR proposé, lui, n’arrête pas d’office l’autopilot avant la clôture : voir [La question sur un ADR proposé](#la-question-sur-un-adr-propose).

## Le lancement

```text
/atelier:autopilot
```

La commande agit sur le chantier actif ([`/atelier:use`](../reference/commandes) pour en désigner un autre). Au premier `run` en mode `step-runner`, elle annonce le modèle et l’effort de son sous-agent d’étape, comme les autres commandes à sous-agent (voir [Les sous-agents](./modes)) ; en mode direct, aucun sous-agent d’étape n’est lancé et rien n’est annoncé. Elle boucle :

1. **Avant chaque étape**, elle demande à la CLI quoi faire : `atelier autopilot --json`. La CLI décide seule, l’autopilot ne déduit rien de git ni de l’état ; elle répond `run` avec la commande à lancer, ou `stop` avec la raison et la commande que l’utilisateur lance ([Commandes](../reference/commandes#ligne-de-commande-atelier)).
2. Sur `run`, après avoir [interrogé l’utilisateur sur un ADR proposé](#la-question-sur-un-adr-propose) s’il y en a un nouveau, elle confie l’étape à un sous-agent d’étape, ou la mène dans la session de l’utilisateur si l’imbrication des sous-agents est coupée ([mode direct](#le-mode-direct)).
3. À son retour, elle recommence, jusqu’à un arrêt.

L’autopilot n’accepte pas de niveau de supervision : `/atelier:plan` part du défaut du projet, puis chaque tranche suit le niveau que le plan lui déclare. Un `SPIKE` est mené comme les autres types.

L’autopilot lance aussi la revue du chantier, y compris la revue unique d’un chantier à tranche unique : c’est une étape comme les autres, dont la validation est demandée à l’utilisateur, sur le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions) quand il est à présenter.

## Les sous-agents d’étape et l’historique

Chaque étape est menée par un sous-agent `step-runner` neuf (sauf en [mode direct](#le-mode-direct)). Il invoque la skill d’étape comme si l’utilisateur l’avait tapée et lance lui-même ses propres sous-agents (`implementer`, `reviewer`, `test-writer`…), donc deux niveaux sous la session de l’utilisateur. Il reçoit une seule commande et les chemins du chantier, jamais la conversation.

Le travail lourd vit dans les sous-agents : en mode `step-runner`, la session de l’utilisateur ne garde que leurs comptes rendus (en [mode direct](#le-mode-direct), l’historique est la conversation), qui forment l’historique du chantier, relisible après coup. Le transcript complet de chaque sous-agent reste consultable (`/tasks`).

Rien n’est écrit sur le disque par l’autopilot. En mode `step-runner` (voir le [mode direct](#le-mode-direct) sinon), il ne garde en mémoire que l’empreinte de l’état rendue après la dernière étape menée à son terme, l’identifiant du sous-agent qui attend une réponse, et les comptes rendus. Dans les deux modes, il retient aussi les numéros des ADR pour lesquels l’utilisateur a choisi de continuer, jusqu’à la fin du lancement. Si une compaction perd tout cela, il lance l’étape que désigne la CLI : au pire, une étape est relancée une fois de plus, ou la question sur un ADR reposée.

## Le mode direct

Quand Claude Code n’autorise pas deux niveaux de sous-agents (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` inférieure à 2, comme dans certaines sessions cloud), un `step-runner` ne pourrait pas lancer les sous-agents de l’étape. `atelier autopilot --json` le dit par son champ `mode` (`direct`), et l’autopilot invoque lui-même la skill d’étape dans la session de l’utilisateur, sans `step-runner`. Le choix est automatique, sans paramètre, et se relit à chaque appel.

- **Ce qui reste isolé** : le travail lourd et les relectures indépendantes. La skill d’étape lance ses sous-agents (`implementer`, `reviewer`, `test-writer`…), neufs, un seul niveau sous la session de l’utilisateur.
- **Ce qui ne l’est plus** : l’étape elle-même ne tourne pas dans un contexte neuf. La session de l’utilisateur garde la coordination de chaque étape (texte de la skill, rapports des sous-agents, tri des points, échanges) et le souvenir des étapes précédentes.
- **Les questions** ne sont plus relayées : la skill d’étape les pose directement à l’utilisateur, avec options, recommandation et conséquences. Il n’y a pas de sous-agent à reprendre.
- **Ce qui ne change pas** : l’autopilot relit la CLI avec `--after` une fois la « Fin d’étape » atteinte ; la pause, l’amendement, `sign`, `close` et `adr` demandés dans une réponse l’arrêtent ; une étape qui s’arrête d’elle-même (amendement, échec) l’arrête aussi ; un test qu’`implementer` juge faux ne l’arrête pas : `/atelier:build` pose sa question à l’utilisateur (rouvrir les tests, amender la spec ou redonner une consigne) ou, en `minimal`, la tranche lui-même, comme en mode `step-runner`. Une étape suivante que l’utilisateur demande dans une réponse n’est pas lancée par l’étape en cours : l’autopilot demande la suite à la CLI ; si celle-ci s’arrête ou désigne une autre étape, il s’arrête en citant à l’utilisateur la commande demandée et celle qu’elle désigne.
- **Contexte** : il se remplit plus vite qu’en mode `step-runner` ; la parade est la même (voir plus bas).

Pour retrouver un contexte neuf par étape, régler la profondeur dans le projet : voir [Garanties et limites](../reference/limites#l-autopilot-et-la-version-de-claude-code).

## Les questions relayées

Un sous-agent ne peut pas interroger l’utilisateur. Quand la skill d’étape doit solliciter l’utilisateur, `step-runner` s’arrête et rend la sollicitation telle quelle : options, recommandation, conséquence de chacune, sans rien trancher. L’autopilot la pose à l’utilisateur, tout entière, sans y ajouter sa propre recommandation. Puis il reprend le même sous-agent, avec tout son historique, en lui relayant la réponse de l’utilisateur mot pour mot (`Réponse de l’utilisateur : « … »`), et l’étape se termine selon le choix de l’utilisateur.

Si le sous-agent ne peut plus être repris (réponse donnée dans une autre session, identifiant perdu), un sous-agent neuf relance l’étape d’après le disque, et la question revient.

Une sollicitation n’est donc pas un arrêt : l’autopilot la pose et continue avec la réponse.

## La question sur un ADR proposé

Un ADR proposé se tranche de préférence avant le code qui s’appuie dessus, mais l’utilisateur peut le garder ajustable jusqu’à la clôture. Avant de lancer une étape, l’autopilot demande à l’utilisateur que faire des ADR proposés non encore évoqués depuis le lancement, en une seule question, dans les deux modes et à tous les niveaux de supervision. C’est une question propre à l’autopilot, non une sollicitation relayée :

- **trancher maintenant** (recommandé) : l’autopilot s’arrête sans lancer l’étape ; l’utilisateur lance `/atelier:adr NNNN` (le plus petit numéro cité, les autres sont rappelés), puis `/atelier:autopilot` ;
- **continuer sans** : l’étape est lancée et l’ADR sera exigé avant la clôture. S’il est rejeté plus tard, du code sera peut-être à reprendre ; s’il change ou est rejeté après la revue du chantier, elle n’est pas refaite d’elle-même.

Seul un choix clair de continuer lance l’étape : toute autre réponse arrête l’autopilot, qui n’accepte ni ne rejette jamais un ADR lui-même. La réponse n’est pas enregistrée : au lancement suivant, la question revient.

## La pause et la reprise

Pour faire une pause, la demander dans la réponse à une sollicitation, en langage naturel ou par `/atelier:autopilot stop`. L’autopilot s’arrête sans reprendre le sous-agent : l’utilisateur échange aussi longtemps qu’il le souhaite, puis relance `/atelier:autopilot`, qui reprend d’après l’état du disque. L’étape interrompue est relancée : par un sous-agent neuf en mode `step-runner`, dans la session de l’utilisateur par la skill d’étape en mode direct.

## Les arrêts

L’autopilot s’arrête en disant pourquoi et quelle commande l’utilisateur lance ensuite. Les arrêts de la CLI portent un code stable (`reason`) :

| Code | Cas | À lancer par l’utilisateur |
|---|---|---|
| `reserved-command` | la prochaine commande est réservée à l’utilisateur | `/atelier:sign`, `/atelier:close` |
| `adr-to-accept` | la prochaine commande est `/atelier:close` et un ADR du chantier est encore proposé | `/atelier:adr NNNN` |
| `unreadable` | l’en-tête de la spec porte une clé inconnue ou une valeur inconnue (`language`, `slice`, `epic_delivery`), ou le [plan est illisible](../reference/configuration#plan-illisible) | corriger la spec ou le plan à la main |
| `no-spec` | le chantier désigné n’a pas de spec | `/atelier:new` |
| `epic` | un EPIC : l’autopilot ne mène que les chantiers, un par un | un chantier enfant |
| `not-installed`, `companion` | projet non installé, compagnon inutilisable | `/atelier:init` |
| `supervision-invalid` | niveau en vigueur illisible ou, tant que le plan reste à faire, défaut du projet invalide | `atelier set-supervision`, ou corriger la configuration |
| `closed` | chantier clos ou abandonné | rien à enchaîner |
| `no-work-item` | aucun chantier actif | `/atelier:use <ID>` |
| `no-progress` | une étape s’est terminée sans faire avancer l’état du chantier (même empreinte avant et après) : elle attend l’utilisateur, ou a échoué | la commande de l’étape, à la main, pour voir ce qui bloque ; avec un ADR proposé, peut-être `/atelier:adr NNNN` |

D’autres arrêts viennent de l’étape ou de la réponse de l’utilisateur, pas de la CLI :

- **un arrêt de l’étape** : `step-runner` rend `Arrêt :` (échec, imbrication des sous-agents coupée). L’autopilot cite la cause et la commande que l’utilisateur lance, sans rien relancer. Un test qu’`implementer` juge faux n’en est pas un : c’est une question de `/atelier:build`, relayée comme les autres (en `minimal`, `build` la tranche lui-même) ;
- **un amendement de la spec** : il exige le « oui » direct de l’utilisateur, qu’aucun relais ne remplace. L’autopilot donne à l’utilisateur `/atelier:amend <quoi, pourquoi>`, puis, en TDD si des critères ont bougé, `/atelier:write-tests <raison>`, puis `/atelier:autopilot` pour reprendre ;
- **une réponse qui demande `sign`, `close` ou `adr`** : même chose, l’autopilot nomme la commande à l’utilisateur sans reprendre le sous-agent.

Après un arrêt, le prochain lancement repart d’après le disque, sans empreinte.

## Les commandes d’étape lancées à la main

Une commande d’étape lancée seule, dans une session neuve ou après un arrêt de l’autopilot, fait son étape et s’arrête en indiquant la suivante, sans l’enchaîner. C’est le contrat de fin d’étape commun à `plan`, `write-tests`, `build` et `review` (ADR 0043) : une étape peut toujours être menée seule. Lancer une autre skill d’étape pour traiter un point de sa propre étape (rouvrir les tests depuis `build`, faire corriger un point de revue) n’est pas enchaîner. Pour enchaîner plusieurs étapes, lancer l’autopilot.

## La limite de contexte

En mode `step-runner`, la session de l’utilisateur ne reçoit que des comptes rendus et des sollicitations, ce qui la remplit lentement. En [mode direct](#le-mode-direct), elle garde la coordination de chaque étape et se remplit plus vite. Sur un très long chantier, si elle finit par se remplir, la parade est de lancer `/clear` (seul l’utilisateur peut le faire), puis `/atelier:autopilot` : l’état est sur le disque, rien ne se perd. L’autopilot n’a pas de seuil de contexte qui l’arrête de lui-même.

## La version de Claude Code

En mode `step-runner`, l’autopilot demande des sous-agents qui invoquent des skills, lancent leurs propres sous-agents et se reprennent avec leur historique ; le mode direct n’exige qu’un niveau (une skill qui lance un sous-agent). La version minimale, l’imbrication requise et ce qui est éprouvé sont dans [Garanties et limites](../reference/limites#l-autopilot-et-la-version-de-claude-code).

La décision d’architecture est l’ADR 0046, dans `docs/adr/` du dépôt d’atelier.
