---
id: FEAT-109
type: FEAT
title: Rendre les relectures obligatoires
status: done
branch: feat/FEAT-109-relectures-obligatoires
created_at: 2026-12-09
signed_by: Opack
signed_at: 2026-12-10
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 3fe2e1b6fc15622bf326e1c05b9e226dc3a3ee7e
tests_reviewed_at: 
overfit_checked_at: 
adrs_reviewed: 0035, 0036
last_slice: 10
reviewed_commit: 07670754e7d163ed8e655e9124e20148ba5c293c
done_at: 2026-12-13
---

# FEAT-109 Rendre les relectures obligatoires

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Le 2026-12-09, la spec de FEAT-89 a été signée sans relecture par `spec-critic` (commit 8830923). L'agent a lu « ok tu peux signer » comme une dispense et a lancé `atelier sign` directement. La commande a accepté : elle ne contrôle que la forme de la spec.

Ce n'est pas un cas isolé. Aucune relecture faite par un sous-agent n'est vérifiée par la CLI, toutes ne tiennent qu'au texte des skills :

| Étape | Relecture prescrite | Ce que la CLI contrôle aujourd'hui |
|---|---|---|
| Spec | `spec-critic` avant `atelier sign` | la forme de la spec |
| Tests | l'utilisateur en `full`, `test-reviewer` en `light` et `minimal`, avant `atelier freeze-tests` | des tests commités, rien sur leur relecture |
| Build | `overfit-checker` (tranche TDD) avant le commit de la tranche | rien |
| Revue | `reviewer` avant `atelier set-reviewed` | les points de `review.md` traités ; un `review.md` vide ou sans section pour la tranche passe |
| ADR | `spec-critic` en mode ADR avant `atelier adr accept` | la forme de l'ADR |

Une skill ne protège pas d'un oubli : dans les fils de Projet, le plugin n'y est même pas chargé (il déclare des hooks que ces sessions n'exécutent pas), et l'agent suit la skill de mémoire ou lance la CLI directement. La rigueur est tout l'intérêt de la méthode : une étape de relecture qu'on peut sauter sans que rien ne le signale est un trou du cadre.

Si on ne fait rien, chaque chantier dépend de la vigilance de l'agent du moment, et une spec, des tests ou un code non relus passent sans trace.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

Chaque relecture prescrite par le process est exigée par la commande qui clôt l'étape : sans trace d'au moins un passage du relecteur pour l'étape en cours, la commande refuse et dit quel relecteur lancer, et par quelle skill.

- **Ce qui est prouvé** : qu'au moins un passage du relecteur a eu lieu pour l'étape en cours. Ni le contenu des points, ni leur traitement, ni le nombre de relances. On vise l'oubli et le contournement par mégarde, pas la fraude délibérée.
- **L'étape en cours** :
  - spec : le brouillon du chantier, quelle que soit sa version (les retouches faites après la relecture n'exigent pas de la relancer) ;
  - tests : la tranche en cours, depuis la dernière réouverture des tests s'il y en a eu une ;
  - surapprentissage : la tranche en cours, si elle est en TDD, depuis la dernière réouverture des tests s'il y en a eu une ;
  - revue de code : la portée en cours (tranche N, revue du chantier, chantier à tranche unique, revue d'ensemble d'un EPIC à branche d'intégration) ;
  - ADR : cet ADR.
- **L'enregistrement** : une commande de la CLI enregistre le passage d'un relecteur (`spec-critic`, `test-reviewer`, `overfit-checker`, `spec-critic` en mode ADR avec le numéro de l'ADR) ; la skill la lance juste après chaque passage, puis commite la spec par la commande `atelier commit-docs` que la commande d'enregistrement affiche. Pas de hook : ils ne tournent pas dans les fils de Projet, où toutes les commandes seraient alors refusées.
- **La trace** est écrite dans l'en-tête de la spec du chantier actif, dans des champs que seules les commandes écrivent (ADR 0003) : la date du passage pour la spec, les tests et le surapprentissage, et la liste des numéros d'ADR relus. Elle ne porte jamais le contenu de la relecture : la relecture de spec reste non archivée (décision de Didier du 2026-11-28, suite FEAT-35/F6). Les commandes effacent la trace devenue sans objet, comme elles le font pour `tests_commit` : `reopen-tests` efface celles des tests et du surapprentissage, et `set-reviewed`, au passage à la tranche suivante ou à la revue du chantier, efface celles des tests et du surapprentissage. Exiger une trace revient donc à vérifier qu'elle existe.
- **La revue de code** a déjà sa trace : la section de la revue dans `review.md`, dont le titre porte la portée (`## Revue N : <portée> : <date>`, portée « tranche N », « chantier » pour la revue du chantier et un chantier à tranche unique, « ensemble » pour la revue d'ensemble d'un EPIC). La CLI lit cette portée, avec les termes de `VOCABULARY` ; seules les sections `## Revue …` comptent. Quand un `reviewed_commit` est déjà enregistré pour la portée en cours (revue du chantier devenue obsolète, ADR 0007), et que HEAD en diffère, une section ne compte que si son commit revu (`- Commit revu :`, un hash) est postérieur à ce `reviewed_commit`, c'est-à-dire HEAD ou un de ses ancêtres sans être le `reviewed_commit` ni un de ses ancêtres : du code commité après une revue ne se réenregistre pas sans nouveau passage du `reviewer`. Le commit revu qu'écrit la skill dans une section est celui que donne la CLI (`atelier status --json`), jamais une valeur qu'elle tire elle-même de git (ADR 0026).
- **Les tests en `full`** : `test-reviewer` relit aussi les tests ; ses corrections directes sont soumises à l'utilisateur, qui relit ensuite les tests avant le gel (ADR 0036, qui remplace l'ADR 0019).
- **Aucun moyen de passer outre** : ni option, ni `atelier bypass`.
- **Les impasses** : quand une trace manque, `atelier status` indique la relecture à faire et la skill qui la lance ; `/atelier:build` passe directement à la vérification du surapprentissage quand les tests sont verts et le code de la tranche commité.

Hors périmètre :
- la preuve que les points ont été traités (déjà contrôlée pour la revue de code par `set-reviewed` et `close-check`) ;
- la protection contre une trace forgée volontairement ;
- l'accord explicite de l'utilisateur à la signature ou à l'acceptation d'un ADR (règle des skills, inchangée) ;
- le plan : `planner` conçoit, il ne relit pas, et `check-plan` contrôle déjà la forme ;
- `close-check` : il exige déjà `reviewed_commit` et n'exige aucune trace de plus ;
- les chantiers déjà signés : aucune trace exigée rétroactivement pour les étapes passées.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Commandes gardées : `commandSign` (`lib/cli/spec.mjs`), `commandFreezeTests` et `commandReopenTests` (`lib/cli/tdd.mjs`), `commandSetReviewed` et `setReviewedRefusal` (`lib/cli/review.mjs`, `lib/review.mjs`), `adr accept` (`lib/cli/adr.mjs`, qui exige déjà un chantier actif ouvert).
- Nouvelle commande d'enregistrement, logique pure dans un module de domaine, entrées / sorties dans `lib/cli/` (ADR 0026). Nouveaux champs dans `COMMAND_SPEC_FIELDS`.
- Lecture de la portée des titres de `review.md` (`lib/review-points.mjs`) ; termes nouveaux dans `VOCABULARY`.
- `lib/next-step.mjs` pour la prochaine étape et `nextCommand`.
- Skills touchées : `sign`, `write-tests`, `build`, `adr`, `review` (titre de section avec la portée).
- Site : la page du process et les pages des étapes concernées (vouvoiement du lecteur).
- Chantiers en parallèle qui touchent les mêmes commandes : TEC-102 (préalables refusés par la CLI), FIX-58 (cohérence tranches, gel, revue), FIX-104 (signataire). Vérifier leur état en tête de plan.
- Un chantier en cours au moment de la livraison devra relancer le relecteur de son étape en cours s'il ne l'a pas enregistré, et renommer à la main les titres de son `review.md` sans portée (`## Revue 1 : <date>`, `## Revue : <date>`) : aucune lecture de l'ancien format (ADR 0011).
- Le modèle `templates/review.md` : son commentaire donne « chantier » comme portée d'un chantier à tranche unique, au lieu de « rien ».
- `agents/test-reviewer.md` et l'annonce du niveau de supervision par `/atelier:sign` supposent un relecteur de tests limité à `light` et `minimal` : à mettre à jour.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

1. Nom et forme exacts de la commande d'enregistrement et des champs. À trancher au plan.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un chantier actif dont la spec est en brouillon, quand la commande d'enregistrement est lancée pour `spec-critic`, alors l'en-tête de la spec porte la date du passage, sans aucun contenu de relecture, et la commande affiche la commande `atelier commit-docs` qui commite la spec.
- [ ] AC-2 : Étant donné une spec en brouillon complète sans trace de relecture, quand `atelier sign` est lancé, alors la signature est refusée (code 2), la spec est inchangée, et le message nomme `spec-critic` et `/atelier:sign`.
- [ ] AC-3 : Étant donné une spec relue puis retouchée, quand `atelier sign` est lancé, alors la signature passe et la trace reste dans l'en-tête.
- [ ] AC-4 : Étant donné la commande d'enregistrement, quand elle est lancée sans chantier actif, pour un relecteur inconnu, pour `spec-critic` sur une spec déjà signée, pour `test-reviewer` hors de l'écriture des tests (tests figés, tranche sans TDD), pour `overfit-checker` dans une tranche sans TDD ou avant le gel de ses tests, ou pour un ADR qui n'est pas proposé dans le dossier du chantier actif, alors elle refuse (code 2) sans rien écrire.
- [ ] AC-5 : Étant donné une trace déjà enregistrée pour une étape, quand la commande d'enregistrement est relancée pour la même étape, alors la date est remplacée, sans doublon ; pour un ADR déjà relu, le numéro n'est pas répété.
- [ ] AC-6 : Étant donné une tranche dont les tests sont commités sans trace de relecture des tests, quand `atelier freeze-tests` est lancé, alors le gel est refusé (code 2), quel que soit le niveau de supervision, et le message nomme `test-reviewer` et `/atelier:write-tests`.
- [ ] AC-7 : Étant donné une trace de relecture des tests enregistrée dans une tranche, quand `atelier set-reviewed` fait passer à la tranche suivante ou à la revue du chantier, alors cette trace et celle du surapprentissage sont effacées, et `atelier freeze-tests` dans la tranche suivante est refusé tant qu'une nouvelle relecture n'est pas enregistrée.
- [ ] AC-8 : Étant donné des tests rouverts par `atelier reopen-tests`, quand la commande s'exécute, alors les traces de relecture des tests et de vérification du surapprentissage sont effacées, et le regel est refusé jusqu'à l'enregistrement d'une nouvelle relecture ; avec elle, il passe.
- [ ] AC-9 : Étant donné une tranche en TDD sans trace de vérification du surapprentissage, quand `atelier set-reviewed` est lancé, alors la revue n'est pas enregistrée (code 2) et le message nomme `overfit-checker` et `/atelier:build`.
- [ ] AC-10 : Étant donné une tranche « TDD : non », la revue du chantier, ou un chantier sans TDD, quand `atelier set-reviewed` est lancé sans trace de vérification du surapprentissage, alors cette trace n'est pas exigée.
- [ ] AC-11 : Étant donné un `review.md` absent, vide, ou sans section de revue pour la portée en cours, quand `atelier set-reviewed` est lancé, alors la revue n'est pas enregistrée (code 2) et le message nomme `reviewer` et `/atelier:review`.
- [ ] AC-12 : Étant donné un `review.md` dont les sections portent sur d'autres portées (une autre tranche, ou « chantier » pendant une tranche), quand `atelier set-reviewed` est lancé, alors ces sections ne comptent pas pour la portée en cours.
- [ ] AC-13 : Étant donné un chantier à tranche unique avec une section de portée « chantier », ou un EPIC à branche d'intégration en revue d'ensemble avec une section de portée « ensemble », quand `atelier set-reviewed` est lancé, alors la section compte pour la portée en cours.
- [ ] AC-14 : Étant donné un `review.md` dont un titre `## Revue …` a une portée absente ou mal formée, quelle que soit la portée en cours, quand `atelier set-reviewed` est lancé, alors il refuse (code 2) en citant le titre et la forme attendue ; les autres titres de niveau 2 sont ignorés.
- [ ] AC-22 : Étant donné une revue du chantier enregistrée (`reviewed_commit`) puis du code commité ensuite, quand `atelier set-reviewed` est lancé sans nouvelle section « chantier » dont le commit revu est postérieur au `reviewed_commit` enregistré, alors la revue n'est pas enregistrée (code 2) et le message nomme `reviewer` et `/atelier:review` ; avec une telle section, elle passe. Un commit revu est postérieur quand c'est HEAD ou un de ses ancêtres, sans être le `reviewed_commit` enregistré ni un de ses ancêtres ; un commit introuvable, ou désigné autrement que par un hash (complet ou abrégé), ne compte pas. Le contrôle ne vaut que si HEAD diffère du `reviewed_commit` enregistré. Le message cite le `reviewed_commit` enregistré et `atelier status --json`, qui donne le commit à écrire. Il en va de même pour la revue d'ensemble d'un EPIC à branche d'intégration et sa section « ensemble ».
- [ ] AC-23 : Étant donné une spec du chantier actif, quand un outil d'édition (Write, Edit) tente d'ajouter, de modifier ou d'effacer un champ de trace de relecture, alors la garde d'écriture le refuse en nommant le champ ; seules les commandes de la CLI écrivent ces champs.
- [ ] AC-15 : Étant donné un ADR proposé sans trace de relecture, quand `atelier adr accept <NNNN>` est lancé, alors l'acceptation est refusée (code 2) et le message nomme `spec-critic` en mode ADR et `/atelier:adr` ; avec une trace pour cet ADR, elle passe.
- [ ] AC-16 : Étant donné un débrayage actif (`atelier bypass on`), quand une des commandes gardées est lancée sans la trace exigée, alors elle refuse de la même façon.
- [ ] AC-17 : Étant donné un SPIKE sans TDD ou un EPIC sans branche d'intégration, quand `atelier sign` est lancé, alors la trace de relecture de la spec est exigée comme pour tout chantier ; `close-check` n'exige aucune trace de plus qu'aujourd'hui.
- [ ] AC-18 : Étant donné une étape dont la trace exigée manque, quand `atelier status --json` est lancé, alors `nextStep` nomme la relecture à faire et `nextCommand` vaut la skill qui la lance : `/atelier:sign` pour la spec, `/atelier:write-tests` pour les tests, `/atelier:build` pour le surapprentissage, `/atelier:review` pour la revue de code.
- [ ] AC-19 : Étant donné les skills `sign`, `write-tests`, `build`, `adr` et `review`, quand on les relit, alors chacune lance la commande d'enregistrement juste après chaque passage de son relecteur puis commite la spec, `write-tests` lance `test-reviewer` dans tous les niveaux de supervision et soumet ses corrections directes à l'utilisateur en `full`, `build` passe directement à la vérification du surapprentissage quand les tests sont verts et le code de la tranche commité, `review` écrit la portée dans le titre de chaque section, le modèle `review.md` donne « chantier » pour un chantier à tranche unique, `agents/test-reviewer.md` vaut pour tous les niveaux, et `/atelier:sign` annonce la relecture des tests par `test-reviewer` à tous les niveaux, l'utilisateur relisant après lui en `full`. Vérifié par revue.
- [ ] AC-20 : Étant donné le site, quand on lit les pages du process et des étapes concernées, alors elles disent que chaque relecture est exigée par la commande qui clôt l'étape, et que les tests sont relus par `test-reviewer` dans tous les niveaux. Vérifié par revue.
- [ ] AC-21 : Étant donné les ADR proposés par ce chantier (0035 « une relecture prescrite est exigée par la CLI », 0036 qui remplace l'ADR 0019), quand le chantier est clos, alors ils sont acceptés. Vérifié par `close-check`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, outil local ; une trace forgée volontairement n'est pas couverte (hors périmètre).
- Performance : la lecture de la trace ne lance aucun `git` de plus que les commandes gardées n'en lancent déjà, sauf un test d'ascendance quand une revue du chantier a déjà été enregistrée (AC-22).
- Accessibilité : N/A, sorties texte de la CLI.
- Données personnelles : N/A, la trace ne porte que des dates et des numéros d'ADR.
- Compatibilité : Node ≥ 22, sans dépendance ; marche dans les fils de Projet sans hook. Aucune lecture d'un ancien format (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

- Cas réel : FEAT-89, signée sans relecture (8830923).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-10 : ajout d'AC-23 (la garde refuse l'édition des champs de trace) et, dans le §2 et AC-22, le commit revu d'une section de `review.md` vient de la CLI ; manques relevés par le planner : l'ADR 0003 veut ces champs écrits par la CLI seule, et l'ADR 0026 interdit qu'une décision de la CLI repose sur une valeur que la skill tire de git.
- 2026-12-10 : tests rouverts (gel quitté : 5a61c5a640f94953fb4101343a38cde40b6d3a5e) : RD8 : le parcours compagnon commite la trace du surapprentissage à l'étape review 2, effacée désormais par set-reviewed
- 2026-12-10 : tests regelés : 73d0e0c
- 2026-12-10 : AC-22 précisé : le contrôle ne vaut que si HEAD diffère du `reviewed_commit`, « postérieur » se définit par l'historique de HEAD, seul un hash compte, le message cite le `reviewed_commit`, et la règle vaut aussi pour la revue d'ensemble d'un EPIC ; sans cela, un amendement seul en compagnon ou un rebase bloquait `set-reviewed` pour toujours (relecture des tests de la tranche 7, D1, D2, D4, D5)
- 2026-12-10 : tests rouverts (gel quitté : ada1d62) : test AC-22 « précède ou n'en descend pas » cassé dans sa mise en place : git switch refusé par review.md non commité ; création de la branche side déplacée avant l'écriture de review.md
- 2026-12-11 : tests regelés : a41f4c7
- 2026-12-12 : tests rouverts (gel quitté : 9bf0b12) : OD12, OD15, OD17 (overfit tranche 9) : cas CASES de la revue obsolète sans trace, trace faite d'espaces dans reviewTraces, libellé de build TDD qui nomme overfit-checker
- 2026-12-12 : tests regelés : 418fe89
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
