---
id: TEC-101
type: TEC
title: Calculs rendus par la CLI
status: done
branch: tec/TEC-101-calculs-rendus-cli
created_at: 2026-12-08
signed_by: Opack
signed_at: 2026-12-23
rel_parent: EPIC-61
rel_origin: TEC-51/F4
spec_reviewed_at: 2026-12-23
tests_reviewed_at: 2026-12-23
tests_commit: a58574e
slice: 1
overfit_checked_at: 2026-12-23
reviewed_commit: fa51ad87136852fa9e87964e060235433d60fbf4
done_at: 2026-12-23
---

# TEC-101 Calculs rendus par la CLI

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Les calculs que des skills refont encore en prose sont rendus par la CLI, ou disparaissent (écart à l'ADR 0026, qui remplace l'ADR 0002 ; suite TEC-51/F4) :
- `/atelier:sign` donne la suite en citant le `nextStep` de la CLI ;
- `atelier review-ids` liste les points reportés à reprendre dans la revue en cours, et numérote à la suite des identifiants déjà attribués dans la session (`--after`) ;
- `atelier status --json` donne les `AC` de la tranche en cours ;
- `/atelier:build` ne devine plus la prochaine tranche d'un `SPIKE` sans TDD : elle se nomme en argument.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
L'ADR 0026 veut que toute règle qui calcule un état ou une étape soit tenue par la CLI. Un calcul en prose ne s'exécute dans aucun test et peut diverger du code. État constaté sur `main` le 2026-12-23 :
- `/atelier:sign` (§4) choisit la suite selon le type et `tdd`, alors que `nextAction` (`lib/next-step.mjs`) la calcule déjà ; pour un EPIC, la prose mène à `/atelier:build`, la CLI à `/atelier:plan` ;
- `/atelier:review` (§2) fait chercher à l'agent, dans `review.md`, les points `reporté (tranche N)` à reprendre ; `waitingPoints` (`lib/review-points-validation.mjs`) applique déjà cette règle, mais ne la rend que mêlée aux autres raisons d'attente, sans intitulé ;
- `review`, `sign`, `build` et `adr` font continuer la numérotation « à la suite » par l'agent lors d'une requalification ou d'une relance, car `review-ids` ne lit que ce qui est déjà écrit ;
- `write-tests`, `build` et `review` font lire à l'agent les `AC` de la tranche dans `plan.md`, alors que `planSlices` (`lib/slices.mjs`) les lit déjà ;
- `build` prend « la prochaine tranche non faite » d'un `SPIKE` sans TDD, ce que rien n'enregistre.

TEC-102 réutilise le calcul des points reportés pour le refus de `set-reviewed`.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
**Dans le périmètre**
- `lib/review-points.mjs` : une seule fonction pure rend les points reportés à reprendre ; `review-ids` et `waitingPoints` l'utilisent, TEC-102 la reprendra.
- `lib/review-points.mjs` et `lib/cli/review-points.mjs` : clé `postponed` et option `--after`.
- `lib/slices.mjs` et `lib/cli/next-step.mjs` : clé `workItem.sliceCriteria` de `status --json`.
- Skills `sign`, `review`, `write-tests`, `build`, `adr` : la prose qui calcule est remplacée par l'appel à la commande.
- Agent `reviewer` (`agents/reviewer.md`) : il utilise les `AC` et les points à reprendre qu'on lui donne, sans les relire dans `plan.md` ni redire la règle des reports (SD4).
- Site : pages qui décrivent ces commandes et ces étapes (`reference/commandes.md`, `reference/nomenclature.md`, `cycle/`).

**Règles**
- *Points reportés à reprendre* : ceux dont la dernière occurrence dans `review.md` est reportée à une tranche. Revue de tranche : tranche visée inférieure ou égale à la tranche en cours. Revue du chantier, chantier à tranche unique et revue d'ensemble : quelle que soit la tranche visée, puisqu'aucune revue de tranche ne suivra. Aujourd'hui, un report vers une tranche au-delà de la dernière n'est signalé qu'à la clôture. `postponed` est calculé dans tous les cas d'après la tranche en cours, comme `open`, même hors d'une revue (spec non signée, revue enregistrée et à jour) ; `waiting` garde ses conditions actuelles (SD3). Même lecture que `close-check` : un traitement `reporté` qui nomme une tranche compte comme un report à cette tranche, même s'il cite aussi un autre chantier (SD8).
- *`--after <ID>[,<ID>…]`* : les identifiants déjà attribués dans la session et pas encore écrits, des huit séries (`RB`, `RD`, `SB`, `SD`, `OB`, `OD`, `AB`, `AD`). Ils s'ajoutent à ceux que la commande lit dans les fichiers. L'agent transmet la liste, la CLI calcule. L'option ne se passe que si des identifiants attribués ne sont pas encore écrits (SD2). `review-ids` refuse tout argument qu'elle ne connaît pas, au lieu de l'ignorer (SD1).
- *`sliceCriteria`* : chantier à plusieurs tranches, les `AC` que `plan.md` attribue à la tranche en cours ; tranche unique ou revue du chantier, tous les `AC` de la spec ; tranche absente du plan ou sans `AC`, liste vide, que les skills transmettent comme « aucun » (SD8) ; `null` pour un EPIC, un `SPIKE` sans TDD ou un chantier sans spec.
- *Suite de `/atelier:sign`* : le `nextStep` lu après la signature. Deux rappels restent en prose, sans remplacer cette suite (SD6) : conseiller en plus `/atelier:plan` si `nextCommand` ne la désigne pas et que le chantier est gros (jugement de l'agent) ; pour un `SPIKE`, rester dans le budget fixé.
- *`SPIKE` sans TDD dans `/atelier:build`* : la skill lit les tranches dans `plan.md` pour les lister ; aucune clé de la CLI n'est ajoutée pour cela, faute de cas réel (SD5).

**Hors périmètre**
- Les refus par les commandes (`set-reviewed`, `check-plan`, `/atelier:amend`) : TEC-102.
- Le suivi des tranches d'un `SPIKE` sans TDD : aucun cas réel.
- Enregistrer dans un fichier les points de relecture écartés : ils restent non tracés, comme aujourd'hui.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- `/atelier:build` sans argument s'arrête sur un `SPIKE` sans TDD dont le plan a plusieurs tranches, au lieu de choisir.
- `waiting` de `review-ids --json` peut signaler plus tôt un report vers une tranche inexistante. Celui qui valide ne change pas : hors revue de tranche, c'est toujours l'utilisateur.
- `review-ids --json` et `status --json` gagnent des clés, aucune n'est retirée ni renommée. Aucun format de document ne change.
- `atelier review-ids` sort en erreur sur un argument inconnu, qu'elle ignorait.
- EPIC-61 : son `AC-2` a été amendé le 2026-12-23 en conséquence : `/atelier:build` demande la tranche d'un `SPIKE` sans TDD au lieu de la déduire (SD7).

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
Vérifiés par des tests :
- AC-1 : Étant donné une revue de la tranche 2 et un `review.md` où la dernière occurrence de trois points est `reporté (tranche 1)`, `reporté (tranche 2)` et `reporté (tranche 3)`, quand on lance `atelier review-ids --json`, alors `postponed` liste les deux premiers dans l'ordre du fichier, chacun avec `id`, `title`, `section` et `slice` (la tranche visée), et pas le troisième ; la sortie texte les liste aussi.
- AC-2 : Étant donné un point reporté à une tranche puis repris plus bas avec un autre traitement, ou reporté vers un autre chantier ou vers les suites du bilan sans nommer de tranche, quand on lance `atelier review-ids --json`, alors `postponed` ne le contient pas ; `reporté (TEC-102, tranche 2)` y figure, comme un report à la tranche 2 ; sans aucun point à reprendre ou sans `review.md`, `postponed` est une liste vide.
- AC-3 : Étant donné la revue du chantier, un chantier à tranche unique ou la revue d'ensemble d'un EPIC, quand un point reste reporté à une tranche, quel que soit son numéro, alors `postponed` le liste, et `waiting` le signale tant que la revue n'est pas enregistrée ou qu'elle est obsolète ; une fois la revue enregistrée et à jour, ou sur une spec non signée, `postponed` reste calculé et `waiting` est vide.
- AC-4 : Étant donné un `review.md` dont le plus grand `RB` est `RB3`, quand on lance `atelier review-ids --after RB5,RD2 --json`, alors `next.RB` vaut 6 ; avec `--after RB2`, il vaut 4 ; une série absente de `--after` garde son numéro ; la règle vaut pour les huit séries et pour la sortie texte.
- AC-5 : Étant donné `--after` sans valeur (fin de ligne, ou suivi d'une autre option comme `--json`), un élément qui n'est pas un identifiant de point (`XX3`, `RB`, `5`, `rb5`, élément vide de `RB5,,RD2`), ou un argument inconnu, en trop ou répété (`--after=RB5`, `--afer RB5`, `--after RB5, RD2`, deux `--after`), quand on lance `atelier review-ids`, alors la commande sort en code 1, nomme ce qu'elle refuse et ne rend aucun numéro.
- AC-6 : Étant donné un chantier à plusieurs tranches, quand on lance `atelier status --json`, alors `workItem.sliceCriteria` liste les `AC` que `plan.md` attribue à la tranche en cours, une liste vide si le plan ne contient plus cette tranche, et tous les `AC` de la spec pendant la revue du chantier.
- AC-7 : Étant donné un chantier à tranche unique, avec ou sans `plan.md`, quand on lance `atelier status --json`, alors `workItem.sliceCriteria` liste tous les `AC` de la spec ; pour un EPIC, un `SPIKE` sans TDD ou un chantier sans spec, il vaut `null`.

Vérifiés en revue (prose), en comparant dans `review.md` la prose supprimée et le code qui la remplace, règle par règle (cadre d'EPIC-61) :
- AC-8 : Étant donné `/atelier:sign`, quand la spec est signée et commitée, alors la skill relit `atelier status --json` et cite son `nextStep`, sans règle qui choisit la suite selon le type ou `tdd` ; seuls restent les deux rappels du § 3.
- AC-9 : Étant donné les skills `review`, `sign`, `build` et `adr`, quand un point est requalifié, qu'une information devient un point ou qu'un sous-agent est relancé, alors elles demandent les numéros à `atelier review-ids`, avec `--after` si des identifiants attribués ne sont pas encore écrits, et ne disent plus à l'agent de continuer la numérotation ; `review` lit les points à reprendre dans `postponed`, et `agents/reviewer.md` reprend ceux qu'on lui donne, sans règle sur la tranche visée.
- AC-10 : Étant donné les skills `write-tests`, `build` et `review`, quand elles ont besoin des `AC` de la tranche en cours, alors elles les lisent dans `workItem.sliceCriteria`, pas dans `plan.md` ; `agents/reviewer.md` utilise les `AC` qu'on lui donne.
- AC-11 : Étant donné un `SPIKE` sans TDD, quand on lance `/atelier:build` sans nommer de tranche, alors, si `plan.md` en a plusieurs, la skill s'arrête, les liste et demande laquelle, sans en recommander une ; sinon elle continue. En fin d'étape, elle propose `/atelier:build <tranche>` pour une autre tranche au choix de l'utilisateur, ou `/atelier:close`. Aucune skill ne désigne plus la tranche suivante ou « non faite » d'un `SPIKE` sans TDD.
- AC-12 : Étant donné le site, quand on lit les pages qui décrivent ces commandes et ces étapes, alors elles correspondent au nouveau comportement, et `npm run build` passe dans `site/`.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Annuler le commit de fusion et monter la version du plugin : aucun fichier de chantier n'est écrit dans un nouveau format, il n'y a rien à migrer.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
