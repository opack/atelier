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

atelier inscrit le [nom de l’utilisateur](../reference/configuration#nom-de-l-utilisateur) dans ce que celui-ci signe, accepte ou valide, et refuse de le faire sans nom. Sur un poste, le nom se règle une fois, dans une session Claude Code :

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

## Bloquer la fusion avant la clôture

`atelier check-merge --base <ref>` échoue quand une PR porte du code qui n’appartient pas à un chantier clos ([règles de la commande](../reference/commandes)). Le lancer dans la CI du projet sur chaque PR empêche de fusionner avant `/atelier:close`. La CI n’installe pas les plugins : la CLI s’obtient par un clone du dépôt d’atelier, à un commit choisi.

Exemple avec GitHub Actions :

```yaml
on:
  pull_request:

jobs:
  check-merge:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - env:
          BASE_REF: ${{ github.base_ref }}
          ATELIER_COMMIT: <commit>
        run: |
          git clone --quiet https://github.com/opack/atelier.git "$RUNNER_TEMP/atelier"
          git -C "$RUNNER_TEMP/atelier" checkout --quiet "$ATELIER_COMMIT"
          node "$RUNNER_TEMP/atelier/plugins/atelier/bin/atelier" check-merge --base "origin/$BASE_REF"
```

- `<commit>` : un commit d’`opack/atelier` dont le fichier `plugins/atelier/.claude-plugin/plugin.json` porte la version voulue, qui fournit `check-merge`.
- L’historique complet (`fetch-depth: 0`) est nécessaire au calcul de la merge-base.
- `--base` attend un nom de branche (`origin/main`), pas un hash.
- La branche cible passe par une variable d’environnement, jamais dans le texte de `run:` : un nom de branche ne doit pas être lu par le shell.
- Pour bloquer la fusion, rendre ce job obligatoire dans la protection de branche.

Le contrôle ne couvre pas un projet suivi par un [dépôt compagnon](./compagnon).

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

### Passage à la version 0.41.0

La version 0.41.0 ajoute la [langue des documents](../reference/configuration#langue-des-documents) et change des formats lus par atelier. Il n’y a ni migration ni lecture de l’ancien format : un projet existant est à corriger à la main sur les points suivants.

**`slice: chantier` devient `slice: work-item`.**

- Refusé : toute spec qui porte encore `slice: chantier` est illisible. Les chantiers clos sont concernés aussi, car leur en-tête garde cette valeur : leurs suites ne sont plus lues.
- Correction : remplacer la valeur à la main dans l’en-tête de chacune de ces specs, puis commiter. La garde refuse cette édition à l’agent. Les specs des autres branches et des [compagnons](./compagnon) sont à corriger aussi. `atelier list --all` montre « illisible » les chantiers restants.

**Titres de section d’une spec : accents et mots entiers exigés.**

- Refusé : un titre sans ses accents (« Criteres d’acceptation ») ou dont le dernier mot se prolonge (« Questions » pour « Question »). La section est dite absente, et le message cite le titre attendu.
- Correction : écrire le titre du template. Dans une spec signée, par amendement (`/atelier:amend`).

**Ligne de libellé seul.**

- Refusé : une section de spec qui ne contient que des libellés suivis de deux-points est vide, y compris quand l’espace manque avant les deux-points (« Sécurité: »).
- Correction : écrire le contenu après le libellé.

**Clé `language`.**

- Refusé : une clé `language` déjà présente dans `.claude/atelier.json` ou dans l’en-tête d’une spec, avec une autre valeur que `fr` ou `en`.
- Correction : la retirer, ou lui donner l’une de ces deux valeurs.

**ADR accepté sans titre reconnu.**

- Refusé : un ADR dont aucun titre de section n’est celui d’un template d’atelier (« Context and Problem Statement », par exemple), ou qui mêle les deux langues, est signalé par `atelier adr list` et ne peut plus être remplacé.
- Correction : renommer ses titres à la main, avec au moins un des titres d’une langue (`## Contexte`, `## Décision`, `## Alternatives rejetées`, `## Conséquences`, ou `## Context`, `## Decision`, `## Rejected alternatives`, `## Consequences`) et aucun de l’autre, puis commiter. La garde refuse cette édition à l’agent.

**Codes JSON et sources renommés.** Aucune commande ne refuse rien ici : les scripts qui lisent ces sorties sont à adapter.

| Sortie | Avant | À partir de 0.41.0 |
|---|---|---|
| Étape de `atelier list --json` et `overview --json` | `chantier-review` | `work-item-review` |
| `workItem.slice` de `atelier status --json` | `chantier` | `work-item` |
| `scope` de `atelier review-ids --json` | `chantier`, `tranche N` | `work-item`, `slice N` |
| `sources` de `atelier agent-settings` | `utilisateur`, `recommandé` | `user`, `recommended` |
| `schemaVersion` de `atelier overview --json` | 1 | 2 |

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
