---
id: FEAT-47
type: FEAT
title: Conventions de branche et de commit déclarées
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: feat/FEAT-47-conventions-branche-commit
created_at: 2026-12-01
signed_by:
signed_at:
rel_parent: EPIC-14
rel_depends_on: FEAT-46
---

# FEAT-47 Conventions de branche et de commit déclarées

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Depuis FEAT-46 (lot 1 d'EPIC-14), atelier ne lit plus le nom de la branche ni les commits pour trouver le chantier actif. Mais il continue d'**écrire** et d'**exiger** ses propres conventions, en dur :
- `/atelier:new` crée une branche `<type>/<ID>-<slug>` dès qu'on part de la branche par défaut ;
- chaque skill écrit ses commits au format `<prefix>(<scope>): [<ID>] <description>` (`docs(work-items): [<ID>] spec draft`, `test(<scope>): [<ID>] add failing tests…`), ses fusions en `[<ID>] merge <branche>` et propose des PR titrées `[<ID>] <titre>` ; `lib/review.mjs` affiche lui aussi le format en dur ;
- `/atelier:review` et `/atelier:close` vérifient, à la lecture du `git log`, que chaque commit du chantier porte `[<ID>]`, et le reviewer le contrôle (point 8, « Livraison »).

Un dépôt client impose ses propres conventions (`feature/JIRA-123-…`, `JIRA-123: …` vérifié par un hook commitlint) ou n'en a aucune. Si on ne fait rien, atelier y produit des branches et des commits refusés ou étrangers, et y laisse sa marque (`[FEAT-12]`) : l'AC-4 d'EPIC-14 (aucune trace d'atelier chez le client) est inatteignable, et le lot 3 (dépôt compagnon) n'a pas de base.

Le besoin existe aussi dans un projet qui a adopté atelier mais garde ses habitudes de nommage.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Déclarer.** La configuration d'atelier (`.claude/atelier.json`) accepte deux clés facultatives, à côté de la future langue du projet :
- `branchFormat` : modèle du nom de branche d'un chantier, variables `<type>` (type en minuscules), `<ID>` et `<slug>` ;
- `commitFormat` : modèle du sujet de commit, variables `<prefix>`, `<scope>`, `<ID>` et `<description>`.

Clé absente : la convention d'atelier, `<type>/<ID>-<slug>` et `<prefix>(<scope>): [<ID>] <description>`, si bien que rien ne change dans un projet existant. Clé à `null` : aucune convention ; atelier ne crée aucune branche de lui-même (il propose de rester sur la branche courante ou demande un nom), et ne vérifie aucun sujet de commit (il écrit alors `<description>` seule). Une variable inconnue ou un modèle qui ne donne pas un nom de branche valide est une erreur de configuration, signalée avec les variables possibles.

**Exposer.** `atelier status --json` donne les deux conventions résolues (valeur déclarée, ou défaut, ou `null`) : les skills les lisent là, plutôt que de recopier un format.

**Appliquer.**
- `/atelier:new` propose de **rester sur la branche courante** ou de **créer une branche au format déclaré** ; depuis la branche par défaut, il crée la branche au format (jamais de brouillon sur la branche par défaut) ou, sans `branchFormat`, demande un nom.
- Les messages de commit écrits par les skills (`new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`) et par la CLI (`lib/review.mjs`) suivent `commitFormat`. Le scope des commits de documents reste `docs(work-items)` (nom fixe, `FIXED_NAMES`) : c'est une valeur de `<scope>`, pas un format.
- Le titre de PR proposé par `/atelier:close` suit lui aussi `commitFormat` (description = titre du chantier), parce qu'une fusion par squash en fait le sujet du commit livré.
- Les fusions que les skills demandent (branche par défaut ou d'intégration dans une branche) gardent le message par défaut de git et ne sont pas vérifiées.

**Vérifier.** Une commande `atelier check-commits` liste les commits du chantier (premier parent depuis sa base, commits de fusion exclus) dont le sujet ne suit pas `commitFormat`, et sort en erreur s'il y en a ; sans `commitFormat`, elle n'en signale aucun. `/atelier:review` et `/atelier:close` s'appuient sur elle au lieu de compter les `[<ID>]` à la main, et le reviewer contrôle la conformité au format déclaré (rien s'il n'y en a pas).

**Documenter.** La section « Process (atelier) » écrite par `/atelier:init` cite les conventions déclarées (et `atelier check-process` les attend), `/atelier:init` mentionne les deux clés, et le site explique comment les déclarer.

**Hors périmètre.**
- Le nom de la branche d'intégration d'un EPIC (`epic/<ID>-<slug>`) : atelier le calcule lui-même pour trouver la base d'un enfant (cadre d'EPIC-14), il ne suit pas `branchFormat`.
- Une variable pour un identifiant externe (ticket client `JIRA-123`) : sans `<ID>` dans le modèle, l'utilisateur reste sur une branche qu'il a nommée lui-même.
- Le trailer `Atelier-Bypass:` des commits en débrayage, et l'emplacement des commits de documents dans un dépôt compagnon (lot 3).
- La réécriture des commits existants qui ne suivraient pas une convention déclarée après coup.
- Les identifiants lus par `atelier next-id` dans les sujets de commit (`[<ID>]`) : inchangés.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Nouveau domaine pur `lib/conventions.mjs` : défauts, validation d'un modèle, construction d'un nom de branche ou d'un sujet, test d'un sujet contre un modèle (variables autres que `<ID>` : texte non vide sur une ligne ; `<ID>` : l'identifiant exact du chantier). Entrées / sorties dans `lib/cli/conventions.mjs` (`check-commits`, lecture du `git log`), table de `lib/cli.mjs`.
- `DEFAULT_CONFIG` (`lib/common.mjs`) reçoit les deux défauts ; `atelier status --json` les expose ; `lib/review.mjs` (indication de commit) construit le sujet par la convention.
- La base de `check-commits` est celle de la revue : `baseBranch`, prise dans la référence la plus avancée entre locale et distante pour une branche d'intégration (comme `set-reviewed`).
- `atelier check-process` et `templates/process.md` : la ligne des commits et de la branche se lit avec les conventions déclarées, comme `docs/work-items` est déjà remplacé par `workItemsDir`.
- Skills et agent touchés : `new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`, `init`, `agents/reviewer.md` ; règle `[<ID>] merge …` de FEAT-21 retirée des skills (`new`, `review`, `close`).
- Site : pages qui citent les formats en dur (`fondations/chantier.md`, `cycle/intention.md`, `cycle/signature.md`, `cycle/revue.md`, `cycle/cloture.md`, `reference/commandes.md`) et la page de configuration.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné une configuration sans `branchFormat` ni `commitFormat`, quand on lit `atelier status --json`, alors il donne `<type>/<ID>-<slug>` et `<prefix>(<scope>): [<ID>] <description>`.
- [ ] AC-2 : Étant donné `"branchFormat": "feature/<ID>-<slug>"` et `"commitFormat": "<ID>: <description>"`, quand on lit `atelier status --json`, alors il donne ces deux modèles ; avec une clé à `null`, il donne `null` pour elle.
- [ ] AC-3 : Étant donné un modèle qui contient une variable inconnue (`<ticket>`), ou un `branchFormat` qui ne donne pas un nom de branche valide pour git (espace, `..`), quand une commande lit la convention, alors elle sort en erreur en nommant le modèle fautif et les variables possibles.
- [ ] AC-4 : Étant donné `branchFormat` `feature/<ID>-<slug>`, le chantier `FEAT-12` et le slug `export-csv`, quand on construit le nom de branche, alors on obtient `feature/FEAT-12-export-csv` ; `<type>` vaut le type en minuscules (`fix` pour un FIX).
- [ ] AC-5 : Étant donné `commitFormat` `<ID>: <description>`, quand on construit le sujet du commit de brouillon de `FEAT-12`, alors on obtient `FEAT-12: spec draft` ; avec le format par défaut, `docs(work-items): [FEAT-12] spec draft` ; sans convention (`null`), `spec draft`.
- [ ] AC-6 : Étant donné le format par défaut et le chantier `FEAT-12`, quand on teste les sujets `feat(cli): [FEAT-12] add export`, `feat(cli): [FEAT-13] add export`, `feat: [FEAT-12] add export`, `feat(cli): [FEAT-12] ` et `feat(cli): [FEAT-120] add export`, alors seul le premier est conforme.
- [ ] AC-7 : Étant donné un chantier dont la branche porte, depuis sa base, des commits conformes, un commit non conforme et une fusion de la branche par défaut au message par défaut de git, quand on lance `atelier check-commits`, alors il liste le seul commit non conforme (hash court et sujet), rappelle le format attendu et sort en erreur ; les commits apportés par la fusion ne sont pas lus.
- [ ] AC-8 : Étant donné `commitFormat` à `null`, ou une branche dont tous les commits du chantier sont conformes, quand on lance `atelier check-commits`, alors il ne signale rien et sort sans erreur.
- [ ] AC-9 : Étant donné un `commitFormat` déclaré, quand `/atelier:review` affiche l'indication de commit de la revue, alors le sujet proposé suit ce format.
- [ ] AC-10 : Étant donné un projet aux conventions déclarées dont la section « Process (atelier) » du `CLAUDE.md` cite ces conventions, quand on lance `atelier check-process`, alors il ne signale aucune ligne absente ; avec une section qui cite encore les formats par défaut, il signale la ligne des commits (et celle de la branche) comme absentes.
- [ ] AC-11 : Étant donné les skills et l'agent reviewer, quand on les relit, alors aucun ne recopie un format de branche ou de commit en dur : `new` propose de rester sur la branche courante ou d'en créer une au format déclaré (et ne crée rien de lui-même sans convention de branche), les commits et le titre de PR suivent la convention lue dans `atelier status --json`, les fusions gardent le message par défaut de git, `review` et `close` s'appuient sur `atelier check-commits`, et le reviewer contrôle le format déclaré (rien s'il n'y en a pas). Vérifié en revue, hors test.
- [ ] AC-12 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et explique les deux clés (défauts, `null`, variables), le choix offert par `/atelier:new` et `atelier check-commits` ; plus aucune page ne présente `<type>/<ID>-<slug>` ni `[<ID>]` comme une obligation. Vérifié par le build et en revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : les modèles viennent d'un fichier commité du projet ; ils ne servent qu'à construire des chaînes et des expressions régulières dont le texte littéral est échappé, et le nom de branche passe en argument à git (jamais par un shell).
- Performance : un `git log` sur les commits du chantier (quelques dizaines) ; négligeable.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : N/A, aucune donnée lue hors des sujets de commit du chantier.
- Compatibilité : sans clé déclarée, comportement et messages identiques à aujourd'hui, sauf les fusions demandées par les skills (message par défaut de git au lieu de `[<ID>] merge …`) ; Node ≥ 20, aucune dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
- Dépôts jetables des tests existants (`test/helpers.mjs`), avec `.claude/atelier.json` portant ou non les deux clés.
- Formats de référence : `feature/<ID>-<slug>` et `<ID>: <description>` (style client), défauts d'atelier, `null`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
