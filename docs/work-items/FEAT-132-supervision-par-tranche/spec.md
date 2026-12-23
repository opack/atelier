---
id: FEAT-132
type: FEAT
title: Supervision par tranche
status: draft
tdd: yes
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/stoic-wright-sk6pph
created_at: 2026-12-23
signed_by:
signed_at:
rel_parent: EPIC-68
rel_depends_on: FEAT-82
---

# FEAT-132 Supervision par tranche

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

La supervision (`full`, `light`, `minimal`) se règle pour un chantier entier et se fige à la signature (ADR 0036). Or les tranches d'un même chantier n'ont pas toutes le même risque : une tranche de logique sensible mérite une relecture humaine, une tranche de documentation ou de câblage non. L'utilisateur choisit donc aujourd'hui entre être trop sollicité et trop déléguer.

Le TDD a connu le même problème et l'a réglé par une déclaration par tranche (FIX-20, ADR 0006). Pour la supervision, le seul recours est un amendement de la spec : FEAT-111 est ainsi passé de `full` à `light` à partir de sa tranche 3.

Sans ce chantier, l'utilisateur continue d'amender le contrat pour un réglage de conduite, ou garde un niveau inadapté à une partie des tranches.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Déclaration.** Dans `plan.md`, chaque tranche peut porter un segment facultatif « Supervision : full », « Supervision : light » ou « Supervision : minimal », à côté de « TDD : oui|non ». Sans lui, la tranche suit le niveau du chantier. `/atelier:plan` ne propose un niveau que pour les tranches où il doit différer, avec sa raison.

**Portée.** Le niveau effectif de la tranche règle tout ce qui se décide pendant elle : écriture et relecture des tests, implémentation, revue de la tranche. Le plan, la revue du chantier et la clôture suivent toujours le niveau du chantier. Tout niveau est permis dans tout chantier, y compris une tranche `minimal` dans un chantier `full` ou `light` : les décisions que l'IA y prend seule sont alors présentées à l'utilisateur à la revue du chantier (dossier de décisions de FEAT-82). Un chantier à tranche unique n'a que le niveau du chantier : sa revue unique est aussi celle du chantier.

**Changement en cours de route.** Pour la tranche en cours, une commande `atelier set-supervision <niveau> [raison]`, sur le modèle de `set-tdd`, trace le changement dans les amendements. Pour une tranche à venir, on modifie sa ligne dans `plan.md`. Une tranche déjà validée ne change plus.

**Qui décide.** L'IA peut proposer un niveau, ou passer d'elle-même à un niveau plus strict. Un niveau plus souple que celui en vigueur pour la tranche revient toujours à l'utilisateur, même en `minimal` : sinon l'IA pourrait lever une relecture humaine que l'utilisateur a demandée sur une tranche précise.

**Affichage.** `atelier status`, le démarrage de session, le bandeau et les skills montrent et suivent le niveau effectif de la tranche en cours.

**Hors périmètre** : le contenu des trois niveaux (table « Qui décide quoi » de l'ADR 0036) ; un quatrième niveau ; un niveau par étape (tests, implémentation, revue) dans une tranche ; un niveau déduit du type ou du contenu de la tranche ; un niveau pour les lots d'un EPIC ; le changement du niveau du chantier, qui reste un amendement.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **Résolution** : `resolveSupervision` (`lib/spec.mjs`) est la règle unique ; elle doit rendre le niveau effectif de la tranche et le niveau du chantier. Ses appelants : `lib/cli/next-step.mjs` (`status`), `lib/cli/review-points.mjs` (validation d'une revue), `lib/cli/spec.mjs` (`sign`, niveau du chantier seulement).
- **Modèle à suivre** : `planSlices`, `planProblems` et `checkPlanValues` (`lib/slices.mjs`) lisent « TDD » et écrivent `slice_tdd` ; `effectiveTdd`, `setTddRefusal` et `setTddUpdate` (`lib/tdd.mjs`) le résolvent et le changent. Un champ `slice_supervision`, écrit par la CLI seule, suivrait la même voie, posé par `check-plan` puis par `set-reviewed` au passage de tranche.
- **Tranche reprise** : `sliceResumed` (`lib/slices.mjs`) traite toute entrée d'amendement décidée par l'utilisateur comme une reprise, qui lui renvoie la validation. L'entrée de `set-supervision` ne doit pas compter, sinon passer une tranche en `light` resterait sans effet.
- **Vocabulaire** : le segment « Supervision » et l'entrée d'amendement s'ajoutent à `VOCABULARY` (ADR 0009).
- **Skills** : `plan`, `write-tests`, `build`, `review`, `amend`, `autopilot` ; template `plan.md`.
- **Dossier de décisions** (FEAT-82) : il suit les décisions marquées `(Claude)`, pas le niveau. À vérifier : une tranche `minimal` dans un chantier `full` ou `light` doit aussi y mener, sans quoi ses décisions passeraient en silence.
- **ADR** : l'ADR 0036 règle la supervision par chantier et la fige à la signature. Un nouvel ADR doit le remplacer en réénonçant toute la règle (ADR 0014).
- **Site** : `fondations/supervision.md`, pages du cycle, `reference/commandes.md`, `reference/configuration.md`, `agent/autopilot.md`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

**Déclaration et résolution**
- [ ] AC-1 : Étant donné un chantier signé en `full` dont la tranche 2 déclare « Supervision : light », quand la tranche 2 est en cours, alors `atelier status --json` donne `light` comme niveau effectif et `full` comme niveau du chantier ; pendant les tranches sans déclaration, les deux valent `full`.
- [ ] AC-2 : Étant donné un plan sans aucun segment « Supervision », quand on lance `atelier check-plan` puis `atelier status --json`, alors aucun problème n'est signalé et le niveau effectif est celui du chantier, comme avant.
- [ ] AC-3 : Étant donné une tranche dont le segment vaut autre chose que `full`, `light` ou `minimal` (casse comprise), ou est répété, quand on lance `atelier check-plan`, alors la commande refuse en nommant la tranche, la valeur et les valeurs admises ; un niveau de tranche invalide lu ailleurs donne un niveau `null` et un problème, jamais un repli.
- [ ] AC-4 : Étant donné un plan à tranche unique qui déclare une supervision, quand on lance `atelier check-plan`, alors la commande refuse et renvoie au niveau du chantier.
- [ ] AC-5 : Étant donné la revue du chantier d'un chantier `full` dont la dernière tranche était en `light`, quand on lance `atelier review-ids --json`, alors `validation` vaut `user` et le niveau effectif est celui du chantier.
- [ ] AC-6 : Étant donné une revue de tranche dont tous les points sont `corrigé` ou `test ajouté`, quand on lance `atelier review-ids --json`, alors `validation` vaut `ai` si la tranche est en `light` dans un chantier `full`, et `user` si elle est en `full` dans un chantier `light`.

**Changement en cours de route**
- [ ] AC-7 : Étant donné une tranche numérotée en cours, quand on lance `atelier set-supervision light 'raison'`, alors le niveau effectif change pour elle seule, une entrée datée (tranche, ancien et nouveau niveau, raison) s'ajoute aux amendements, et la tranche ne compte pas comme reprise ; la tranche suivante reprend sa déclaration, ou le niveau du chantier.
- [ ] AC-8 : Étant donné un chantier non signé, clos, à tranche unique, un EPIC, une revue du chantier en cours, ou une valeur invalide, quand on lance `atelier set-supervision`, alors la commande refuse avec la raison et n'écrit rien.
- [ ] AC-9 : Étant donné une ligne de `plan.md` modifiée pour une tranche à venir, quand cette tranche commence, alors elle prend le niveau déclaré ; la même modification sur une tranche en cours ou validée ne change pas le niveau effectif.

**Skills** (vérifiés par la revue)
- [ ] AC-10 : Étant donné les skills `write-tests`, `build`, `review` et `autopilot`, quand on les relit, alors chacune applique le niveau effectif de la tranche pendant la tranche et celui du chantier pendant la revue du chantier ; quand une tranche a été menée en `minimal`, le dossier de décisions est présenté à la revue du chantier, quel que soit le niveau de ce dernier.
- [ ] AC-11 : Étant donné les skills qui peuvent changer le plan ou le niveau (`plan`, `build`, `review`, `amend`), quand on les relit, alors un niveau plus souple que celui en vigueur pour la tranche demande un accord explicite de l'utilisateur à tous les niveaux, `minimal` compris, et un niveau plus strict se consigne sans question.
- [ ] AC-12 : Étant donné la skill `plan`, quand on la relit, alors elle propose un niveau pour les seules tranches où il doit différer de celui du chantier, avec sa raison, et le montre dans la proposition soumise à validation.

**Documentation** (vérifiée par la revue)
- [ ] AC-13 : Étant donné le site et le template `plan.md`, quand on les lit, alors le segment, `atelier set-supervision`, la portée du niveau d'une tranche et la règle « plus souple : utilisateur » y sont décrits, et la note de version annonce l'ajout.
- [ ] AC-14 : Étant donné l'ADR qui remplace l'ADR 0036, quand le chantier se clôt, alors il est accepté par l'utilisateur et réénonce la règle entière, niveau de tranche compris.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : signature, amendement, ADR et clôture restent un « oui » explicite de l'utilisateur (ADR 0012, 0013) ; la règle « plus souple : utilisateur » est une consigne de skill, pas une barrière (ADR 0004), et chaque changement laisse une trace.
- Performance : aucun appel git ajouté à `atelier status`, aux hooks ni au bandeau.
- Accessibilité : N/A, sortie texte en terminal et pages de site au gabarit existant.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : ajout facultatif, un plan existant garde son sens ; Linux et Windows, Node 22 et 24, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts git de fixture : chantier à trois tranches (`full` par défaut, une tranche `light`, une sans déclaration) ; chantier `light` avec une tranche `full` ; chantier à tranche unique ; plan aux segments invalides et répétés ; compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
