---
id: FEAT-154
type: FEAT
title: Ajuster le livrable pendant la revue du chantier
status: signed
branch: feat/FEAT-154-ajuster-pendant-la-revue
created_at: 2026-12-29
signed_by: Opack
signed_at: 2026-12-29
rel_origin: FEAT-100/F2
rel_depends_on: FEAT-147
spec_reviewed_at: 2026-12-29
---

# FEAT-154 Ajuster le livrable pendant la revue du chantier

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

La revue du chantier est le moment de la démo : l'utilisateur essaie le résultat. En supervision `minimal`, c'est même le seul moment où il le voit. Demander des ajustements y est normal, mais atelier ne sait pas les mener une fois la dernière tranche validée.

Vécu sur FEAT-151 (cinq ajustements demandés à l'essai) et vérifié dans le code :

1. Aucune commande ne ramène de la revue du chantier (`slice: work-item`) à une tranche numérotée. Une tranche ajoutée au plan ne démarre jamais, et `close-check` la refuse comme non revue.
2. Après amendement, réouverture et regel des tests, la prochaine étape est `/atelier:review`, jamais `/atelier:build` : l'autopilot sauterait l'écriture du code.
3. `check-plan` exige une tranche pour chaque nouvel AC : il a fallu les inscrire à des tranches déjà closes, ce qui fausse le plan.
4. `/atelier:amend` et le site renvoient à un nouveau chantier dès que « le périmètre grossit vraiment ». La taille seule ne suffit pas : il faut aussi que le périmètre se scinde utilement. Et le changement de sujet, l'autre raison, n'est pas cité.
5. `/atelier:review` n'invite pas à essayer le résultat et ne prévoit pas les demandes qui en naissent : seulement les points du relecteur et la contestation d'une décision.
6. La vérification du surapprentissage n'est pas exigée pour le code écrit à ce stade.

Les constats 1, 2, 3 et 6 ont une seule cause : la revue du chantier est un état sans retour, où l'on écrit pourtant du code. Partout ailleurs, le cycle marche déjà : pendant une revue de tranche, et pendant la revue unique d'un chantier à tranche unique tant qu'elle n'est pas enregistrée.

Si on ne fait rien, chaque démo utile finit en contournement manuel, ou en chantier séparé pour une retouche du même sujet.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Principe.** Quand un ajustement demande plus qu'une retouche, une tranche s'ajoute au plan et le chantier y revient. Le cycle normal s'applique tel quel, autopilot compris, puis la revue du chantier est refaite : aucun cas particulier dans cette revue.

**Trois voies pour un ajustement :**

| Ajustement | Voie |
|---|---|
| Retouche : aucun AC ne change, et une seule correction raisonnable s'impose | Corrigée dans la revue, comme aujourd'hui (SD3) |
| Même sujet, et du code à écrire au-delà d'une retouche | Tranche de plus dans le même chantier si toutes les tranches sont validées, sinon dans la tranche en cours (SD9) ; après amendement si la spec change |
| Autre sujet, donc une nouvelle responsabilité ; ou périmètre qui grossit trop et se scinde utilement en périmètres plus petits, chacun avec son sujet | Un ou plusieurs nouveaux chantiers |

Un périmètre qui grossit sans découpage pertinent reste dans le chantier. La skill propose le découpage et sa raison ; l'utilisateur tranche.

Une retouche échappe à la vérification du surapprentissage ; la revue de relance la relit. Un amendement sans code à écrire n'ouvre pas de tranche : un AC ajouté est rattaché au plan à la tranche qui livre déjà ce comportement (SD10).

**Ouvrir une tranche de plus.** La règle est la même partout : une tranche s'ouvre quand toutes les précédentes sont validées ; sinon une tranche est en cours, et l'ajustement s'y traite comme aujourd'hui. Une commande de la CLI fait passer à la première tranche du plan non revue, pendant la revue du chantier (enregistrée ou non), ou dans un chantier à tranche unique dont la revue est enregistrée : il a alors une revue du chantier à la fin. Ouvrir une tranche annule la revue déjà enregistrée.

**Un seul accord.** Quand la spec change, `/atelier:amend` montre ensemble l'amendement et la tranche proposée (livrable, AC couverts, TDD) ; le « oui » de l'utilisateur vaut pour les deux. Un refus, même partiel, annule les modifications de la spec et du plan, qui doivent donc être commités au départ (SD2). La skill commite, ouvre la tranche, commite l'en-tête et indique l'étape suivante. Des ajustements demandés ensemble tiennent dans un même amendement et, si possible, une même tranche. Quand la spec ne change pas, `/atelier:review` ajoute la tranche : pour un point du relecteur, c'est un écart au plan qui touche le périmètre, décidé par l'utilisateur en `full` et `light`, par l'IA en `minimal`.

**Refaire la revue du chantier.** Une section écrite avant la tranche ajoutée ne suffit plus, et le plafond de revues (`maxReviewPasses`) repart de zéro. C'est un premier passage, corrections directes comprises, centré sur ce qui a changé depuis le commit revu de la dernière section « chantier » de `review.md`, et sur sa cohérence avec le reste (SD5).

**Inviter à essayer.** Avant de demander la validation d'une revue du chantier, d'une revue unique ou de la revue d'ensemble d'un EPIC, `/atelier:review` dit à l'utilisateur comment essayer ce qui est livré : commande, page ou parcours, et ce qu'il doit y regarder. Quand rien ne s'essaie (travail interne), elle le dit en une ligne. Elle propose de valider, de demander des ajustements ou de reprendre un point ; en `minimal`, contester une entrée du dossier de décisions reste possible et suit les mêmes voies (SD6).

**Consigner les demandes.** Chaque demande devient un point `RD` de la dernière revue, attribué à l'utilisateur, traité selon la voie retenue : `corrigé (<commit>)` pour une retouche, `reporté (tranche N)` pour une tranche ajoutée, qui doit alors le reprendre, `reporté` vers un autre chantier ou les suites du bilan pour ce qui part dans un nouveau chantier (SD4). La skill propose la voie et sa raison ; l'utilisateur tranche, `minimal` compris, puisque la demande vient de lui.

**EPIC à branche d'intégration.** À sa revue d'ensemble, un ajustement passe toujours par un enfant, jamais par une tranche. Un enfant suit la règle commune.

**Hors périmètre** : une étape « démo » distincte ; rouvrir une tranche déjà validée (on en ajoute une) ; un chantier clos ; limiter le nombre d'ajustements ; la forme des tranches au plan (FEAT-134) ; les incohérences de FIX-58, dont l'absence de gel des tests pendant la revue du chantier.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- **Commande** : nom proposé `atelier open-slice`, sans argument (la CLI calcule le numéro). Elle écrit `slice`, `slice_base` (HEAD), `slice_tdd` (plan), vide `tests_commit`, `last_slice`, `reviewed_commit`, `reviewed_companion_commit` et les traces des tests et du surapprentissage. Passage à partager avec `setReviewedUpdate` (`lib/review.mjs`).
- **`slice_base` à HEAD** : les corrections faites pendant la revue du chantier ne comptent pas comme livrées par la nouvelle tranche, et l'amendement qui la précède ne la rend pas « reprise » (`sliceResumed`), ce qui ôterait à l'IA sa validation en `light` et `minimal`. Limite à documenter : en compagnon, elle peut l'être quand même, d'où une validation de plus demandée à l'utilisateur (SD8).
- **Section de revue périmée** : `reviewSectionRefusal` (`lib/review-sections.mjs`) et `reviewCount` (`lib/review-points-validation.mjs`) ne doivent compter que les sections « chantier » placées après la dernière section de tranche. `waitingPoints` (même fichier) doit tenir pour normales les sections « chantier » d'avant une tranche ajoutée, et cette tranche placée après elles ; l'assertion de FEAT-77 AC-1 qui y voit une portée impossible (`test/review-points-validation.test.mjs`) change en conséquence (SB1).
- **Dossier de décisions** : `slicesWithoutTdd` (`lib/decisions-slices.mjs`) borne une tranche par le début de la suivante ; les corrections de la première revue du chantier tomberaient dans l'ancienne dernière tranche. À vérifier à la conception.
- **FEAT-147** (en cours, `rel_depends_on`) réécrit les mêmes règles : les constats du §1, AC-12 et AC-13 sont à revérifier après sa fusion, avant le plan. Son ADR 0073 remplace l'ADR 0064 (supervision par chantier), ce dont dépend AC-1 (SB2). Conçu après lui, ce chantier fait aussi écrire par la commande le niveau de supervision de la tranche.
- **FEAT-134** (en cours) change la forme des tranches : sans effet ici, le plan se lisant par `planSlices`.
- **FIX-58** (brouillon) : son point FIX-20/F1 (tests non gelés pendant la revue du chantier) reste à lui.
- **ADR** : hors l'ADR 0064 ci-dessus, aucun en vigueur n'est contredit.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

**Ouvrir une tranche de plus**
- [ ] AC-1 : Étant donné un chantier en revue du chantier dont le plan compte une tranche après la dernière revue, quand on lance la commande d'ouverture, alors `atelier status --json` donne cette tranche en cours, avec le TDD et la supervision que le plan lui déclare, son début au commit courant, ni tests figés, ni traces de relecture des tests et du surapprentissage ; hors compagnon, un amendement commité avant l'ouverture ne la fait pas compter comme reprise (`resumedSlice` vaut `false`).
- [ ] AC-2 : Étant donné une tranche ainsi ouverte, quand elle avance, alors `nextCommand` suit la même séquence que pour toute autre tranche : `/atelier:write-tests` puis `/atelier:build` puis `/atelier:review` en TDD, `/atelier:build` puis `/atelier:review` sans TDD ; et `atelier autopilot --json` désigne ces mêmes commandes.
- [ ] AC-3 : Étant donné une tranche ainsi ouverte en TDD, quand on lance `atelier set-reviewed` sans vérification du surapprentissage enregistrée pour elle, alors la commande refuse ; de même si rien n'a été livré depuis son ouverture, les corrections faites avant pendant la revue du chantier ne comptant pas.
- [ ] AC-4 : Étant donné une revue du chantier déjà enregistrée, quand on ouvre une tranche de plus, alors plus aucune revue n'est enregistrée et `atelier close-check` refuse la clôture jusqu'à la validation de la tranche puis d'une nouvelle revue du chantier.
- [ ] AC-5 : Étant donné un chantier à tranche unique dont la revue est enregistrée et une tranche 2 ajoutée au plan, quand on lance la commande, alors la tranche 2 est en cours, et sa validation mène à une revue du chantier.
- [ ] AC-6 : Étant donné deux tranches ajoutées d'un coup, quand la première est validée, alors la seconde commence sans relancer la commande d'ouverture.
- [ ] AC-7 : Étant donné un chantier non signé, clos, un EPIC, un SPIKE sans TDD s'il reste hors du cycle des tranches, une tranche encore en cours, un plan sans tranche nouvelle ou refusé par `check-plan`, des points de revue sans traitement, des tests rouverts et pas regelés, du code, une spec ou un plan non commités, quand on lance la commande, alors elle refuse en disant pourquoi et quoi faire, et n'écrit rien.
- [ ] AC-8 : Étant donné un chantier dont toutes les tranches ouvertes sont validées (tranche unique comprise) et dont le plan compte une tranche non revue, quand on lance `atelier status --json` ou `atelier autopilot --json`, alors la commande désignée est `/atelier:review`, et le libellé dit d'ouvrir cette tranche ; si des tests rouverts attendent leur regel, c'est `/atelier:write-tests` (SD1).

**Refaire la revue du chantier**
- [ ] AC-9 : Étant donné un `review.md` dont la seule section « chantier » précède la revue de la tranche ajoutée, quand cette tranche est validée puis qu'on lance `atelier set-reviewed`, alors la commande refuse faute de nouvelle revue du chantier.
- [ ] AC-10 : Étant donné le même `review.md`, quand on lance `atelier review-ids --json`, alors `reviewCount` vaut 0 pour la revue du chantier, et les numéros `RB` et `RD` continuent ceux déjà attribués.
- [ ] AC-19 : Étant donné un `review.md` où une section « chantier » précède celle de la tranche ajoutée, quand la revue de cette tranche est consignée sans point en attente, alors `atelier review-ids --json` donne `waiting` vide, et `validation` vaut `ai` en `light` et `minimal`, `user` en `full` ; à la nouvelle revue du chantier, `waiting` est vide aussi (SB1).
- [ ] AC-11 : Étant donné un chantier `minimal` avec une tranche ajoutée, quand on lance `atelier decisions`, alors le dossier contient les décisions d'avant et d'après l'ajout, et n'attribue à une tranche que le code qu'elle a livré.

**Ce qui marche déjà**
- [ ] AC-12 : Étant donné une revue de tranche en cours, quand on amende la spec ou qu'on ajoute une tranche au plan, alors le cycle avance comme aujourd'hui, sans la commande d'ouverture.
- [ ] AC-13 : Étant donné un chantier à tranche unique dont la revue n'est pas enregistrée, quand la spec est amendée, puis les tests rouverts et regelés, alors `nextCommand` vaut `/atelier:build`, et la vérification du surapprentissage est exigée avant d'enregistrer la revue.

**Skills et site** (vérifiés par la revue)
- [ ] AC-14 : Étant donné la skill `review`, quand on la relit, alors, avant la validation d'une revue du chantier, unique ou d'ensemble, elle dit comment essayer ce qui est livré, ou que rien ne s'essaie, et propose les réponses du §2, contestation comprise ; chaque demande est consignée en point `RD` et reçoit une des trois voies, avec son traitement, tranchée par l'utilisateur à tous les niveaux ; à la revue d'ensemble d'un EPIC, un ajustement passe par un enfant ; lancée quand une tranche du plan attend d'être ouverte, elle l'ouvre au lieu de relire ; la nouvelle revue du chantier suit le §2.
- [ ] AC-15 : Étant donné la skill `amend`, quand on la relit, alors elle propose un nouveau chantier pour un autre sujet, ou pour un périmètre qui grossit trop et se scinde utilement, en montrant alors le découpage, et, toutes les tranches étant validées, elle présente l'amendement et la tranche sous un seul accord, annule les deux en cas de refus, même partiel, puis ouvre la tranche et commite l'en-tête.
- [ ] AC-16 : Étant donné la skill `autopilot`, quand on la relit, alors, pour un ajustement qui change la spec, elle s'arrête et indique `/atelier:amend`, puis `/atelier:autopilot`, que l'utilisateur lance ; pour un ajustement sans amendement, sa boucle continue avec la tranche ajoutée (SD7).
- [ ] AC-17 : Étant donné le site, quand on le lit, alors les pages de l'amendement, de la revue, de la clôture, de l'autopilot et de la supervision, le schéma du cycle et la référence des commandes décrivent les trois voies et la tranche de plus, et donnent les deux raisons d'ouvrir un nouveau chantier : un autre sujet, ou un périmètre trop gros qui se scinde utilement.

**Vérification en conditions réelles**
- [ ] AC-18 : Étant donné un dépôt d'essai et le plugin de la branche, quand un chantier `minimal` mené par l'autopilot reçoit un ajustement qui change la spec à sa revue du chantier, alors il va jusqu'à la nouvelle validation sans modification manuelle de l'en-tête ni du plan ; l'essai est consigné au bilan.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->

- Sécurité / autorisation : l'amendement et la validation de la revue du chantier restent un « oui » explicite de l'utilisateur, à tous les niveaux ; les champs d'en-tête ne sont écrits que par la CLI.
- Performance : aucun appel git ajouté à `atelier status`, aux hooks ni au bandeau.
- Accessibilité : la description textuelle du schéma du cycle suit le schéma ; sinon N/A, pas d'autre interface.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : aucun format lu par atelier ne change ; documents en français et en anglais, mode compagnon, Linux et Windows, Node ≥ 22, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts git de fixture : chantier à trois tranches en revue du chantier, enregistrée et non ; chantier à tranche unique, revue enregistrée et non ; tranche ajoutée avec et sans TDD ; deux tranches ajoutées ; `review.md` avec une section « chantier » avant celle de la tranche ajoutée ; compagnon ; chantier en anglais.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
- 2026-12-31 : clés `tdd` et `supervision` retirées de l'en-tête, parce que la conduite se déclare au plan, tranche par tranche (FEAT-147, ADR 0071). Choix de départ, à reprendre au plan : supervision `light`, TDD oui.
