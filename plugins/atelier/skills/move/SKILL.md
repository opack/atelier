---
description: Change la branche officielle d'un chantier (décision d'équipe) : bascule ou crée la branche cible, écrit branch: et une entrée de decisions.md avec la raison, puis commite et pousse.
argument-hint: "<ID> [branche]"
disable-model-invocation: true
---

# Changer la branche officielle d'un chantier

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> `<dossier du chantier>` : le `workItem.directory` (chemin absolu) de `atelier status --json`, jamais un chemin relatif au dossier courant ; `<atelierRoot>` : son `atelierRoot`. Pour un chantier neuf (`/atelier:new`) : `<workItemsDirectory>/<ID>-<slug>`, `workItemsDirectory` étant lu dans `atelier status --json`. Cite toujours ces chemins entre guillemets doubles dans les commandes.
>
> Sujets de commit de code : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les documents d'un chantier ne se commitent jamais ainsi : `atelier commit-docs <ID> '<description>' "<fichier du chantier>"…` construit le sujet, commite les seuls fichiers nommés (chemins complets, au dossier du chantier ou à celui des ADR) là où ils vivent (projet ou compagnon) et, en compagnon, les pousse ; rapporte son message s'il sort en erreur.

Arguments reçus : `$ARGUMENTS`

`atelier move <ID> [branche]` agit toujours depuis la branche courante : la branche officielle du chantier devient la branche courante, après être allé sur `branche` si elle est donnée (une branche absente est créée depuis la branche officielle actuelle ; c'est aussi le renommage de la branche d'un chantier). C'est une décision d'équipe, à la différence de `/atelier:use --here` qui ne change rien pour les autres. La CLI calcule toutes les actions git et refuse ce qui est impossible ; tu ne déduis jamais une branche ou une ref de git. Quand la branche officielle du chantier, ou la branche cible, est introuvable, la CLI récupère elle-même le remote (une seule fois) avant de refuser ou de créer la branche, et se conduit comme si ses refs avaient été connues : ne lance jamais `git fetch` avant `atelier move`. Si la récupération n'aboutit pas, le déplacement « remède » (branche officielle introuvable) a lieu comme avant, la cause en avertissement `atelier : …`, qu'il faut rapporter ; une cible absente est refusée avec la cause ; jamais de récupération du compagnon.

## 1. Préparer

- Sans identifiant dans les arguments, demande lequel (`atelier list` aide à le retrouver). La branche cible est facultative.
- **Raison** : demande pourquoi la branche change (une ligne), seulement si l'utilisateur ne l'a pas déjà donnée dans la conversation ou les arguments. Elle est consignée dans `decisions.md`. S'il n'en donne pas, n'en invente pas : lance la commande sans `--reason`.

## 2. Lancer

- Lance `atelier move <ID> [branche] --reason '<raison>' --json` (raison entre apostrophes, une apostrophe s'y écrit `'\''` ; une seule ligne, ne commençant pas par `--`).
- Deux sorties possibles sur la sortie standard, code 0 :
  - `{ id, actions }` : une action git est nécessaire (bascule sur la branche cible, création, fast-forward) et rien n'a été écrit. Lance chaque action dans l'ordre, telle quelle (`git <arguments>`, en citant chaque argument entre apostrophes (une apostrophe s'y écrit `'\''`), sans interprétation par le shell), sans rien modifier ni calculer toi-même. Si une action échoue, rapporte l'erreur et arrête-toi. Puis **relance la même commande, une seule fois**. Si la relance rend encore `actions`, rapporte-le comme une erreur et arrête-toi, sans boucler.
  - `{ id, branch, spec: { path, commit, reason }, decisions: { path } }` : la branche officielle a changé ; `branch:` est écrit dans la spec et l'entrée ajoutée à `decisions.md`.
- **Refus** (code non nul : chantier absent, HEAD ne contenant pas la version officielle, branche divergée de son remote, branche officielle ambiguë, arbre non propre, déjà la branche officielle, branche cible dont le remote n'a pas pu être récupéré…) : rapporte le message tel quel (dans un clone superficiel, il peut conseiller `git fetch --unshallow` : c'est à l'utilisateur de le lancer), ne contourne rien et arrête-toi. Un refus « déjà la branche officielle » après une interruption invite à commiter la spec et `decisions.md` : au §3, sans sortie `--json`, prends `<dossier du chantier>` dans `atelier status --json` (`workItem.directory`), commite `"<dossier du chantier>/spec.md"` et `"<dossier du chantier>/decisions.md"`, puis fais le §4.
- **Avertissements** (lignes `atelier : …` sur la sortie d'erreur : l'ancienne branche existe encore, autres branches qui portent le chantier…) : rapporte-les à l'utilisateur ; pour l'ancienne branche, oriente vers `/atelier:branches` quand l'avertissement le dit.

## 3. Commiter la spec et decisions.md

**En compagnon** (`mode` vaut `companion` dans `atelier status --json`) : fais d'abord le §4 (push de la branche du projet), puis reviens ici, pour que le compagnon ne nomme pas une branche non publiée ; si le push du projet a échoué ou n'a pas eu lieu, dis-le avant de commiter le compagnon.

Commite ensemble la spec et `decisions.md`, avec les chemins rendus par `--json` (`spec.path`, `decisions.path`). Lis `spec.commit` (et `spec.reason`) : `yes` ou `ask` selon la règle du §2 de `/atelier:use` (`ask` : dis-le à l'utilisateur et demande-lui avant de commiter ; `no` : rien à commiter, passe au §4). `decisions.md` accompagne la spec dans le même commit :

```
atelier commit-docs <ID> 'move branch' "<spec.path>" "<decisions.path>"
```

`<ID>` est l'`id` rendu par `atelier move`.

## 4. Pousser

**En compagnon** : c'est la première étape après le §2, avant le §3 ; `atelier commit-docs` (§3) commite et pousse ensuite le compagnon. Hors compagnon, l'ordre est celui des §3 puis §4. La branche du projet se pousse toujours selon ce qui suit.

Lance `atelier remote --json` (sans `2>&1`) et lis `project.push`, sauf si l'utilisateur refuse de pousser. Avant de pousser, suis la règle « Push restreint » de `/atelier:new` (§7) ; en cas de refus, ne pousse pas et, hors compagnon, préviens que le commit, local seulement, disparaît avec le conteneur. En compagnon, l'autorisation de la section Process ne vaut pas, et l'avertissement d'un refus est celui du §3 (la branche du projet n'est pas publiée, dit avant le commit du compagnon). Cas :
1. `reason` vaut `protected-branch` : ne devrait pas arriver (`move` refuse une branche protégée) ; ne pousse pas et dis-le.
2. `args` est une liste : lance `git` avec ces arguments, tels quels (la CLI a choisi le remote et la forme du push).
3. `args` est `null` : ne pousse pas ; selon `reason` : `no-remote` (rien à pousser, ne dis rien), `detached` (dis-le), `remote-unchosen` ou `default-branch-unknown` (relaie `message`).

Si le push échoue, dis-le : la nouvelle branche officielle n'est pas partagée tant qu'elle n'est pas poussée.

En compagnon, reviens ensuite au §3.
