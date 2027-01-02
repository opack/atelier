---
id: FEAT-132
type: FEAT
title: Supervision par tranche
status: abandoned
branch: feat/FEAT-132-supervision-par-tranche
created_at: 2026-12-23
signed_by: Opack
signed_at: 2026-12-23
rel_parent: EPIC-68
rel_depends_on: FEAT-82
spec_reviewed_at: 2026-12-23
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

**Déclaration.** Dans `plan.md`, chaque tranche peut porter un segment facultatif « Supervision : full », « Supervision : light » ou « Supervision : minimal », à côté de « TDD : oui|non ». Une raison peut suivre entre parenthèses, « Supervision : light (raison) », comme « TDD : non (raison) » (FEAT-82, SD1). Sans ce segment, la tranche suit le niveau du chantier. `/atelier:plan` ne propose un niveau que pour les tranches où il doit différer, avec sa raison.

**Portée.** Le niveau effectif de la tranche règle tout ce qui se décide pendant elle : écriture et relecture des tests, implémentation, revue de la tranche. Le plan, la revue du chantier et la clôture suivent toujours le niveau du chantier. Tout niveau est permis dans tout chantier, y compris une tranche `minimal` dans un chantier `full` ou `light` : les décisions que l'IA y prend seule sont alors présentées à l'utilisateur à la revue du chantier. Un chantier à tranche unique n'a que le niveau du chantier : sa revue unique est aussi celle du chantier.

Une décision prise pendant une tranche qui modifie l'entrée d'une autre dans `plan.md` (découpage, périmètre, AC, TDD) est une décision de plan : elle suit le niveau du chantier. Une tranche `minimal` ne permet donc pas à l'IA de réécrire seule la suite d'un chantier `full`. Le niveau d'une tranche, en cours ou à venir, suit la seule règle « Qui décide » ci-dessous (SD10). Reporter un point de revue vers une autre tranche suit le niveau de la tranche en cours ; le point est ensuite traité au niveau de la tranche qui le reçoit (SD20). Rouvrir un test figé pendant la tranche suit le niveau de la tranche en cours, même si le test vient d'une tranche précédente ; en `minimal`, le dossier le montre.

**Dossier de décisions.** La commande livrée par FEAT-82 répond à tous les niveaux, mais la skill `review` ne présente le dossier que dans un chantier `minimal`. Elle le présente aussi dès qu'une tranche a été menée, même en partie, en `minimal`, quelle qu'en soit la cause : déclaration au plan, `set-supervision`, ou niveau du chantier avant un amendement qui l'a durci (SB1). La procédure est la même : documents commités avant, dossier entier, entrée contestée qui devient un `RD`. Hors d'un chantier `minimal`, la skill cite d'abord les tranches menées en `minimal` (SD11). C'est la CLI qui dit lesquelles, à partir d'une trace qu'elle écrit dans l'en-tête de la spec ; une trace illisible est signalée, et le dossier est présenté (SD21).

**Début d'une tranche.** Le niveau effectif d'une tranche se fixe quand elle commence : au premier `atelier check-plan` réussi pour la tranche 1, au `set-reviewed` de la précédente pour les autres (SD14). Un amendement du niveau du chantier ne vaut donc que pour les tranches à venir et la revue du chantier ; `/atelier:amend` le dit et propose `set-supervision` pour la tranche en cours.

**Changement en cours de route.** Pour la tranche en cours, une commande `atelier set-supervision <niveau> [raison]`, sur le modèle de `set-tdd`, trace le changement dans les amendements. Avec `--ai`, sur le modèle de `reopen-tests --ai`, l'entrée porte `(Claude)`, et la CLI refuse un niveau plus souple que celui en vigueur (SD15). Pour une tranche à venir, on modifie sa ligne dans `plan.md`. Si la ligne de la tranche en cours diffère du niveau appliqué, `atelier check-plan` avertit et renvoie à `set-supervision` (SD14). Une tranche déjà validée ne change plus. Le niveau de tranche n'existe que pour une tranche numérotée d'un chantier à plusieurs tranches (SD16).

**Qui décide.** Du plus strict au plus souple : `full`, `light`, `minimal`. L'IA peut proposer un niveau, ou passer d'elle-même à un niveau plus strict. Un niveau plus souple que celui en vigueur pour la tranche revient toujours à l'utilisateur, même en `minimal` : sinon l'IA pourrait lever une relecture humaine que l'utilisateur a demandée sur une tranche précise.

**Affichage.** `atelier status`, le démarrage de session, le bandeau et les skills d'étape montrent et suivent le niveau effectif de la tranche en cours, ou « supervision invalide ». Quand il diffère de celui du chantier, `atelier status` donne les deux (SD12).

**Hors périmètre** : le contenu des trois niveaux (table « Qui décide quoi » de l'ADR 0036) ; un quatrième niveau ; un niveau par étape (tests, implémentation, revue) dans une tranche ; un niveau déduit du type ou du contenu de la tranche ; un niveau pour les lots d'un EPIC ; le changement du niveau du chantier, qui reste un amendement ; l'autopilot, qui relaie les sollicitations sans connaître le niveau (ADR 0046, SD17).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **Résolution** : `resolveSupervision` (`lib/spec.mjs`) est la règle unique ; elle doit rendre le niveau effectif de la tranche et le niveau du chantier. Dans `status --json`, `workItem.supervision`, que lisent déjà les skills et `lib/band.mjs`, devient le niveau effectif ; une clé nouvelle porte celui du chantier (SD12). Ses appelants : `lib/cli/next-step.mjs` (`status`), `lib/cli/review-points.mjs` (validation d'une revue), `lib/cli/spec.mjs` (`sign`, niveau du chantier seulement).
- **Modèle à suivre** : `planSlices`, `planProblems` et `checkPlanValues` (`lib/slices.mjs`) lisent « TDD » et écrivent `slice_tdd` ; `effectiveTdd`, `setTddRefusal` et `setTddUpdate` (`lib/tdd.mjs`) le résolvent et le changent. Un champ `slice_supervision`, écrit par la CLI seule, suivrait la même voie, posé par `check-plan` puis par `set-reviewed` au passage de tranche, même quand la tranche ne déclare rien, et vidé au passage à la revue du chantier (SD13). Absent, le niveau du chantier s'applique.
- **Garde d'écriture** : `slice_supervision` et le champ de trace rejoignent `COMMAND_SPEC_FIELDS` (`lib/write-guard.mjs`) (SD19).
- **Tranche reprise** : `sliceResumed` (`lib/slices.mjs`) traite toute entrée d'amendement décidée par l'utilisateur comme une reprise, qui lui renvoie la validation. L'entrée de `set-supervision` ne doit pas compter, sinon passer une tranche en `light` resterait sans effet.
- **Vocabulaire** : le segment « Supervision » et l'entrée d'amendement s'ajoutent à `VOCABULARY` (ADR 0009).
- **Skills** : `plan`, `write-tests`, `build`, `review`, `amend` ; template `plan.md`.
- **Dossier de décisions** (FEAT-82) : sa commande n'a pas à changer, seule change la condition de présentation dans `review`. Elle demande une trace des tranches menées en `minimal`, car `slice_supervision` ne porte que la tranche en cours et la ligne du plan ne dit rien d'un changement. Un champ de l'en-tête de la spec, complété par la CLI chaque fois qu'elle écrit un `slice_supervision` à `minimal`, ne dépend ni de l'historique git ni de l'emplacement du compagnon (SB1, SD21).
- **Validation d'une revue** : `reviewValidation`, que FEAT-82 fait distinguer `minimal` de `light`, doit recevoir le niveau effectif de la tranche, sans autre changement.
- **Changement décidé par l'IA** (vers plus strict) : inscrit dans `decisions.md` avec `(Claude)`, comme un changement de TDD en `minimal` (FEAT-82, SD9).
- **ADR** : l'ADR 0036 règle la supervision par chantier et la fige à la signature. Un nouvel ADR doit le remplacer en réénonçant toute la règle (ADR 0014), et citer l'ADR que FEAT-82 met à la place de l'ADR 0006 (qui décide du TDD à chaque niveau) : pour une tranche en cours, ce niveau devient celui de la tranche. Cet ADR doit donc parler du « niveau de supervision en vigueur », jamais du « niveau du chantier », sans quoi il faudrait le remplacer aussi (SD18).
- **EPIC-68** : son §4 dit que le niveau ne change que par amendement ; à amender avant la clôture de ce chantier (SD18).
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
- [ ] AC-3 : Étant donné une tranche dont le segment vaut autre chose que `full`, `light` ou `minimal` (casse comprise), ou est répété, quand on lance `atelier check-plan`, alors la commande refuse en nommant la tranche, la valeur et les valeurs admises ; une raison entre parenthèses après une valeur admise est acceptée ; un niveau de tranche invalide lu ailleurs donne un niveau `null` et un problème, jamais un repli.
- [ ] AC-4 : Étant donné un plan à tranche unique, ou un SPIKE sans TDD, qui déclare une supervision de tranche, quand on lance `atelier check-plan`, alors la commande refuse et renvoie au niveau du chantier ; si un plan à plusieurs tranches est réduit à une seule, le niveau de tranche déjà écrit est ignoré (SD16).
- [ ] AC-5 : Étant donné un chantier `full` dont la dernière tranche était en `light`, ou un chantier `minimal` dont la dernière tranche était en `full`, quand la revue du chantier commence, alors `atelier status --json` donne le niveau du chantier comme niveau effectif (SD13).
- [ ] AC-6 : Étant donné une revue de tranche dont tous les points sont `corrigé` ou `test ajouté`, quand on lance `atelier review-ids --json`, alors `validation` vaut `ai` si la tranche est en `light` dans un chantier `full`, et `user` si elle est en `full` dans un chantier `light` ou `minimal` ; avec un bloquant ou un point `écarté` traité, elle vaut `ai` si la tranche est en `minimal` et `user` si elle est en `light`, quel que soit le niveau du chantier.

**Changement en cours de route**
- [ ] AC-7 : Étant donné une tranche numérotée en cours, quand on lance `atelier set-supervision light 'raison'`, alors le niveau effectif change pour elle seule, une entrée datée (tranche, ancien et nouveau niveau, raison) s'ajoute aux amendements, et la tranche ne compte pas comme reprise ; la tranche suivante reprend sa déclaration, ou le niveau du chantier.
- [ ] AC-8 : Étant donné un chantier non signé, clos, à tranche unique, un SPIKE sans TDD, un EPIC, une revue du chantier en cours, ou une valeur invalide, quand on lance `atelier set-supervision`, alors la commande refuse avec la raison et n'écrit rien ; avec le niveau déjà en vigueur, elle le dit et n'écrit rien (SD16).
- [ ] AC-9 : Étant donné une ligne de `plan.md` modifiée pour une tranche à venir, quand cette tranche commence, alors elle prend le niveau déclaré ; la même modification sur une tranche en cours ou validée ne change pas le niveau effectif, et `atelier check-plan` avertit pour la tranche en cours en renvoyant à `set-supervision` (SD14).
- [ ] AC-17 : Étant donné une tranche en cours, quand on lance `atelier set-supervision --ai` vers un niveau plus souple que celui en vigueur, alors la commande refuse et n'écrit rien ; vers un niveau plus strict, l'entrée d'amendement porte `(Claude)` ; sans `--ai`, elle ne le porte pas (SD15).
- [ ] AC-18 : Étant donné une tranche en cours, quand un amendement change le niveau du chantier, alors le niveau effectif de cette tranche ne change pas, et la tranche suivante sans déclaration prend le nouveau (SB1, SD14).

**Affichage et garde**
- [ ] AC-19 : Étant donné une tranche dont le niveau diffère de celui du chantier, quand on lit `atelier status`, le démarrage de session et le bandeau, alors les trois donnent le niveau effectif ; s'il est invalide, les trois disent « supervision invalide » (SD12).
- [ ] AC-20 : Étant donné une spec signée, quand l'agent modifie `slice_supervision` ou le champ de trace par édition, même avec une entrée d'amendement, alors la garde refuse (SD19).

**Skills** (vérifiés par la revue)
- [ ] AC-10 : Étant donné les skills `write-tests`, `build` et `review`, quand on les relit, alors chacune applique le niveau effectif de la tranche pendant la tranche et celui du chantier pendant la revue du chantier ; une décision qui modifie l'entrée d'une autre tranche au plan suit le niveau du chantier, le report d'un point celui de la tranche en cours (SD20).
- [ ] AC-11 : Étant donné les skills qui peuvent changer le plan ou le niveau (`plan`, `build`, `review`, `amend`), quand on les relit, alors un niveau plus souple que celui en vigueur pour la tranche demande un accord explicite de l'utilisateur à tous les niveaux, `minimal` compris, et un niveau plus strict se consigne sans question, avec `--ai` pour la tranche en cours, avec `(Claude)` dans `decisions.md` pour une tranche à venir (SD10, SD15).
- [ ] AC-12 : Étant donné la skill `plan`, quand on la relit, alors elle propose un niveau pour les seules tranches où il doit différer de celui du chantier, avec sa raison, et le montre dans la proposition soumise à validation ; en chantier `minimal`, où l'IA valide le plan, ce choix est consigné avec `(Claude)`.

**Dossier de décisions**
- [ ] AC-13 : Étant donné une tranche qui a eu `minimal` pour niveau effectif à un moment quelconque, par sa déclaration, par `atelier set-supervision` ou par le niveau du chantier avant un amendement, quand la revue du chantier commence, alors la CLI donne cette tranche comme menée en `minimal`, même si elle est revenue à un niveau plus strict ou si sa ligne de `plan.md` a changé depuis ; sans une telle tranche, elle n'en donne aucune ; une trace illisible est signalée, jamais lue comme « aucune » ; en compagnon, la réponse est la même (SB1, SD21).
- [ ] AC-14 : Étant donné la skill `review`, quand on la relit, alors la revue du chantier présente le dossier entier, selon la procédure de FEAT-82 (AC-13), si le chantier est en `minimal`, si la CLI donne au moins une tranche menée en `minimal` ou si la trace est illisible, et ne le présente pas sinon ; hors d'un chantier `minimal`, elle cite d'abord ces tranches (SD11, SD21).

**Documentation** (vérifiée par la revue)
- [ ] AC-15 : Étant donné le site et le template `plan.md`, quand on les lit, alors le segment, `atelier set-supervision`, la portée du niveau d'une tranche et la règle « plus souple : utilisateur » y sont décrits, et la note de version annonce l'ajout.
- [ ] AC-16 : Étant donné l'ADR qui remplace l'ADR 0036, quand le chantier se clôt, alors il est accepté par l'utilisateur et réénonce la règle entière, niveau de tranche compris ; aucun ADR en vigueur ne le contredit, et EPIC-68 est amendé (SD18).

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

Dépôts git de fixture : chantier à trois tranches (`full` par défaut, une tranche `light`, une sans déclaration) ; chantier `light` avec une tranche `full` ; chantier à tranche unique ; chantier `full` avec une tranche passée en `minimal`, déclarée au plan puis par commande ; chantier `minimal` amendé en `full` après sa première tranche ; ligne du plan d'une tranche validée modifiée après coup ; SPIKE sans TDD à plusieurs tranches ; plan aux segments invalides et répétés ; compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->

- 2027-01-02 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
