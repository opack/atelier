# atelier

Un plugin Claude Code pour développer avec l'IA comme un artisan : chaque modification est un **chantier** identifié, qui commence par une **spec signée**, avance par **tests d'abord** et petites tranches, passe une **revue indépendante** et se termine par un **bilan** versionné avec le code. Des fichiers Markdown et git, pas une plateforme.

Pour qui : un développeur ou une petite équipe qui travaille avec Claude Code. atelier s'utilise **dans une session Claude Code ouverte sur le répertoire du projet** : ses commandes `/atelier:*` ne se lancent pas dans un terminal.

## Installation

Une fois pour toutes sur ta machine (deux commandes, depuis n'importe quel dossier) :

```bash
claude plugin marketplace add opack/atelier
```

```bash
claude plugin install atelier@atelier
```

Puis, dans chaque projet, dans une session Claude Code : `/atelier:init`.

## Dépôt compagnon

Sur un dépôt où l'on ne peut pas ajouter de fichiers (mission chez un client), `/atelier:init` propose un **dépôt compagnon** : les chantiers, les décisions et la configuration d'atelier vivent dans un dépôt git à part, enregistré pour le dépôt du client, qui ne reçoit rien. Voir <https://opack.github.io/atelier/projet/compagnon>.

## Documentation

La méthode, le cycle, les commandes, les hooks et la mise à jour sont sur le site : <https://opack.github.io/atelier/> (sources dans `site/`).

## Développer le plugin

```bash
claude --plugin-dir <chemin>/atelier/plugins/atelier
```

- `/reload-plugins` après chaque modification : cette version remplace, pour la session, le plugin installé du même nom.
- Tests : `npm test`.
- CI : `.github/workflows/tests.yml` lance `npm test` (Node 22 et 24, Linux et Windows) à chaque PR vers `main` ou `epic/**` et à chaque push sur `main` ; le job `tests` est obligatoire pour fusionner sur `main` (pas sur `epic/**`) ; sur les PR, il lance aussi `atelier check-merge`, qui refuse le code d'un chantier pas encore clos.
- Validation : `claude plugin validate .` et `claude plugin validate ./plugins/atelier`.
- Prévisualiser le site : `npm run dev` dans `site/`.
- Version : montée à la clôture par `/atelier:close`, avant la fusion. Claude Code ne récupère une nouvelle version que si son numéro change.
