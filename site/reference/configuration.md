# Hooks et configuration

Les hooks ne font rien dans un projet sans `.claude/atelier.json`.

::: warning Un garde-fou, pas une barrière
Les hooks empêchent d’oublier la méthode, pas de la contourner délibérément. Les écritures par le shell ne sont détectées qu’en fin de tour, et rien n’est annulé. Voir [Garanties et limites](./limites).
:::

## Garde d’écriture

Elle s’applique avant chaque écriture par les outils d’édition de Claude Code (`Edit`, `Write`, `MultiEdit`, `NotebookEdit`). Les règles sont évaluées dans cet ordre, et la première qui s’applique décide :

| # | Règle | Décision |
|---|---|---|
| 1 | **Fichier hors du projet** (sous Windows, y compris sur un autre lecteur) | Autorisé : atelier ne régit que le projet. Exception : le registre des compagnons, refusé partout avant toute autre règle, même en débrayage |
| 2 | **Fichier sensible** (`sensitivePaths`) | Toujours refusé, même en débrayage |
| 3 | **État d’atelier** : `.atelier/**` | Refusé, sauf un [compagnon](../projet/compagnon) rangé sous `.atelier/` (`.atelier/companion/`) : la racine d’atelier se teste d’abord, ses documents suivent les règles ordinaires du compagnon (voir plus bas), et le reste de `.atelier/` (pointeur, débrayage) reste de l’état |
|   | `.claude/atelier.json` | Création autorisée (c’est ce que fait `/atelier:init`), modification et suppression refusées : la configuration est modifiée par l’utilisateur |
|   | **Fichiers de référence** : `docs/code-references/**`, à la racine d’atelier. Emplacement fixe, sans réglage ; un dossier absent ou vide n’est pas une erreur (voir [Les fichiers de référence](../projet/pret-pour-ia#les-fichiers-de-reference)) | Création et modification refusées, même en débrayage : l’utilisateur seul écrit ce dossier |
| 4 | **ADR figé** : fichier d’ADR (`NNNN-<slug>.md`) du dossier des ADR (`adrDir`, sous-dossiers compris, donc accepté ou remplacé) ou d’un `adr/rejected/` de chantier, existant ou non | Refusé, même en débrayage ; le message renvoie à `/atelier:adr` |
|   | ADR proposé (dans `adr/` du chantier, hors `rejected/`) ; fichier qui n’est pas un ADR (`.gitkeep`) | Règles ordinaires : la suite du tableau s’applique |
| 5 | **En-tête de spec** : `status`, `signed_by`, `signed_at`, `done_at`, `delivered_at`, `tests_commit`, `reviewed_commit`, `reviewed_companion_commit`, `branch`, `slice`, `slice_base`, `slice_tdd`, `slice_supervision`, `last_slice`, `spec_reviewed_at`, `tests_reviewed_at`, `overfit_checked_at`, `adrs_reviewed` | Ne changent que par la commande `atelier` |
|   | `id`, `type`, `epic_delivery` | Figés dès que la spec n’est plus en brouillon |
|   | `language` | Figée dès que la spec n’est plus en brouillon : ni ajoutée, ni changée, ni retirée, amendement compris (voir [Langue des documents](#langue-des-documents)) |
|   | Réécriture complète d’une spec non brouillon (`abandoned` compris) | Refusée |
|   | Corps ou autre champ d’en-tête d’une spec non brouillon, `branch_base` compris | Refusés sans nouvelle entrée datée à la fin de « Amendements » (`## Amendments` dans une spec en anglais) ; entrées existantes intouchables ; une seule section (voir [Amender la spec](../cycle/amendement)) |
|   | Édition de spec impossible à vérifier, version commitée illisible | Refusée |
|   | Édition d’une spec signée qui y introduit une [clé inconnue](#en-tete-de-spec-md) | Refusée, la clé étant nommée |
|   | Spec non brouillon d’un chantier [illisible](#langue-inconnue) par une clé d’en-tête inconnue | Seuls passent le retrait de ces clés, avec son entrée d’amendement, et l’ajout préalable de cette entrée seule ; tout le reste est refusé, renommage compris |
|   | Spec non brouillon d’un chantier illisible par une valeur inconnue (`language`, `slice`, `epic_delivery`) | Toute écriture refusée : l’utilisateur la corrige à la main |
| 6 | **Chemins libres** (`freePaths`) | Autorisés |
| 7 | **Débrayage actif** sur la branche | Autorisé |
| 8 | **Sans chantier signé** : branche sans chantier (`main`, HEAD détachée), spec en brouillon, chantier clos (`done` ou `abandoned`) | Refusé. Un chantier clos rebloque le code : il faut en ouvrir un nouveau |
| 9 | **Chantier signé à la spec [illisible](#langue-inconnue)** : clé d’en-tête inconnue, `slice` inconnu, ou `language` inconnue quand la garde doit lire le plan ou une réouverture des tests | Code et tests refusés, jusqu’à la correction de la spec |
| 10 | **Plan non accepté** (`slice_supervision` vide, hors EPIC) | Code et tests refusés ; le message renvoie à `/atelier:plan` |
| 11 | **TDD** (`slice_tdd` de la tranche en cours à `yes`, ou tests figés, ou tests rouverts à regeler quand il manque ou à la revue du chantier) | Phase tests : seuls les fichiers de `testPaths`. Phase implémentation (tests figés) : ces fichiers sont refusés |

Avec un [compagnon](../projet/compagnon#cycle-d-un-chantier-en-compagnon) (y compris rangé sous `.atelier/companion/`, où la racine d’atelier prime sur la racine du code), les fichiers du compagnon suivent les règles 2 à 5 (fichiers sensibles, `.claude/atelier.json` du compagnon, fichiers de référence, ADR figés, spec) et sont libres sinon. Le chemin `docs/code-references/` du dépôt du projet y suit les règles ordinaires. Le registre des compagnons est refusé dans tous les modes (voir ci-dessous), et la création de `.claude/atelier.json` dans le projet l’est aussi.

Une spec est « non brouillon » dès qu’elle ne l’est plus dans l’un des deux : le fichier ou sa version commitée (`HEAD`). Le corps est comparé à la version commitée : l’entrée d’amendement peut donc être écrite d’abord, puis la spec modifiée en plusieurs éditions.

Sous Windows et macOS, les chemins sont comparés sans tenir compte de la casse.

En cas d’erreur (configuration illisible, par exemple), la garde refuse plutôt que de laisser passer.

## Contrôle de fin de tour

Le contrôle s’exécute quand l’agent s’apprête à rendre la main.

1. **ADR figé modifié** : une modification non commitée d’un ADR accepté, remplacé ou rejeté (ajout, changement, suppression, déplacement) bloque le tour une seule fois par état de l’arbre de travail, dans toutes les phases, avec ou sans chantier actif, débrayage compris. Si l’agent a fait la modification par le shell, il la signale à l’utilisateur ; il la commite si elle vient de `/atelier:adr`, et ne la défait jamais. Sur ce même état, la fin de tour suivante passe aux étapes ci-dessous.
2. **Phase tests (TDD)** : aucun autre contrôle, des tests rouges sont attendus.
3. **Phase implémentation (TDD)** : si un test figé a été modifié depuis `tests_commit`, y compris par le shell ou par un commit, le tour est bloqué.
4. **Code modifié sans chantier signé** : du code changé hors des chemins libres, sans débrayage (typiquement par le shell), bloque le tour une seule fois et l’agent doit le signaler à l’utilisateur. Un même état de l’arbre de travail n’est signalé qu’une fois.
5. **Contrôles du projet** (`checks`) : lancés seulement si du code a changé hors des chemins libres, de `workItemsDir` et de `.atelier/`, et si cet état n’est pas déjà vert : vert au niveau complet (par ce hook, par `atelier checks`, `close-check` ou `set-status done`, ou par les [contrôles lancés par l’agent](#controle-lance-par-l-agent)) ou, quand au moins un contrôle déclare une [commande réduite](#commande-reduite-d-un-controle) valide, vert à n’importe quel niveau. Rouge : l’agent continue. Les contrôles tournent à l’un de deux niveaux :
   - **complet** : chaque contrôle lance sa commande complète (`command`). C’est le cas sans commande réduite valide déclarée, sans dernier vert connu et lisible (jamais vu, ou arbre élagué par git), ou si git ne peut pas calculer les fichiers changés ;
   - **réduit** : sinon, chaque contrôle qui déclare une commande réduite valide la lance, avec la liste des fichiers de code changés depuis le dernier vert, réduit ou complet ; les autres lancent leur commande complète. Si aucun fichier de code n’a changé depuis ce dernier vert, rien n’est lancé et l’état est noté vert au niveau réduit.

   Les contrôles tournent dans l’ordre de la configuration, le premier échec arrête la série, et le message cite la commande réellement lancée. Un passage n’est un vert complet que si toutes les commandes lancées étaient complètes ; sinon, c’est un vert réduit, qui ne vaut pas pour `atelier checks`, `close-check` ni `set-status done` : ils lancent alors les commandes complètes. Voir [La commande réduite](../guide/commande-reduite).
6. **Anti-boucle** : si l’agent bute sans rien changer à l’arbre de travail depuis le blocage précédent, il est autorisé à s’arrêter, et l’échec est montré à l’utilisateur une seule fois. Les contrôles ne sont pas relancés sur un état connu comme rouge. Tant que l’agent fait progresser le code, il continue d’itérer.

Quand le chantier actif est [illisible](#langue-inconnue), la phase vient du seul en-tête de sa spec, les contrôles du projet tournent comme d’ordinaire et le message nomme la spec à corriger. Avec un [plan illisible](#plan-illisible), la spec reste lue en entier et le message nomme le plan.

En cas d’erreur, ce hook ne bloque pas, mais signale l’erreur.

## Contrôle lancé par l’agent

Un hook s’exécute après chaque commande de l’outil Bash (`PostToolUse`). Il enregistre le passage d’un contrôle que l’agent a lancé lui-même, quand toutes ces conditions sont réunies :

- la commande est identique, au caractère près, à la commande complète (`command`) d’un contrôle : ni tube, ni redirection, ni argument ou espace en plus, ni commande réduite ;
- elle est lancée au premier plan et terminée : ni en arrière-plan, ni passée en arrière-plan en cours de route ;
- le dossier courant, lu à la fin de la commande, est la racine du projet ;
- elle a réussi : ni échec, ni interruption, ni code de sortie non nul interprété comme un non-échec ;
- l’appel et sa réponse ne portent que des paramètres et des clés connus d’atelier.

Le vert vaut pour l’état du code à la fin de la commande. Avec plusieurs contrôles, les verts partiels d’un même état se cumulent, dans n’importe quel ordre, jusqu’au vert complet ; d’ici là, la fin de tour et les commandes `atelier` se comportent comme sans eux. Tout changement de fichier vu par git, documents compris, périme les verts partiels ; un changement de la commande d’un contrôle ne périme que le sien. Le vert complet ainsi obtenu vaut celui d’`atelier checks`.

Ce hook ne bloque jamais, et n’enregistre rien dans le doute ou en cas d’erreur. Son seul message porte sur un `gate.json` fautif (illisible, ou clé `partialGreen` de forme inattendue) : il nomme le fichier et, le cas échéant, la clé ; le contenu fautif est ignoré. Ce message n’apparaît qu’après un contrôle reconnu.

Chaque commande Bash lance un processus `node` de plus, soit environ 50 à 65 ms sous Linux. Voir les [limites](./limites#l-enregistrement-des-verts).

## Démarrage d’une session

Au démarrage d’une session, le hook rappelle la branche, le chantier actif, son statut, son niveau de supervision en vigueur (une fois le plan accepté, hors EPIC), un défaut `supervision` du projet invalide, ses documents, l’état de sa revue et la prochaine étape. Avec un [compagnon](../projet/compagnon#cycle-d-un-chantier-en-compagnon), le démarrage change : il nomme le compagnon, injecte la section « Process » rendue pour sa configuration, et donne le motif quand le compagnon est inutilisable.

Le hook donne aussi la [consigne de langue](#consigne-de-langue) et signale une [langue](#langue-des-documents) inconnue dans la configuration, ou un chantier actif illisible, sans échouer. En compagnon, la section « Process » injectée est dans la langue du projet ; une langue inconnue ou une convention refusée la remplace par « Section Process non rendue : … ».

Sans chantier actif (hors HEAD détachée), le hook liste aussi les chantiers ouverts sans `branch:` (un EPIC sans branche d’intégration est exclu) en proposant `/atelier:use <ID>`. Il signale un pointeur `.atelier/pointer.json` illisible (traité comme vide) ou ses entrées invalides (ignorées).

## Bandeau d’état

Au-dessus de la zone de saisie, un bandeau rappelle en permanence où en est le chantier actif :

```
atelier · FEAT-35 Lister les chantiers · tranche 2/5 · tests d’abord · supervision légère · feat/FEAT-35-lister
Tests d’abord : écrire les tests, vérifier qu’ils échouent, les commiter (aucune implémentation) : /atelier:write-tests
```

- **Première ligne** : identifiant du chantier et son titre, la tranche en cours (ou « revue du chantier »), la phase (« à planifier », « tests d’abord », « implémentation », « implémentation sans TDD », « brouillon », « clos », « illisible » pour un chantier dont la spec porte une [clé inconnue](#en-tete-de-spec-md) ou une [valeur inconnue](#langue-inconnue), ou dont le [plan est illisible](#plan-illisible)…), les avertissements « débrayage » et « revue obsolète », puis la branche.
- **Niveau de supervision** : une fois le plan accepté, un segment « supervision complète », « supervision légère » ou « supervision minimale » suit la phase ; « supervision invalide », en avertissement, quand le niveau en vigueur est illisible. Avant le plan, pour un EPIC ou pour un chantier sans spec, aucun niveau n’est affiché.
- **Fork** : un segment « fork de `<branche>` », en avertissement, quand le chantier est mené en fork (`use --here`) : `<branche>` est le `branch:` de l’arbre courant.
- **Seconde ligne**, grisée : la prochaine étape, celle de `/atelier:status`.
- **Sans chantier actif** : `atelier · aucun chantier actif · <branche>`, puis « Aucun chantier actif sur cette branche. Ouvre un chantier avec `/atelier:new`, ou rattache un chantier existant avec `/atelier:use <ID>`. ».
- **Plusieurs chantiers déclarent la branche** (`branch:`) sans pointeur pour les départager : `atelier · plusieurs chantiers candidats · <branche>`, en avertissement, puis la prochaine étape qui les nomme et propose `/atelier:use <ID>`.
- **Dans un dépôt sans atelier** : pas de bandeau.

Une ligne plus large que la fenêtre continue sur la ligne suivante : rien n’est tronqué.

Il se rafraîchit au démarrage de la session et après `/clear`, à la fin de chaque tour, et après chaque appel des outils qui peuvent changer l’état (Bash, PowerShell, Edit, Write, MultiEdit, NotebookEdit), qu’il ait réussi ou échoué. `/atelier:status` le rafraîchit donc toujours. Il ne retarde aucun outil : il lance `atelier status --band` une fois l’outil terminé, en tâche de fond. Si la commande échoue ou dépasse 5 s, il garde son dernier état. Un changement de branche fait hors de Claude Code, dans un autre terminal, n’apparaît qu’au prochain appel d’un de ces outils, à la fin du tour ou sur `/atelier:status`.

Le bandeau s’affiche dans le terminal et dans l’app desktop (onglet Code, session locale), à partir de la version de Claude Code indiquée dans [Garanties et limites](./limites#la-version-de-claude-code). Les fils de Projet de claude.ai n’affichent pas les bandeaux des plugins : y utiliser `/atelier:status`.

C’est un *mod* Claude Code (`hooks/band.mjs`, déclaré sous `modules` dans `hooks/hooks.json`). Il ne calcule rien lui-même : tout le contenu vient de `atelier status --band`.

## Statut en fin de réponse

Là où le bandeau n’est pas dessiné (Orca, sessions cloud), l’option `status_footer` reprend le bandeau d’état à la fin de chaque réponse finale du fil principal : un séparateur, la ligne d’état (identifiant et avertissements en gras), puis la prochaine étape en italique.

```
---

**atelier** · **FEAT-35 Lister les chantiers** · tranche 2/5 · tests d’abord · supervision légère · feat/FEAT-35-lister  
*Tests d’abord : écrire les tests, vérifier qu’ils échouent, les commiter (aucune implémentation) : /atelier:write-tests*
```

- **Option du plugin**, de type booléen, désactivée par défaut. Elle s’active par `/plugin configure atelier` (clé `status_footer`) et ne passe pas par `.claude/atelier.json`.
- **Globale** : comme toute option du plugin, elle vaut pour tous les projets et tous les clients de l’utilisateur. Dans le CLI et dans l’app desktop en session locale, où le bandeau est déjà affiché, le pied le double : c’est accepté.
- **À désactiver pour un usage scripté** (`claude -p`, hôte du SDK) : le pied fait partie de la réponse finale, et un script qui la lit le recevrait.
- Dans un dépôt sans atelier, il n’y a pas de pied.
- Un changement de l’option vaut dès le message suivant, sans nouvelle session.
- Quand le contrôle de fin de tour d’atelier bloque la fin du tour et la relance, la réponse bloquée garde son pied et la suivante reçoit le sien : deux pieds dans le même tour, c’est accepté.
- Le pied fait partie de la réponse enregistrée : il reste dans l’historique et le modèle le relit (environ 300 caractères par réponse finale).

`/plugin configure atelier` écrit l’option dans `~/.claude/settings.json`. Pour l’activer sans `/plugin` (script d’installation d’une session cloud, Orca où `/plugin` n’existe pas), écrire cet extrait à la main :

```json
"pluginConfigs": {
  "atelier@atelier": {
    "options": { "status_footer": true }
  }
}
```

La clé est celle du plugin : `atelier@atelier` pour le plugin installé depuis la marketplace, `atelier@inline` pour un plugin chargé par `claude --plugin-dir`.

Si `pluginConfigs` existe déjà, y ajouter l’entrée du plugin ; si l’entrée du plugin existe déjà (par exemple après un réglage des modèles des sous-agents), ajouter seulement `"status_footer": true` à ses `options`. Ne rien remplacer : un remplacement ferait perdre les autres options.

Le contenu vient de `atelier status --band` (champ `footer`), comme celui du bandeau. Voir [Garanties et limites](./limites#le-pied-de-reponse) pour la version de Claude Code et le rendu.

## Nom de l’utilisateur

Le nom inscrit dans `signed_by`, dans la trace d’un ADR accepté ou rejeté (`decisions.md`) et dans « Validé par » du bilan est la valeur d’`ATELIER_USER`. Il n’est jamais déduit de git. La CLI le lit à chaque appel, dans cet ordre :

1. `env.ATELIER_USER` des réglages de l’utilisateur : `~/.claude/settings.json`, ou `settings.json` sous `CLAUDE_CONFIG_DIR` si elle est définie ;
2. la variable d’environnement `ATELIER_USER` du processus.

Les espaces autour du nom sont retirés. Une valeur vide, faite d’espaces ou qui n’est pas un texte compte comme absente. Un fichier de réglages absent, illisible ou au JSON invalide ne donne aucun nom : la lecture passe à la variable. Un nom réglé pendant une session vaut aussitôt.

Sans nom, `atelier sign`, `atelier adr accept` (`--check` compris), `atelier adr reject`, `atelier close-check` et `atelier set-status done` refusent (code 2), sans rien écrire, avec un message qui renvoie à `/atelier:set-user`. Pour le régler, voir [Régler son nom](../projet/installation#regler-son-nom).

## `.claude/atelier.json`

Créé par `/atelier:init`, puis modifié par l’utilisateur : l’agent ne peut pas le changer avec ses outils d’édition.

```json
{
  "workItemsDir": "docs/work-items",
  "adrDir": "docs/adr",
  "checks": [
    { "name": "types", "command": "npm run typecheck" },
    { "name": "lint", "command": "npm run lint" },
    { "name": "tests", "command": "npm test" }
  ],
  "checkTimeoutSeconds": 300
}
```

| Clé | Valeur par défaut | Rôle |
|---|---|---|
| `workItemsDir` | `docs/work-items` | Dossier des chantiers, sans `/` final. |
| `adrDir` | `docs/adr` | Dossier des ADR, sans `/` final. |
| `branchBase` | aucune : la branche par défaut | [Base du projet](#branche-de-base) : nom de branche, sans le remote. |
| `language` | `fr` | Langue du projet : celle des nouveaux chantiers et de la section Process, `fr` ou `en` (voir [Langue des documents](#langue-des-documents)). |
| `checks` | `[]` | Contrôles lancés en fin de tour, dans l’ordre. Chacun a un nom (`name`) et une commande complète (`command`), et peut déclarer une commande réduite (`reducedCommand`, voir ci-dessous). |
| `checkTimeoutSeconds` | `300` | Durée maximale d’un contrôle, et de la commande de montée de version. |
| `maxReviewPasses` | `2` | Nombre de passages qu’un relecteur (`reviewer`, `overfit-checker`, `spec-critic`) fait d’affilée sur une même portée avant que l’agent cesse de le relancer de lui-même (voir [Relance](../cycle/revue#relance)). Entier d’au moins 1 ; une autre valeur est signalée par `atelier review-ids --json`, et les commandes qui lancent un de ces relecteurs s’arrêtent, sans repli sur la valeur par défaut. À `1`, aucune relance n’est automatique, même après la correction d’un bloquant. |
| `freePaths` | `docs/**`, `.claude/**` (sauf `atelier.json`), `CLAUDE.md`, `README.md`, `.gitignore` | Modifiables sans chantier signé. |
| `sensitivePaths` | `.env`, `.env.*`, `*.pem`, `*.key`, `**/secrets/**` | Jamais modifiables par l’agent. |
| `testPaths` | `*.test.*`, `*.spec.*`, `*.snap`, `**/__tests__/**`, `**/__snapshots__/**`, `test/**`, `tests/**`, `e2e/**` | Ce qui compte comme test pour le TDD. |
| `branchFormat` | `<type>/<ID>-<slug>` | Convention de nom de branche d’un chantier (voir ci-dessous). |
| `commitFormat` | `<prefix>(<scope>): [<ID>] <description>` | Convention de sujet de commit (voir ci-dessous). |
| `wipLimit` | aucune | Nombre maximal de chantiers commencés (signés qui n’attendent plus leur plan, pas clos, EPIC exclus). Entier strictement positif ; `atelier list --ready` affiche les travaux en cours et « limite atteinte » quand le nombre atteint la limite. Une autre valeur est ignorée, avec un avertissement sur la sortie d’erreur. |
| `staleDays` | 14 | Nombre de jours sans commit sur la branche d’un chantier signé, pas clos, au-delà duquel `atelier list --problems` et la section « Incohérences » de la page de `atelier overview` le disent à l’arrêt. Entier strictement positif ; une autre valeur est ignorée au profit de 14 (valeur par défaut), avec l’avertissement `invalid-stale-days` (sur la sortie d’erreur pour `atelier list --problems` en texte, seulement dans `warnings` avec `--json`, dans la page pour `atelier overview`). |
| `historyDays` | 90 | Nombre de jours de la période de l’[historique](./commandes#historique-de-la-vue-d-ensemble) de la page d’`atelier overview`. Entier strictement positif ; une autre valeur est ignorée au profit de 90 (valeur par défaut), avec l’avertissement `invalid-history-days` (dans la page, section « Incohérences », et dans `problems.warnings` d’`atelier overview --json`). |
| `epicPriority` | aucune | Liste d’identifiants d’EPIC, du plus prioritaire au moins prioritaire (casse ignorée, un doublon garde son premier rang). `atelier list --ready` trie chacun de ses groupes selon le premier EPIC listé parmi ses ancêtres, puis par numéro ; les autres passent après. Un identifiant inconnu ou qui n’est pas un EPIC est ignoré avec un avertissement ; une valeur qui n’est pas une liste de chaînes est ignorée en entier. |
| `supervision` | (absent : `full`) | Défaut du [niveau souhaité](../cycle/conception#niveau-souhaite) : `full`, `light` ou `minimal`, lu à la conception seulement ; chaque tranche suit le niveau de son entrée au plan (voir [La supervision](../fondations/supervision)). `""` vaut « non déclaré ». Une autre valeur est une erreur, jamais un repli : `/atelier:plan` sans argument de niveau la refuse, `atelier status` et le démarrage de session la signalent, l’autopilot s’arrête tant que le plan reste à faire ; `atelier check-spec` et `atelier sign` n’en dépendent pas. Sans effet sur un EPIC. |
| `version` | aucune | Où vit la version du projet et sa politique de montée (voir [Montée de version](#montee-de-version)). |

## Branche de base

[La base d’un chantier](../fondations/chantier#la-base-d-un-chantier) vient de trois réglages facultatifs : la clé [`branchBase`](#claude-atelier-json) du projet, et les champs `branch_base` et `epic_delivery` de l’[en-tête de spec](#en-tete-de-spec-md). Les noms de branche s’écrivent sans le remote.

La base d’un chantier vient de la première règle qui s’applique :

1. son `branch_base` ;
2. ce que fixe son EPIC ancêtre le plus proche qui fixe une base : le `branch:` de cet EPIC s’il est en `epic_delivery: whole`, sinon son `branch_base` ;
3. le `branchBase` du projet ;
4. la branche par défaut.

Rien n’est recopié chez l’enfant : il suit l’EPIC, y compris après un `/atelier:move`. Un parent introuvable ou en cycle donne la base du projet, avec un avertissement. La base du projet (règle 3, sinon 4) est aussi, dans un projet, la **branche de référence** de la vue d’ensemble et de `atelier branches`.

Une base déclarée (`branchBase`, `branch_base`) se lit sur le remote de la branche par défaut, quel que soit le suivi local, et sur une branche locale seulement dans un dépôt sans remote. Avec un [compagnon](../projet/compagnon), elle désigne une branche du dépôt du projet.

**Livraison** : dans un projet, un chantier est livré quand il est `done` dans sa base. L’enfant d’un EPIC livré d’un bloc n’est livré, hors de cet EPIC, que lorsque l’EPIC l’est dans sa propre base ; entre enfants du même EPIC, une dépendance se juge dans la branche de l’EPIC. En compagnon, voir la [livraison chez le client](../projet/compagnon#livraison-chez-le-client).

`atelier check-spec` et `atelier sign` refusent un `epic_delivery` hors d’un EPIC ou d’une autre valeur que `whole`, `by_lot` ou vide. Sur un chantier pas clos, ils refusent aussi un `branch_base` placé sous un EPIC livré d’un bloc, introuvable, ou égal à la branche d’un chantier ouvert autre qu’un EPIC livré lot par lot.

### Base indisponible

Une base demandée et non obtenue n’est jamais remplacée par une autre : les commandes qui en ont besoin la signalent ou refusent. [`atelier base --json`](./commandes#ligne-de-commande-atelier) en donne le motif :

| Motif | Cause |
|---|---|
| `base-invalid` | `branchBase` ou `branch_base` n’est pas un nom de branche ; un `branchBase` vide ou qui n’est pas du texte compris |
| `base-missing` | branche déclarée absente des refs connues du clone ; le message donne la branche à pousser ou à créer, ou le `git fetch` à lancer |
| `spec-unreadable` | la spec du chantier, ou d’un EPIC ancêtre, est illisible |
| `ambiguous` | plusieurs branches portent une version de l’EPIC livré d’un bloc qui se déclare, sans que l’une contienne les autres |
| `diverged` | la branche de cet EPIC a divergé de sa branche distante |
| `missing` | la branche que déclare cet EPIC est introuvable |
| `epic-branch-empty` | le `branch:` de cet EPIC est vide : le rattacher par `/atelier:use <ID>` |
| `remote-unchosen` | plusieurs remotes sans choix possible |
| `default-branch-unknown` | la branche par défaut est inconnue |
| `merge-base-missing` | aucun ancêtre commun entre la base et `HEAD` |

Pour un EPIC clos, son `branch:` déclaré est pris tel quel. `atelier status` signale la base indisponible d’un chantier ouvert. Un chantier clos dont la base a disparu n’est pas signalé : il n’est compté ni en cours ni livré (en compagnon, sa livraison reste en attente), et `atelier branches` garde sa branche.

### Branches protégées

Sont protégées : la branche par défaut, `branchBase`, et tout `branch_base` que déclare un chantier connu, clos compris, sauf s’il désigne la branche où un chantier ouvert est mené. Un EPIC livré lot par lot n’est mené sur aucune branche et ne compte pas. La branche d’un EPIC livré d’un bloc n’est pas une base au sens de cette règle.

Sur une branche protégée, ou sur une branche locale qui en suit une :

- `/atelier:new`, `atelier use` (`--here` compris) et `atelier move` n’y rattachent aucun chantier ;
- atelier n’y pousse jamais ;
- `atelier close-follow-up` n’y écrit pas.

`atelier branches` ne propose jamais de supprimer une branche au nom protégé. Restent permis : le rattachement d’un EPIC livré lot par lot à la branche courante, celui d’un chantier déjà déclaré sur la branche par défaut, et la bascule que rend `atelier use <ID>` vers la branche officielle du chantier. La branche d’un compagnon n’est jamais protégée. Comme le reste d’atelier, cette protection est un garde-fou : celles de l’hébergeur font foi.

## Montée de version

La clé `version` déclare comment monter la version du projet à la [clôture](../cycle/cloture#_5-montee-de-version) d’un chantier. atelier ne calcule pas la version : il délègue à une commande du projet.

```json
"version": {
  "onClose": "patch",
  "command": "npm version {level} --no-git-tag-version",
  "files": ["package.json", "package-lock.json"]
}
```

| Clé | Rôle |
|---|---|
| `onClose` | La politique appliquée sans argument : `patch`, `minor`, `major`, ou `none` (pas de montée à la clôture). |
| `command` | La commande du projet qui monte la version. Elle contient `{level}`, remplacé par `patch`, `minor` ou `major`, et elle est lancée par le shell, comme un contrôle. |
| `files` | Les fichiers que la commande a le droit de modifier : un tableau non vide de chemins littéraux, relatifs à la racine du dépôt de code, avec des `/`, sans `*`, `?`, `.` ni `..`, hors de `.claude/` et du dossier des chantiers. |

La commande du projet ne doit pas commiter (avec `npm version` : `--no-git-tag-version`) : atelier commite lui-même les fichiers modifiés. Préférer déclarer un fichier sans dépendances (voir les [limites](./limites#la-montee-de-version)).

Une clé invalide est signalée par `atelier bump-version` (qui refuse), `atelier status` (aussi dans `versionProblems` de `--json`, une ligne par problème, liste vide sinon) et `atelier close-check` (avertissement, sans refus), jamais par un hook. Tant qu’elle est invalide, aucune montée de version n’est reconnue par la revue.

## Langue des documents

La clé `language` règle la langue des documents. Deux valeurs sont admises : `fr` (valeur par défaut) et `en`. Elle se déclare à deux endroits, de portées différentes :

| Emplacement | Portée | Sans la clé |
|---|---|---|
| `.claude/atelier.json` (en [compagnon](../projet/compagnon), celui du compagnon) | **Langue du projet** : celle des nouveaux chantiers et de la section « Process » du `CLAUDE.md`. `/atelier:init` la propose quand il crée la configuration. | `fr` |
| En-tête d’une spec | **Langue du chantier** : celle de tous ses documents (spec, plan, décisions, revue, bilan, ADR proposés). | `fr`, quelle que soit la langue du projet |

- **Nouveau chantier** : `/atelier:new` prend la langue du projet sans poser de question, sauf demande explicite d’une autre langue (`atelier template spec-<type> --language <fr|en>`). Le template de spec anglais porte `language: en` ; le template français ne porte pas la clé.
- **Changement de la langue du projet** : il ne vaut que pour les prochains chantiers. Chaque chantier garde sa langue et aucun document existant n’est lu autrement. La section « Process » du `CLAUDE.md` reste dans l’ancienne langue, et `atelier check-process` la juge incomplète : relancer `/atelier:init`, qui la remplace en entier.
- **Signature** : la langue du chantier se fige à la signature de la spec. La clé ne s’ajoute, ne change et ne se retire plus, même par amendement. Une spec signée dans la mauvaise langue impose d’abandonner le chantier et d’en ouvrir un autre. Dans les deux langues, la signature est refusée sans [nom réglé](#nom-de-l-utilisateur).
- **Ce qui suit la langue du chantier** : les documents, les commits et la PR. Le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions) lit les documents du chantier dans leur langue et y reprend les références telles qu’elles sont écrites, celles qu’il compose lui-même étant dans la même langue ; l’historique de la vue d’ensemble lit de même le verdict et la date de chaque bilan. Les messages d’atelier (CLI, hooks, bandeau, page de la vue d’ensemble) sont à part : ils restent en français et citent les titres et mots-clés dans la langue du document visé. Les échanges avec l’utilisateur ne dépendent pas non plus de cette clé.
- **Ce qui ne se traduit pas** : les noms de fichiers et de dossiers, les clés et valeurs d’en-tête, les codes JSON, les identifiants (`AC-1`, `RB2`).

Quand les titres ou mots-clés d’une autre langue prennent la place de ceux attendus, le document est en général signalé comme incomplet ou refusé, avec le terme attendu. Quelques cas passent [sans message](./limites#la-langue-des-documents). Les titres de section d’une spec se comparent sans tenir compte de la casse, mais avec leurs accents et en mots entiers : « Contexte » ne vaut pas « Context ». Dans les lignes que lit atelier, l’espace avant les deux-points est facultatif dans les deux langues ; la CLI l’écrit toujours.

Une commande qui lit plusieurs chantiers (`list`, `overview`, `follow-ups`, relations, lots d’un EPIC) lit chacun dans sa langue. Une suite se ferme dans la langue du bilan d’origine. Un ADR accepté est lu dans la langue dont il porte les titres de section : au moins un titre d’une langue et aucun de l’autre. Sinon, `atelier adr list` le signale et il ne peut pas être remplacé.

### Langue inconnue

Toute autre valeur (`de`, `EN`, vide, `null`) est refusée, avec le fichier, la valeur et les valeurs admises, jamais remplacée par le français.

- **Dans la configuration** : les commandes qui se servent de la langue du projet la refusent (code 1). `atelier list`, `overview` et `follow-ups` n’en dépendent pas. `atelier status` et le démarrage de session la signalent sans échouer.
- **Dans une spec** : le chantier est **illisible**. `check-spec`, `sign` et les commandes qui lisent ou écrivent ses documents le refusent (code 2) sans rien écrire. `list` et la vue d’ensemble lui donnent l’étape `unreadable` avec sa cause, `follow-ups` le signale sur la sortie d’erreur et traite les autres, `list --ready` le signale aussi et le classe comme le décrit la [ligne de commande](./commandes#ligne-de-commande-atelier), et l’autopilot s’arrête. Avec une langue inconnue, l’historique de la vue d’ensemble montre la signature du chantier mais aucun verdict. La correction se fait à la main par l’utilisateur quand la spec est signée : la garde la refuse à l’agent, et peut aussi refuser le code et les tests ([règle 9](#garde-d-ecriture)).
- **Autres causes d’un chantier illisible** : une [clé d’en-tête inconnue](#en-tete-de-spec-md), une valeur inconnue d’`epic_delivery` sur un `EPIC`, ou une valeur de `slice`, dans l’en-tête d’une spec, qui n’est ni un numéro de tranche ni `work-item` rend le chantier illisible de la même façon. Pour `slice: chantier`, voir [Mise à jour vers 0.49](./mises-a-jour#mise-a-jour-vers-0-49). Un plan mal formé a ses propres effets : voir [Plan illisible](#plan-illisible).

### Consigne de langue

Les skills d’atelier sont écrites en français et citent des titres français. Pour un chantier en anglais, atelier donne à l’agent une **consigne de langue** : la langue des documents, des commits et de la PR, et la correspondance entre les titres, colonnes et mots-clés français et ceux à écrire. Pour un chantier en français, elle tient en une ligne, qui annule une consigne donnée plus tôt dans la session. Sans chantier actif, elle suit la langue du projet ; avec une langue inconnue, aucune n’est donnée. La consigne pour l’anglais demande aussi d’écrire en anglais tout autre texte français recopié dans un document, dont la raison de validation d’une revue, sauf les noms de tests, les chemins et les références, recopiés tels quels ; la CLI continue d’afficher ses textes en français.

Elle est donnée au démarrage de la session et par `atelier use`, et se lit dans `atelier status --json` (`languageInstruction`). Les skills la transmettent aux sous-agents `planner`, `spec-critic` et `test-reviewer`. Un `git switch` lancé hors d’atelier ne la redonne pas : voir [Garanties et limites](./limites#la-langue-des-documents).

## Plan illisible

Un plan est **illisible** quand les tranches ne peuvent pas en être lues sans risque d’en perdre :

- sa section « Tranches » a au moins un problème de [forme](../cycle/conception#la-forme-dans-plan-md) : aucune tranche ; titre de niveau 3 inconnu ; sous-section sans tableau juste sous son titre ; en-tête de tableau différent ; ligne qui n’a pas trois cellules ; champ inconnu ou répété ; valeur vide ou hors domaine ; sous-agent, modèle ou effort non admis ; champ autre que « Agent » dans « Revue du chantier » ; TDD ou supervision non déclarés ; numérotation trouée ou en double ;
- ou, avec ou sans cette section, un commentaire HTML ou un bloc de code n’est jamais refermé : il masque toute la suite.

Un seul problème suffit. La couverture des critères n’en fait pas partie : [`atelier check-plan`](./commandes#ligne-de-commande-atelier) seul la contrôle. Un EPIC, sans tranches à lire, n’est pas concerné. Un plan sans section « Tranches », comme celui qui ne porte que les liens test ↔ critère d’un [compagnon](../projet/compagnon), reste lisible.

**Effets sur un chantier signé au plan accepté** :

- `atelier status` nomme `plan.md`, la sous-section et l’élément fautif ; la prochaine étape est de corriger le plan, sans commande, et l’autopilot s’arrête ;
- `list` et la vue d’ensemble donnent l’étape `plan-unreadable` (« plan illisible »), sans numéro de tranche.

Tant que le plan n’a jamais été accepté, la prochaine étape reste `/atelier:plan` et l’étape affichée « à planifier » ; les commandes ci-dessous refusent quand même.

**Commandes refusées**, avec le même message, sans rien écrire ni rendre de valeur de repli : `freeze-tests`, `reopen-tests`, `new-tests`, `set-tdd`, `set-supervision`, `set-reviewed`, `record-review`, `review-ids`, `decisions`, `close-check`, `set-status done`, et `agent-settings` pour un sous-agent réglable par le plan. Elles le refusent pour tout chantier qui n’est plus un brouillon, clos compris. `check-plan`, `commit-docs`, `adr` et `set-status abandoned` restent permises.

L’étape et le texte affichés d’un chantier clos ne dépendent pas de son plan. Un chantier abandonné n’affiche plus de tranche en cours.

**Correction** : reprendre la section « Tranches » à la main d’après le message, vérifier par `atelier check-plan`, puis commiter par `atelier commit-docs`.

## Commande réduite d’un contrôle

Un contrôle de `checks` peut déclarer, en plus de sa commande complète, une commande réduite, clé `reducedCommand`, qui ne sert qu’en fin de tour :

```json
{
  "checks": [
    { "name": "lint", "command": "npm run lint" },
    { "name": "tests", "command": "npm test", "reducedCommand": "node scripts/tests-reduits.mjs" }
  ]
}
```

- **Valeur par défaut** : aucune. Sans `reducedCommand`, le contrôle lance sa commande complète, comme un contrôle sans commande réduite ; c’est le cas de `lint` ci-dessus, même quand `tests` a une commande réduite.
- **Ce qu’elle reçoit** : la variable d’environnement `ATELIER_CHANGED_FILES`, chemin absolu de `.atelier/changed-files`, qui liste un chemin par ligne (UTF-8, relatif à la racine du projet) les fichiers de code qui diffèrent du dernier état vert, réduit ou complet. Un fichier supprimé y figure, un fichier renommé y figure sous ses deux chemins ; les chemins libres, `workItemsDir` et `.atelier/` en sont exclus. Les noms ne passent jamais par le shell. Une commande complète est lancée sans cette variable.
- **Usage** : seulement en fin de tour (voir [Contrôle de fin de tour](#controle-de-fin-de-tour), étape 5). `atelier checks`, `close-check` et `set-status done` lancent toujours les commandes complètes.
- **Valeur invalide** (`""`, que des espaces, `null`, autre chose que du texte) : signalée par `atelier check-spec` (sans changer son code de sortie, donc sans empêcher la signature) et par `atelier status` (aussi dans `checksProblems` de `--json`), jamais bloquante ; la fin de tour lance alors la commande complète de ce contrôle.

Intérêt et écriture d’une commande réduite, exemples pour jest, vitest, nx, go test et pytest-testmon : voir [La commande réduite](../guide/commande-reduite).

## Conventions de branche et de commit

atelier n’impose pas ses noms de branche ni ses sujets de commit : il applique ceux que le projet déclare. Sans clé, les conventions d’atelier s’appliquent.

```json
{
  "branchFormat": "feature/<ID>-<slug>",
  "commitFormat": "<ID>: <description>"
}
```

- `branchFormat` : variables `<type>` (type du chantier en minuscules), `<ID>` et `<slug>`.
- `commitFormat` : variables `<prefix>` (`feat`, `fix`, `docs`…), `<scope>`, `<ID>` et `<description>`. Les commits de documents de chantier prennent le prefix `docs` et le scope `work-items` : `docs(work-items): [FEAT-12] spec draft` avec la valeur par défaut, `FEAT-12: spec draft` avec l’exemple ci-dessus.
- Clé à `null` : aucune convention. atelier ne compose alors aucun nom de branche (`/atelier:new` demande le nom de la branche à créer) et ne vérifie aucun sujet de commit (il écrit la description seule).
- Un modèle sans `<ID>` est admis (`feature/<slug>`, `<prefix>: <description>`) ; l’identifiant est réservé dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs), pas par le nom de la branche ni par le sujet des commits.

Un modèle est refusé, avec un message qui nomme la clé, la règle enfreinte et les variables possibles, quand :

- ce n’est ni une chaîne non vide ni `null` ;
- il contient une variable inconnue (`<ticket>`) ou deux variables collées sans texte entre elles (`<ID><description>`) ;
- `commitFormat` n’a pas `<description>`, ou contient `"`, `` ` ``, `$`, un retour à la ligne, ou un `<` ou un `>` hors d’une variable ;
- `branchFormat` n’a ni `<ID>` ni `<slug>`, ou son texte hors variables sort de `A-Z a-z 0-9 . _ / -`, ou il contient `..` ou `//`, commence ou finit par `/` ou `.`, ou finit par `.lock`.

Le refus n’a lieu que dans les commandes qui utilisent les conventions (`atelier status`, `atelier conventions`, `atelier check-commits`, `atelier check-process`, `atelier template process`, `atelier set-reviewed`) et, seulement à l’amorçage de la branche `atelier` ou sans registre lisible, dans celles qui numérotent (`atelier next-id`, `atelier reserve`, dont `--sync` et `--check`, `atelier adr new`), jamais dans les hooks : une faute dans la configuration ne bloque pas sa correction. `atelier overview` ne refuse pas un `commitFormat` invalide : il avertit sur la sortie d’erreur, et l’historique ne rattache par son sujet qu’un commit du dépôt du projet qui porte `[<ID>]` en tête ou juste après un préfixe `type(portée): `.

Les skills ne composent aucun nom : `atelier conventions branch` et `atelier conventions commit` les construisent, et `atelier check-commits` vérifie les sujets des commits du chantier avant la revue et la clôture (voir [Commandes](./commandes)). La section « Process (atelier) » du `CLAUDE.md`, rendue par `atelier template process`, cite les conventions déclarées ; après un changement de convention, `/atelier:init` remplace ses lignes de branche et de commits. Les autres lignes absentes de la section y sont ajoutées sans retirer les anciennes : après un changement d’`adrDir`, l’ancienne ligne se retire à la main.

La branche d’un EPIC livré d’un bloc ne suit pas `branchFormat` : `/atelier:plan` propose `epic/<ID>-<slug>`, et admet un autre nom. Seul le `branch:` de l’EPIC désigne la [base](#branche-de-base) de ses enfants.

## Modèle et effort des sous-agents

Ce sont des options du plugin, réglées par `/plugin configure atelier` et valables pour tous les projets de l’utilisateur : elles ne passent pas par `.claude/atelier.json`. Pour chaque sous-agent, une option règle le modèle et une autre l’effort. L’ordre de résolution (argument de la commande, [plan du chantier](../cycle/conception#modele-et-effort-dans-le-plan), option, valeur recommandée) est décrit dans [Les sous-agents](../agent/modes).

| Option | Valeurs possibles |
|---|---|
| `implementer_model` | `recommandé (…)`, `sonnet`, `opus`, `haiku`, `fable` |
| `implementer_effort` | `recommandé (…)`, `low`, `medium`, `high`, `xhigh`, `max` |
| `overfit_checker_model` | `recommandé (…)`, `sonnet`, `opus`, `haiku`, `fable` |
| `overfit_checker_effort` | `recommandé (…)`, `low`, `medium`, `high`, `xhigh`, `max` |
| `planner_model` | `recommandé (…)`, `sonnet`, `opus`, `haiku`, `fable` |
| `planner_effort` | `recommandé (…)`, `low`, `medium`, `high`, `xhigh`, `max` |
| `reviewer_model` | `recommandé (…)`, `sonnet`, `opus`, `haiku`, `fable` |
| `reviewer_effort` | `recommandé (…)`, `low`, `medium`, `high`, `xhigh`, `max` |
| `spec_critic_model` | `recommandé (…)`, `sonnet`, `opus`, `haiku`, `fable` |
| `spec_critic_effort` | `recommandé (…)`, `low`, `medium`, `high`, `xhigh`, `max` |
| `step_runner_model` | `recommandé (…)`, `sonnet`, `opus`, `haiku`, `fable` |
| `step_runner_effort` | `recommandé (…)`, `low`, `medium`, `high`, `xhigh`, `max` |
| `test_reviewer_model` | `recommandé (…)`, `sonnet`, `opus`, `haiku`, `fable` |
| `test_reviewer_effort` | `recommandé (…)`, `low`, `medium`, `high`, `xhigh`, `max` |
| `test_writer_model` | `recommandé (…)`, `sonnet`, `opus`, `haiku`, `fable` |
| `test_writer_effort` | `recommandé (…)`, `low`, `medium`, `high`, `xhigh`, `max` |

Les valeurs recommandées de la version installée sont dans [Les sous-agents](../agent/modes). `recommandé (…)` suit toujours celles de la version installée ; la parenthèse montre celle du jour de l’enregistrement de la configuration, et la valeur réellement utilisée est annoncée à chaque lancement. Choisir une autre valeur de la liste la fige.

Une valeur inconnue est ignorée avec un avertissement : atelier retombe sur la valeur recommandée.

`step_runner_*` règle le sous-agent d’étape de [l’autopilot](../agent/autopilot) (`opus` / `high` recommandés) : `/atelier:autopilot` le résout une fois par lancement et n’accepte aucun argument de réglage (seulement `stop`). `test_writer_*` règle l’auteur des tests de `/atelier:write-tests` (`opus` / `high` recommandés), lancé neuf à chaque passage ; l’argument de cette commande est la raison d’une réouverture, jamais un réglage.

## Titre de session

Quand plusieurs chantiers sont menés en parallèle, les titres que Claude Code donne seul aux conversations (« Fix tests », « Review slice ») ne disent ni le chantier ni son avancement. L’option `session_title_format` fait calculer par atelier le titre de la conversation à partir de l’état du chantier actif, avant chaque prompt. Sans chantier actif, le titre n’est pas touché.

C’est une option du plugin, de type chaîne, réglée par `/plugin configure atelier` (ou `/config`) : elle vaut pour tous les projets de l’utilisateur, et ne passe pas par `.claude/atelier.json`, car c’est une préférence personnelle. Sans `/plugin` (script d’installation d’une session cloud, Orca), l’option se règle par l’extrait `pluginConfigs` de [Statut en fin de réponse](#statut-en-fin-de-reponse), avec la clé `session_title_format`, par exemple `"session_title_format": "off"`. Sa valeur par défaut est :

```
{?[E{epic}{? L{lot}}] }{id} {progress} · {title}
```

La valeur `off` désactive la fonction. Une option vide ou faite d’espaces vaut la valeur par défaut.

### Les placeholders

Les noms sont en anglais et ne changent pas, quelle que soit la langue des documents. Un placeholder dont la donnée manque vaut une chaîne vide.

| Placeholder | Valeur | Exemple |
|---|---|---|
| `{id}` | Identifiant du chantier. | `FEAT-12` |
| `{title}` | Titre de la spec. | `Export CSV des factures` |
| `{type}` | Type du chantier. | `FEAT` |
| `{epic}` | Numéro de l’EPIC parent (`rel_parent`) ; vide sans parent EPIC. | `7` |
| `{epic_id}` | Identifiant de l’EPIC parent ; vide sans parent EPIC. | `EPIC-7` |
| `{lot}` | Ordre du lot du chantier dans le plan de son EPIC parent, d’après la colonne « Chantier » du tableau des lots ; vide si l’EPIC ne cite pas le chantier. | `6` |
| `{slice}` | Numéro de la tranche en cours, pour un chantier à plusieurs tranches ; vide pour une tranche unique, la revue du chantier, la clôture et un chantier sans plan. | `2` |
| `{slices}` | Nombre de tranches du plan, dans les mêmes cas que `{slice}`. | `4` |
| `{progress}` | `{slice}/{slices}` quand les deux sont présents, sinon `{step}`. Une tranche qui dépasse le nombre du plan donne par exemple `5/4`. | `2/4`, `review` |
| `{step}` | Étape courante, en mot court (voir ci-dessous). | `tests` |
| `{branch}` | Branche courante ; vide en HEAD détachée. | `feat/FEAT-12-export-csv` |

Les mots de `{step}` suivent la prochaine étape que calcule `atelier status` :

| Étape | `{step}` |
|---|---|
| Spec à écrire ou en brouillon | `spec` |
| Plan à écrire | `plan` |
| Tests à écrire | `tests` |
| Implémentation | `build` |
| Revue (d’une tranche, du chantier, d’ensemble d’un EPIC) | `review` |
| Clôture | `bilan` |
| EPIC signé et planifié, dont les lots sont à ouvrir ou en cours (hors revue d’ensemble et clôture) | `lots` |
| Chantier clos | `done` ou `abandoned` |

Ces mots sont écrits en une seule langue (`bilan` détonne parmi des mots anglais) ; ils ne se traduisent pas pour l’instant. Pour un chantier clos, `{progress}` vaut l’étape (`done` ou `abandoned`) et `{slice}` et `{slices}` sont vides, quelle que soit la tranche où il s’est arrêté.

### Les groupes optionnels

Un groupe `{?…}` disparaît entièrement quand l’un de ses propres placeholders est vide. Une valeur faite seulement d’espaces compte comme vide.

- Les groupes s’imbriquent : un placeholder vide d’un groupe intérieur ne fait disparaître que ce groupe, un placeholder vide propre au groupe extérieur le fait disparaître en entier, groupes intérieurs compris. Dans le format par défaut, `{? L{lot}}` disparaît seul quand le chantier n’a pas de lot, et `{?[E{epic}…] }` disparaît entier sans EPIC parent.
- Un groupe sans placeholder propre reste toujours.
- Les espaces de début, de fin et doublés sont retirés du résultat.

Tout autre usage d’une accolade est refusé : `}` isolé, `{}`, `{?}`, placeholder inconnu, groupe non refermé. Aucune accolade littérale n’est possible dans un format (voir les [limites](./limites#le-titre-de-session)).

### Exemples

Les rendus ci-dessous sont ceux de la commande `atelier title`, pour un chantier `FEAT-12` « Export CSV des factures », en tranche 2 sur 4, à l’étape d’implémentation.

| Format | Titre obtenu |
|---|---|
| Valeur par défaut, chantier sans EPIC parent | `FEAT-12 2/4 · Export CSV des factures` |
| Valeur par défaut, chantier enfant de l’EPIC 7, cité au lot 3 du plan de l’EPIC | `[E7 L3] FEAT-12 2/4 · Export CSV des factures` |
| Valeur par défaut, chantier enfant de l’EPIC 7 que le plan de l’EPIC ne cite pas | `[E7] FEAT-12 2/4 · Export CSV des factures` |
| `{id} {step} ({branch})` | `FEAT-12 build (feat/FEAT-12-export-csv)` |

Dans le deuxième exemple, `{lot}` est le numéro du premier lot du plan de l’EPIC dont la colonne « Chantier » cite le chantier. Dans le troisième, le groupe `{? L{lot}}` a disparu parce que `{lot}` est vide : le crochet ne garde que le numéro de l’EPIC.

### Essayer un format

`atelier title` affiche le titre calculé pour le chantier actif avec le format de l’option, ou avec celui passé en argument, qui l’emporte pour un appel (à mettre entre guillemets) : `atelier title '{id} · {step}'`. Il n’affiche rien (code de sortie 0) sans chantier actif, avec plusieurs chantiers candidats, ou quand le format est `off` ou un argument vide (une option vide vaut la valeur par défaut). Un format invalide fait sortir la commande en erreur, en nommant le placeholder ou la position fautive, même sans chantier actif.

L’option n’est visible que des hooks : Claude Code ne la transmet pas aux commandes qu’il lance par l’outil Bash. Une skill qui appelle `atelier title` doit donc passer le format en argument (`'${user_config.session_title_format}'`, remplacé par Claude Code dans le contenu de la skill) ; lancé à la main dans un terminal, `atelier title` sans argument prend la valeur par défaut.

### Application du titre

Un hook s’exécute avant chaque prompt (`UserPromptSubmit`) et demande à Claude Code de renommer la conversation, comme le ferait `/rename`.

- Au premier prompt où un chantier est actif, atelier écrit son titre, même si Claude Code avait déjà nommé la conversation tout seul.
- Ensuite, il ne réécrit que si le titre courant est vide ou est encore le dernier titre qu’il a écrit : un titre donné à la main par `/rename` après cette première prise en main n’est plus remplacé. `/rename auto` (ou un renommage en `auto` dans l’app) rend le titre à atelier : la casse et les espaces autour sont ignorés, le titre est repris au prompt suivant (dès qu’un chantier est actif), puis de nouveau suivi jusqu’au prochain titre donné à la main. Une session ne peut donc pas garder le titre `auto` (hors fils de Projet).
- Un format invalide laisse le titre inchangé et affiche un message, une fois par conversation où un chantier est actif, tant que le format reste invalide ; le message revient si le format, redevenu valide, est de nouveau invalide.
- Une erreur inattendue ne bloque jamais le prompt.

atelier garde, dans `.atelier/session-titles.json`, le dernier titre écrit pour chacune des 50 sessions les plus récentes.

Dans un fil de Projet de claude.ai ou une session cloud, le renommage passe autrement : voir les [limites](./limites#le-titre-de-session).

## Branche après `/atelier:new`

`/atelier:new` crée la branche du chantier et laisse la copie de travail dessus. Avec un worktree par chantier, git refuse d’ouvrir cette branche dans un second worktree tant que le premier s’y trouve : l’option `switch_after_new` permet de revenir sur la **branche d’origine**, celle de `HEAD` au lancement de la commande.

C’est une option du plugin, réglée par `/plugin configure atelier` et valable pour tous les projets de l’utilisateur : elle ne passe pas par `.claude/atelier.json`.

| Valeur | Comportement quand `/atelier:new` a créé une branche |
|---|---|
| `rester` (défaut) | rester sur la branche créée |
| `revenir` | une fois la spec commitée, revenir sur la branche d’origine |
| `demander` | une fois la spec commitée, demander s’il faut rester ou revenir |

Les paramètres `--switch` (rester) et `--no-switch` (revenir) de `/atelier:new`, ou une demande équivalente en langage naturel, l’emportent sur l’option pour cet appel ; les deux ensemble sont refusés. Une valeur d’option inconnue est ignorée, avec un avertissement.

- Le retour est un `git switch` local, sans `stash` ni `--force`. Il a lieu après la tentative de push, que celle-ci ait réussi ou non.
- Sans branche créée (branche courante gardée), la branche ne change pas et aucune question n’est posée.
- Avec une `HEAD` détachée au lancement, ou si le `git switch` de retour échoue, la copie de travail reste sur la branche du chantier, qui est ouvert.
- Après un retour, la spec se retouche sur la branche du chantier (son worktree), où se lance aussi `/atelier:sign`.
- En [compagnon](../projet/compagnon), seul le dépôt du projet change de branche.

## Dépôt compagnon

Dans un [dépôt compagnon](../projet/compagnon), `.claude/atelier.json` est celui du compagnon, `workItemsDir` et `adrDir` sont relatifs à sa racine (toujours des chemins relatifs), et `branchFormat` et `commitFormat` y sont écrits explicitement : ils décrivent les conventions du dépôt du client (`null` si le client n’en a pas), pas celles des commits de documents, qui suivent toujours `docs(work-items): [<ID>] <description>`. `sensitivePaths` et `testPaths` s’appliquent aussi aux fichiers du client ; `freePaths` n’y vaut que s’il est déclaré explicitement.

Le registre `~/.claude/atelier/companions.json` (sous `CLAUDE_CONFIG_DIR` si elle est définie) associe des clés de remote à des chemins de compagnons ; la garde refuse son écriture par les outils d’édition de Claude Code partout où elle tourne (projet atelier, dépôt où atelier est muet, hors dépôt git, compagnon utilisable ou non, même en débrayage) ; une écriture par une commande (Bash, PowerShell), un terminal ou un script n’est pas vue par la garde. Seul l’utilisateur le modifie, à la main, ou par `/atelier:init` et `atelier companion register` (voir les [limites](../projet/compagnon#limites)).

## Le dossier `.atelier/`

Local, non versionné (ajouté au `.gitignore` par `/atelier:init` ; avec un compagnon, exclu dans le fichier d’exclusion de git de la copie de travail), protégé contre les outils d’édition de l’agent. Exception : un compagnon rangé sous `.atelier/` (`.atelier/companion/` par exemple) n’est pas de l’état local : c’est un dépôt git à part, versionné et poussé, dont les documents suivent les règles du compagnon (règle 3 de la garde) ; supprimer `.atelier/` le supprimerait. Il contient :

| Fichier | Rôle |
|---|---|
| `bypass.json` | Le débrayage en cours, avec sa branche et sa raison. |
| `gate.json` | L’état du contrôle de fin de tour : deux niveaux de vert, verts partiels, dernier blocage. `lastGreen` est le dernier état passé au niveau complet : partagé avec `atelier checks`, `close-check` et `set-status done`, qui ne relancent pas les contrôles sur cet état et l’écrivent, comme la fin de tour quand elle a tout lancé au complet et le [hook des contrôles lancés par l’agent](#controle-lance-par-l-agent). `lastAnyGreen` est le dernier état passé à n’importe quel niveau, réduit ou complet : la base de la liste des fichiers changés, et, avec une commande réduite valide déclarée, un état sur lequel la fin de tour ne relance rien. Un passage complet écrit les deux, un passage réduit seulement `lastAnyGreen`. `partialGreen` garde un état du code et les commandes complètes que l’agent y a lancées avec succès, tant qu’il en manque pour un vert complet. Supprimer `gate.json` force simplement le prochain lancement, au niveau complet. |
| `changed-files` | La liste des fichiers de code changés depuis `lastAnyGreen`, un chemin par ligne, écrite en fin de tour seulement quand une commande réduite est lancée ; son chemin absolu est donné par `ATELIER_CHANGED_FILES`. Elle peut dater d’un tour précédent : une commande la lit par la variable, jamais par son chemin. |
| `pointer.json` | Le pointeur : branche → chantier. Propre à la copie de travail, écrit par `atelier use` et `atelier move` ; c’est là que vit un fork (`use --here`). Le supprimer repart de zéro (le repli par `branch:` reconstruit l’essentiel). |
| `session-titles.json` | Le dernier titre de session écrit par atelier pour chacune des 50 sessions les plus récentes (voir [Titre de session](#titre-de-session)). Le supprimer fait reprendre le titre de chaque conversation au prochain prompt, y compris un titre donné par `/rename` ; pour une seule session, `/rename auto` suffit. |
| `gate-index` | L’index git temporaire qui sert à calculer l’état de l’arbre de travail. |
| `bump-index` | L’index git temporaire qui sert à `atelier bump-version` à comparer l’arbre avant et après la commande de montée. |

## En-tête de `spec.md`

| Champ | Valeurs | Modifié par |
|---|---|---|
| `id`, `type`, `title` | — | `/atelier:new` |
| `language` | `fr`, `en` (absent : `fr`) | Le template de spec, à l’ouverture ; l’utilisateur, en brouillon ; figé à la signature (voir [Langue des documents](#langue-des-documents)) |
| `status` | `draft`, `signed`, `done`, `abandoned` | `atelier sign`, `atelier set-status` |
| `signed_by`, `signed_at` | [nom de l’utilisateur](#nom-de-l-utilisateur), date | `atelier sign` |
| `done_at` | date | `atelier set-status done` |
| `delivered_at` | date d’enregistrement de la [livraison chez le client](../projet/compagnon#livraison-chez-le-client) (compagnon seulement) | `atelier record-delivery` |
| `tests_commit` | hash git : gel des tests de la tranche en cours | `atelier freeze-tests`, `atelier reopen-tests`, `atelier set-reviewed` (vidé au passage de tranche) |
| `slice` | numéro de la tranche en cours, ou `work-item` (revue du chantier) | `atelier freeze-tests`, `atelier set-reviewed` |
| `slice_tdd` | `yes` ou `no` : TDD en vigueur de la tranche en cours (vide à la revue du chantier) | `atelier check-plan`, `atelier set-reviewed`, `atelier set-tdd` |
| `slice_supervision` | `full`, `light`, `minimal` : niveau en vigueur de la tranche en cours ou de la revue du chantier (vide avant le plan accepté, absent d’un EPIC) | `atelier check-plan`, `atelier set-reviewed`, `atelier set-supervision` |
| `slice_base` | hash git complet : commit revu qui a clos la tranche précédente | `atelier set-reviewed` |
| `last_slice` | numéro de la dernière tranche revue | `atelier set-reviewed` |
| `reviewed_commit` | hash git complet : revue du chantier, ou de l’unique tranche | `atelier set-reviewed` |
| `reviewed_companion_commit` | hash git complet : commit du compagnon au moment de la revue (compagnon seulement, voir [Le dépôt compagnon](../projet/compagnon#les-commits-du-compagnon)) | `atelier set-reviewed` |
| `branch` | nom de la branche officielle du chantier | `atelier use` (seulement s’il est vide), `atelier move` |
| `branch_base` | [base](#branche-de-base) de ce chantier, sans le remote ; vide ou absent : la règle suivante s’applique | `/atelier:new`, sur demande ; après signature, par amendement |
| `epic_delivery` | `whole`, `by_lot` ou vide (`EPIC` seulement) | Le template de spec `EPIC`, en brouillon ; figé à la signature |

La liste des clés est fermée : s’y ajoutent `created_at`, `source`, `notion`, les `rel_*` et les traces de relecture (`spec_reviewed_at`, `tests_reviewed_at`, `overfit_checked_at`, `adrs_reviewed`).

::: warning
Toute autre clé rend la spec illisible, quel que soit le statut du chantier, clos compris, qu’elle soit vide, mal orthographiée ou propre à un usage personnel.
:::

Les commandes qui relisent une telle spec la traitent comme une [langue inconnue](#langue-inconnue), en nommant le fichier et la clé. Sur l’`EPIC`, la base de ses enfants qui n’en déclarent pas devient [indisponible](#base-indisponible). Les autres chantiers restent lus. Le retrait de la clé suit la [garde d’écriture](#garde-d-ecriture) ; les clés retirées par une version d’atelier sont dans les [mises à jour](./mises-a-jour).
