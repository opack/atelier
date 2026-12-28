---
description: Installe atelier dans le projet courant, ou avec un dépôt compagnon (configuration, dossiers ; section Process du CLAUDE.md hors compagnon). À lancer une fois par projet, et dans chaque copie neuve (clone, worktree) d'un projet à compagnon ou après un déplacement du compagnon.
disable-model-invocation: true
---

# Installer atelier dans le projet

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Tu installes le process atelier dans le projet courant, ou avec un dépôt compagnon (variante compagnon, dernière section). À lancer une fois par projet, et dans chaque copie neuve (clone, worktree) d'un projet à compagnon ou après un déplacement du compagnon. Ne pose de questions que sur ce que tu ne peux pas déduire du dépôt. À la fin, quelle que soit la variante, signale `/atelier:set-user`, que chacun lance pour régler le nom sous lequel il signe.

## 1. État des lieux

- Lance `atelier status --json` et regarde `mode`, `installed`, `companionProblem` :
  - `mode` vaut `companion`, ou `companionProblem` est renseigné : le dépôt relève d'un compagnon (enregistré, ou dont le registre est illisible) ; suis directement la **variante compagnon** (dernière section), sans reposer la question du mode.
  - `installed` vaut `false` : le dépôt n'a ni configuration ni compagnon. Demande d'abord si le dépôt accueille les fichiers d'atelier (installation ci-dessous, inchangée) ou s'il faut un compagnon (variante compagnon : pour un dépôt qui n'est pas le tien, dont tu ne veux pas versionner les chantiers).
  - `installed` vaut `true` en mode `project` : si `ignoredCompanion` est renseigné, dis qu'un compagnon enregistré est ignoré parce que le dépôt porte sa propre configuration.
- Si `installed` vaut `true` en mode `project`, dis-le, propose de vérifier la configuration existante, puis lance `atelier check-process` : s'il liste des lignes absentes de la section « Process (atelier) » du `CLAUDE.md` (nouvelle version du plugin), montre-les et propose de les ajouter à la section (l'autorisation de push demande son propre accord, comme au §3), sans réécrire ni retirer les autres lignes du projet. Une ligne de branche ou de commits signalée remplace l'ancienne ligne de branche ou de commits de la section (elle suit les conventions déclarées, qui ont pu changer) au lieu de s'y ajouter. N'écris qu'après accord.
  - Exception, après un changement de langue du projet (`language`) : la section est restée dans l'ancienne langue ; au lieu de la compléter ligne à ligne, remplace-la en entier par celle de `atelier template process`, après accord. Signale à l'utilisateur les lignes que le projet y avait ajoutées et demande-lui quoi en faire : n'en efface aucune sans le dire. L'autorisation de push de la nouvelle section demande son accord comme au §3. Vérifie ensuite avec `atelier check-process` : rien ne doit manquer, hors cette autorisation si elle est refusée.
  - Dans les deux cas, rien d'autre à faire sur un projet déjà installé.
- Lis `package.json` (ou l'équivalent du langage) pour trouver les commandes de **types**, **lint** et **tests**.
- **Vérifie que la commande de tests fait réellement quelque chose** : un script du type `echo … && exit 0` ou l'absence de tests ne compte pas. Si c'est le cas, signale-le clairement : sans vrais tests, les étapes « tests d'abord » et les contrôles automatiques ne protègent rien. Propose d'en faire le premier chantier (`TEC`).

## 2. Configuration

Propose le contenu de `.claude/atelier.json`, puis écris-le après accord :

```json
{
  "language": "fr",
  "workItemsDir": "docs/work-items",
  "adrDir": "docs/adr",
  "checks": [
    { "name": "types", "command": "<commande>" },
    { "name": "lint", "command": "<commande>" },
    { "name": "tests", "command": "<commande>" }
  ],
  "checkTimeoutSeconds": 300
}
```

N'inclus que les contrôles qui existent et s'exécutent en moins de quelques minutes.

Propose la clé `language` (`fr` par défaut, `en`) : la langue des documents des nouveaux chantiers et de la section Process du `CLAUDE.md` ; la changer plus tard ne change pas celle des chantiers existants.

Conventions de branche et de commit (clés facultatives) : `branchFormat` (variables `<type>`, `<ID>`, `<slug>` ; valeur par défaut `<type>/<ID>-<slug>`) et `commitFormat` (variables `<prefix>`, `<scope>`, `<ID>`, `<description>` ; valeur par défaut `<prefix>(<scope>): [<ID>] <description>`). Une clé à `null` : aucune convention (atelier ne compose aucun nom de branche, `/atelier:new` le demande, et ne vérifie aucun sujet de commit). Si le dépôt a déjà ses conventions (noms des branches et sujets de `git log`, hook commitlint), propose les modèles qui les décrivent ; sinon n'ajoute pas les clés. Un modèle refusé est signalé, avec la règle enfreinte, par les commandes qui l'utilisent (`atelier status --json`, `atelier conventions`). Les clés `freePaths` (chemins modifiables sans chantier signé) et `sensitivePaths` (jamais modifiables) ont des valeurs par défaut ; ne les ajoute que si le projet en a besoin.

## 3. Dossiers et fichiers

- Déclare le plugin au niveau du projet dans `.claude/settings.json` (fusionne avec l'existant, ne remplace rien), pour que toute personne qui ouvre le projet se voie proposer atelier automatiquement :

```json
{
  "extraKnownMarketplaces": {
    "atelier": { "source": { "source": "github", "repo": "opack/atelier" } }
  },
  "enabledPlugins": { "atelier@atelier": true }
}
```

- Crée les dossiers `workItemsDir` et `adrDir` de la configuration écrite au §2 (chacun avec un `.gitkeep`).
- Ajoute `.atelier/` au `.gitignore` (état local : débrayage, état du hook de fin).
- Ajoute au `CLAUDE.md` du projet (crée le fichier s'il n'existe pas), sans toucher au reste, la section « Process (atelier) » telle que la donne `atelier template process` : elle est déjà rendue avec le `workItemsDir`, l'`adrDir` et les conventions du projet, rien n'y est à remplacer. Cette section contient une autorisation permanente de pousser la branche d'un chantier sans demander : **avant de l'écrire**, montre cette ligne à l'utilisateur et demande son accord ; s'il refuse, écris la section sans elle. Vérifie ensuite avec `atelier check-process` : rien ne doit manquer, hors la ligne refusée, dont l'absence est attendue : ne la remets pas.

## 4. Fin

- Si le projet a déjà des identifiants de chantier dans son historique (ex. `[FEA-26]`, `[BUG-421]`), lance `atelier next-id FEAT` et indique le prochain numéro : le compteur continue l'historique. La première réservation (`atelier reserve`, ou `atelier adr new`) crée sur le remote la branche `atelier` des compteurs, à partir de cet historique ; dis de la protéger chez l'hébergeur contre le force push et la suppression seulement, et de l'exclure de la CI.
- Index Notion : pas encore pris en charge par atelier. Dis-le si l'utilisateur le demande.
- Signale que la déclaration de `.claude/settings.json` ne vaut pas pour les sessions Claude Code cloud : elles n'installent pas les plugins déclarés par le dépôt. Indique à l'utilisateur d'ajouter au script d'installation de son environnement cloud (ne le modifie pas toi-même) :

  ```bash
  claude plugin marketplace add opack/atelier
  claude plugin install atelier@atelier
  ```
- Propose de commiter : `chore(atelier): install atelier`. Ce commit n'appartient à aucun chantier : il reste hors convention, proposé tel quel, et l'utilisateur l'adapte à ses propres règles.
- Indique la suite : `/atelier:new` pour ouvrir le premier chantier.

## Variante compagnon

Les fichiers d'atelier (configuration, chantiers, décisions) vivent dans un dépôt git distinct, le **compagnon** (un par dépôt du projet, ses clones, worktrees et forks compris) ; le dépôt du projet ne reçoit rien de versionné. Par défaut le compagnon vit dans `.atelier/companion/` du projet (ignoré par git), mais il peut être à n'importe quel autre emplacement ; `atelier companion prepare` prépare l'emplacement avant toute création ou tout clonage. Ignore les sections 2 à 4 ci-dessus. Tout ce qui suit s'exécute depuis le dépôt du projet ; `atelier status --json` donne `codeRoot` (le projet), `atelierRoot` (le compagnon, `null` s'il est inutilisable), `copyConfigured`, `companionProblem`.

### C1. Cas déjà enregistré

- `mode` vaut `companion`, `companionProblem` est `null`, `copyConfigured` vaut `true` : dis que tout est en place, ne change rien, rappelle que, si le compagnon n'est pas accessible dans la session, il faut la relancer ou, si `.claude/settings.local.json` est versionné par le dépôt (hors compagnon dans l'arbre du projet), faire `/add-dir "<atelierRoot>"` à chaque session. Fin (saute les autres étapes, y compris `atelier check-process`, qui sort en erreur dans un compagnon).
- `companionProblem` est `null` mais `copyConfigured` vaut `false` (copie neuve : clone ou worktree) : ne redemande pas l'emplacement, ne configure que la copie : `atelier companion setup`, puis C6 et C7. Si `setup` refuse parce que `.claude/settings.local.json` est versionné par le dépôt (jamais pour un compagnon dans l'arbre du projet, où `setup` n'écrit pas ce fichier), relaie le message : l'accès se donne à chaque session par `/add-dir "<atelierRoot>"` ; `atelier` n'y écrit jamais.
- `companionProblem` est renseigné : donne le motif, puis agis selon sa famille.
  - Claude lancé dans un sous-dossier : relance Claude à la racine du dépôt, rien d'autre.
  - Configuration du compagnon absente (« sans `.claude/atelier.json` ») ou illisible : l'utilisateur l'écrit ou la corrige lui-même (contenu de C3) ; l'agent ne l'écrit jamais (la garde le refuse une fois le compagnon enregistré). L'état de la configuration se lit dans `atelier repo-state --json` (`companion.root` : le compagnon enregistré ; `companion.config.state` : `new`, `modified`, `unchanged` ou `missing` ; `companion.config.tracked` : si git la suit), sans interroger git ; `companion` vaut `null` quand le compagnon est inutilisable : relaie alors `companionProblem` de `atelier status --json`. Si elle est suivie (`tracked` vaut `true`), que `companion.config.state` vaut `modified` ou `missing` et que l'utilisateur veut en retrouver la version commitée, il suffit de `git -C "<companion.root>" restore --source=HEAD --staged --worktree -- .claude/atelier.json`, sans commit (une configuration seulement ajoutée à l'index, `new`, n'a pas de version commitée ; si git refuse parce que `HEAD` ne la contient pas, traite-la comme `new`). Sinon, une fois qu'il l'a écrite ou corrigée, relance `atelier repo-state --json` et commite-la dans le compagnon, sans rien d'autre, seulement si `companion.config.state` vaut `modified` ou `new` : `git -C "<companion.root>" add -- .claude/atelier.json`, puis `git -C "<companion.root>" commit -m "<sujet>" -- .claude/atelier.json`, avec pour sujet `chore(atelier): install atelier` pour `new` (jamais commitée), `chore(atelier): restore atelier config` pour `modified` (hors convention, comme le commit de C4 ; l'utilisateur l'adapte). Ne redemande jamais l'emplacement et ne crée pas de compagnon neuf de toi-même : le registre pointerait sur un compagnon vide et les chantiers et identifiants existants seraient perdus de vue. Seule exception : l'utilisateur dit que ce dossier n'est pas son compagnon (enregistré par erreur) ; redemande alors l'emplacement (C2), puis C4 s'il y a lieu (compagnon à créer à un autre emplacement, ou vérification des conventions d'un compagnon existant), puis C5 à C7 (`register` remplace l'entrée). Sinon, relance ensuite `atelier status --json`.
  - Registre illisible : l'utilisateur le corrige à la main d'abord, avant toute question (on ne sait pas encore si un compagnon est enregistré) ; rien n'est écrit tant qu'il l'est. Relance ensuite `atelier status --json`.
  - Compagnon illisible (accès refusé, boucle de liens) : l'utilisateur règle l'accès, puis relance `atelier status --json`.
  - Dossier introuvable, pas un dépôt git, plusieurs compagnons, chemin non absolu, compagnon non distinct du projet : redemande l'emplacement (C2), crée le compagnon s'il est à créer (C4, pour un emplacement **autre** que celui déjà enregistré ou, au même emplacement, un dossier absent ou vide), puis C5, C6, C7. Pour recréer le compagnon au même emplacement : si le dossier est absent ou vide, la préparation de C2 puis la création de C4 (après la configuration de C3), qui écrit lui-même la configuration, les dossiers et le commit initial ; la création n'a pas besoin du registre. Si le dossier n'est pas vide (un dossier qui n'est pas un dépôt git et contient des fichiers, par exemple), la création le refuse : l'utilisateur le vide, ou écrit lui-même la configuration (contenu de C3) dans ce dossier, après `git -C "<chemin>" init` si ce n'est pas un dépôt git, car la garde refuse à l'agent d'écrire le `.claude/atelier.json` d'un chemin du registre, et la commite comme dans le cas « configuration absente » ci-dessus ; les dossiers `workItemsDir` et `adrDir` se créent alors avec un `.gitkeep` chacun et se commitent par leurs chemins nommés (`git -C "<chemin>" add -- <chemins>`). Puis C5 à C7. `atelier companion register "<chemin>"` remplace l'entrée du registre ; `atelier companion setup` ajoute le nouveau chemin à `additionalDirectories` (l'ancien y reste : à retirer à la main si besoin).

### C2. Emplacement

Propose `.atelier/companion/` du projet par défaut (c'est l'emplacement que `atelier companion prepare` prépare sans argument ; il vit dans l'arbre du projet, ignoré par git) et demande où le placer si l'utilisateur préfère un autre dossier, dans le projet ou hors du projet. Demande aussi si le compagnon est neuf ou existe déjà : un dépôt dont l'utilisateur a l'adresse (à cloner, C4), ou un dossier local qui a la forme d'un compagnon (dépôt git avec `.claude/atelier.json` à sa racine). Pour un compagnon existant, demande à l’utilisateur s'il sert déjà un autre dépôt du projet, et refuse-le si oui : plusieurs dépôts sur un compagnon ne sont pas pris en charge (ADR 0039). Un emplacement dans le projet n'est pas refusé par la skill : seule la CLI refuse certains cas (le projet lui-même, `.atelier/` lui-même, un worktree lié ou le dossier git du projet, un dossier qui contient des fichiers suivis, un chemin atteint par un lien, un dossier que git n'ignore pas sans que `prepare` puisse l'exclure) ; relaie son message et redemande l'emplacement. C'est le dépôt du **projet** qui doit avoir un remote exploitable (ni aucun, ni seulement des chemins locaux) : vérifie-le avant de créer quoi que ce soit : `project.usable` de `atelier remote --json` (sans `2>&1`) doit valoir `true` ; sinon, dis-le et propose `git remote add <nom> <url>` dans le projet.

Une fois l'emplacement choisi, **avant toute création ou tout clonage**, lance depuis le dépôt du projet `atelier companion prepare [<emplacement>]` (sans argument : l'emplacement par défaut). Il crée le dossier et, pour un emplacement de l'arbre qu'aucune exclusion indépendante de la branche ne couvre, pose une ligne d'exclusion ancrée dans le fichier d'exclusion commun de git ; il imprime le chemin préparé en **dernière ligne** de sa sortie : c'est le `<compagnon>` des étapes suivantes. Un refus sort avec un code différent de 0 et un message, sans rien avoir écrit : relaie-le et redemande l'emplacement.

### C3. Configuration du compagnon

- Détecte les contrôles du projet (types, lint, tests) comme en §1 ; vérifie de même que la commande de tests fait quelque chose. Ils s'exécutent dans le dépôt du projet.
- Si l'emplacement choisi est dans l'arbre du projet, tout contrôle qui parcourt tout le dossier (par exemple `prettier --check .` ou `eslint .`) parcourra aussi le compagnon : adapte-le dans les `checks` proposés ci-dessous, pour que l'adaptation entre dans le JSON passé à `create`, jamais dans un fichier du client. Pour un compagnon cloné ou existant, la configuration est déjà commitée : l'utilisateur le fait (dernier paragraphe de C4).
- Détecte les conventions du client (noms des branches et sujets de `git log`, hook commitlint) et propose `branchFormat` et `commitFormat`, que l'utilisateur valide. Écris-les **toujours explicitement** : une clé absente vaudrait la convention d'atelier, qui mettrait `[<ID>]` chez le client. Sans convention claire : `null`. Ne traduis jamais un ticket du client (`JIRA-123`) en `<ID>` : propose un modèle sans `<ID>` (ou `null`) et, si l'utilisateur tient à garder `<ID>`, préviens que l'identifiant d'atelier se retrouvera dans les branches et commits du client.
- Contenu proposé, `workItemsDir` et `adrDir` toujours en **chemins relatifs** à la racine du compagnon :

```json
{
  "language": "<fr ou en>",
  "workItemsDir": "docs/work-items",
  "adrDir": "docs/adr",
  "checks": [
    { "name": "types", "command": "<commande>" },
    { "name": "lint", "command": "<commande>" },
    { "name": "tests", "command": "<commande>" }
  ],
  "branchFormat": "<modèle ou null>",
  "commitFormat": "<modèle ou null>",
  "checkTimeoutSeconds": 300
}
```

Propose la clé `language` (`fr` par défaut, `en`) : la langue des documents des nouveaux chantiers et de la section Process injectée au démarrage de session. N'inclus que les contrôles qui existent et s'exécutent en moins de quelques minutes. `branchFormat` et `commitFormat` valent soit une chaîne de modèle, soit le littéral JSON `null` (sans guillemets, jamais la chaîne `"null"`).

### C4. Compagnon neuf ou cloné

Seulement pour un emplacement **autre** que celui déjà enregistré ou, pour un dossier absent ou vide, au même emplacement (C1), et **avant** de l'enregistrer (atelier est encore muet). Une fois le compagnon enregistré, la garde refuse à l'agent d'écrire sa configuration à la main (elle ne vise que Edit, Write, MultiEdit et NotebookEdit ; `create` ne lit pas le registre). L'emplacement a été préparé en C2 (`atelier companion prepare`).

**Compagnon neuf.** Après accord sur le contenu de C3, passe la configuration sur l'entrée standard de `atelier companion create "<compagnon>"`, par un heredoc ou un pipe (la commande lit un objet JSON, refuse un JSON invalide, un emplacement interdit, avec les mêmes règles que `prepare` à deux nuances près (limite « `create` et `clone` sont plus souples que `prepare` » du site : chemin à caractère de motif déjà ignoré par une règle plus large, dossier ignoré par le seul `.gitignore`), et un dossier non vide) :

```bash
atelier companion create "<compagnon>" <<'JSON'
<configuration de C3>
JSON
```

`create` fait tout le squelette : dépôt git, `<compagnon>/.claude/atelier.json`, dossiers `workItemsDir` et `adrDir` avec un `.gitkeep`, commit initial `chore(atelier): install atelier` (hors convention, comme l'installation du projet ; l'utilisateur l'adapte), par chemins nommés. Un échec laisse le dossier vide. N'écris rien à la main, ne lance aucune commande git de création ou d'indexation. Rappelle ensuite à l'utilisateur de donner un remote au compagnon neuf et de pousser : `git -C "<compagnon>" remote add origin <url>`, puis `git -C "<compagnon>" push -u origin HEAD` (le compagnon n'a aucun remote à sa création ; sans lui, rien n'est sauvegardé ni réservé).

**Compagnon existant à cloner.** `atelier companion clone <adresse> "<compagnon>"` clone l'adresse dans l'emplacement préparé (sans invite d'identifiants, délai de 60 secondes, identifiants de l'adresse (`utilisateur:secret@`) jamais affichés dans ses messages) et exige un `.claude/atelier.json` dans le clone ; en cas d'échec, il laisse le dossier vide (sauf s'il l'a refusé parce qu'il n'était pas vide : il n'y touche pas) et donne le `git clone` à faire à la main. Il a les mêmes deux nuances que `create` (limite « `create` et `clone` sont plus souples que `prepare` » du site). Une commande ssh qui n'est pas OpenSSH (`plink`) le fait échouer.

Pour un dossier existant qui a la forme d'un compagnon, n'écris rien dans son `.claude/atelier.json` : lis-le ; si `branchFormat` ou `commitFormat` manque, ou si un modèle porte `<ID>` sans accord de l'utilisateur, montre les lignes de C3 et demande à l'utilisateur de les écrire avant l'enregistrement. S'il est à compléter autrement (contrôles), l'utilisateur le fait.

### C5. Enregistrement et copie

1. `atelier companion register "<compagnon>"` (fusionne avec le registre, remplace une clé déjà présente ; ajoute un alias si l'URL du clone n'était pas reconnue).
2. `atelier companion setup` : exclusion de `.atelier/` (et de `.claude/settings.local.json` s'il n'est pas déjà ignoré) dans le fichier d'exclusion de git, et ajout du compagnon à `permissions.additionalDirectories` de `.claude/settings.local.json`. Pour un compagnon dans l'arbre du projet (`.atelier/companion/` par exemple), il n'écrit pas `.claude/settings.local.json` (le compagnon est déjà dans le dossier du projet) : sans ce fichier, il n'est ni créé, ni exclu, ni annoncé ; un fichier présent et non suivi reste exclu. Il refuse un `.claude/settings.local.json` versionné ou illisible (hors compagnon dans l'arbre), sans rien écrire : relaie son message (en cas de fichier versionné, rappelle `/add-dir "<compagnon>"` à chaque session).
3. N'écris rien d'autre dans le dépôt du projet : ni `CLAUDE.md` (la section Process est injectée au démarrage de session), ni `.gitignore`, ni `.claude/settings.json`. Saute `atelier check-process`.

### C6. Plugin au scope utilisateur

Le plugin doit être activé pour l'utilisateur, puisque le projet ne le déclare pas. Vérifie sans lancer `claude` ni les commandes d'installation (lire `CLAUDE_CONFIG_DIR` est permis) : `enabledPlugins["atelier@atelier"]` doit valoir `true` dans `~/.claude/settings.json` (sous `CLAUDE_CONFIG_DIR` quand cette variable est définie). Sinon, donne les commandes sans les lancer :

```bash
claude plugin marketplace add opack/atelier
claude plugin install atelier@atelier --scope user
```

### C7. Fin

- Dis de **relancer la session** : l'accès écrit pendant la session peut ne pas y valoir. Si `.claude/settings.local.json` est versionné par le dépôt (hors compagnon dans l'arbre du projet, où `setup` ne l'écrit pas), `/add-dir "<compagnon>"` à chaque session.
- Les documents des chantiers se commitent dans le compagnon par `atelier commit-docs`. Rien à commiter dans le projet.
- Indique la suite : `/atelier:new` pour ouvrir le premier chantier.
