---
description: Amène sur la branche officielle d'un chantier et le rend actif (pointeur local), ou, avec --here, le mène sur la branche courante sans changer sa branche officielle ; commite et pousse la spec si branch: a changé.
argument-hint: "<ID> [--here]"
---

# Rendre un chantier actif

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> `<dossier du chantier>` : le `workItem.directory` (chemin absolu) de `atelier status --json`, jamais un chemin relatif au dossier courant ; `<atelierRoot>` : son `atelierRoot`. Pour un chantier neuf (`/atelier:new`) : `<workItemsDirectory>/<ID>-<slug>`, `workItemsDirectory` étant lu dans `atelier status --json`. Cite toujours ces chemins entre guillemets doubles dans les commandes.
>
> Sujets de commit de code : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les documents d'un chantier ne se commitent jamais ainsi : `atelier commit-docs <ID> '<description>' "<fichier du chantier>"…` construit le sujet, commite les seuls fichiers nommés (chemins complets, au dossier du chantier ou à celui des ADR) là où ils vivent (projet ou compagnon) et, en compagnon, les pousse ; rapporte son message s'il sort en erreur.

Arguments reçus : `$ARGUMENTS`

Le chantier actif d'une branche est celui que `atelier use` y a rattaché : le pointeur `.atelier/pointer.json` (propre à la copie de travail, jamais versionné) et le champ `branch:` de la spec (versionné, utilisé en repli quand le pointeur n'a pas d'entrée). Le nom de la branche n'est pas lu.

- `atelier use <ID>` amène sur la **branche officielle** du chantier (la CLI la calcule) puis le rend actif.
- Quand le chantier ou sa branche officielle est introuvable, la CLI récupère elle-même le remote (une seule fois, sans rien écrire sur la sortie standard), relit les refs et se conduit comme si elles avaient été connues : ne lance jamais `git fetch` avant `atelier use`, ni après un refus. Jamais de récupération du compagnon.
- `atelier use <ID> --here` est un **fork** : le chantier devient actif sur la branche courante, pour cette copie de travail seulement ; `branch:` ne change pas. Utilise-le quand l'utilisateur veut mener le chantier ici sans en changer la branche officielle. Pour changer la branche officielle, c'est `/atelier:move`.

## 1. Rattacher

- Sans identifiant dans les arguments, demande lequel (`atelier list` aide à le retrouver). Transmets `--here` si l'utilisateur l'a donné.
- Lance `atelier use <ID> [--here] --json`. Deux sorties possibles sur la sortie standard, code 0 :
  - `{ id, actions }` : une bascule git est nécessaire et rien n'a été écrit. `actions` est la liste ordonnée des arguments de `git`. Lance chaque action dans l'ordre, telle quelle (`git <arguments>`, en citant chaque argument entre apostrophes (une apostrophe s'y écrit `'\''`), sans interprétation par le shell), sans rien modifier ni calculer toi-même : ne déduis jamais de branche, de ref ou de commande de git. Si une action échoue, rapporte l'erreur et arrête-toi. Puis **relance la même commande, une seule fois**. Si la relance rend encore `actions`, rapporte-le comme une erreur (la bascule n'a pas produit l'état attendu) et arrête-toi, sans boucler.
  - `{ id, branch, spec: { path, commit, reason }, languageInstruction }` : le chantier est rattaché. `languageInstruction` est la consigne de langue à suivre désormais pour ce chantier (`null` : langue inconnue).
- Avant de lancer des actions de bascule, si la session est une session cloud (branche imposée par l'environnement, par exemple `claude/...`), dis à l'utilisateur que `use` quitte cette branche imposée pour la branche officielle du chantier ; `use --here` reste sur la branche courante.
- **Refus** (code de sortie non nul : chantier absent, clos, branche officielle introuvable ou ambiguë, branche divergée de son remote, remote qui n'a pas pu être récupéré (le message cite la cause), HEAD détachée, arbre non propre pour une bascule, modifications de code non commitées en quittant un autre chantier, nom de branche inutilisable…) : rapporte le message tel quel (dans un clone superficiel, il peut conseiller `git fetch --unshallow` : c'est à l'utilisateur de le lancer), ne contourne rien et arrête-toi.
- **Avertissements** (lignes `atelier : …` sur la sortie d'erreur, par exemple un chantier quitté qui a des tests figés sans revue, un chantier clos dans sa version officielle, ou une branche officielle en retard sur son remote) : rapporte-les à l'utilisateur.

## 2. Commiter la spec

La commande compare elle-même la spec à `HEAD` (celui du compagnon en compagnon), y compris à la reprise après une interruption : ne regarde pas git, lis `spec.commit` (et `spec.reason`) :
- `yes` (`branch-only` : seul `branch:` diffère de `HEAD`) : commite la spec seule, sans demander ;
- `ask` (`other-lines` : d'autres lignes que `branch:` diffèrent de `HEAD` ; `untracked` : la spec n'est pas suivie par git) : dis-le à l'utilisateur et demande-lui avant de commiter ;
- `no` (`unchanged`) : rien à faire.

`<ID>` est l'`id` rendu par `atelier use` (en majuscules), pas forcément tel qu'il a été tapé.

```
atelier commit-docs <ID> 'use branch' "<spec.path>"
```

## 3. Pousser

**En compagnon** (`mode` vaut `companion` dans `atelier status --json`) : aucun push du projet ; `atelier commit-docs` a déjà poussé le compagnon. Fin.

Si le §2 n'a rien commité (`spec.commit` vaut `no`), rien à pousser. Sinon, lance `atelier remote --json` (sans `2>&1`) et lis `project.push`, sauf si l'utilisateur refuse de pousser. Avant de pousser, suis la règle « Push restreint » de `/atelier:new` (§7) ; en cas de refus, ne pousse pas et préviens que le commit, local seulement, disparaît avec le conteneur. Selon le contenu de `project.push` :
1. `reason` vaut `protected-branch` (la branche courante est protégée : branche par défaut ou base déclarée) : ne pousse jamais, le commit reste local. Dis-le à l'utilisateur : `branch:` y porte le nom d'une branche protégée, et ce commit n'est partagé que si cette branche est poussée hors d'atelier ; d'ici là, les autres postes et les sessions cloud ne retrouvent pas le chantier par `branch:`. Rattacher un chantier à une branche protégée est rarement voulu : propose plutôt une branche dédiée.
2. `args` est une liste : lance `git` avec ces arguments, tels quels (la CLI a choisi le remote et la forme du push).
3. `args` est `null` : ne pousse pas ; selon `reason` : `no-remote` (rien à pousser, ne dis rien), `detached` (dis-le : HEAD détaché, rien n'est poussé), `remote-unchosen` ou `default-branch-unknown` (relaie `message`).

Si le push échoue, dis-le : le `branch:` commité n'est pas partagé tant qu'il n'est pas poussé.
