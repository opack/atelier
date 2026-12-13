---
argument-hint: "[modèle] [effort]"
description: Conçoit le chantier actif à partir de sa spec signée — approche, fichiers touchés, découpage en tranches — et écrit plan.md après validation.
---

# Concevoir le chantier

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> `<dossier du chantier>` : le `workItem.directory` (chemin absolu) de `atelier status --json`, jamais un chemin relatif au dossier courant ; `<atelierRoot>` : son `atelierRoot`. Pour un chantier neuf (`/atelier:new`) : `<workItemsDirectory>/<ID>-<slug>`, `workItemsDirectory` étant lu dans `atelier status --json`. Cite toujours ces chemins entre guillemets doubles dans les commandes.
>
> Sujets de commit de code : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les documents d'un chantier ne se commitent jamais ainsi : `atelier commit-docs <ID> '<description>' "<fichier du chantier>"…` construit le sujet, commite les seuls fichiers nommés (chemins complets, au dossier du chantier ou à celui des ADR) là où ils vivent (projet ou compagnon) et, en compagnon, les pousse ; rapporte son message s'il sort en erreur.

**Sollicitations** : toute question à l'utilisateur, validation du plan comprise, présente les options, ta recommandation et la conséquence de chacune (celle de ne rien faire comprise) ; aucune n'attend un simple « ok ».

## 1. Préalables

- `atelier status --json` : il faut une spec **signée**. Sinon, arrête-toi et indique `/atelier:sign`.
- **Ne modifie aucun fichier hors du dossier du chantier** pendant la conception.

## 2. Modèle et effort du sous-agent

Une seule fois pour toute la commande, relances comprises, lance

```
atelier agent-settings planner --user-model '${user_config.planner_model}' --user-effort '${user_config.planner_effort}' --args '$ARGUMENTS'
```

Si l'argument de la commande ou une valeur d'option substituée dans la ligne contient une apostrophe, arrête-toi sans lancer la commande et demande de la retirer : ces valeurs sont placées entre guillemets simples. Si la commande échoue, affiche son message et arrête-toi. Sinon, elle rend en JSON `model`, `effort`, leurs sources (`argument`, `utilisateur`, `recommandé`) et des avertissements. Annonce le modèle, l’effort, leur source et les avertissements, par exemple « planner : opus / high (recommandé) ». Passe `model` et `effort` à l’appel du sous-agent, à chaque lancement. Si cet appel est refusé parce que le modèle n'est pas disponible pour l'organisation, arrête-toi et indique l'argument de la commande ou l'option (`/plugin configure atelier`) à changer.

## 3. Concevoir

Lance `atelier adr list` (les ADR en vigueur) ; si la commande échoue, poursuis sans la liste et signale-le. Lance le sous-agent `atelier:planner` en lui passant la sortie d'`atelier adr list`, le chemin de la spec, celui de `decisions.md` s'il existe, celui du `plan.md` existant et la tranche en cours s'il y en a (reconception : `workItem.slice` de `atelier status --json`, à lire seulement si `plan.md` existe), et le type du chantier. Il lit la spec, le journal et le code, ne modifie rien et ne décide rien.

**Relance** : quand une remarque de l'utilisateur remet en cause l'approche ou le découpage, relance le planner avec les mêmes entrées (chemins, tranche en cours, type, sortie d'`atelier adr list`) et les mêmes `model` / `effort` qu'au premier lancement, plus la remarque, sa proposition précédente et les choix déjà tranchés avec l'utilisateur. Une retouche de forme se fait sans relance ; en cas de doute, demande à l'utilisateur, avec ta recommandation et la conséquence de chaque option, s'il veut une relance (nouvelle proposition, plus coûteuse) ou une retouche de la proposition actuelle (rapide, sans nouvelle analyse du code).

## 4. Proposer

Présente la proposition du planner telle quelle, sans la réécrire ni y mêler ta propre analyse, sous ses rubriques : approche, fichiers et couches, tranches avec AC et TDD, risques, manques de la spec, décisions candidates à un ADR, et pour un EPIC les lots. Si tu n'es pas d'accord sur un point, dis-le à part, en le signalant comme ton avis. Rappelle que les décisions (approche, TDD par tranche, découpage) appartiennent à l'utilisateur. Demande-lui ensuite, avec ta recommandation et la conséquence de chaque option, de choisir : valider la proposition (le plan est écrit puis commité), la challenger ou la corriger sur un point qu'il nomme (retouche, ou relance du planner si l'approche ou le découpage change), ou ne rien écrire pour l'instant (aucun `plan.md`, la tranche 1 ne peut pas commencer). Attends sa réponse.

## Le critère d'un ADR

Un ADR consigne une règle qui s'impose aux chantiers suivants et qu'on serait tenté de défaire sans en connaître le pourquoi. Deux questions, deux oui = ADR : un autre chantier devra-t-il la respecter ? La défaire coûterait-elle plus qu'un chantier, ou rouvrirait-elle un débat tranché ? Signes : un autre chantier la cite, elle remplace une décision antérieure, elle tient sous une condition. Pas un ADR : un choix d'implémentation interne, le traitement d'un point de revue, l'ordonnancement d'un EPIC, une convention mécanique sans alternative débattue (elle va dans `CLAUDE.md`), une règle qu'un test d'architecture garde déjà et dont le pourquoi est évident.

## 5. Écrire

1. `atelier template plan` (pour un EPIC : `atelier template plan-epic`) → `plan.md` dans le dossier du chantier, rempli avec la version validée. Les tranches sont les entrées numérotées de premier niveau de la section `## Tranches` (`1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non`) : atelier y lit leur nombre. Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
2. Hors EPIC, lance `atelier check-plan` avant de commiter le plan. Sortie 2 : des problèmes sont listés, corrige le plan avec l'utilisateur et relance. Quand la commande écrit `slice_tdd` dans la spec (d'après la tranche 1), commite la spec avec le plan, dans le commit du plan (4.).
3. Pour chaque choix tranché pendant la discussion : une entrée datée dans `decisions.md` (créé depuis `atelier template decisions` s'il n'existe pas), avec l'option écartée et la raison. Pour chaque décision candidate à un ADR retenue par l'utilisateur : `atelier adr new <slug> '<titre>'`, puis remplis l'ADR créé (Contexte, Décision, Alternatives rejetées, Conséquences, selon les commentaires du template ; `Remplace : NNNN` s'il remplace un ADR en vigueur) ; l'entrée de `decisions.md` qui prend la décision porte la ligne `- Portée : projet, ADR NNNN`. Les ADR proposés du dossier du chantier sont commités avec le plan, dans le même commit. Un ADR reste proposé jusqu'à `/atelier:adr NNNN`, réservé à l'utilisateur, à faire avant la clôture (elle refuse un ADR encore proposé). Créer un ADR n'est pas réservé au plan : à tout moment du chantier, dès qu'un choix passe le critère, crée-le de la même façon et signale-le à l'utilisateur.
4. Commite, description `plan` : `atelier commit-docs <ID> 'plan' "<dossier du chantier>/plan.md" "<dossier du chantier>/spec.md"`, et `"<dossier du chantier>/decisions.md"` s'il existe ou a changé, et `"<dossier du chantier>/adr"` si le plan a créé un ADR.
5. Le plan d'un EPIC s'écrit une fois puis reste tel quel : les écarts vont dans `decisions.md`, la confrontation prévu / réalisé dans le bilan de clôture.
6. Suite, sans la lancer (voir « Fin d'étape ») : pour un EPIC, fusionner sa branche dans sa `baseBranch` (`atelier status --json` : en général la branche par défaut, la branche d'intégration du parent pour un sous-EPIC d'un EPIC à branche d'intégration), puis ouvrir les lots avec `/atelier:new` (`rel_parent: <ID>`). Pour un EPIC à branche d'intégration (`integration_branch: yes`), ne la fusionne pas : passe sur `epic/<nom du dossier du chantier>` (soit `epic/<ID>-<slug>`, le nom que calcule atelier ; crée-la depuis `HEAD` si elle n'existe pas), puis lance `atelier use <ID>` si `branch:` ne la porte pas déjà (la branche d'intégration n'est pas forcément celle où la spec a été écrite), puis commite et pousse la spec si `branch:` a changé, selon les règles de `/atelier:use`, et pousse la branche (`git push -u <remote> <branche>`) ; elle est la branche d'intégration dont partent les lots, et ne rejoindra sa `baseBranch` qu'à la clôture de l'EPIC, par une seule PR. Sinon, pour la tranche 1 : `/atelier:write-tests` si `testDrivenPhase` (`atelier status --json`) vaut `writing-tests` (TDD de la tranche 1), sinon `/atelier:build`. Conseille de repartir d'un contexte propre : le plan porte la mémoire, pas la conversation.

## Fin d'étape

- Cette commande ne lance jamais l'étape suivante : elle indique la commande (la « Suite » ci-dessus) et s'arrête. Traiter un point de sa propre étape par une autre commande d'étape (rouvrir les tests depuis `build`, faire corriger un point de revue par `build` ou `write-tests` depuis `review`) n'est pas enchaîner. Lancée par une autre commande d'étape pour traiter un point de celle-ci, elle lui rend la main au lieu de s'arrêter.
- Si l'utilisateur demande d'enchaîner plusieurs étapes (« continue », « fais tout »), propose `/atelier:autopilot` : n'enchaîne jamais toi-même. S'il demande explicitement l'étape suivante, lance-la comme une commande tapée à la main (à la main seulement ; menée par `step-runner`, jamais : l'autopilot enchaîne).
- Menée par un sous-agent d'étape (`step-runner`), cette commande n'interroge pas l'utilisateur : une question qui irait à lui au niveau de supervision effectif (ce qui attend sa réponse) est rendue telle quelle (options, recommandation, conséquence de chacune), sans rien trancher, et l'étape s'arrête en l'attendant ; une annonce ou une information (tableau présenté, commit annoncé) va dans le compte rendu final, sans arrêt ; le reste suit la commande et la supervision. Elle ne lance jamais une commande qui exige l'accord direct de l'utilisateur (`/atelier:amend`, `/atelier:sign`, `/atelier:close`, `/atelier:adr`) : elle rend la sollicitation qui y mène, avec la commande à taper.
- Lancée par `/atelier:autopilot` dans sa session (mode `direct`, sans `step-runner`), cette commande pose ses sollicitations directement à l'utilisateur, ne lance ni l'étape suivante ni une commande qui exige l'accord direct de l'utilisateur (`/atelier:amend`, `/atelier:sign`, `/atelier:close`, `/atelier:adr`), et rend la main à l'autopilot une fois son étape terminée.
