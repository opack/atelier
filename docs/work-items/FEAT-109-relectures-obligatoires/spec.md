---
id: FEAT-109
type: FEAT
title: Rendre les relectures obligatoires
status: draft
tdd: yes
supervision: full   # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-109-relectures-obligatoires
created_at: 2026-12-09
signed_by:
signed_at:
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

Chaque relecture prescrite par le process est exigée par la commande qui clôt l'étape : sans trace d'au moins un passage du relecteur pour l'étape en cours, la commande refuse et dit quel relecteur lancer.

- **Ce qui est prouvé** : qu'au moins un passage du relecteur a eu lieu pour l'étape en cours. Ni le contenu des points, ni leur traitement, ni le nombre de relances. On vise l'oubli et le contournement par mégarde, pas la fraude délibérée.
- **L'étape en cours** :
  - spec : le brouillon du chantier, quelle que soit sa version (les retouches faites après la relecture n'exigent pas de la relancer) ;
  - tests : la tranche en cours ; après une réouverture des tests, un passage postérieur à la réouverture ;
  - surapprentissage : la tranche en cours, si elle est en TDD ;
  - revue de code : la portée en cours (tranche N, chantier, ou portée unique d'un chantier à une tranche) ;
  - ADR : cet ADR.
- **L'enregistrement** : une commande de la CLI enregistre le passage d'un relecteur ; la skill la lance juste après chaque passage. Pas de hook : ils ne tournent pas dans les fils de Projet, où toutes les commandes seraient alors refusées. Pour la revue de code, la trace existe déjà : la section de la revue dans `review.md`.
- **La trace** est committée avec les documents du chantier et ne porte que le relecteur, l'objet relu (empreinte ou tranche) et la date : la relecture de spec reste non archivée (décision du 2026-11-28).
- **Les tests en `full`** : `test-reviewer` relit aussi les tests, et l'utilisateur les relit en plus. Le mode le plus exigeant ne donne pas moins de garanties que `light`.
- **Aucun moyen de passer outre** : ni option, ni `atelier bypass`.

Hors périmètre :
- la preuve que les points ont été traités (déjà contrôlée pour la revue de code par `set-reviewed` et `close-check`) ;
- la protection contre une trace forgée volontairement ;
- l'accord explicite de l'utilisateur à la signature ou à l'acceptation d'un ADR (règle des skills, inchangée) ;
- le plan : `planner` conçoit, il ne relit pas, et `check-plan` contrôle déjà la forme ;
- les chantiers déjà signés : aucune trace exigée rétroactivement pour les étapes passées.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Commandes gardées : `commandSign` (`lib/cli/spec.mjs`), `commandFreezeTests` (`lib/cli/tdd.mjs`), `commandSetReviewed` et `setReviewedRefusal` (`lib/cli/review.mjs`, `lib/review.mjs`), `adr accept` (`lib/cli/adr.mjs`).
- Nouvelle commande d'enregistrement (nom à fixer au plan, par exemple `atelier review-record <relecteur>`), logique pure dans un module de domaine, entrées / sorties dans `lib/cli/` (ADR 0026).
- La trace de la spec et des tranches va naturellement dans l'en-tête de la spec, comme `tests_commit` ou `reviewed_commit` : champs écrits par commande seulement (`COMMAND_SPEC_FIELDS`). Celle d'un ADR reste à placer (question 1).
- Skills touchées : `sign`, `write-tests`, `build`, `adr`, `review` (rappel), et `status` pour la prochaine étape.
- Site : la page du process et les pages des étapes concernées (vouvoiement du lecteur).
- Chantiers en parallèle qui touchent les mêmes commandes : TEC-102 (préalables refusés par la CLI), FIX-58 (cohérence tranches, gel, revue), FIX-104 (signataire). Vérifier leur état en tête de plan.
- Un chantier en cours au moment de la livraison devra relancer le relecteur de son étape en cours s'il ne l'a pas enregistré.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

1. Où vit la trace de relecture d'un ADR : dans l'ADR proposé, dans la spec du chantier, ou dans `decisions.md` ? À trancher au plan.
2. Nom et forme exacts de la commande d'enregistrement et des champs. À trancher au plan.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un chantier actif dont la spec est en brouillon, quand la commande d'enregistrement est lancée pour `spec-critic`, alors la spec porte une trace avec la date et l'empreinte de la version relue, et aucun contenu de relecture.
- [ ] AC-2 : Étant donné une spec en brouillon complète sans trace de relecture, quand `atelier sign` est lancé, alors la signature est refusée (code 2), la spec est inchangée, et le message nomme le relecteur à lancer (`spec-critic`, par `/atelier:sign`).
- [ ] AC-3 : Étant donné une spec relue puis retouchée, quand `atelier sign` est lancé, alors la signature passe et la trace reste dans l'en-tête.
- [ ] AC-4 : Étant donné une spec déjà signée, ou aucun chantier actif, quand la commande d'enregistrement est lancée pour `spec-critic`, alors elle refuse sans rien écrire.
- [ ] AC-5 : Étant donné une tranche dont les tests sont commités sans trace de relecture des tests pour cette tranche, quand `atelier freeze-tests` est lancé, alors le gel est refusé (code 2), quel que soit le niveau de supervision, et le message nomme `test-reviewer`.
- [ ] AC-6 : Étant donné une trace de relecture des tests pour une tranche précédente seulement, quand `atelier freeze-tests` est lancé dans la tranche en cours, alors le gel est refusé.
- [ ] AC-7 : Étant donné des tests rouverts (`atelier reopen-tests`) après un gel, quand `atelier freeze-tests` est lancé sans trace de relecture postérieure à la réouverture, alors le regel est refusé ; avec une telle trace, il passe.
- [ ] AC-8 : Étant donné une tranche en TDD sans trace de vérification du surapprentissage pour cette tranche, quand `atelier set-reviewed` est lancé, alors la revue n'est pas enregistrée (code 2) et le message nomme `overfit-checker`.
- [ ] AC-9 : Étant donné une tranche « TDD : non », ou la revue du chantier, quand `atelier set-reviewed` est lancé sans trace de vérification du surapprentissage, alors cette trace n'est pas exigée.
- [ ] AC-10 : Étant donné un `review.md` absent, vide, ou sans section de revue pour la portée en cours, quand `atelier set-reviewed` est lancé, alors la revue n'est pas enregistrée (code 2) et le message nomme `reviewer`, par `/atelier:review`.
- [ ] AC-11 : Étant donné un `review.md` dont une section de revue porte sur une autre tranche que la tranche en cours, quand `atelier set-reviewed` est lancé, alors cette section ne compte pas pour la tranche en cours.
- [ ] AC-12 : Étant donné un ADR proposé sans trace de relecture, quand `atelier adr accept <NNNN>` est lancé, alors l'acceptation est refusée (code 2) et le message nomme `spec-critic` en mode ADR, par `/atelier:adr` ; avec une trace pour cet ADR, elle passe.
- [ ] AC-13 : Étant donné un débrayage actif (`atelier bypass on`), quand une des commandes gardées est lancée sans la trace exigée, alors elle refuse de la même façon.
- [ ] AC-14 : Étant donné un SPIKE sans TDD ou un EPIC sans branche d'intégration, dispensés de revue, quand la clôture est préparée, alors aucune trace de revue de code ni de surapprentissage n'est exigée ; la spec d'un EPIC exige toujours sa trace de relecture à la signature.
- [ ] AC-15 : Étant donné une étape dont la trace exigée manque, quand `atelier status` est lancé, alors la prochaine étape indiquée est la relecture manquante, pas la commande qui la refuserait.
- [ ] AC-16 : Étant donné les skills `sign`, `write-tests`, `build` et `adr`, quand on les relit, alors chacune lance la commande d'enregistrement juste après chaque passage de son relecteur, et `write-tests` lance `test-reviewer` dans tous les niveaux de supervision, la relecture de l'utilisateur s'ajoutant en `full`. Vérifié par revue.
- [ ] AC-17 : Étant donné le site, quand on lit les pages du process et des étapes concernées, alors elles disent que chaque relecture est exigée par la commande qui clôt l'étape, et que les tests sont relus par `test-reviewer` dans tous les niveaux. Vérifié par revue.
- [ ] AC-18 : Étant donné l'ADR proposé par ce chantier (« une relecture prescrite est exigée par la CLI, jamais par la seule skill »), quand le chantier est clos, alors il est accepté. Vérifié par `close-check`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, outil local ; une trace forgée volontairement n'est pas couverte (hors périmètre).
- Performance : la lecture de la trace ne lance aucun `git` de plus que les commandes gardées n'en lancent déjà, sauf l'empreinte de la spec à l'enregistrement.
- Accessibilité : N/A, sorties texte de la CLI.
- Données personnelles : N/A, la trace ne porte qu'un relecteur, une empreinte et une date.
- Compatibilité : Node ≥ 22, sans dépendance ; marche dans les fils de Projet sans hook. Aucune lecture d'un ancien format (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

- Cas réel : FEAT-89, signée sans relecture (8830923).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
