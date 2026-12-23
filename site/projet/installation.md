<script setup>
import { useData } from 'vitepress'

const { theme } = useData()
</script>

# Installer atelier

## Sur votre machine

Prérequis : [Node.js](https://nodejs.org) 22 ou plus récent et [git](https://git-scm.com) 2.36 ou plus récent (voir [La version de git](../reference/limites#la-version-de-git)).

```bash
claude plugin marketplace add opack/atelier
```

```bash
claude plugin install atelier@atelier
```

## Sous Windows

atelier fonctionne dans PowerShell, cmd et Git Bash. Il faut **Node.js 22 ou plus récent** dans le `PATH` (`node --version` pour vérifier).

Le plugin fournit deux lanceurs pour sa commande `atelier` : `bin/atelier` (script Node, utilisé par Git Bash, Linux et macOS) et `bin/atelier.cmd` (utilisé par PowerShell et cmd). Avec une version d’atelier qui ne fournit pas encore `atelier.cmd`, PowerShell ouvre la fenêtre « Ouvrir avec… » au lieu d’exécuter la commande : mettez à jour le plugin (voir [Mettre à jour](#mettre-a-jour)).

Les arguments transmis par `atelier.cmd` passent par cmd, qui interprète certains caractères : voir [Garanties et limites](../reference/limites#les-arguments-sous-powershell-et-cmd).

## Dans une session cloud

Les sessions Claude Code cloud n’installent pas les plugins déclarés par le dépôt dans `.claude/settings.json` : cette déclaration passe par la confiance dans le dossier, qu’une session cloud ne demande jamais. Ajoutez les deux commandes au script d’installation de l’environnement cloud :

```bash
claude plugin marketplace add opack/atelier
claude plugin install atelier@atelier
```

Chaque session part d’un conteneur neuf et installe ainsi la dernière version de la branche par défaut d’atelier.

En cloud, l’imbrication des sous-agents est souvent coupée : l’autopilot mène alors les étapes en [mode direct](../agent/autopilot#le-mode-direct), et le réglage `env` qui rétablit un contexte neuf par étape est dans [Garanties et limites](../reference/limites#l-autopilot-et-la-version-de-claude-code).

## Dans un projet

Dans une session Claude Code ouverte sur le répertoire du projet (les commandes `/atelier:*` ne se lancent pas dans un terminal) :

```text
/atelier:init
```

`init` fait l’état des lieux, puis, après votre accord :

1. **Configure les contrôles** dans `.claude/atelier.json` à partir de vos scripts (types, lint, tests). Il vérifie que la commande de tests teste vraiment quelque chose. Ensuite, ce fichier est le vôtre : l’agent peut le créer, pas le modifier.
2. **Crée** `docs/work-items/` et `docs/adr/`.
3. **Ajoute** `.atelier/` au `.gitignore` (fichier local du débrayage).
4. **Ajoute** une section « Process » au `CLAUDE.md`.
5. **Déclare le plugin** dans `.claude/settings.json` : toute personne qui ouvre le projet se voit proposer atelier (sauf en session cloud, voir plus haut).

Si le projet a déjà des identifiants de chantier dans son historique, le compteur les continue.

Sur un dépôt qui n’est pas le vôtre et où vous ne pouvez pas ajouter ces fichiers, `init` propose à la place un **dépôt compagnon** : voir [Le dépôt compagnon](./compagnon).

## Mettre à jour

Version actuelle d’atelier : **{{ theme.version }}**. Pour connaître la version installée chez vous, cherchez la ligne `Version:` d’atelier dans la sortie de :

```bash
claude plugin list
```

Si elle est plus ancienne :

```bash
claude plugin marketplace update atelier && claude plugin update atelier@atelier
```

Puis redémarrez Claude Code.

## Mise à jour vers 0.11

Rupture pour tout projet en 0.10 ou avant : les fichiers de chantier changent de nom.

Avant de commencer : migrez quand aucun chantier ouvert n’a de revue enregistrée (sinon, le déplacement de la spec la rend obsolète : refaites-la avec `/atelier:review`). Une branche ouverte avant la migration fusionne d’abord la branche par défaut, puis déplace son propre dossier et ses fichiers par `git mv`, comme à l’étape 1 : la fusion ne les déplace pas, et sans ce déplacement, la fusion de la branche recrée `docs/chantiers/`.

À faire une fois, puis à commiter :

1. renommez le dossier et les fichiers avec `git mv` : `docs/chantiers/` en `docs/work-items/`, puis, dans chaque chantier, `revue.md` en `review.md` et `bilan.md` en `report.md` ;
2. dans `.claude/atelier.json`, renommez la clé `chantiersDir` en `workItemsDir` (une clé `chantiersDir` restante est ignorée sans message) ;
3. dans la section « Process (atelier) » du `CLAUDE.md` du projet, remplacez à la main la ligne qui cite `docs/chantiers/` par celle du template (`atelier template process`) : `/atelier:init` ajoute la nouvelle sans retirer l’ancienne ;
4. les commits de chantier utilisent désormais le scope `docs(work-items)` au lieu de `docs(chantiers)`.

## Mise à jour vers 0.16

Le bilan a deux sections, « Dette assumée » (rien à faire) et « Suites » (travail ou vérification à faire plus tard, une puce `F1`, `F2`… par suite). `atelier close-check` refuse un bilan qui garde l’ancienne section unique, et `atelier follow-ups` ne lit pas les anciens bilans.

Pour suivre les suites d’un bilan déjà clos, répartissez son ancienne section entre les deux nouvelles, avec des identifiants `Fn`. C’est une exception datée au principe du bilan clos : consignez-la dans le journal de décisions du chantier qui fait la migration.

## Mise à jour vers 0.29

La supervision `light` est complète (voir [La supervision](../fondations/supervision)) : les corrections directes des revues et de l’overfit-checker se font sans question, et l’IA valide seule une revue de tranche ou le commit d’une tranche quand aucun point ne vous attend. Un chantier en cours en `light` (ou `minimal`, qui se conduit comme `light`) passe au nouveau comportement dès la mise à jour, sans transition : si vous voulez garder la main sur ses tranches restantes, passez-le en `full` par un [amendement](../cycle/amendement). À tous les niveaux, `full` compris : `/atelier:review` ne lance plus d’elle-même une troisième revue d’une même portée, `plan.md` est mis à jour à chaque écart, une entrée de `decisions.md` écrite sans votre accord porte le marqueur `(Claude)`, et chaque question présente des options, une recommandation et leur conséquence ([Ce qui vaut à tous les niveaux](../fondations/supervision#ce-qui-vaut-a-tous-les-niveaux)).

`review.md` gagne une ligne `- Informations :` sous les tableaux de chaque revue ; les revues déjà consignées restent valides sans elle.

## Mise à jour vers 0.40

Les numéros des chantiers et des ADR se réservent désormais dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs). Rupture :

- la première réservation **crée la branche `atelier`** sur le remote, et chaque réservation la pousse sans demander. Protégez-la contre le force push et la suppression seulement, et excluez-la de la CI ;
- `atelier conventions reserves-id` est retirée ; le push du brouillon ne réserve plus rien ;
- un clone resté sur une version antérieure du plugin numérote d’après l’historique, à côté du registre : mettez à jour tous les clones et environnements cloud en même temps.

## Tester une version en cours

```bash
claude plugin marketplace add "opack/atelier#<branche>"
```

Ou, depuis une copie locale du dépôt atelier, pour une seule session :

```bash
claude --plugin-dir <chemin>/atelier/plugins/atelier
```

Cette version remplace, pour la session, le plugin installé du même nom.

## Retour arrière

**Pour désactiver atelier** dans un projet : supprimez `.claude/atelier.json`. Les hooks ne font alors plus rien.

**Pour le retirer complètement** :

1. supprimez `.claude/atelier.json` ;
2. retirez les entrées `extraKnownMarketplaces` et `enabledPlugins` d’atelier dans `.claude/settings.json` ;
3. retirez la section « Process (atelier) » du `CLAUDE.md` ;
4. retirez la ligne `.atelier/` du `.gitignore`, et supprimez le dossier `.atelier/` (sauf si un [compagnon](./compagnon) y est rangé, `.atelier/companion/` : il est ignoré par git, et le supprimer perd ses documents s’ils ne sont pas poussés) ;
5. désinstallez le plugin : `claude plugin uninstall atelier@atelier`.

`docs/work-items/` et `docs/adr/` restent : c’est l’historique du projet, de simples fichiers Markdown.
