---
id: FEAT-147
type: FEAT
title: Le plan porte la conduite du chantier : plan obligatoire, TDD et supervision par tranche
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/gifted-edison-wd9dvg
created_at: 2026-12-27
signed_by:
signed_at:
rel_parent: EPIC-68
rel_replaces: FEAT-132
---

# FEAT-147 Le plan porte la conduite du chantier : plan obligatoire, TDD et supervision par tranche

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

La spec dit ce qui est attendu ; le plan dit comment on s'y prend. Deux réglages de conduite vivent pourtant dans la spec signée : le TDD du chantier (`tdd`) et la supervision (`supervision`). L'utilisateur les choisit donc avant toute conception, quand il connaît le moins le travail à faire, et doit amender le contrat pour changer la supervision : FEAT-111 est ainsi passé de `full` à `light` à partir de sa tranche 3, FEAT-114 avant sa conception.

Le plan n'est obligatoire que pour `FEAT`, `REF` et `EPIC`. Sans lui, ces réglages n'ont pas d'autre place que la spec, et les skills portent partout l'exception « ou la spec, sans plan ».

FEAT-132 (supervision par tranche) réglait une partie du problème, mais gardait un niveau de chantier dans la spec. Ce chantier le remplace et reprend ses décisions encore valables.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Principe.** La spec ne porte plus aucun réglage de conduite. Tout chantier a un plan, et chaque tranche y déclare son TDD et sa supervision. Le cycle est le même pour tous les types : spec, signature, plan, tranches, revue, clôture. Seul l'`EPIC` diffère : il se découpe en chantiers.

**Plan obligatoire.** Après la signature, l'étape suivante est toujours `/atelier:plan`, `FIX`, `TEC` et `SPIKE` compris. Tant que `atelier check-plan` n'a pas accepté le plan, la garde refuse d'écrire du code ou des tests. Il n'y a pas de plan allégé ni de second chemin : le planner est toujours lancé.

**Planner.** Il découpe selon deux règles : chaque tranche a un périmètre raisonnable, en volume et en responsabilité ; à cette condition, il y en a le moins possible. Il ne découpe jamais dans le seul but de donner un autre niveau de supervision ou un autre TDD. Pour un changement microscopique (un texte, une couleur), `/atelier:plan` le lance avec un effort faible et l'annonce ; l'argument de la commande, puis l'option de l'utilisateur, restent prioritaires. Si le planner constate un travail plus gros que prévu, il le dit et la skill le relance à l'effort normal.

**Niveau souhaité.** `/atelier:plan [full|light|minimal]` reçoit l'intention de l'utilisateur ; sans argument, c'est le défaut du projet (clé `supervision` de `.claude/atelier.json`), sinon `full`. Ce niveau règle la conduite de la conception elle-même et sert de direction au planner. Il n'est écrit nulle part : une reconception le redemande de la même façon.

**Niveau de chaque tranche.** Le planner propose, pour chaque tranche, le niveau qu'il estime juste. Chaque entrée du plan le déclare (« Supervision : full », `light` ou `minimal`), à côté du TDD. Une tranche dont le niveau s'écarte du niveau souhaité, plus souple ou plus strict, porte sa raison entre parenthèses. `/atelier:plan` montre ces écarts à part et demande l'accord de l'utilisateur, même en `minimal`. En `minimal` sans écart, le plan est validé sans question.

**Niveau en vigueur.** Une tranche suit le niveau que le plan lui déclare, du début de l'écriture des tests à la validation de sa revue. La revue du chantier suit le niveau le plus strict de ceux déclarés au plan ; l'utilisateur la valide toujours. Du plus strict au plus souple : `full`, `light`, `minimal`. Pour un chantier à tranche unique, la revue unique suit le niveau de sa tranche, et l'utilisateur la valide aussi.

**Débrayer la tranche en cours.** `atelier set-supervision <niveau> [raison]` change le niveau de la seule tranche en cours. La suivante reprend celui de son entrée au plan, et le plan garde ce qui était prévu. Seul l'utilisateur décide de ce changement, plus strict ou plus souple ; l'IA peut le proposer. Pour une tranche à venir, on modifie son entrée au plan, avec son accord aussi.

**Écart au plan.** Modifier l'entrée d'une autre tranche (découpage, périmètre, AC, TDD) suit le plus strict du niveau de la tranche en cours et de celui de la tranche modifiée. Une tranche `minimal` ne permet donc pas à l'IA de réécrire seule une tranche `full`.

**TDD.** Le TDD ne se décide plus à l'ouverture. Le planner le propose par tranche, avec la raison de chaque tranche qui livre du code sans TDD ; il est décidé avec le plan, donc par l'IA en `minimal`. Elle peut écarter le TDD sur tout le chantier si elle le motive : ces tranches figurent au dossier de décisions. `atelier set-tdd` ne change plus que la tranche en cours.

**Traces.** Un changement par `set-supervision` ou `set-tdd` s'inscrit dans `decisions.md`, plus dans les amendements : la spec n'a pas changé. Il ne périme aucune revue et ne fait pas de la tranche une tranche reprise.

**Dossier de décisions.** La revue du chantier le présente dès qu'une tranche a été menée, même en partie, en `minimal`, y compris après un retour à un niveau plus strict. La CLI dit lesquelles.

**`SPIKE`.** Il suit le même cycle : plan, tranches, revue, autopilot. Sa revue n'est plus facultative. Son code reste jetable et se retire avant la clôture.

**Site.** Le cycle et son schéma montrent un seul parcours. La page de la supervision s'ouvre sur un tableau « Quand intervient l'utilisateur » (moments du cycle en lignes, niveaux en colonnes), puis dit quel niveau choisir selon l'intention : ne revenir que pour la validation finale (`minimal`), être disponible pour les décisions (`light`), garder le contrôle (`full`). La répartition détaillée vient ensuite, comme référence. Les formules qui renvoient à un état antérieur (« comme avant la supervision réglable ») disparaissent.

**Rupture de format** (ADR 0037). Les champs `tdd` et `supervision` de la spec ne sont plus lus. Un chantier ouvert qui les porte est signalé, avec la marche à suivre : les retirer (par amendement si la spec est signée), puis compléter ou écrire le plan. Ni un chantier clos ni un `EPIC`, où `tdd` n'a jamais eu d'effet, ne sont concernés.

**Hors périmètre** : le contenu des trois niveaux, hors ce qui est dit ci-dessus ; un quatrième niveau ; un niveau par étape dans une tranche ; un niveau pour un `EPIC` ou ses lots, conduits comme en `full` ; un argument de niveau pour `/atelier:autopilot`, qui lance `/atelier:plan` au défaut du projet ; le modèle et l'effort par tranche et la nouvelle forme des tranches (FEAT-134) ; la conversion automatique des chantiers ouverts.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **État appliqué** : comme `slice_tdd`, le niveau en vigueur s'écrit dans l'en-tête de la spec par la CLI seule (ADR 0003), à `check-plan` pour la tranche 1, à `set-reviewed` pour les suivantes et pour la revue du chantier. Il porte un autre nom que `supervision`, dont le sens change (ADR 0037). Un second champ garde les tranches menées en `minimal`. Tous deux rejoignent `COMMAND_SPEC_FIELDS` (`lib/write-guard.mjs`).
- **Code à simplifier** : `resolveSupervision` et `checkSpecParts` (`lib/spec.mjs`), `effectiveTdd`, `testDrivenPhase`, `setTddUpdate` (`lib/tdd.mjs`), `needsPlan` (`lib/next-step.mjs`), `isSpikeWithoutTdd` et le modèle `none` de `sliceState` (`lib/slices.mjs`), `isReviewExempt` (`lib/close.mjs`), l'arrêt `spike-without-tdd` (`lib/autopilot.mjs`).
- **Tranche unique** : son TDD et son niveau s'écrivent dans l'en-tête comme pour toute tranche ; `checkPlanValues` le fait déjà pour le TDD.
- **Vocabulaire** : segment « Supervision » et entrées de `decisions.md`, dans chaque langue (`lib/vocabulary.mjs`) ; valeurs en anglais (ADR 0057).
- **Skills et agents** : `new` (plus de question TDD ni de supervision), `sign` (plus d'annonce de niveau), `plan`, `write-tests`, `build`, `review`, `amend`, `close`, `autopilot` ; agents qui citent « la spec, sans plan ». Templates de spec et de plan, `fr` et `en`.
- **ADR** : le 0063 et le 0064 sont à remplacer. Le 0063 écartait de confier à l'IA le TDD du chantier en `minimal` : l'utilisateur revient sur ce choix. EPIC-68 dit que le niveau est un champ de la spec figé à la signature : à amender avant la clôture.
- **Ce dépôt** : le plugin actif est celui de `main` (ADR 0008), ce chantier se mène donc à l'ancien format, avec `tdd` et `supervision` dans sa spec. Les chantiers ouverts sont à reprendre après la fusion.
- **FEAT-134** (brouillon) change la forme des tranches et s'appuie sur FEAT-132 : à reprendre après celui-ci.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

**Plan obligatoire**
- [ ] AC-1 : Étant donné un chantier signé de n'importe quel type, sans plan, quand on lance `atelier status --json`, alors `nextCommand` vaut `/atelier:plan`.
- [ ] AC-2 : Étant donné un chantier signé, hors EPIC, dont le plan est absent ou n'a pas été accepté par `atelier check-plan`, quand l'agent écrit un fichier de code ou de test, alors la garde refuse et renvoie à `/atelier:plan` ; une fois le plan accepté, elle applique les règles de la tranche en cours.
- [ ] AC-3 : Étant donné un `SPIKE` signé dont une tranche est sans TDD, quand il avance, alors ses tranches se succèdent comme celles des autres types, `atelier close-check` exige sa revue, et l'autopilot le mène.

**Déclaration au plan**
- [ ] AC-4 : Étant donné un plan, hors EPIC, dont une tranche ne déclare pas sa supervision, la répète ou lui donne une autre valeur que `full`, `light` ou `minimal`, quand on lance `atelier check-plan`, alors la commande refuse en nommant la tranche et les valeurs admises ; une raison entre parenthèses après la valeur est acceptée, y compris pour une tranche unique.
- [ ] AC-5 : Étant donné un plan accepté, quand la tranche 1 commence, puis quand `atelier set-reviewed` fait passer à la suivante, alors `atelier status --json` donne à chaque fois le TDD et le niveau que le plan déclare pour la tranche en cours ; il en va de même pour un chantier à tranche unique.
- [ ] AC-6 : Étant donné un chantier à plusieurs tranches de niveaux différents, quand la revue du chantier commence, alors `atelier status --json` donne le plus strict des niveaux déclarés au plan.
- [ ] AC-7 : Étant donné un argument `full`, `light` ou `minimal`, seul ou avec un modèle et un effort, quand la CLI résout le niveau souhaité pour `/atelier:plan`, alors il vaut l'argument, sinon le défaut du projet, sinon `full` ; deux niveaux différents en argument, ou un défaut du projet invalide sans argument, donnent une erreur, jamais un repli.
- [ ] AC-8 : Étant donné une revue de tranche dont tous les points sont `corrigé` ou `test ajouté`, quand on lance `atelier review-ids --json`, alors `validation` vaut `user` si la tranche est en `full`, `ai` si elle est en `light` ou `minimal`, quels que soient les niveaux des autres tranches ; la validation de la revue du chantier, ou de la revue unique, vaut toujours `user`.

**Débrayage**
- [ ] AC-9 : Étant donné une tranche en cours, unique ou non, quand on lance `atelier set-supervision light 'raison'`, alors le niveau en vigueur change pour elle seule, une entrée datée (tranche, ancien et nouveau niveau, raison) s'ajoute à `decisions.md`, le plan et les amendements ne changent pas, et la tranche ne compte pas comme reprise ; la suivante prend le niveau de son entrée au plan.
- [ ] AC-10 : Étant donné un chantier non signé, clos, sans plan accepté, un EPIC, une revue du chantier en cours ou une valeur invalide, quand on lance `atelier set-supervision`, alors la commande refuse avec la raison et n'écrit rien ; avec le niveau déjà en vigueur, elle le dit et n'écrit rien.
- [ ] AC-11 : Étant donné une tranche en cours, quand on lance `atelier set-tdd`, alors seul le TDD de cette tranche change, tracé dans `decisions.md` et non dans les amendements ; les refus actuels sur des tests figés ou rouverts demeurent ; sans plan accepté ou pendant la revue du chantier, la commande refuse.
- [ ] AC-12 : Étant donné une tranche menée à un moment quelconque en `minimal`, quand la revue du chantier commence, alors la CLI la donne comme telle, même si elle est revenue à un niveau plus strict ; sans une telle tranche, elle n'en donne aucune ; une trace illisible est signalée, jamais lue comme « aucune ».

**Spec, affichage et garde**
- [ ] AC-13 : Étant donné une spec sans `tdd` ni `supervision`, quand on lance `atelier check-spec` puis `atelier sign`, alors aucun des deux ne réclame ces champs ; les templates de spec ne les portent plus, `EPIC` compris.
- [ ] AC-14 : Étant donné un chantier ouvert, hors EPIC, dont la spec porte `tdd` ou `supervision`, quand on lance `atelier check-spec` ou `atelier status`, alors l'ancien format est signalé avec la marche à suivre ; la garde accepte leur retrait d'une spec signée avec une entrée d'amendement ; ni un chantier clos ni un EPIC ne sont signalés.
- [ ] AC-15 : Étant donné un chantier avec un plan accepté, quand on lit `atelier status`, le démarrage de session et le bandeau, alors les trois donnent le niveau en vigueur, ou « supervision invalide » s'il est illisible ; avant le plan, aucun niveau n'est affiché.
- [ ] AC-16 : Étant donné une spec signée, quand l'agent modifie par édition le niveau en vigueur ou la trace des tranches `minimal`, même avec une entrée d'amendement, alors la garde refuse.

**Skills et agents** (vérifiés par la revue)
- [ ] AC-17 : Étant donné la skill `plan` et l'agent `planner`, quand on les relit, alors ils portent les deux règles de découpage, l'effort faible annoncé pour un changement microscopique et sa relance, le niveau souhaité transmis au planner, un niveau et un TDD proposés pour chaque tranche, et l'accord demandé sur tout écart de niveau, `minimal` compris.
- [ ] AC-18 : Étant donné les skills `new` et `sign`, quand on les relit, alors aucune ne pose de question ni n'annonce de choix sur le TDD ou la supervision.
- [ ] AC-19 : Étant donné les skills `write-tests`, `build`, `review` et `amend`, quand on les relit, alors elles suivent le niveau en vigueur, ne changent jamais un niveau sans l'accord de l'utilisateur, appliquent la règle d'écart au plan, et `review` présente le dossier de décisions selon AC-12.
- [ ] AC-20 : Étant donné les skills et les agents, quand on les relit, alors aucun ne prévoit plus un chantier sans plan ni un `SPIKE` hors du cycle.

**Documentation** (vérifiée par la revue)
- [ ] AC-21 : Étant donné le site, quand on le lit, alors le schéma et les pages du cycle décrivent un parcours unique, la page de la supervision s'ouvre sur « Quand intervient l'utilisateur » puis sur le choix du niveau, et aucune page ne décrit une règle par ce qu'elle était avant, hors la page des mises à jour ; celle-ci annonce la rupture et la marche à suivre pour les chantiers ouverts.
- [ ] AC-22 : Étant donné les ADR qui remplacent le 0063 et le 0064, quand le chantier se clôt, alors ils sont acceptés par l'utilisateur, aucun ADR en vigueur ne les contredit, et EPIC-68 est amendé.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->

- Sécurité / autorisation : signature, amendement, ADR et clôture restent un « oui » explicite de l'utilisateur (ADR 0012, 0013) ; « seul l'utilisateur change un niveau » est une consigne de skill, pas une barrière (ADR 0004), et chaque changement laisse une trace.
- Performance : aucun appel git ajouté à `atelier status`, aux hooks ni au bandeau.
- Accessibilité : le schéma du cycle garde un titre et une description textuelle à jour ; tableaux du site au gabarit existant.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : rupture de format annoncée (ADR 0037), version mineure ; Linux et Windows, Node ≥ 22, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts git de fixture : chantier de chaque type signé sans plan ; chantier à trois tranches `minimal`, `full`, `light` ; chantier à tranche unique ; `SPIKE` à deux tranches sans TDD ; tranche passée en `minimal` par commande puis revenue en `full` ; spec signée et spec close à l'ancien format ; plans aux segments absents, invalides et répétés ; compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
