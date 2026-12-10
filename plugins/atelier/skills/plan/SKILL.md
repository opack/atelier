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

Lance `atelier adr list` (les ADR en vigueur) ; si la commande échoue, poursuis sans la liste et signale-le. Pour un EPIC, repère les chantiers qui le déclarent déjà pour parent : `workItem.relations.children` de `atelier status --json` (`id`, `status` dans l'arbre courant, `branches`), que la CLI calcule sur toutes les versions de chaque chantier (ADR 0025), abandonnés compris : tout enfant figure au plan (ADR 0030). Complète chacun par son titre et son `path`, lus dans `atelier list --all --json`. Lance le sous-agent `atelier:planner` en lui passant la sortie d'`atelier adr list`, le chemin de la spec, celui de `decisions.md` s'il existe, celui du `plan.md` existant et la tranche en cours s'il y en a (reconception : `workItem.slice` de `atelier status --json`, à lire seulement si `plan.md` existe), le type du chantier et, pour un EPIC, ces chantiers. Il lit la spec, le journal et le code, ne modifie rien et ne décide rien.

**Relance** : quand une remarque de l'utilisateur remet en cause l'approche ou le découpage, relance le planner avec les mêmes entrées (chemins, tranche en cours, type, sortie d'`atelier adr list` et, pour un EPIC, ses enfants) et les mêmes `model` / `effort` qu'au premier lancement, plus la remarque, sa proposition précédente et les choix déjà tranchés avec l'utilisateur. Une retouche de forme se fait sans relance ; en cas de doute, demande à l'utilisateur s'il veut une relance.

## 4. Proposer

Présente la proposition du planner telle quelle, sans la réécrire ni y mêler ta propre analyse, sous ses rubriques : approche, fichiers et couches, tranches avec AC et TDD, risques, manques de la spec, décisions candidates à un ADR, et pour un EPIC les lots. Si tu n'es pas d'accord sur un point, dis-le à part, en le signalant comme ton avis. Rappelle que les décisions (approche, TDD par tranche, découpage) appartiennent à l'utilisateur. Attends que l'utilisateur challenge et valide.

## Le critère d'un ADR

Un ADR consigne une règle qui s'impose aux chantiers suivants et qu'on serait tenté de défaire sans en connaître le pourquoi. Deux questions, deux oui = ADR : un autre chantier devra-t-il la respecter ? La défaire coûterait-elle plus qu'un chantier, ou rouvrirait-elle un débat tranché ? Signes : un autre chantier la cite, elle remplace une décision antérieure, elle tient sous une condition. Pas un ADR : un choix d'implémentation interne, le traitement d'un point de revue, l'ordonnancement d'un EPIC, une convention mécanique sans alternative débattue (elle va dans `CLAUDE.md`), une règle qu'un test d'architecture garde déjà et dont le pourquoi est évident.

## 5. Écrire

1. `atelier template plan` (pour un EPIC : `atelier template plan-epic`) → `plan.md` dans le dossier du chantier, rempli avec la version validée. Les tranches sont les entrées numérotées de premier niveau de la section `## Tranches` (`1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non`) : atelier y lit leur nombre. Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
2. **Chantiers déjà rattachés (EPIC)** : le planner a proposé un lot pour chaque chantier transmis (§3), lot dont l'objectif concorde ou lot à ajouter, jamais « le moins mauvais » (ADR 0030), et l'utilisateur a validé ces choix au §4 avec le découpage : ne repose pas la question ; propose seulement, avec la raison en une phrase, pour un chantier resté sans choix. Un lot que l'utilisateur veut dans le découpage se met dans le plan à la rédaction, comme les autres lots proposés par le planner. Une fois le plan écrit avec la colonne « Chantier » vide et `atelier check-plan` sans problème (3.), inscris chaque chantier par `atelier epic-lot <ordre> <ID>`, toujours par la CLI (elle lit le `plan.md` de l'arbre courant, commité ou non, et refuse un plan à problèmes), comme `/atelier:new` §6 ; `--add` ne sert que pour un lot ajouté hors de la rédaction. Pas de commit à part : le plan est commité en 5.
3. Lance `atelier check-plan` avant les inscriptions du 2. et avant de commiter le plan (EPIC compris, colonne « Chantier » incluse). Sortie 2 : des problèmes sont listés, corrige le plan avec l'utilisateur et relance. Quand la commande écrit `slice_tdd` dans la spec (d'après la tranche 1), commite la spec avec le plan, dans le commit du plan (5.).
4. Pour chaque choix tranché pendant la discussion : une entrée datée dans `decisions.md` (créé depuis `atelier template decisions` s'il n'existe pas), avec l'option écartée et la raison. Pour chaque décision candidate à un ADR retenue par l'utilisateur : `atelier adr new <slug> '<titre>'`, puis remplis l'ADR créé (Contexte, Décision, Alternatives rejetées, Conséquences, selon les commentaires du template ; `Remplace : NNNN` s'il remplace un ADR en vigueur) ; l'entrée de `decisions.md` qui prend la décision porte la ligne `- Portée : projet, ADR NNNN`. Les ADR proposés du dossier du chantier sont commités avec le plan, dans le même commit. Un ADR reste proposé jusqu'à `/atelier:adr NNNN`, réservé à l'utilisateur, à faire avant la clôture (elle refuse un ADR encore proposé). Créer un ADR n'est pas réservé au plan : à tout moment du chantier, dès qu'un choix passe le critère, crée-le de la même façon et signale-le à l'utilisateur.
5. Commite, description `plan` : `atelier commit-docs <ID> 'plan' "<dossier du chantier>/plan.md" "<dossier du chantier>/spec.md"`, et `"<dossier du chantier>/decisions.md"` s'il existe ou a changé, et `"<dossier du chantier>/adr"` si le plan a créé un ADR.
6. Le plan d'un EPIC s'écrit une fois puis reste tel quel, **sauf sa colonne « Chantier » et les lots ajoutés en fin de tableau, que seule la CLI écrit** (`atelier epic-lot`, ADR 0030) : les écarts vont dans `decisions.md`, la confrontation prévu / réalisé dans le bilan de clôture.
7. Suite : pour un EPIC, fusionner sa branche dans sa `baseBranch` (`atelier status --json` : en général la branche par défaut, la branche d'intégration du parent pour un sous-EPIC d'un EPIC à branche d'intégration), puis ouvrir les lots avec `/atelier:new` (`rel_parent: <ID>`). Pour un EPIC à branche d'intégration (`integration_branch: yes`), ne la fusionne pas : passe sur `epic/<nom du dossier du chantier>` (soit `epic/<ID>-<slug>`, le nom que calcule atelier ; crée-la depuis `HEAD` si elle n'existe pas), puis lance `atelier use <ID> --json` si `branch:` ne la porte pas déjà (la branche d'intégration n'est pas forcément celle où la spec a été écrite), applique le §2 de `/atelier:use` à `spec.commit` (`yes` : commite la spec sans demander ; `ask` : demande d'abord ; `no` : rien), puis pousse la branche avec `project.push.args` d'`atelier remote --json`, selon les cas 1 à 3 du §3 de `/atelier:use`, **y compris en compagnon** (la branche d'intégration vit dans le projet) et même si la spec n'avait rien à commiter ; si le push échoue, dis-le : les lots ne partiront de cette branche que sur ce poste. Elle est la branche d'intégration dont partent les lots, et ne rejoindra sa `baseBranch` qu'à la clôture de l'EPIC, par une seule PR. Sinon, pour la tranche 1 : `/atelier:write-tests` si `testDrivenPhase` (`atelier status --json`) vaut `writing-tests` (TDD de la tranche 1), sinon `/atelier:build`. Conseille de repartir d'un contexte propre : le plan porte la mémoire, pas la conversation.
