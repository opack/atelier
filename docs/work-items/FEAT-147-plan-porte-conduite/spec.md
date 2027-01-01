---
id: FEAT-147
type: FEAT
title: Le plan porte la conduite du chantier : plan obligatoire, TDD et supervision par tranche
status: done
branch: feat/FEAT-147-plan-porte-conduite
created_at: 2026-12-27
signed_by: Opack
signed_at: 2026-12-27
rel_parent: EPIC-68
rel_replaces: FEAT-132
spec_reviewed_at: 2026-12-27
slice_tdd: 
adrs_reviewed: 0072, 0074, 0071, 0076, 0073, 0075
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: 63fede0fe64718813249a6be294c906cc93a9bae
last_slice: 8
reviewed_commit: 3285b4585937984988397e6d550ecb677a26eca0
done_at: 2026-12-31
---

# FEAT-147 Le plan porte la conduite du chantier : plan obligatoire, TDD et supervision par tranche

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

La spec dit ce qui est attendu ; le plan dit comment on s'y prend. Deux réglages de conduite vivent pourtant dans la spec signée : le TDD du chantier (`tdd`) et la supervision (`supervision`). L'utilisateur les choisit donc avant toute conception, quand il connaît le moins le travail à faire, et doit amender le contrat pour changer la supervision : FEAT-111 est ainsi passé de `full` à `light` à partir de sa tranche 3, FEAT-114 avant sa conception.

Le plan n'est obligatoire que pour `FEAT`, `REF` et `EPIC`. Sans lui, ces réglages n'ont pas d'autre place que la spec, et les skills portent partout l'exception « ou la spec, sans plan ».

FEAT-132 (supervision par tranche) réglait une partie du problème, mais gardait un niveau de chantier dans la spec. Ce chantier le remplace ; ce qui en est gardé est écrit ici (SD9).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Principe.** La spec ne porte plus aucun réglage de conduite. Tout chantier a un plan, et chaque tranche y déclare son TDD et sa supervision. Le cycle est le même pour tous les types : spec, signature, plan, tranches, revue, clôture. Seul l'`EPIC` diffère : il se découpe en chantiers.

**Plan obligatoire.** Après la signature, l'étape suivante est toujours `/atelier:plan`, `FIX`, `TEC` et `SPIKE` compris. Un plan est accepté quand `atelier check-plan` a écrit dans l'en-tête de la spec le niveau en vigueur de la tranche en cours ; pour un `EPIC`, qui n'a pas de niveau, dès que `plan.md` existe. D'ici là, la prochaine étape reste `/atelier:plan`, même si le `plan.md` d'un autre type existe (SD1), et la garde refuse d'écrire du code ou des tests. Il n'y a pas de plan allégé ni de second chemin : le planner est toujours lancé.

**Planner.** Il découpe selon deux règles : chaque tranche a un périmètre raisonnable, en volume et en responsabilité ; à cette condition, il y en a le moins possible. Il ne découpe jamais dans le seul but de donner un autre niveau de supervision ou un autre TDD. Pour un changement microscopique (un texte, une couleur), que la skill juge sans seuil fixé, `/atelier:plan` recommande un effort faible et l'annonce ; la CLI reçoit cette recommandation et garde la règle de priorité : argument de la commande, option de l'utilisateur, recommandation (SD6). Si le planner constate un travail plus gros que prévu, il le dit et la skill le relance à l'effort normal.

**Niveau souhaité.** `/atelier:plan [full|light|minimal]` reçoit l'intention de l'utilisateur ; sans argument, c'est le défaut du projet (clé `supervision` de `.claude/atelier.json`), sinon `full`. Ce niveau règle la conduite de la conception elle-même et sert de direction au planner. Il n'est écrit nulle part : une reconception le redemande de la même façon. Un `EPIC` n'a pas de niveau : l'argument y est refusé (SD10). Un défaut du projet invalide ne bloque ni `atelier check-spec` ni `atelier sign`, puisque la spec n'en dépend plus ; une fois le plan accepté, il reste signalé, sans arrêter l'autopilot (SD11).

**Niveau de chaque tranche.** Le planner propose, pour chaque tranche, le niveau qu'il estime juste. Chaque entrée du plan le déclare (« Supervision : full », `light` ou `minimal`), à côté du TDD. Une tranche dont le niveau s'écarte du niveau souhaité, plus souple ou plus strict, porte sa raison entre parenthèses. `/atelier:plan` montre ces écarts à part et demande l'accord de l'utilisateur, même en `minimal`. En `minimal` sans écart, le plan est validé sans question.

**Niveau en vigueur.** Une tranche suit le niveau que le plan lui déclare, du début de l'écriture des tests à la validation de sa revue. La revue du chantier suit le niveau le plus strict de ceux déclarés au plan ; l'utilisateur la valide toujours. Du plus strict au plus souple : `full`, `light`, `minimal`. Pour un chantier à tranche unique, la revue unique suit le niveau de sa tranche, et l'utilisateur la valide aussi.

**Débrayer.** `atelier set-supervision <niveau> [raison]` change le niveau de la seule tranche en cours, ou de la revue du chantier pendant celle-ci (SD4). La suivante reprend celui de son entrée au plan, et le plan garde ce qui était prévu. La commande remplace aussi un niveau en vigueur invalide. Seul l'utilisateur décide de ce changement, plus strict ou plus souple ; l'IA peut le proposer. Pour une tranche à venir, on modifie son entrée au plan, avec son accord aussi.

**Écart au plan.** Modifier ou retirer l'entrée d'une autre tranche (découpage, périmètre, AC, TDD) suit le plus strict du niveau de la tranche en cours et de celui de la tranche touchée. Une tranche `minimal` ne permet donc pas à l'IA de réécrire seule une tranche `full`. La règle vaut aussi pour une reconception, où le niveau souhaité tient lieu de niveau en cours ; une tranche ajoutée suit ce même niveau (SD3).

**`check-plan` relancé.** Il écrit le TDD et le niveau de la tranche en cours, quelle qu'elle soit, quand ils manquent, sauf un TDD « non » qui ferait sortir du gel des tests figés, ou rouverts et pas encore regelés (ADR 0072). S'ils existent et diffèrent du plan, il n'y touche pas : il affiche l'écart et la commande qui l'aligne (`set-supervision` ou `set-tdd`). Un débrayage n'est donc jamais effacé, et une reconception ne laisse pas un ancien niveau en silence (SB6). De même, `set-reviewed` refuse d'avancer si la tranche suivante ne déclare pas un TDD et un niveau valides (SB5), ou, à l'entrée de la revue du chantier, si une tranche du plan déclare un niveau absent ou invalide : le plus strict ne se calculerait pas. Pendant cette revue, `check-plan` écrit le niveau le plus strict s'il manque.

**TDD.** Le TDD ne se décide plus à l'ouverture. Le planner le propose par tranche, avec la raison de chaque tranche qui livre du code sans TDD ; il est décidé avec le plan, donc par l'IA en `minimal`. Elle peut écarter le TDD sur tout le chantier si elle le motive : ces tranches figurent au dossier de décisions. `atelier set-tdd` ne change plus que la tranche en cours, avec les mêmes refus pour une tranche unique que pour toute autre (SD5).

**Traces.** Un changement par `set-supervision` ou `set-tdd` s'inscrit dans `decisions.md`, plus dans les amendements : la spec n'a pas changé. Il ne périme aucune revue et ne fait pas de la tranche une tranche reprise. `set-tdd --ai` pose le marqueur `(Claude)` quand l'IA décide, en `minimal` ; sans lui, l'entrée porte l'accord de l'utilisateur (SB4).

**Dossier de décisions.** La revue du chantier le présente quand elle est en `minimal`, et à tout niveau dès qu'il contient une décision attribuée à Claude ou une entrée illisible. Une entrée signalée seulement parce qu'elle ne porte pas le marqueur `(Claude)` n'est pas illisible : c'est, sauf oubli, une décision de l'utilisateur. Une conception menée en `minimal`, ou une tranche revenue à un niveau plus strict, y sont ainsi couvertes, sans trace de plus dans la spec (SD2). C'est la CLI qui dit s'il est à présenter.

**`SPIKE`.** Il suit le même cycle : plan, tranches, revue, autopilot. Sa revue n'est plus facultative. Son code reste jetable et se retire avant la clôture.

**Site.** Le cycle et son schéma montrent un seul parcours. La page de la supervision s'ouvre sur un tableau « Quand intervient l'utilisateur » (moments du cycle en lignes, niveaux en colonnes), puis dit quel niveau choisir selon l'intention : ne revenir que pour la validation finale (`minimal`), être disponible pour les décisions (`light`), garder le contrôle (`full`). La répartition détaillée vient ensuite, comme référence. Les formules qui renvoient à un état antérieur (« comme avant la supervision réglable ») disparaissent.

**Rupture de format** (ADR 0037). Les champs `tdd` et `supervision` disparaissent de l'en-tête. Atelier refuse désormais toute clé d'en-tête inconnue d'un chantier non clos, `EPIC` compris, et renvoie à la page des mises à jour ; il ne reconnaît pas l'ancien format pour lui-même (SB3). Cette page donne la marche à suivre : retirer les deux clés (par amendement si la spec est signée), puis compléter ou écrire le plan et lancer `atelier check-plan`. Un chantier clos n'est pas contrôlé, alors que l'ADR 0037 demande de valider toutes les clés d'un en-tête, quel que soit le statut : atelier n'y interprète pas ces clés, donc ne peut pas les lire de travers, et tous les chantiers clos seraient signalés sans rien à y corriger.

**Hors périmètre** : le contenu des trois niveaux, hors ce qui est dit ci-dessus ; un quatrième niveau ; un niveau par étape dans une tranche ; un niveau pour un `EPIC` ou ses lots, conduits comme en `full` ; un argument de niveau pour `/atelier:autopilot`, qui lance `/atelier:plan` au défaut du projet ; le modèle et l'effort par tranche et la nouvelle forme des tranches (FEAT-134) ; la conversion automatique des chantiers ouverts.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **État appliqué** : comme `slice_tdd`, le niveau en vigueur s'écrit dans l'en-tête de la spec par la CLI seule (ADR 0003), à `check-plan` pour la tranche 1, à `set-reviewed` pour les suivantes et pour la revue du chantier. Il porte un autre nom que `supervision`, dont le sens change (ADR 0037). Il rejoint `COMMAND_SPEC_FIELDS` (`lib/write-guard.mjs`).
- **Code à simplifier** : `resolveSupervision` et `checkSpecParts` (`lib/spec.mjs`), `effectiveTdd`, `testDrivenPhase`, `setTddUpdate` (`lib/tdd.mjs`), `needsPlan` (`lib/next-step.mjs`), `isSpikeWithoutTdd` et le modèle `none` de `sliceState` (`lib/slices.mjs`), `isReviewExempt` (`lib/close.mjs`), l'arrêt `spike-without-tdd` (`lib/autopilot.mjs`), la lecture des preuves dans la spec (`oneOffProofs`, `lib/decisions-proofs.mjs`) et le cas `signedWithoutTdd` (`lib/decisions-slices.mjs`) (SD8).
- **Tranche unique** : son TDD et son niveau s'écrivent dans l'en-tête comme pour toute tranche ; `checkPlanValues` le fait déjà pour le TDD.
- **Vocabulaire** : segment « Supervision » et entrées de `decisions.md`, dans chaque langue (`lib/vocabulary.mjs`) ; valeurs en anglais (ADR 0057).
- **Skills et agents** : `new` (plus de question TDD ni de supervision), `sign` (plus d'annonce de niveau), `plan`, `write-tests`, `build`, `review`, `amend`, `close`, `autopilot` ; agents qui citent « la spec, sans plan ». Templates de spec et de plan, `fr` et `en`, dont la section « Preuves ponctuelles » de `spec-ref` et `spec-tec`, lue seulement sans plan (SD8).
- **ADR** : quatre à remplacer, en réénonçant leurs autres règles : le 0063 par le 0071 (conduite décidée au plan, plan obligatoire et sans plan allégé, SD7), le 0064 par le 0073 (niveaux et table qui décide), le 0045 par le 0075 (`SPIKE` sans TDD exempté de revue, SB2), le 0012 par le 0076 (`tdd` figé dans la spec signée, AB1). Deux isolent une règle qu'ils portaient déjà : le 0072 (phase TDD appliquée par les hooks) et le 0074 (relecteur de tests). Le 0063 écartait de confier à l'IA le TDD du chantier en `minimal` : l'utilisateur revient sur ce choix. EPIC-68 dit que le niveau est un champ de la spec figé à la signature : à amender avant la clôture.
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
- [ ] AC-1 : Étant donné un chantier signé de n'importe quel type, sans plan accepté, que `plan.md` existe ou non, quand on lance `atelier status --json`, alors `nextCommand` vaut `/atelier:plan` ; pour un `EPIC`, seulement tant que `plan.md` n'existe pas.
- [ ] AC-2 : Étant donné un chantier signé, hors EPIC, dont le plan est absent ou n'a pas été accepté par `atelier check-plan`, quand l'agent écrit un fichier de code ou de test, alors la garde refuse et renvoie à `/atelier:plan` ; une fois le plan accepté, elle applique les règles de la tranche en cours.
- [ ] AC-3 : Étant donné un `SPIKE` signé dont une tranche est sans TDD, quand il avance, alors ses tranches se succèdent comme celles des autres types, `atelier close-check` exige sa revue, et l'autopilot le mène.

**Déclaration au plan**
- [ ] AC-4 : Étant donné un plan, hors EPIC, dont une tranche ne déclare pas sa supervision, la répète ou lui donne une autre valeur que `full`, `light` ou `minimal`, quand on lance `atelier check-plan`, alors la commande refuse en nommant la tranche et les valeurs admises ; une raison entre parenthèses après la valeur est acceptée, y compris pour une tranche unique.
- [ ] AC-5 : Étant donné un plan accepté, quand la tranche 1 commence, puis quand `atelier set-reviewed` fait passer à la suivante, alors `atelier status --json` donne à chaque fois le TDD et le niveau que le plan déclare pour la tranche en cours ; il en va de même pour un chantier à tranche unique.
- [ ] AC-6 : Étant donné un chantier à plusieurs tranches de niveaux différents, quand la revue du chantier commence, alors `atelier status --json` donne le plus strict des niveaux déclarés au plan.
- [ ] AC-7 : Étant donné un argument `full`, `light` ou `minimal`, seul ou avec un modèle et un effort, quand la CLI résout le niveau souhaité pour `/atelier:plan`, alors il vaut l'argument, sinon le défaut du projet, sinon `full` ; deux niveaux différents en argument, ou un défaut du projet invalide sans argument, donnent une erreur, jamais un repli ; sur un EPIC, l'argument est refusé.
- [ ] AC-8 : Étant donné une revue de tranche dont tous les points sont `corrigé` ou `test ajouté`, quand on lance `atelier review-ids --json`, alors `validation` vaut `user` si la tranche est en `full`, `ai` si elle est en `light` ou `minimal`, quels que soient les niveaux des autres tranches ; la validation de la revue du chantier, ou de la revue unique, vaut toujours `user`.

**Débrayage**
- [ ] AC-9 : Étant donné une tranche en cours, unique ou non, quand on lance `atelier set-supervision light 'raison'`, alors le niveau en vigueur change pour elle seule, une entrée datée (tranche, ancien et nouveau niveau, raison) s'ajoute à `decisions.md`, le plan et les amendements ne changent pas, et la tranche ne compte pas comme reprise ; la suivante prend le niveau de son entrée au plan.
- [ ] AC-10 : Étant donné un chantier non signé, clos, sans plan accepté, un EPIC ou une valeur invalide en argument, quand on lance `atelier set-supervision`, alors la commande refuse avec la raison et n'écrit rien ; avec le niveau déjà en vigueur, elle le dit et n'écrit rien ; si le niveau en vigueur est invalide, elle le remplace et l'entrée cite l'ancienne valeur telle quelle ; pendant la revue du chantier, elle change le niveau de cette revue.
- [ ] AC-11 : Étant donné une tranche en cours, quand on lance `atelier set-tdd`, alors seul le TDD de cette tranche change, tracé dans `decisions.md` et non dans les amendements ; l'entrée porte `(Claude)` avec `--ai`, et ne le porte pas sinon ; des tests figés, ou rouverts et pas regelés, la font refuser comme aujourd'hui pour une tranche numérotée, y compris pour une tranche unique ; sans plan accepté ou pendant la revue du chantier, la commande refuse.
- [ ] AC-12 : Étant donné la revue du chantier, ou la revue unique, quand on lance `atelier decisions --json`, alors la sortie dit si le dossier est à présenter : oui si cette revue est en `minimal`, si une entrée est attribuée à Claude (en `light` ou `full` compris) ou si une entrée est illisible ; non sinon, y compris quand des entrées sont seulement signalées « non marqué Claude ».
- [ ] AC-23 : Étant donné un plan dont la tranche suivante ne déclare pas un TDD et un niveau valides, ou, à la validation de la dernière tranche, dont une tranche quelconque ne déclare pas un niveau valide, quand on lance `atelier set-reviewed`, alors la commande refuse, nomme la tranche, renvoie à `atelier check-plan` et n'écrit rien.
- [ ] AC-24 : Étant donné une tranche en cours, quelle qu'elle soit, dont le TDD ou le niveau en vigueur manque, quand `atelier check-plan` accepte le plan, alors il les écrit, sauf un TDD « non » quand les tests de la tranche sont figés, ou rouverts et pas encore regelés ; s'ils existent et diffèrent du plan (reconception, débrayage), il ne les change pas et affiche l'écart et la commande qui l'aligne ; pendant la revue du chantier, il écrit le niveau le plus strict du plan s'il manque.

**Spec, affichage et garde**
- [ ] AC-13 : Étant donné une spec sans `tdd` ni `supervision`, quand on lance `atelier check-spec` puis `atelier sign`, alors aucun des deux ne réclame ces champs, ni n'échoue à cause d'un défaut du projet (`supervision` de `.claude/atelier.json`) invalide ; les templates de spec ne les portent plus, `EPIC` compris.
- [ ] AC-14 : Étant donné un chantier non clos, `EPIC` compris, dont l'en-tête porte une clé qu'atelier ne connaît pas (par exemple `tdd` ou `supervision`), quand on lance `atelier check-spec`, `atelier sign` (qui refuse) ou `atelier status`, alors la clé est signalée avec un renvoi à la page des mises à jour ; `source` et `notion`, qu'écrit `/atelier:new`, sont connues ; la garde accepte son retrait d'une spec signée avec une entrée d'amendement ; la même clé dans un chantier clos n'est pas signalée.
- [ ] AC-15 : Étant donné un chantier avec un plan accepté, quand on lit `atelier status`, le démarrage de session et le bandeau, alors les trois donnent le niveau en vigueur, ou « supervision invalide » s'il est illisible ; avant le plan, aucun niveau n'est affiché ; un défaut du projet invalide reste signalé par `atelier status`, mais n'arrête l'autopilot que si le plan reste à faire.
- [ ] AC-16 : Étant donné une spec signée, quand l'agent modifie par édition le niveau en vigueur, même avec une entrée d'amendement, alors la garde refuse.

**Skills et agents** (vérifiés par la revue)
- [ ] AC-17 : Étant donné la skill `plan` et l'agent `planner`, quand on les relit, alors ils portent les deux règles de découpage, l'effort faible annoncé pour un changement microscopique et sa relance, le niveau souhaité transmis au planner, un niveau et un TDD proposés pour chaque tranche, et l'accord demandé sur tout écart de niveau, `minimal` compris.
- [ ] AC-18 : Étant donné les skills `new` et `sign`, quand on les relit, alors aucune ne pose de question ni n'annonce de choix sur le TDD ou la supervision.
- [ ] AC-19 : Étant donné les skills `write-tests`, `build`, `review` et `amend`, quand on les relit, alors elles suivent le niveau en vigueur, ne changent jamais un niveau sans l'accord de l'utilisateur, appliquent la règle d'écart au plan, et `review` présente le dossier de décisions selon AC-12.
- [ ] AC-20 : Étant donné les skills, les agents, les templates et le code, quand on les relit, alors aucun ne prévoit plus un chantier sans plan ni un `SPIKE` hors du cycle.

**Documentation** (vérifiée par la revue)
- [ ] AC-21 : Étant donné le site, quand on le lit, alors le schéma et les pages du cycle décrivent un parcours unique, la page de la supervision s'ouvre sur « Quand intervient l'utilisateur » puis sur le choix du niveau, et aucune page modifiée par le chantier ne décrit une règle par ce qu'elle était avant, hors la page des mises à jour ; celle-ci annonce la rupture et la marche à suivre pour les chantiers ouverts.
- [ ] AC-22 : Étant donné les ADR 0071 à 0076, dont quatre remplacent les 0012, 0045, 0063 et 0064, quand le chantier se clôt, alors ils sont acceptés par l'utilisateur, aucun ADR en vigueur ne les contredit (une clause devenue sans objet, que l'un d'eux déclare telle, n'est pas une contradiction), et EPIC-68 est amendé.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->

- Sécurité / autorisation : signature, amendement, ADR et clôture restent un « oui » explicite de l'utilisateur (ADR 0076, 0013) ; « seul l'utilisateur change un niveau » est une consigne de skill, pas une barrière (ADR 0004), et chaque changement laisse une trace.
- Performance : aucun appel git ajouté à `atelier status`, aux hooks ni au bandeau.
- Accessibilité : le schéma du cycle garde un titre et une description textuelle à jour ; tableaux du site au gabarit existant.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : rupture de format annoncée (ADR 0037), version mineure ; Linux et Windows, Node ≥ 22, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts git de fixture : chantier de chaque type signé sans plan ; chantier à trois tranches `minimal`, `full`, `light` ; chantier à tranche unique ; `SPIKE` à deux tranches sans TDD ; dossier de décisions avec et sans entrée `(Claude)` ; plan modifié après le début d'une tranche ; spec signée, `EPIC` et spec close portant une clé inconnue ; plans aux segments absents, invalides et répétés ; compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-27 : points a à g, i et j relevés à la conception (voir `decisions.md`), parce que la spec ne les disait pas ou les disait autrement :
  - plan accepté d'un `EPIC` (AC-1), entrée « non marquée Claude » qui n'est pas illisible (AC-12), clés `source` et `notion` connues et signalement par `sign` (AC-14) ;
  - refus de `set-reviewed` à l'entrée de la revue du chantier (AC-23), `check-plan` pendant cette revue (AC-24) ;
  - défaut du projet invalide qui ne bloque ni `check-spec` ni `sign` (AC-13), niveau en vigueur invalide que `set-supervision` remplace (AC-10) ;
  - raison de ne pas contrôler un chantier clos (§2), liste des ADR 0071 à 0075, le 0012 restant en vigueur (§3, AC-22).
- 2026-12-27 : liste des ADR 0071 à 0076, dont quatre remplacements, le 0012 étant remplacé par le 0076 (§3, §6, AC-22), parce que la relecture de l'ADR 0071 a montré que le 0012 interdit de retirer `tdd` d'une spec signée, ce que demande AC-14 (AB1).
- 2026-12-28 : `check-plan` n'écrit pas un TDD « non » quand les tests de la tranche sont figés, ou rouverts et pas encore regelés (§2, AC-24), parce qu'il ferait sortir du gel (ADR 0072).
- 2026-12-28 : tests rouverts (gel quitté : b4d8c7f7e8c37eee601970c640b2611c861012a2) : tranche 2 : tests existants que AC-1 à AC-3 contredisent (plan facultatif, SPIKE sans TDD hors du cycle, repli sur le TDD du chantier), et leurs données de départ
- 2026-12-28 : tests regelés : 5159b5e
- 2026-12-28 : tests rouverts (gel quitté : 51dfb6803fd146304c135ccb5662591d9f8aaa4c) : tranche 3 : tests existants qui décrivent l’ancienne résolution de la supervision (spec, puis projet, puis full), contredits par AC-5, AC-8 et AC-15, et doublons des nouveaux tests
- 2026-12-28 : tests regelés : 4964d51
- 2026-12-29 : tests rouverts (gel quitté : 5b5babbe5a575c7978c3f21ca296b27997c26d25) : tranche 4 : tests existants qui décrivent l’ancienne trace de set-tdd (amendements de la spec), contredits par AC-11, et imports en double des fichiers touchés
- 2026-12-29 : tests regelés : 33ecfa8
- 2026-12-29 : tests rouverts (gel quitté : 33ecfa8) : ajouter les tests d'OD12 (preuve ponctuelle non citée) et d'OD13 (tranche sans TDD au code introuvable), AC-12
- 2026-12-29 : tests regelés : 29ed387
- 2026-12-30 : tests rouverts (gel quitté : d9f3284f850bd10ecb87b5d55f6d3acf7a77a2e4) : tests existants qui lisent tdd et supervision dans la spec ou la résolution à la signature, contredits par AC-13 et AC-14 ; regroupement signé sans TDD (D12) ; preuves ponctuelles lues dans la spec (D19)
- 2026-12-30 : tests regelés : 774e057
- 2026-12-30 : tests rouverts (gel quitté : 774e057) : RD7 : import de COMMAND_SPEC_FIELDS depuis lib/spec-fields.mjs, commentaire périmé de helpers-autopilot.mjs, données de test qui portent encore tdd (D18)
- 2026-12-30 : tests regelés : 513897e
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
