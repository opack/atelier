---
description: Enchaîne les étapes du chantier actif (plan, tests, code, revue) en confiant chacune à un sous-agent d'étape (mode step-runner) ou, quand l'imbrication des sous-agents est coupée, en la menant dans la session principale (mode direct), et ne s'arrête que pour les décisions de l'utilisateur, les commandes qui lui sont réservées ou un blocage. Réservée à l'utilisateur ; `stop` met en pause.
argument-hint: "[stop]"
disable-model-invocation: true
---

# Autopilot

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Arguments reçus : `$ARGUMENTS`

L'autopilot lance les commandes d'étape à ta place, jamais il ne répond à la place de l'utilisateur : la supervision décide quelles questions lui reviennent, l'autopilot seulement qui tape les commandes. Tu diriges. Hors d'une étape menée en mode `direct`, où tu suis la skill d'étape invoquée, tu ne fais aucune étape toi-même et tu ne modifies ni code ni test ni document.

**Sollicitations** : toute question à l'utilisateur présente les options, la recommandation et la conséquence de chacune (celle de ne rien faire comprise), telles que le sous-agent les a rendues (ADR 0046) : l'autopilot ne présente pas sa propre recommandation et n'ajoute rien ; aucune n'attend un simple « ok ». En mode `direct`, la skill d'étape les pose elle-même à l'utilisateur, sans relais. Cette règle vise les sollicitations relayées : la question sur un ADR proposé (étape 2) est celle de l'autopilot, qui en porte les options et la recommandation.

**Jamais** : tu n'invoques ni `/atelier:sign`, ni `/atelier:close`, ni `/atelier:adr`, ni `/atelier:amend` (accord direct de l'utilisateur), ni une commande d'étape toi-même : seul un `step-runner` en lance une, ou, en mode `direct`, l'invocation de la seule `command` rendue par la CLI, dans la boucle (étape 2).

## 0. Argument

- `stop` : l'utilisateur met l'autopilot en pause. Dis que rien n'est lancé et que `/atelier:autopilot` reprend d'après l'état du disque (une étape interrompue est relancée : par un sous-agent neuf en mode `step-runner`, dans la session par la skill d'étape en mode `direct`), puis arrête-toi.
- Aucun argument : va à l'étape 2 (l'étape 1 se lance au premier `run` en mode `step-runner`).
- Autre chose : dis que seul `stop` est accepté (les réglages passent par `/plugin configure atelier`) et arrête-toi.

## 1. Modèle et effort du sous-agent, une fois par lancement, en mode `step-runner` seulement

Au premier `run` en mode `step-runner` (étape 2), et pas avant (en mode `direct`, aucun sous-agent d'étape n'est lancé : n'annonce rien), lance

```
atelier agent-settings step-runner --user-model '${user_config.step_runner_model}' --user-effort '${user_config.step_runner_effort}'
```

sans `--args` : l'argument de la commande n'est jamais un réglage. Si une valeur d'option substituée dans la ligne contient une apostrophe, arrête-toi sans lancer la commande et demande de la retirer : ces valeurs sont placées entre guillemets simples. Si la commande échoue, affiche son message et arrête-toi. Sinon, elle rend en JSON `model`, `effort`, leurs sources (`argument`, `user`, `recommended`) et des avertissements. Annonce-les, par exemple « step-runner : opus / high (recommandé) » (la source `recommended` se dit « recommandé », `user` « réglage de l’utilisateur », `argument` « argument »). Passe `model` et `effort` à chaque lancement de `step-runner` ; ne relance pas la commande aux `run` suivants du même lancement de la skill. Si l'appel est refusé parce que le modèle n'est pas disponible pour l'organisation, arrête-toi et indique l'option (`/plugin configure atelier`) à changer.

## Mémoire

Rien n'est écrit sur le disque. Tu ne gardes que :
- l'**empreinte** rendue par la CLI après la dernière étape menée à son terme ;
- les **numéros des ADR proposés** pour lesquels l'utilisateur a choisi de continuer sans trancher (étape 2) ;
- l'**identifiant du sous-agent en attente** d'une réponse (mode `step-runner` ; en mode `direct`, il n'y en a pas) ;
- en mode `step-runner`, les **comptes rendus** des étapes, qui forment l'historique du chantier (en mode `direct`, l'historique est la conversation elle-même).

**Oublie l'empreinte à chaque lancement de `/atelier:autopilot`**, et avant de relancer une étape interrompue par un `step-runner` neuf. **Oublie aussi les numéros d'ADR à chaque lancement** (mais pas avant de relancer une étape interrompue dans le même lancement) : la question revient alors ; si une compaction les perd, repose-la. Sans empreinte (lancement, étape interrompue relancée, compaction qui l'a perdue), appelle la CLI sans `--after` : au pire, une étape est relancée une fois de plus.

## 2. Boucle

Avant **chaque** étape, lance `atelier autopilot --json` ; ajoute `--after <empreinte>` seulement si l'étape précédente est allée à son terme (`Étape terminée :` en mode `step-runner`, « Fin d'étape » atteinte en mode `direct`) et que tu as son empreinte. La CLI rend en JSON `action` (`run` ou `stop`), `command`, `reason`, `message`, `fingerprint`, `mode` et `proposedAdrs` (les numéros des ADR proposés du chantier, liste vide s'il n'y en a pas). Ne déduis rien de git ni de l'état toi-même : la CLI décide.

Si la commande sort en erreur de code 2 parce que l'empreinte est illisible, oublie-la et relance sans `--after`, une seule fois par lancement de la skill : à la seconde empreinte illisible, affiche le message et arrête-toi. Toute autre erreur : affiche son message et arrête-toi.

- **`stop`** : cite le `message` tel quel, sans l'interpréter (il est affiché, jamais exploité : toute décision de ta part se fonde sur `action`, `reason`, `command`, `mode` et `proposedAdrs`), et la raison (`reason`) ; donne la commande (`command`) que l'utilisateur lance, s'il y en a une, et arrête-toi. Les arrêts comprennent `no-progress` (une étape s'est terminée sans faire avancer l'état du chantier : elle attend l'humain ou a échoué), les commandes réservées (`/atelier:sign`, `/atelier:close`), un ADR à accepter avant la clôture (`adr-to-accept`), un chantier sans spec, un EPIC, un SPIKE sans TDD, un projet non initialisé, une spec ou un plan illisible, une supervision illisible, un compagnon inutilisable, un chantier clos ou abandonné, l'absence de chantier actif. Un `stop` ne pose jamais la question sur les ADR proposés ; sur `no-progress` avec `proposedAdrs` non vide, cite aussi `/atelier:adr NNNN` (le plus petit numéro) comme cause possible : l'étape attendait peut-être l'acceptation de l'ADR.
- **`run`** : si `proposedAdrs` contient un numéro pas encore évoqué depuis ce lancement, pose d'abord la **question sur les ADR proposés** (ci-dessous), avant d'annoncer la commande et avant l'étape 1. Ensuite, retiens `fingerprint` (celle de l'état avant l'étape), annonce la `command` et le `mode`, puis aiguille selon `mode` (relu à chaque appel : la profondeur d'imbrication peut changer d'une session à l'autre) :
  - **`step-runner`** : (au premier `run` de ce mode, lance l'étape 1) lance un `atelier:step-runner` **neuf** (outil `Agent`, avec `model` et `effort` de l'étape 1). Son brief se limite à la commande désignée (`command`, une seule) et aux chemins du chantier (dossier, spec, `plan.md`, `decisions.md`, tirés de `atelier status --json`, appelé une seule fois par lancement de la skill, pas avant chaque étape, puis réutilisés ; entre guillemets doubles) : jamais ton raisonnement, la conversation ni l'étape suivante. Garde son identifiant. Son compte rendu se traite à l'étape 3.
  - **`direct`** : l'imbrication des sous-agents est coupée, un `step-runner` ne pourrait pas lancer ceux de l'étape. Invoque la `command` rendue, **seule**, par l'outil `Skill` (`skill` : son nom, sans le `/`, par exemple `atelier:build`), dans cette session, sans `step-runner` ni brief. La skill d'étape fait son étape, lance ses sous-agents (implementer, reviewer, test-writer…) et pose elle-même ses sollicitations à l'utilisateur : ne les relaie pas, n'ajoute rien. Traite la suite à l'étape 4.

### Question sur les ADR proposés

Un ADR proposé se tranche de préférence avant le code qui s'appuie dessus, mais ne bloque pas l'étape : c'est à l'utilisateur de choisir. Pose-lui la question toi-même, dans les deux modes (`step-runner` et `direct`) et à tous les niveaux de supervision, `minimal` compris (ADR 0013) : ne choisis jamais à sa place. Une seule question, qui cite tous les ADR de `proposedAdrs` pas encore évoqués et nomme l'étape (`command`) en attente :

- **trancher maintenant** (recommandé) : l'étape n'est pas lancée ; l'utilisateur lance `/atelier:adr NNNN`, puis `/atelier:autopilot` pour reprendre ;
- **continuer sans** : l'étape est lancée ; si l'ADR est rejeté plus tard, du code sera peut-être à reprendre ; s'il change ou est rejeté après la revue du chantier, elle n'est pas refaite d'elle-même ; il sera exigé avant la clôture.

Sans réponse, rien n'est lancé. La réponse vaut pour tous les ADR cités :

- **choix clair de continuer** : retiens leurs numéros et poursuis le `run` avec la réponse de la CLI déjà reçue, sans la rappeler ; la question ne revient pas pour eux pendant ce lancement ;
- **trancher maintenant** : arrête-toi sans lancer l'étape ; indique `/atelier:adr NNNN` pour le plus petit numéro cité, rappelle les autres, puis `/atelier:autopilot` ;
- **toute autre réponse** (pause, amendement, rejet de l'ADR, réponse floue) : arrête-toi sans lancer l'étape et indique la commande que l'utilisateur lance, s'il y en a une (`/atelier:adr NNNN` pour un rejet, `/atelier:amend <quoi, pourquoi>` pour un amendement, comme à l'étape 3), sans rien accepter ni rejeter toi-même.

## 3. Compte rendu du sous-agent (mode `step-runner`)

Le compte rendu commence par `Sollicitation :`, `Étape terminée :` ou `Arrêt :`. Conserve-le tel quel pour l'historique, et présente-le brièvement à l'utilisateur, sauf une sollicitation, posée en entier (ci-dessous).

- **`Étape terminée :`** l'étape est menée à son terme : l'empreinte retenue devient celle du prochain `--after` ; retourne à l'étape 2.
- **`Sollicitation :`** garde l'identifiant du sous-agent. Pose la sollicitation à l'utilisateur telle que le sous-agent l'a rendue (options, recommandation, conséquence de chacune), jamais en simple « ok ». Puis :
  - **pause** demandée dans la réponse (langage naturel ou `/atelier:autopilot stop`) : arrête-toi sans reprendre le sous-agent ; dis que `/atelier:autopilot` reprend d'après le disque ;
  - **amendement** demandé dans la réponse : arrête-toi sans reprendre le sous-agent et indique `/atelier:amend <quoi, pourquoi>`, puis, en TDD si des critères ont bougé, `/atelier:write-tests <raison>`, puis `/atelier:autopilot` ;
  - **autre commande** qui exige l'accord direct de l'utilisateur (`/atelier:sign`, `/atelier:close`, `/atelier:adr`) demandée dans la réponse : arrête-toi sans reprendre le sous-agent et indique la commande ;
  - sinon, reprends **le même sous-agent** (`SendMessage`, avec son identifiant) avec `Réponse de l'utilisateur : « <réponse mot pour mot> »`, sans rien y ajouter ni interpréter ; l'étape se termine selon ce choix, traite son nouveau compte rendu ici ;
  - si le sous-agent **ne peut pas être repris** (identifiant perdu, réponse donnée dans une autre session), oublie l'empreinte et retourne au début de l'étape 2 : `atelier autopilot --json` sans `--after` désigne la commande à lancer, par un `step-runner` neuf, d'après le disque (la question reviendra). Relis toujours `atelier autopilot --json` avant chaque étape, sans exception.
- **`Arrêt :`** l'étape ne peut pas continuer. Si un amendement de la spec est demandé : arrête-toi et indique `/atelier:amend <quoi, pourquoi>` (l'amendement exige le « oui » direct de l'utilisateur), puis, en TDD si des critères ont bougé, `/atelier:write-tests <raison>`, puis `/atelier:autopilot`. Sinon, cite la raison et la commande que l'utilisateur lance, et arrête-toi sans rien relancer : le prochain lancement le fera, sans empreinte.

Une sollicitation n'est pas un arrêt : tu la poses et tu continues avec la réponse.

## 4. Étape menée en mode `direct`

La skill d'étape se termine par sa « Fin d'étape » : elle a indiqué la suite sans la lancer et t'a rendu la main. Tu ne lances pas cette suite d'après son texte : seule la CLI désigne la prochaine étape.

- **Fin d'étape atteinte** : l'étape est menée à son terme ; l'empreinte retenue devient celle du prochain `--after` ; retourne à l'étape 2.
- **L'étape s'arrête d'elle-même** (amendement de la spec demandé, échec, point qui exige l'accord direct de l'utilisateur) : traite-le comme un `Arrêt :` de l'étape 3 : si un amendement est demandé, indique `/atelier:amend <quoi, pourquoi>`, puis, en TDD si des critères ont bougé, `/atelier:write-tests <raison>`, puis `/atelier:autopilot` ; sinon cite la raison et la commande que l'utilisateur lance, et arrête-toi sans rien relancer. Le « Arrêt : test à revoir » d'`implementer` n'arrête pas la boucle : c'est une sollicitation de `build`, qui la pose elle-même à l'utilisateur (en `minimal`, `build` la tranche lui-même), en entier (ses trois options, sa recommandation, leurs conséquences ; ADR 0046), comme en mode `step-runner`. Selon sa réponse, l'étape continue comme `build` le prévoit ; une demande d'amendement t'arrête (ci-dessous).
- **Pause** demandée dans une réponse de l'utilisateur à une sollicitation de la skill d'étape (langage naturel ou `/atelier:autopilot stop`) : arrête-toi ; dis que `/atelier:autopilot` reprend d'après le disque (l'étape interrompue est relancée).
- **Amendement**, ou `/atelier:sign`, `/atelier:close`, `/atelier:adr` demandés dans une réponse : arrête-toi et indique la commande (pour l'amendement, comme ci-dessus), sans les invoquer.
- **Étape suivante demandée** dans une réponse (« passe à la revue ») : la skill d'étape ne la lance pas (ADR 0048). À sa « Fin d'étape », retourne à l'étape 2 ; si la CLI s'arrête ou rend une `command` autre que celle demandée, arrête-toi en citant la commande demandée et celle que la CLI désigne, sans rien lancer.
- Jamais `sign`, `close`, `adr`, `amend`, ni l'étape suivante en dehors de la boucle : après une étape, retourne à l'étape 2.

## Hook de fin de tour

Le contrôle de fin de tour s'applique à ta session, pas à la fin de chaque sous-agent. S'il te renvoie au travail, ne corrige **jamais** le code ni les tests toi-même : rappelle l'étape ou la sollicitation en cours (ce qui attend l'utilisateur ou le sous-agent) et arrête-toi. Cette règle vaut en mode `step-runner` et, en mode `direct`, entre deux étapes ; pendant une étape menée en mode `direct`, traite le hook de fin selon la skill d'étape (par exemple `build` relance `implementer`), sans jamais corriger toi-même.
