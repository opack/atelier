<script setup>
import { useData } from 'vitepress'

const { theme } = useData()
</script>

# Installer atelier

## Installation sur la machine

Prérequis : [Node.js](https://nodejs.org) 22 ou plus récent et [git](https://git-scm.com) 2.36 ou plus récent (voir [La version de git](../reference/limites#la-version-de-git)).

```bash
claude plugin marketplace add opack/atelier
```

```bash
claude plugin install atelier@atelier
```

## Prise en charge de Windows

atelier fonctionne dans PowerShell, cmd et Git Bash. Il faut Node.js 22 ou plus récent dans le `PATH` (vérification : `node --version`).

Le plugin fournit deux lanceurs pour sa commande `atelier` : `bin/atelier` (script Node, utilisé par Git Bash, Linux et macOS) et `bin/atelier.cmd` (utilisé par PowerShell et cmd). Avec une version d’atelier qui ne fournit pas encore `atelier.cmd`, PowerShell ouvre la fenêtre « Ouvrir avec… » au lieu d’exécuter la commande : le plugin est alors à mettre à jour (voir [Mettre à jour](#mettre-a-jour)).

Les arguments transmis par `atelier.cmd` passent par cmd, qui interprète certains caractères : voir [Garanties et limites](../reference/limites#les-arguments-sous-powershell-et-cmd).

## Installation dans une session cloud

Les sessions Claude Code cloud n’installent pas les plugins déclarés par le dépôt dans `.claude/settings.json` : cette déclaration passe par la confiance dans le dossier, qu’une session cloud ne demande jamais. Ajouter les deux commandes au script d’installation de l’environnement cloud :

```bash
claude plugin marketplace add opack/atelier
claude plugin install atelier@atelier
```

Chaque session part d’un conteneur neuf et installe ainsi la dernière version de la branche par défaut d’atelier.

En cloud, l’imbrication des sous-agents est souvent coupée : l’autopilot mène alors les étapes en [mode direct](../agent/autopilot#le-mode-direct), et le réglage `env` qui rétablit un contexte neuf par étape est dans [Garanties et limites](../reference/limites#l-autopilot-et-la-version-de-claude-code).

## Régler son nom

atelier inscrit le [nom de la personne qui décide](../reference/configuration#nom-de-la-personne-qui-decide) dans ce qu’elle signe, accepte ou valide, et refuse de le faire sans nom. Sur un poste, le nom se règle une fois, dans une session Claude Code :

```text
/atelier:set-user Prénom Nom
```

En session cloud, un nom réglé par cette commande disparaît avec le conteneur. Le réglage durable est la variable `ATELIER_USER`, à ajouter aux variables de l’environnement cloud :

```text
ATELIER_USER=Prénom Nom
```

Le nom se saisit à l’identique sur chaque poste et dans chaque environnement cloud.

## Initialiser un projet

Dans une session Claude Code ouverte sur le répertoire du projet (les commandes `/atelier:*` ne se lancent pas dans un terminal) :

```text
/atelier:init
```

`init` fait l’état des lieux, puis, après accord de l’utilisateur :

1. **Configure les contrôles** dans `.claude/atelier.json` à partir des scripts du projet (types, lint, tests). Il vérifie que la commande de tests teste vraiment quelque chose. Ensuite, ce fichier appartient à l’utilisateur : l’agent peut le créer, pas le modifier.
2. **Crée** `docs/work-items/` et `docs/adr/`.
3. **Ajoute** `.atelier/` au `.gitignore` (fichier local du débrayage).
4. **Ajoute** une section « Process » au `CLAUDE.md`.
5. **Déclare le plugin** dans `.claude/settings.json` : toute personne qui ouvre le projet se voit proposer atelier (sauf en session cloud, voir plus haut).

Si le projet a déjà des identifiants de chantier dans son historique, le compteur les continue.

La première réservation d’un numéro crée la branche `atelier` sur le remote, et chaque réservation y pousse. La protéger chez l’hébergeur contre le force push et la suppression seulement, sans exiger de PR ni de revue : chaque réservation doit pouvoir y pousser. L’exclure aussi d’une CI déclenchée par tout push (voir [Protéger la branche](../fondations/chantier#proteger-la-branche)).

Sur un dépôt qui n’appartient pas à l’utilisateur et où celui-ci ne peut pas ajouter ces fichiers, `init` propose à la place un **dépôt compagnon** : voir [Le dépôt compagnon](./compagnon).

## Mettre à jour

Version actuelle d’atelier : {{ theme.version }}. La version installée se lit à la ligne `Version:` d’atelier dans la sortie de :

```bash
claude plugin list
```

Si elle est plus ancienne :

```bash
claude plugin marketplace update atelier && claude plugin update atelier@atelier
```

Puis redémarrer Claude Code.

Pour les versions qui demandent une action à la mise à jour, voir [Mises à jour](../reference/mises-a-jour).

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

Pour désactiver atelier dans un projet : supprimer `.claude/atelier.json`. Les hooks ne font alors plus rien.

Pour le retirer complètement :

1. supprimer `.claude/atelier.json` ;
2. retirer les entrées `extraKnownMarketplaces` et `enabledPlugins` d’atelier dans `.claude/settings.json` ;
3. retirer la section « Process (atelier) » du `CLAUDE.md` ;
4. retirer la ligne `.atelier/` du `.gitignore`, et supprimer le dossier `.atelier/` (sauf si un [compagnon](./compagnon) y est rangé, `.atelier/companion/` : il est ignoré par git, et le supprimer perd ses documents s’ils ne sont pas poussés) ;
5. désinstaller le plugin : `claude plugin uninstall atelier@atelier`.

`docs/work-items/` et `docs/adr/` restent : c’est l’historique du projet, de simples fichiers Markdown.
