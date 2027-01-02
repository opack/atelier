---
id: FEAT-77
type: FEAT
title: Supervision light
status: done
branch: feat/FEAT-77-supervision-light
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-09
rel_parent: EPIC-68
rel_depends_on: FEAT-74, TEC-95
rel_origin: FEAT-74/F3
slice_tdd: 
tests_commit: e9657a8
slice: work-item
slice_base: 85bb4222426c8b628303b120879daa9b025256c0
last_slice: 5
reviewed_commit: aff8958fad8b83883e21fa679fcf0943035fbab8
done_at: 2026-12-10
---

# FEAT-77 Supervision light

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 2 d'EPIC-68 (« Supervision ajustable et autopilot »). Le lot 1 (FEAT-74, 0.22.0) a posé le niveau de supervision (`full`, `light`, `minimal`), sa résolution et le relecteur de tests, seule ligne de la table « qui décide quoi » (EPIC-68 §4, ADR 0019) qui s'applique aujourd'hui. En `light`, l'utilisateur relit encore chaque point de revue et valide chaque revue de tranche et chaque commit de `build`, alors que 4 points sur 5 ne font que relayer « corrige » (mesure d'EPIC-68 §2) : le niveau n'allège presque rien.

Ce chantier rend `light` complet : les relecteurs classent leurs points, les skills `review`, `build` et `write-tests` appliquent la table pour `full` et `light`, l'IA valide une revue de tranche ou un commit de tranche quand aucun point n'attend l'humain, les relances sont bornées, `plan.md` décrit ce qui a été fait, et les décisions de l'IA portent le marqueur `Claude`. AC d'EPIC-68 visés : AC-3 (vérifié sur le lot 3, mené en `light` après la fusion de ce lot), AC-4 (`light`), AC-9, AC-11.

Si on ne fait rien, l'autopilot (lot 3) n'aurait rien à enchaîner : chaque tranche s'arrêterait sur une validation humaine.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Classement des points.** Le reviewer et l'overfit-checker gardent leurs bloquants (`RB`, `OB`) et classent chaque point à discuter (`RD`, `OD`) en **correction directe**, **décision** ou **information**, avec les règles du relecteur de tests (ADR 0019) : dans le doute, décision ; une correction qui touche la spec, un test figé ou une interface publique est d'office une décision. La skill peut relever un point vers « décision », jamais l'abaisser. Une information se rapporte sans identifiant ni traitement : elle s'écrit en texte libre sous la section de la revue, comme une idée de relance, jamais dans les tableaux.

**Table appliquée, `full` et `light`** (`minimal` se comporte comme `light` jusqu'au lot 4 : jamais moins d'humain que prévu) :
- `full` : inchangé, aux règles communes près (relances, `plan.md`, sollicitations sous forme de décision).
- `light`, revue : les corrections directes sont faites sans question et consignées `corrigé (<commit>)` ou `test ajouté` ; les décisions et les bloquants vont à l'utilisateur ; requalifier un bloquant lui revient. Quand la CLI dit qu'aucun point de la portée n'attend l'humain, la skill lance `atelier set-reviewed` sans question et annonce ce qu'elle a validé. La revue du chantier et la revue unique d'un chantier à tranche unique restent validées par l'utilisateur.
- `light`, `build` : les points de l'overfit-checker suivent les mêmes lignes ; le commit de la tranche se fait sans question quand aucun point n'a été une décision, qu'aucun bloquant n'a été levé, qu'`implementer` ne s'est pas arrêté sur « Arrêt : test à revoir » et que la tranche n'est pas reprise. La CLI dit si elle l'est (`atelier status --json`, `workItem.resumedSlice`, ADR 0026) : la spec a reçu, depuis le début de la tranche, une entrée d'amendement décidée par l'utilisateur (amendement, `set-tdd`, réouverture des tests non marquée), un regel ou une réouverture marquée `(Claude)` ne comptant pas ; le début de la tranche est `slice_base` (en compagnon, le commit du compagnon qui a écrit ce `slice_base` dans la spec), sinon le commit qui a ajouté `plan.md`, sinon la création de la spec (toute entrée compte) ; un début illisible rend la tranche reprise.
- `light`, `write-tests` : ajouter un test ou le reformuler sans changer ses assertions, sur un point de revue `test ajouté`, ne demande pas l'accord de l'utilisateur pour rouvrir les tests, et la réouverture est alors marquée `(Claude)` (`atelier reopen-tests --ai`) ; modifier ou retirer une assertion figée l'arrête, avec options, recommandation et conséquence.
- À tous les niveaux, une correction qui demande d'amender la spec arrête le chantier pour l'utilisateur (`/atelier:amend`).

**Validation calculée par la CLI** (ADR 0026) : `atelier review-ids --json` donne, pour la portée en cours, le nombre de revues déjà consignées dans `review.md`, les points qui attendent l'utilisateur, et qui valide : l'IA ou l'utilisateur. La skill ne le déduit jamais elle-même de `review.md`. Un point attend l'utilisateur quand sa dernière occurrence n'est ni `corrigé` ni `test ajouté` (ou n'a pas de traitement), et tout bloquant (`RB`) de la portée, quel que soit son traitement : sa correction n'est relue par personne quand elle vient de la dernière revue. Un point `reporté (tranche N)` vers la tranche en cours ou une tranche passée, que les revues de la portée n'ont pas repris, attend aussi l'utilisateur. Un titre `## ` de `review.md` qui n'est pas un titre de revue reconnu (portée illisible, numéro manquant) renvoie la validation à l'utilisateur, avec la raison : ses points ne sont pas ignorés en silence. Sans aucune revue de la portée consignée, la validation est vide, avec la raison : l'IA ne valide jamais une revue absente ; une section de `review.md` illisible comme revue (titre non reconnu, portée impossible) la renvoie quand même à l'utilisateur. Une spec au niveau valide le garde avec une configuration invalide (ADR 0019) : la validation suit ce niveau, et la raison cite le problème de configuration. Hors d'une revue (spec non signée, chantier dont la revue est enregistrée et à jour, EPIC sans revue d'ensemble), la validation est vide et `next` ne change pas ; une revue enregistrée devenue obsolète se refait, et l'utilisateur la valide.

**Relances bornées, à tous les niveaux.** Une relance porte sur le diff des corrections et ne remonte que les bloquants et les décisions ; ses remarques de forme sont corrigées sans nouvelle relance, `atelier checks` au vert. Après deux revues sur la même portée, la skill ne lance pas de troisième revue d'elle-même : ce qui reste est présenté à l'utilisateur (en `full` et `light`), avec les options, dont celle de relancer une troisième revue.

**`plan.md` tenu à jour.** Il décrit ce qui a été fait : un écart au plan pendant une tranche le met à jour, commité par `atelier commit-docs` avec `decisions.md` (qui porte la raison) aussitôt après le commit de code qui s'écarte ; un document de chantier n'entre jamais dans un commit de code (en compagnon, il vit dans un autre dépôt). En `light`, l'IA décide d'un écart et le consigne, sauf s'il touche le périmètre ou le TDD d'une tranche : il revient alors à l'utilisateur.

**Marqueur `Claude`.** Une entrée de `decisions.md` écrite par l'IA sans accord humain porte `(Claude)` dans son titre (`## AAAA-MM-JJ (Claude) : …`), texte écrit par l'IA, qu'aucun code ne lit ; une entrée sans marqueur porte un accord humain. Le même marqueur, sur une réouverture des tests écrite par `atelier reopen-tests --ai`, est lu par la CLI (`resumedSlice`) : il est dans `VOCABULARY`.

**Sollicitations.** Dans `review`, `build` et `write-tests`, toute question à l'utilisateur présente options, recommandation et conséquence ; aucune n'attend un simple « ok » (la validation d'une revue ou d'un commit en `full` comprise).

**Site** : page « La supervision » (ce qui est livré), pages du cycle (revue, implémentation, tests) et commande `review-ids`.

Hors périmètre : l'autopilot, le sous-agent `test-writer` et le champ `nextCommand` côté enchaînement (lot 3) ; la délégation de `minimal` et le dossier de décisions (lot 4) ; une nouvelle colonne ou un nouveau format de `review.md` (`set-reviewed` et `close-check` ne changent pas de forme) ; une garde technique qui empêcherait l'agent de lancer `set-reviewed` sans accord (les niveaux s'appliquent par consignes, ADR 0019).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Code : `lib/slices.mjs` et `lib/cli/slices.mjs` (`resumedSlice`, amendement du 2026-12-10), `lib/tdd.mjs` (réouverture marquée), `lib/review-points.mjs` (portée et numéro des sections `## Revue N : <portée> : <date>`, et `## Revue N : <date>`, sans portée, pour un chantier à tranche unique ou la revue d'ensemble d'un EPIC ; points qui attendent l'humain), `lib/cli/review-points.mjs` (`review-ids --json`, avec le niveau lu par `status`), `lib/vocabulary.mjs` (titre de revue, marqueur `Claude`). Pas de nouvelle commande.
- Textes : `skills/review`, `skills/build`, `skills/write-tests`, `agents/reviewer.md`, `agents/overfit-checker.md`, `templates/decisions.md` si le marqueur y figure.
- ADR 0019 (table, relecteur de tests), ADR 0026 (la règle de validation est dans la CLI), ADR 0013 (sign, adr, close inchangés), ADR 0008 (ce chantier ne profite pas de son propre comportement).
- Ce chantier est mené en `light` avec le plugin de main (ADR 0008) : sa tranche en TDD est le premier essai réel du relecteur de tests (suite FEAT-74/F3), le reste suit le comportement de main, donc celui de `full`. Le constat de l'essai va au bilan.
- Décision d'EPIC-68 du 2026-12-06 : le retrait d'une preuve ponctuelle nommée au plan n'est ni signalé ni soumis à décision.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un chantier en `light` dont les revues consignées de la tranche en cours dans `review.md` n'ont que des points à discuter traités `corrigé` ou `test ajouté`, ou `Aucun` point, quand on lance `atelier review-ids --json`, alors la validation revient à l'IA ; avec un point de cette portée traité autrement (`écarté`, `exception acceptée`, `reporté`, `requalifié`, `spec amendée`, `sans objet`) ou sans traitement, ou avec un bloquant, quel que soit son traitement, ou avec un point `reporté (tranche N)` vers cette tranche ou une tranche passée et non repris, ou avec un titre `## ` qui n'est pas un titre de revue reconnu, elle revient à l'utilisateur, et ces points ou ce titre sont listés ; sans aucune revue de cette portée consignée, la validation est vide, avec la raison, sauf si une section est illisible comme revue (titre non reconnu, portée impossible) : elle revient alors à l'utilisateur, avec ce titre listé.
- [ ] AC-2 : Étant donné un chantier en `full`, la revue du chantier, un chantier à tranche unique ou un EPIC, quand on lance `atelier review-ids --json`, alors la validation revient à l'utilisateur ; en `minimal`, comme en `light` ; avec une supervision invalide, la validation est vide et le problème est donné, jamais un repli, sauf pour une spec au niveau valide et une configuration invalide : la validation suit le niveau de la spec et le problème est donné ; hors d'une revue (spec non signée, revue enregistrée et à jour), la validation est vide et `next` ne change pas ; avec une revue enregistrée devenue obsolète, la validation revient à l'utilisateur.
- [ ] AC-3 : Étant donné un `review.md` qui a zéro, une ou deux revues de la portée en cours (et d'autres portées), quand on lance `atelier review-ids --json`, alors il donne le nombre de revues de cette portée seule ; pour un chantier à tranche unique, les sections `## Revue N : <date>`, sans portée, sont comptées.
- [ ] AC-4 : Étant donné le reviewer et l'overfit-checker, quand on les relit, alors chaque point à discuter est classé correction directe, décision ou information selon les règles de la Description, et une information n'a ni identifiant ni place dans les tableaux. Vérifié par la revue.
- [ ] AC-5 : Étant donné la skill `review` en `light`, quand on la relit, alors elle corrige sans question les corrections directes, soumet décisions et bloquants à l'utilisateur, et lance `set-reviewed` sans question seulement quand `review-ids` attribue la validation à l'IA. Vérifié par la revue.
- [ ] AC-6 : Étant donné la skill `build` en `light`, quand on la relit, alors le commit de la tranche se fait sans question seulement si aucun point de l'overfit-checker n'a été une décision ou un bloquant, qu'`implementer` ne s'est pas arrêté et que `resumedSlice` de `atelier status --json` est faux. Vérifié par la revue.
- [ ] AC-7 : Étant donné les skills `review`, `build` et `write-tests`, quand une correction demande d'amender la spec, ou, en `light`, de modifier ou retirer une assertion figée, alors elles s'arrêtent pour l'utilisateur ; ajouter un test en `light` ne demande pas son accord. Vérifié par la revue.
- [ ] AC-8 : Étant donné la skill `review`, quand on la relit, alors une relance porte sur le diff des corrections, ne remonte que les bloquants et les décisions, et la skill ne lance pas d'elle-même une troisième revue d'une même portée : ce qui reste est présenté à l'utilisateur, avec l'option de relancer une troisième revue. Vérifié par la revue.
- [ ] AC-9 : Étant donné un écart au plan pendant une tranche, quand on relit `build` et `review`, alors `plan.md` est mis à jour et commité par `atelier commit-docs`, avec la raison dans `decisions.md`, aussitôt après le commit de code qui s'écarte, et une entrée écrite par l'IA sans accord humain porte le marqueur `Claude`. Vérifié par la revue.
- [ ] AC-10 : Étant donné les skills `review`, `build` et `write-tests`, quand on les relit, alors chaque sollicitation de l'utilisateur présente options, recommandation et conséquence, et aucune n'attend un simple « ok ». Vérifié par la revue (EPIC-68 AC-11).
- [ ] AC-12 : Étant donné une tranche dont la spec a reçu, depuis le début de la tranche, un amendement, une entrée `set-tdd` ou une réouverture des tests non marquée, quand on lance `atelier status --json`, alors `workItem.resumedSlice` est vrai ; il est faux sans entrée nouvelle, ou avec seulement des regels ou des réouvertures marquées `(Claude)`, et vrai si le début de la tranche est illisible ; `atelier reopen-tests --ai <raison>` écrit une réouverture marquée `(Claude)`, que les commandes qui lisent les réouvertures (regel, gel, tests nouveaux) traitent comme toute réouverture.
- [ ] AC-11 : Étant donné le site, quand on lit la page « La supervision » et les pages du cycle, alors ce que ce lot livre y est décrit, le bloc « Ce qui est déjà livré » est à jour, et `review-ids --json` est documentée. Vérifié par la revue (EPIC-68 AC-9).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, aucune donnée ni accès nouveau ; les accords réservés (sign, amend, adr, close) ne changent pas (ADR 0013).
- Performance : N/A, `review-ids` lit déjà `review.md`.
- Accessibilité : N/A, pas d'interface.
- Données personnelles : N/A.
- Compatibilité : ajout de champs à `review-ids --json`, existants inchangés ; les chantiers en cours en `light` passent au nouveau comportement sans transition (ADR 0011), dit dans la note de version.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-09 : un titre `## ` de `review.md` qui n'est pas un titre de revue reconnu renvoie la validation à l'utilisateur, et un point `reporté (tranche N)` vers la tranche en cours ou une tranche passée, non repris, compte parmi les points qui l'attendent (Description, AC-1), parce que l'un et l'autre laisseraient l'IA valider à tort sans que rien le signale ; manques relevés par la conception (`/atelier:plan`).
- 2026-12-09 : tests rouverts (gel quitté : e243626) : deux tests figés à revoir à l'implémentation de la tranche 1 : identifiant français chantierReview dans review-points-validation-command.test.mjs, et liste exacte de VOCABULARY (REF-34 AC-3) sans les termes Revue et chantier que la tranche y ajoute
- 2026-12-09 : tests regelés : ae01557
- 2026-12-09 : tests rouverts (gel quitté : ae01557) : OB1 et OD1 du vérificateur de surapprentissage (tranche 1) : une section de revue de portée impossible ou placée après la revue en cours, un tableau mal titré et une ligne de point hors tableau dans la portée doivent attendre l'utilisateur ; aucun test ne les couvre
- 2026-12-09 : tests regelés : 8dbd1c8
- 2026-12-09 : tests rouverts (gel quitté : 8dbd1c8) : revue 1 tranche 1 : RB1 (une spec valide garde son niveau avec une configuration invalide, ADR 0019) et RD1 (titre non reconnu quand la portée n'a aucune revue reconnue)
- 2026-12-09 : tests regelés : 067591f
- 2026-12-09 : tests rouverts (gel quitté : 067591f) : nom du describe ajouté pour RB1 RD1 portant l'identifiant du chantier (REF-29 AC-4)
- 2026-12-09 : tests regelés : 6c3a73c
- 2026-12-09 : une spec au niveau valide le garde avec une configuration invalide, et une section illisible comme revue renvoie à l'utilisateur même sans revue reconnue de la portée (Description, AC-1, AC-2), pour suivre l'ADR 0019 et ne pas taire une revue mal titrée : RB1 et RD1 de la revue 1 de la tranche 1 ; le marqueur `Claude` n'est plus pris dans `VOCABULARY` (Description, AC-9), puisque aucun code ne le lit : RD2 de la même revue.
- 2026-12-10 : le commit sans question de `build` en `light` est refusé quand la tranche est reprise, fait calculé par la CLI (`atelier status --json`, `workItem.resumedSlice`) : une entrée d'amendement, hors regel et hors réouverture marquée `(Claude)`, ajoutée depuis le début de la tranche (`slice_base`, sinon le commit qui a ajouté `plan.md`, sinon la base de la branche), vrai si ce début est illisible ; `atelier reopen-tests --ai` marque une réouverture faite sans accord humain, et le marqueur `Claude` revient dans `VOCABULARY` puisque du code le lit ; `review-ids --json` rend `user` pour une revue enregistrée devenue obsolète (Description, AC-2, AC-6, AC-12) : RB2, RD33 et RD34 de la revue 1 du chantier, pour que la règle de RD22 soit tenue par la CLI (ADR 0026) et qu'une revue obsolète puisse s'enregistrer de nouveau.
- 2026-12-10 : tests rouverts (gel quitté : 85bb4222426c8b628303b120879daa9b025256c0) : revue 1 du chantier : RB2 et RD34 (resumedSlice de status --json, reopen-tests --ai, AC-12) et RD33 (revue enregistrée obsolète validée par l utilisateur, AC-2 amendé)
- 2026-12-10 : tests regelés : 0996a27
- 2026-12-10 : tests rouverts (gel quitté : 0996a27) (Claude) : OD7 du vérificateur de surapprentissage : resumedSlice sans plan ni slice_base, et null pour un EPIC
- 2026-12-10 : tests regelés : 56d4c39
- 2026-12-10 : début d'une tranche sans `slice_base` ni `plan.md` : la création de la spec (toute entrée compte), et non plus la base de la branche, qui vaut HEAD sur la branche de base et y ferait ignorer un amendement commité ; en compagnon, le début d'une tranche est le commit du compagnon qui a écrit son `slice_base` dans la spec, puisque `slice_base` est un commit du dépôt de code (Description) : OD8 et OD9 du vérificateur de surapprentissage, revue du chantier, choix de Didier.
- 2026-12-10 : tests rouverts (gel quitté : 56d4c39) : OD8 et OD9 du vérificateur de surapprentissage (choix de Didier) : début de tranche en compagnon et sans plan ni slice_base
- 2026-12-10 : tests regelés : 7999259
- 2026-12-10 : tests rouverts (gel quitté : 7999259) : RD36 de la revue 2 du chantier (choix de Didier) : la raison de la validation dit qu une revue enregistrée est devenue obsolète
- 2026-12-10 : tests regelés : e9657a8
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
