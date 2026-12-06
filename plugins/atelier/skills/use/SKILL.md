---
description: Rattache un chantier de l'arbre courant à la branche courante (pointeur local et champ branch: de la spec), puis commite et pousse la spec si branch: a changé.
argument-hint: "<ID>"
---

# Rattacher un chantier à la branche

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> `<dossier du chantier>` : le `workItem.directory` (chemin absolu) de `atelier status --json`, jamais un chemin relatif au dossier courant ; `<atelierRoot>` : son `atelierRoot`. Pour un chantier neuf (`/atelier:new`) : `<workItemsDirectory>/<ID>-<slug>`, `workItemsDirectory` étant lu dans `atelier status --json`. Cite toujours ces chemins entre guillemets doubles dans les commandes.
>
> Sujets de commit de code : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les documents d'un chantier ne se commitent jamais ainsi : `atelier commit-docs <ID> '<description>' "<fichier du chantier>"…` construit le sujet, commite les seuls fichiers nommés (chemins complets, au dossier du chantier ou à celui des ADR) là où ils vivent (projet ou compagnon) et, en compagnon, les pousse ; rapporte son message s'il sort en erreur.

Arguments reçus : `$ARGUMENTS`

Le chantier actif d'une branche est celui que `atelier use` y a rattaché : le pointeur `.atelier/pointer.json` (propre à la copie de travail, jamais versionné) et le champ `branch:` de la spec (versionné, utilisé en repli quand le pointeur n'a pas d'entrée). Le nom de la branche n'est pas lu.

## 1. Rattacher

- Sans identifiant dans les arguments, demande lequel (`atelier list` aide à le retrouver).
- Lance `atelier use <ID>`.
- **Refus** (code de sortie non nul : chantier absent de l'arbre courant, clos, HEAD détachée, modifications de code non commitées en quittant un autre chantier, nom de branche inutilisable…) : rapporte le message tel quel, ne contourne rien et arrête-toi.
- **Avertissements** (lignes `atelier : …` sur la sortie d'erreur, par exemple un chantier quitté qui a des tests figés sans revue, ou une ancienne branche de ce chantier qui existe encore) : rapporte-les à l'utilisateur.

## 2. Commiter la spec

La commande dit « branch: … : commite la spec » quand la valeur change, mais ne te fie pas à cette seule ligne : elle compare au disque, pas à la version commitée, et une reprise après une interruption (spec déjà modifiée, pas commitée) ne l'affiche plus. Regarde donc `git -C "<atelierRoot>" status --porcelain -- "<dossier du chantier>/spec.md"` : si la spec diffère de `HEAD`, commite-la seule ; sinon, il n'y a rien à faire.

Avant de commiter, regarde `git -C "<atelierRoot>" diff HEAD -- "<dossier du chantier>/spec.md"` : si le diff touche d'autres lignes que `branch:`, ou si la spec n'est pas suivie par git, dis-le à l'utilisateur et demande-lui avant de commiter.

`<ID>` est l'identifiant tel que l'affiche `atelier use` (en majuscules), pas forcément tel qu'il a été tapé.

```
atelier commit-docs <ID> 'use branch' "<dossier du chantier>/spec.md"
```

## 3. Pousser

**En compagnon** (`mode` vaut `companion` dans `atelier status --json`) : aucun push du projet ; `atelier commit-docs` a déjà poussé le compagnon. Fin.

Sinon, pousse selon les règles de `/atelier:new` §7 (remote : celui de la branche de suivi, sinon `origin`, sinon le seul remote ; sans remote, rien à pousser), sauf si l'utilisateur refuse. Teste les cas dans cet ordre :
1. **Branche courante = branche par défaut** (sortie de `git symbolic-ref --short refs/remotes/<remote>/HEAD` sans le préfixe `<remote>/` : `origin/main` donne `main` ; cette référence manque souvent dans les clones des sessions cloud : à défaut, `main`, puis `master`, si elle existe sur le remote) : ne pousse jamais, le commit reste local. Dis-le à l'utilisateur : `branch:` y porte le nom de la branche par défaut, et ce commit n'est partagé que si la branche par défaut est poussée hors d'atelier ; d'ici là, les autres postes et les sessions cloud ne retrouvent pas le chantier par `branch:`. Rattacher un chantier à la branche par défaut est rarement voulu : propose plutôt une branche dédiée.
2. La branche courante suit une branche distante autre que la branche par défaut : `git push <remote> HEAD:<nom distant>`, où `<nom distant>` est `git config branch.<branche>.merge` sans `refs/heads/`.
3. Sinon : `git push -u <remote> <branche>`.

Si le push échoue, dis-le : le `branch:` commité n'est pas partagé tant qu'il n'est pas poussé.
