---
description: Liste les branches locales avec un verdict (supprimables, supprimables à la main, gardées), propose de récupérer le remote et d'élaguer les worktrees disparus, puis supprime sur confirmation explicite les branches des chantiers terminés.
argument-hint: "[branche supprimable à la main à supprimer : « supprime aussi feat/FEAT-12-x »…]"
---

# Nettoyer les branches locales

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`. Elle est de la plomberie lancée par toi : l'utilisateur ne tape pas la CLI.

Demande reçue : `$ARGUMENTS`

La commande juge chaque branche locale : le verdict et la raison viennent d'elle, jamais d'une déduction de git faite ici. Trois verdicts : `deletable` (supprimable), `manual` (supprimable à la main : jamais nettoyée en masse, supprimée seulement si l'utilisateur la nomme) et `kept` (gardée).

## 1. Lire l'état

Lance `atelier branches --json` **sans `2>&1`** : sortie d'erreur et sortie standard ne se mélangent pas. Tu obtiens un objet `schemaVersion: 1` : `referenceBranch`, `remote` (`null` si la branche de référence est locale), `prunableWorktrees` (chemins des worktrees dont le dossier a disparu), `branches` (`name`, `workItem`, `verdict`, `reason`, `text`, `upstream`) et `unavailable`.

Si `unavailable` n'est pas `null` (la commande sort alors en code 1), relaie son `text` tel quel et arrête-toi : rien n'est supprimé. Toute autre erreur (code 1, message sur la sortie d'erreur) : relaie le message et arrête-toi.

## 2. Mettre à jour avant de juger

Ces commandes ne se déduisent pas : tu n'utilises que les valeurs rendues au §1.

- `remote` non `null` : propose `git fetch --no-prune '<remote>'` avec cette valeur (entre apostrophes simples ; si elle contient une apostrophe, ne lance rien et dis-le) (la branche de référence et les distantes sont mises à jour ; `--no-prune` est nécessaire : sans lui, un réglage `fetch.prune` ou `remote.<nom>.prune` élaguerait quand même la distante dont dépend la preuve « livrée par sa distante »). `remote` vaut `null` : aucun fetch, ne dis rien.
- `prunableWorktrees` non vide : propose `git worktree prune` et nomme les chemins concernés. Liste vide : rien à proposer.

Ne lance que ce que l'utilisateur accepte. Un échec (réseau, droits) se signale en une ligne et ne bloque pas. Si tu as lancé au moins une de ces commandes, relance `atelier branches --json` et travaille sur ce nouveau résultat ; sinon garde le premier.

## 3. Présenter

Montre les branches par verdict, dans l'ordre rendu (supprimables, supprimables à la main, gardées), chacune avec son nom et la raison (le `text`). Une catégorie vide ne se montre pas.

- **Supprimables** : la liste, qu'une confirmation unique couvrira.
- **Supprimables à la main** : pour chacune, la commande qui la supprime, `atelier branches --delete <branche>` (c'est toi qui la lances : l'utilisateur ne tape pas la CLI). Dis qu'elle ne se supprime que si l'utilisateur la nomme lui-même, et demande-lui de nommer la branche dans sa réponse pour que tu la lances.
- **Gardées** : à titre d'information, sans commande.

Si la demande nomme une branche (`$ARGUMENTS`), retrouve-la dans la liste : gardée ou inconnue, dis-le et ne la supprime pas. Sans branche supprimable ni supprimable à la main, dis-le (après, s'il y a lieu, la raison pour laquelle la branche nommée est gardée ou inconnue) et arrête-toi.

## 4. Supprimer

Ne supprime rien sans confirmation explicite.

- Propose de supprimer les branches supprimables (verdict `deletable`) et attends un « oui ». Cette confirmation ne couvre jamais une branche supprimable à la main.
- Une branche supprimable à la main n'est supprimée que si l'utilisateur la nomme (dans sa demande ou dans sa réponse), une à une : demande-lui laquelle, ne les ajoute jamais d'office.
- Lance ensuite `atelier branches --json --delete '<nom>'…` avec exactement les noms confirmés, séparés par des espaces, jamais `--delete` seul : une branche apparue depuis la liste ne serait pas montrée avant d'être supprimée. Sans `2>&1`. Chaque nom de branche est passé au shell entre apostrophes simples ; si un nom contient une apostrophe, ne lance rien et dis-le.

La commande rejuge chaque branche au moment de la suppression. Ne regarde que les branches nommées dans la commande : les autres ont `deleted: false`, `error: null` et `commit: null`. Si `unavailable` n'est pas `null`, ou si la commande écrit une erreur sur la sortie d'erreur, traite-le comme au §1 : relaie le message et arrête-toi. Rapporte le résultat :

- `refused` non vide (code 1) : rien n'a été supprimé ; donne pour chaque branche refusée son `text`. Les noms refusés sont gardés ou inconnus : ne les force pas.
- Sinon, par branche de `branches` : `deleted: true` (supprimée : donne son `commit`, son hash, et la commande qui la restaure, `git branch '<nom>' <commit>`), ou `error` (git a refusé, avec son message ; les autres branches ont été traitées, code 1). Dis combien ont été supprimées et combien ont échoué.

Une suppression se refait à la main avec `git branch -D <branche>` seulement si l'utilisateur le demande : ne le propose pas pour contourner un refus de git.
