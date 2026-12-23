---
id: FEAT-82
type: FEAT
title: Supervision minimal
status: draft
tdd: yes
supervision: light   # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-82-supervision-minimal
created_at: 2026-12-06
signed_by:
signed_at:
rel_parent: EPIC-68
rel_depends_on: FEAT-77, FEAT-79
rel_origin: FEAT-79/F2, FEAT-79/F4, FEAT-77/F4
spec_reviewed_at: 2026-12-23
---

# FEAT-82 Supervision minimal

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
`minimal` existe comme valeur depuis FEAT-74, mais se conduit comme `light` : les skills `review`, `build` et `write-tests` le disent explicitement, et `plan` ne lit pas le niveau. Un utilisateur qui le choisit est donc encore sollicité pour le plan, chaque décision et chaque bloquant. C'est le dernier lot d'EPIC-68 (lot 4) : sans lui, l'autopilot ne peut pas aller de la spec signée à la clôture en ne laissant à l'utilisateur que son rôle de product owner.

La délégation n'est acceptable que si rien de ce que l'IA tranche n'est silencieux : elle va donc avec un **dossier de décisions**, présenté avant la validation de la revue du chantier.

AC d'EPIC-68 visés : AC-4 (`minimal`), AC-7, AC-8, AC-9, AC-10, AC-11. AC-10 se vérifie sur un chantier mené en `minimal` après la fusion de celui-ci (ADR 0008).

Suites traitées : FEAT-79/F2 (mode direct de l'autopilot éprouvé en session cloud) et FEAT-79/F4 (qui a validé chaque revue de tranche), en menant ce chantier par `/atelier:autopilot` en `light` dans une session cloud ; FEAT-77/F4 (annonce de `light` dans `sign` et sur le site).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

La colonne `minimal` de la table « Qui décide quoi » (ADR 0036) s'applique telle quelle.

**Délégation en `minimal`.**
- **Plan** : l'IA valide la proposition du planner, découpage et TDD de chaque tranche compris, puis l'écrit et la commite sans question. Ses choix vont dans `decisions.md`, marqués `(Claude)`. Un manque de la spec qui demande de l'amender arrête l'étape.
- **Tests** : l'IA tranche les décisions du relecteur de tests, et peut rouvrir les tests pour modifier ou retirer une assertion figée (`atelier reopen-tests --ai`).
- **Implémentation** : l'IA tranche les points de l'overfit-checker, les décisions d'`implementer`, ses arrêts « test à revoir » et les écarts au plan, puis commite la tranche sans question, tranche reprise comprise.
- **Revue** : l'IA tranche les décisions et les bloquants. Elle valide seule une revue de tranche dès que chaque point a un traitement. Après deux revues d'une même portée, elle tranche ce qui reste au lieu de le présenter.
- **Revue du chantier** (revue unique d'un chantier à tranche unique comprise) : l'IA traite aussi ses points, puis l'utilisateur valide, sur le dossier de décisions.

**Ce qui arrête encore en `minimal`** : amender la spec, trancher un ADR, valider la revue du chantier, clore. Un blocage qui n'est pas une décision (configuration invalide, base introuvable, contrôle impossible à lancer) arrête aussi, comme à tous les niveaux.

**Dossier de décisions.** Une commande de la CLI le construit à partir de `review.md`, `decisions.md`, des amendements de la spec, des tranches du plan et de git. Il liste, dans cet ordre :
1. les bloquants traités autrement que par une correction (écarté, exception, reporté, requalifié) ;
2. les assertions figées modifiées ou retirées par l'IA ;
3. les tranches sans TDD qui modifient du code ;
4. le reste : décisions de revue et entrées `(Claude)` de `decisions.md`.

Chaque entrée porte sa raison et le commit qui l'a consignée. Une entrée que la CLI ne sait pas attribuer ou lire figure au dossier avec ce défaut signalé, jamais omise. Un dossier vide le dit.

Sur ce dossier, l'utilisateur valide, ou conteste une entrée : elle devient alors un point de la revue du chantier, traité selon sa réponse, et la validation est redemandée. Le marqueur `(Claude)` reste après la validation : il dit qui a décidé.

**Hors périmètre** : le comportement de `full` et `light` ; un dossier pour un EPIC, qui n'a pas de niveau ; un dossier commun à plusieurs chantiers ; la présentation du dossier en `light` ; l'autopilot, qui relaie déjà les sollicitations sans connaître le niveau ; un contrôle qui refuse le regel quand une assertion disparaît.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **Validation d'une revue** : `reviewValidation` (`lib/review-points-validation.mjs`) traite `light` et `minimal` à l'identique : tout bloquant et tout traitement autre que `corrigé` ou `test ajouté` renvoient à l'utilisateur. À distinguer pour `minimal`, sans changer `light`.
- **Dossier** : logique pure dans un module de son domaine, lecture du disque et de git dans `lib/cli/` (ADR 0026) ; termes dans `VOCABULARY` (ADR 0009). « Modifie du code » suit `reviewCodeFiles` (`lib/review.mjs`), sur les fichiers réellement modifiés par la tranche, pas sur la déclaration du plan.
- **Bornes d'une tranche passée** : `slice_base` ne donne que le début de la tranche en cours. Point fragile à traiter au plan, comme le commit de consignation d'une ligne réécrite.
- **Auteur d'un traitement** : en `minimal`, l'IA écrit `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, …)`. `requalifié (RB4)` a une forme imposée qui ne porte pas d'auteur : un bloquant requalifié figure toujours au dossier. `Claude Code 2.1…` dans une parenthèse n'est pas le marqueur. Aucun contrôle existant de `review.md` ne change de forme (EPIC-68 §4).
- **Ordre des commits** : `/atelier:review` ne commite `review.md` qu'après la validation. En `minimal`, la revue du chantier doit être commitée avant, sinon ses décisions n'ont pas de commit à citer.
- **Skills** : `plan` (lecture du niveau), `write-tests`, `build`, `review`, et `sign`, dont l'annonce ne distingue pas `minimal` de `light`.
- **ADR** : l'ADR 0036 prévoit que ce lot remplace l'ADR 0006 (TDD décidé par l'humain), que `minimal` contredit. Un ADR en vigueur ne se retouche pas (ADR 0014) : un nouvel ADR réénonce toute la règle et porte `Remplace : 0006`.
- **Site** : `fondations/supervision.md` (encadré « Périmètre déjà livré » à retirer), `agent/autopilot.md`, pages du cycle, `reference/commandes.md`. Changement de comportement de `minimal` à annoncer dans la note de version, version mineure.
- **Preuves ponctuelles** : le retrait d'une preuve nommée au plan ou à la spec n'est ni signalé ni inscrit au dossier (EPIC-68, décision du 2026-12-06).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Dossier : calculé à la demande, ou écrit dans un fichier du chantier ? Rédigé pour l'instant : calculé, sans fichier (AC-4).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

**Validation des revues**
- [ ] AC-1 : Étant donné une revue de tranche en `minimal` dont chaque point, bloquant compris, a un traitement reconnu, quand on lance `atelier review-ids --json`, alors `validation` vaut `ai` ; la même revue en `light` avec un bloquant ou un point `écarté` donne toujours `user`.
- [ ] AC-2 : Étant donné une revue de tranche en `minimal` avec un point sans traitement, un point `reporté (tranche N)` non repris dans la tranche N, ou une section de `review.md` illisible, quand on lance `atelier review-ids --json`, alors `validation` ne vaut pas `ai` et `waiting` liste chaque élément avec sa raison.
- [ ] AC-3 : Étant donné la revue du chantier, ou la revue unique d'un chantier à tranche unique, en `minimal`, quand on lance `atelier review-ids --json`, alors `validation` vaut `user`, même sans aucun point.

**Dossier de décisions**
- [ ] AC-4 : Étant donné un chantier avec des décisions de l'IA des quatre catégories du §2, quand on lance la commande du dossier, alors elles sortent dans l'ordre du §2, chacune avec sa raison et le commit qui l'a consignée, en texte et en `--json`, sans qu'aucun fichier soit écrit ; un point traité `corrigé` ou `test ajouté`, et une entrée de `decisions.md` sans marqueur, n'y figurent pas.
- [ ] AC-5 : Étant donné un point traité autrement que par une correction dont l'auteur manque, un bloquant requalifié, ou une décision pas encore commitée, quand on lance la commande, alors l'entrée figure au dossier avec ce défaut signalé (auteur absent, non commité), jamais omise.
- [ ] AC-6 : Étant donné des tests rouverts par l'IA puis regelés, quand une ligne d'un test figé a été modifiée ou retirée, alors le dossier cite le fichier et la réouverture ; quand la réouverture n'a fait qu'ajouter des tests ou en déplacer à l'identique, elle n'y figure pas en deuxième catégorie.
- [ ] AC-7 : Étant donné un chantier `tdd: yes` dont une tranche « TDD : non » ne modifie que de la documentation et une autre modifie du code, quand on lance la commande, alors seule la seconde figure au dossier, avec la raison donnée dans le plan ; dans un chantier signé `tdd: no`, aucune n'y figure.
- [ ] AC-8 : Étant donné une ligne de `review.md` ou une entrée de `decisions.md` réécrite après sa consignation, quand on lance la commande, alors le commit cité est celui qui a posé la décision dans sa forme actuelle.
- [ ] AC-9 : Étant donné un chantier sans décision de l'IA, quand on lance la commande, alors elle dit que le dossier est vide et sort en code 0 ; sans chantier actif, ou sur un EPIC, elle refuse avec un message clair.
- [ ] AC-10 : Étant donné un chantier en compagnon, quand on lance la commande, alors les commits de consignation sont ceux du compagnon et les fichiers de tranche ceux du projet.

**Skills** (vérifiés par la revue)
- [ ] AC-11 : Étant donné un chantier en `minimal`, quand on relit la skill `plan`, alors l'IA valide, écrit et commite le plan sans question, consigne ses choix avec le marqueur `(Claude)`, et s'arrête si la spec doit être amendée ; en `full` et `light`, rien ne change.
- [ ] AC-12 : Étant donné un chantier en `minimal`, quand on relit `write-tests`, `build` et `review`, alors chaque ligne de la colonne `minimal` de l'ADR 0036 y est appliquée, l'amendement de la spec arrête toujours pour l'utilisateur, et plus aucune ne dit que `minimal` se conduit comme `light`.
- [ ] AC-13 : Étant donné la revue du chantier en `minimal`, quand on relit la skill `review`, alors `review.md` et `decisions.md` sont commités avant la présentation, le dossier est présenté en entier avant la demande de validation, et une entrée contestée devient un point de la revue.
- [ ] AC-14 : Étant donné les skills modifiées, quand on les relit, alors chaque sollicitation présente options, recommandation et conséquence, et `sign` annonce ce que `light` et `minimal` délèguent chacun (pas seulement la relecture des tests), en écrivant « la valeur par défaut » ; `site/cycle/signature.md` dit la même chose (FEAT-77/F4).

**Documentation** (vérifiée par la revue)
- [ ] AC-15 : Étant donné le site, quand on le lit, alors `minimal`, le dossier de décisions et sa commande y sont décrits, plus rien ne dit que `minimal` suit `light`, et la note de version annonce le changement.
- [ ] AC-16 : Étant donné l'ADR qui remplace l'ADR 0006, quand le chantier se clôt, alors il est accepté par l'utilisateur et dit qui décide du TDD à chaque niveau.

**Conduite du chantier** (vérifiée au bilan)
- [ ] AC-17 : Étant donné ce chantier mené par `/atelier:autopilot` en `light` dans une session cloud, quand il se clôt, alors son bilan dit comment le mode direct s'est conduit de bout en bout et la valeur observée de `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` face au seuil 2 (FEAT-79/F2).
- [ ] AC-18 : Étant donné les revues de tranche de ce chantier, quand il se clôt, alors `review.md` dit pour chacune qui l'a validée, l'IA ou l'utilisateur, avec la raison donnée par la CLI, et le bilan le reprend (FEAT-79/F4).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la signature, l'amendement, l'acceptation d'un ADR et la clôture restent un « oui » explicite de l'utilisateur (ADR 0012, 0013). La délégation s'applique par des consignes de skills, pas par une barrière (ADR 0004) ; la commande du dossier est en lecture seule.
- Performance : dossier en moins de 5 s sur un chantier de 11 tranches et une centaine de points ; aucun appel git ajouté à `atelier status`, aux hooks ni au bandeau.
- Accessibilité : N/A, sortie texte en terminal et pages de site au gabarit existant.
- Données personnelles : N/A, le dossier ne reprend que des documents déjà versionnés.
- Compatibilité : aucun format de document ne change, pas de migration (ADR 0037) ; un chantier déjà signé en `minimal` prend le nouveau comportement, ce que la note de version signale. Linux et Windows, Node 22 et 24, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts git de fixture : chantier à plusieurs tranches avec réouverture par l'IA, ligne de revue réécrite, tranche de documentation et tranche de code sans TDD ; chantier à tranche unique ; compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
