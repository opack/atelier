# Plan : FEAT-152 Choisir la branche de base d'un projet, d'un EPIC et d'un chantier

## Approche
Séparer les deux rôles de la « branche par défaut » : la base (`projectBase`) et la branche interdite de push ou de rattachement (`protectedBranches`). La base d'un chantier se calcule une fois par commande, en étendant `workItemBase` et `baseRefOf`, puis se transmet aux appelants avec son origine, sa ref ou son erreur, et les refs à exclure de la revue. La branche d'un EPIC `whole` se lit par une fonction passée en paramètre : version officielle pour les commandes qui agissent ou jugent, versions déjà lues pour les affichages et les hooks de chaque tour. `deliveryOf` dit où un chantier est livré ; `ready`, `overview` et `branches` s'en servent.

## Fichiers et couches touchés
- `plugins/atelier/lib/header.mjs` (nouveau) : problèmes d'en-tête ; la liste des clés connues est dans `spec-fields.mjs`, venu de `main` ; reçoit `headerProblem` et `headerProblemMessage` de `slices.mjs`.
- `plugins/atelier/lib/` (logique pure) : `integration`, `slices`, `remote`, `write-guard`, `spec`, `close`, `ready`, `overview`, `problems`, `problems-epic-plans`, `branches`, `pointer`, `pointer-move`, `work-item-facts`, `delivery`, `history`, `check-merge`, `overview-page-texts`.
- `plugins/atelier/lib/cli/` (entrées / sorties) : `integration`, `identifiers`, `slices`, `review`, `review-measures`, `tdd`, `new-tests`, `conventions`, `decisions`, `version-bump`, `close`, `check-merge`, `spec`, `language`, `ready`, `overview`, `problems`, `branches`, `next-step`, `remote-command`, `pointer-move`, `pointer-use`, `pointer-official`, `follow-ups`, `delivery`, `history`, `stop-hook`.
- `plugins/atelier/types/` : contrats `index`, `overview` (`schemaVersion` 7) et `branches`.
- `plugins/atelier/templates/spec-epic.md` et `templates/en/spec-epic.md` : `epic_delivery`.
- `plugins/atelier/skills/` : `new`, `plan`, `review`, `close`, `write-tests`, `follow-ups`, `use`, `move` ; `agents/reviewer.md`.
- `plugins/atelier/test/` : jeux de données et tests par domaine.
- `site/`, `README.md`, `CLAUDE.md` : documentation.
- `docs/work-items/` : specs des EPIC 14, 40, 50, 55, 61, 68, 73, 97, 131 et 135 ; 111 specs closes.

## Tranches

### 1. Rupture de format : `epic_delivery` remplace `integration_branch`, clé d'en-tête inconnue refusée partout, dix specs converties

| Champ       | Valeur                            | Détail                                           |
|-------------|-----------------------------------|--------------------------------------------------|
| AC couverts | AC-10, AC-15, AC-16, AC-23, AC-24 |                                                  |
| TDD         | oui                               |                                                  |
| Supervision | light                             | niveau choisi par l’utilisateur pour ce chantier |

- AC-10 pour `epic_delivery` seulement ; AC-23 pour la lecture, sans la base des enfants.
- Donner dès cette tranche un `branch:` explicite aux EPIC des jeux de données : la tranche 3 en dépend, et les tests existants ne se modifient plus librement ensuite.
- Garder le nom interne `hasIntegrationBranch`.
- Conversion des specs après l'acceptation de l'ADR 0080 et l'accord de l'utilisateur sur le diff complet, en un seul commit au sujet de FEAT-152.
- Après la fusion de la 0.60 : `tdd` et `supervision` comptent comme clés inconnues, chantiers clos compris ; 111 specs closes converties dans un commit à part.

### 2. Base du projet (`branchBase`), base du chantier (`branch_base`) et chaîne des ancêtres

| Champ       | Valeur                                                 | Détail |
|-------------|--------------------------------------------------------|--------|
| AC couverts | AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-10, AC-23 |        |
| TDD         | oui                                                    |        |
| Supervision | light                                                  |        |

- AC-10 pour `branch_base` ; AC-23 pour la base des enfants d'un EPIC illisible.
- `list --ready` signale dès cette tranche une base indisponible (AC-3, AC-23), sans juger dans une autre branche ; le jugement des dépendances dans `branch_base` reste en tranche 5.
- Deux commits de code : `branchBase`, puis `branch_base`. Même coupure si la tranche doit être scindée, à décider avant de la commencer.

### 3. EPIC `whole` : base des enfants lue dans son `branch` officiel ; seule la fusion de la base du chantier laisse la revue à jour

| Champ       | Valeur                            | Détail |
|-------------|-----------------------------------|--------|
| AC couverts | AC-12, AC-13, AC-14, AC-15, AC-22 |        |
| TDD         | oui                               |        |
| Supervision | light                             |        |

- Le plan d'un EPIC `by_lot` se lit dans la base de cet EPIC.
- RD5 : `close-check` conseille de fusionner la base du chantier, plus la branche par défaut (`relations.mjs`).

### 4. Contrôles de `branch_base`, `atelier base --branch-base`, branches protégées (`remote`, `move`, `use`, `close-follow-up`)

| Champ       | Valeur                                 | Détail |
|-------------|----------------------------------------|--------|
| AC couverts | AC-8, AC-9, AC-11, AC-17, AC-18, AC-27 |        |
| TDD         | oui                                    |        |
| Supervision | light                                  |        |

- AC-11 pour la valeur rendue par la CLI.
- Le motif `default-branch` d'`atelier remote` devient `protected-branch`, aussi dans les skills `new`, `use` et `move`.
- RD6 : protéger du shell le nom de branche dans les commandes `git fetch` et `git merge` proposées (`integration.mjs`).

### 5. Livraison dans `list --ready`, `overview` et `list --problems`

| Champ       | Valeur                            | Détail                                  |
|-------------|-----------------------------------|-----------------------------------------|
| AC couverts | AC-19, AC-21, AC-23, AC-28, AC-29 | AC-23 pour les corrections de la fusion |
| TDD         | oui                               |                                         |
| Supervision | light                             |                                         |

- En premier, trois corrections de la fusion de `main` (`53be232`), trouvées par sa relecture, tests d'abord :
  - `write-guard.mjs` (`specWriteRefusal`) : sur une spec signée à clé inconnue, l'entrée d'amendement ajoutée par une première édition, puis le retrait de la clé par une seconde, sont aujourd'hui refusés tous les deux. Accepter aussi l'édition qui laisse l'en-tête inchangé et ne fait qu'ajouter une entrée à la fin d'« Amendements », quand la clé inconnue est le seul problème ; l'ordre inverse reste refusé. Test : deux `Edit` successifs, face à la version commitée.
  - `cli/integration.mjs` (`workItemBaseOf`) : un plan illisible rend la base indisponible, avec le motif `spec-unreadable`. N'y juger que l'en-tête de la spec. Test : spec saine et plan mal formé.
  - Messages sur une clé inconnue (`write-guard`, `cli/language`, `check-merge`, `status`) : dire de la retirer, par une entrée d'amendement si la spec est signée, et nommer toutes les clés dans `status` ; garder « seul l'utilisateur » pour une valeur invalide.
- RD4 : dire dans la sortie normale de `list --ready` que des chantiers ne sont pas jugés, même quand la liste n'est pas vide.
- OD16 : `list --problems` dit que le plan d'un EPIC n'est pas vérifié quand sa base déclarée est indisponible.
- Accorder les messages quand un parent est introuvable et que `branchBase` est absente du dépôt : ils se contredisent.
- Livraison en compagnon (FEAT-146, ADR 0078) : la preuve se cherche aujourd'hui dans la seule branche par défaut du client ; la chercher dans la branche de livraison du chantier, avec un ADR qui remplace le 0078.
- `schemaVersion` d'`overview --json` : partir de 6, valeur de `main`.
- Ajouté en cours de tranche (surapprentissage) : `overview` signale une `branchBase` illisible dans les deux modes (OB1), et l'historique en compagnon la prend pour référence (OD21).

### 6. `atelier branches` : preuve cherchée dans la branche de livraison, branches protégées gardées

| Champ       | Valeur                                  | Détail                                |
|-------------|-----------------------------------------|---------------------------------------|
| AC couverts | AC-3, AC-20, AC-23, AC-26, AC-28, AC-29 | AC-3 et AC-23 : `atelier branches` seul |
| TDD         | oui                                     |                                       |
| Supervision | light                                   |                                       |

- Le motif `default-branch` d'`atelier branches` devient `protected-branch` : `branches.test.mjs` et `branches-git.test.mjs` rouverts (voir `decisions.md`).
- `branchBase` introuvable ou invalide : `atelier branches` refuse de juger, code `no-reference`. Enfant clos d'un EPIC illisible : branche gardée.

### 7. Skills et `reviewer` ; retrait du champ `defaultBranch` d'`atelier base --json`

| Champ       | Valeur       | Détail |
|-------------|--------------|--------|
| AC couverts | AC-11, AC-30 |        |
| TDD         | oui          |        |
| Supervision | light        |        |

- Testés : le retrait du champ `defaultBranch`, le champ `from` de `review-measures` et le champ `project.protected` d'`atelier remote --json` ; les textes se vérifient en revue.
- `review-measures` : le champ `from` d'une fusion vaut `base-branch` pour celle de la base du chantier, à la place de `default-branch`.
- `new` : ne pas garder une base déclarée comme branche courante (§3), retirer le remote du nom demandé, et dire « branche protégée » au §7 ; `follow-ups` (§4) : même refus, et retrait du suivi.
- `new` et `close` : les quatre erreurs d'une base d'EPIC, et la branche que déclare l'EPIC à la place d'`epic/<ID>-<slug>`.
- Textes des skills et des agents venus de `main` (0.57 à 0.60) qui disent encore `integration_branch` ou « branche par défaut » : les reprendre aussi.
- `amend` : citer `epic_delivery` parmi les champs figés (§1), et dire quoi faire d'une spec close à clé inconnue, que son §0 refuse.

### 8. Site, `README.md`, `CLAUDE.md` et « Mise à jour vers X.Y »

| Champ       | Valeur | Détail                                               |
|-------------|--------|------------------------------------------------------|
| AC couverts | AC-25  |                                                      |
| TDD         | non    | textes vérifiés en revue, construction du site en CI |
| Supervision | light  |                                                      |

- OD19 : dire que la protection au push suppose que `push.default` ne vaut pas `upstream`.
- Dire qu'un chantier ouvert sur `dev` avant `branchBase: "dev"` se déplace par `atelier move` ; `commandes.md` : motif `protected-branch` et option `--branch-base`.
- Ajouter `branchBase` à `DEFAULT_CONFIG`, « sans le remote » ; documenter les motifs `base-invalid`, `base-missing`, `spec-unreadable`, `ambiguous` et `epic-branch-empty`, et dire que toute clé personnelle d'en-tête rend la spec illisible.
- Pages à reprendre : `fondations/types.md`, `fondations/chantier.md`, `agent/autopilot.md`, `reference/{configuration,limites,commandes}.md`.
- Commentaires du code et skill `plan` qui citent encore les ADR remplacés 0028, 0029, 0041, 0045, 0050, 0075, 0076 et 0077.
- « Mise à jour vers X.Y » : les specs closes de chaque projet, compagnons compris, sont à convertir ; donner les clés à retirer et l'entrée d'amendement.
- `configuration.md` et `amendement.md` : la liste fermée des clés et les champs figés disent encore `integration_branch`, et que les chantiers clos ne sont pas lus.
- « Mise à jour vers X.Y » et ADR 0080 : `integration_branch: yes` se remplace à la main par `epic_delivery: whole` et ne se retire jamais seule, car l'EPIC passerait en `by_lot` et ses enfants changeraient de base. Nuancer la phrase de l'ADR « rien de ce qu'atelier lit ne change ».
- Écrire au bilan la suite « convertir EPIC-85 et EPIC-94 » (voir `decisions.md`, 2027-01-01).
- RD15 (AC-24) : juste après la prochaine fusion de `main`, vérifier toutes ses specs et convertir celles qui gardent une clé inconnue, FEAT-132 (`tdd`, `supervision`) au moins ; diff accepté par l'utilisateur.
- Livraison : `projet/compagnon.md` (preuve cherchée dans la branche par défaut) ; `commandes.md` : `schemaVersion` 7, cause `base-not-found`, avertissement `epic-base-unavailable`, sens de `delivered` et `awaitingDelivery`. « Mise à jour vers X.Y » : `schemaVersion` 6 → 7.
- `atelier branches --json` : `schemaVersion` 1 → 2, motif `protected-branch` à la place de `default-branch`, motif `base-not-found` ajouté, à annoncer aussi dans « Mise à jour vers X.Y » ; `commandes.md` dit encore que le statut et la preuve se lisent sur la branche de référence.
- Contrats de la tranche 7 : retrait de `defaultBranch` (`base --json`), `from` à `base-branch` (`review-measures --json`), `project.protected` (`remote --json`).
- `site/cycle/cloture.md` et `site/cycle/revue.md` : la base et la cible de PR se lisent dans `atelier base --json` (RB2).
- `site/cycle/cloture.md`, clôture d'un SPIKE : ne pousser que la branche d'un EPIC livré d'un bloc, une base protégée revient à l'utilisateur (RB3) ; la base du SPIKE est celle du chantier.
- `templates/process.md`, sa version `en/` et `CLAUDE.md` : l'autorisation de pousser exclut toute branche protégée. `review-measures` exige désormais la configuration.

## Preuves ponctuelles
Aucune.

## Risques et points d'attention
- Tranche 1, clé connue oubliée, qui rendrait illisibles des specs valides : invariant durable « toute clé des templates est connue », et lecture de toutes les specs du dépôt.
- Tranche 3, `refsToExclude` : une exclusion en trop laisse passer du code non relu ; relire ligne à ligne.
- Tranche 4, push : une branche locale d'un autre nom qui suit une branche protégée ne rend aucun push vers elle ; relire ligne à ligne.
- Tranche 6, suppression par `-D` : sans preuve dans la bonne branche, la branche est gardée ; relire ligne à ligne.
- Branche créée depuis `origin/dev` sans `--no-track` : son rattachement est refusé. Le message donne `git branch --unset-upstream`, et `/atelier:new` crée la branche avec `--no-track`.
- Tests figés à rouvrir avec l'accord de l'utilisateur : repli `epic-directory-not-found` (tranche 3), branche d’intégration nommée d’après le dossier (`problems-epic-plans-base.test.mjs`, FEAT-89 AC-19, inverse d’AC-12 ; titre « déduite de son dossier » d’`integration.test.mjs`, FEAT-21 AC-4) (3), motif `default-branch` (4), `schemaVersion` (5), champ `defaultBranch` (7).
- Appels git : les grouper par base distincte et passer l'index déjà lu.
- Cycles d'import entre `integration`, `slices`, `header` et `list-versions` : passer des données ou des fonctions, sans import croisé.
- `lib/pointer.mjs` est proche de 400 lignes : une scission est probable en tranche 4.
- Le plugin actif est celui de `main` (ADR 0008) : éprouver la branche avec `claude --plugin-dir ./plugins/atelier`.
