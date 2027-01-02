---
id: FEAT-82
type: FEAT
title: Supervision minimal
status: done
branch: feat/FEAT-82-supervision-minimal
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-23
rel_parent: EPIC-68
rel_depends_on: FEAT-77, FEAT-79, FEAT-81
rel_origin: FEAT-79/F2, FEAT-79/F4, FEAT-77/F4
spec_reviewed_at: 2026-12-23
slice_tdd: 
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: 0c86d4848b7492d4a32334f2c22d5bdfc1259897
adrs_reviewed: 0063, 0064
last_slice: 10
reviewed_commit: 85064d7d9e3359d0d33396774a5ffcec37f06b4c
done_at: 2026-12-24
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
- **Plan** : l'IA valide la proposition du planner, découpage et TDD de chaque tranche compris, puis l'écrit et la commite sans question. Ses choix vont dans `decisions.md`, marqués `(Claude)`. Une tranche sans TDD y porte sa raison : `TDD : non (raison)` (SD1). Chaque preuve ponctuelle nommée au plan est consignée parmi ces choix. L'IA propose un ADR sans s'arrêter ; seule son acceptation revient à l'utilisateur (SD7). Un manque de la spec qui demande de l'amender arrête l'étape.
- **Tests** : l'IA tranche les décisions du relecteur de tests, et peut rouvrir les tests pour modifier ou retirer une assertion figée (`atelier reopen-tests --ai`). Elle peut changer le TDD d'une tranche numérotée en cours de route, inscrit dans `decisions.md` avec `(Claude)` ; le `tdd` du chantier reste à l'utilisateur (SD9).
- **Implémentation** : l'IA tranche les points de l'overfit-checker, les décisions d'`implementer`, ses arrêts « test à revoir » et les écarts au plan, puis commite la tranche sans question, tranche reprise comprise.
- **Revue** : l'IA tranche les décisions et les bloquants. Elle valide seule une revue de tranche dès que chaque point a un traitement. Après deux revues d'une même portée, elle tranche ce qui reste au lieu de le présenter, et écrit une entrée `(Claude)` dans `decisions.md` qui nomme les points corrigés sans relecture (SB3).
- **Revue du chantier** (revue unique d'un chantier à tranche unique comprise) : l'IA traite aussi ses points, puis l'utilisateur valide, sur le dossier de décisions.

**Ce qui arrête encore en `minimal`** : amender la spec, trancher un ADR, valider la revue du chantier, clore, changer le TDD d'un chantier à tranche unique (c'est le `tdd` du chantier, SD9), et choisir de faire ou non la revue facultative d'un SPIKE sans TDD (elle tient lieu de revue du chantier). Aucune autre question ne reste dans les skills d'étape (SD7). Un blocage qui n'est pas une décision (configuration invalide, base introuvable, contrôle impossible à lancer) arrête aussi, comme à tous les niveaux.

**Dossier de décisions.** Une commande de la CLI le construit à partir de `review.md`, `decisions.md`, des amendements de la spec, des tranches du plan et de git. Il liste, dans cet ordre :
1. les bloquants, de la revue (`RB`) ou de l'overfit-checker (`OB`), traités autrement que par une correction (écarté, exception, reporté, requalifié) (SD4) ;
2. les assertions figées modifiées ou retirées, par une réouverture, pendant une tranche sans TDD, ou pendant la revue du chantier quand la dernière tranche est sans TDD (SB2) ;
3. les tranches sans TDD qui modifient du code ; dans un chantier signé `tdd: no`, une seule ligne les groupe : « TDD écarté à la signature : tranches 2, 3 » (SB1) ;
4. le reste : décisions de revue et entrées `(Claude)` de `decisions.md`, dont les preuves ponctuelles nommées au plan, ou à la spec sans plan ; celle qu'aucune entrée `(Claude)` ne cite y figure avec ce défaut (AC-5) ; leur retrait n'ajoute rien au dossier.

Chaque entrée porte sa raison et le commit qui l'a consignée. Une entrée que la CLI ne sait pas attribuer ou lire figure au dossier avec ce défaut signalé, jamais omise. Seule la dernière occurrence d'un point compte (SD15). Une même décision notée dans `review.md` et dans `decisions.md` peut sortir deux fois (SD4). Une dernière ligne compte les entrées de `decisions.md` sans marqueur écrites depuis la signature, « accord humain présumé » (SD5). Un dossier vide le dit.

Sur ce dossier, l'utilisateur valide, ou conteste une entrée : elle devient alors un nouveau point `RD` de la revue du chantier, qui cite l'entrée, traité selon sa réponse ; l'entrée d'origine reste au dossier, avec « contestée, voir RDn ». Une correction de code qui en découle est relue par une revue sur son diff, hors du plafond de deux, puis la validation est redemandée (SD10). Le marqueur `(Claude)` reste après la validation : il dit qui a décidé.

**Commande.** Calculée à la demande, sans fichier écrit. Elle répond à tous les niveaux ; seule la skill `review` limite la présentation à `minimal`. Elle refuse une spec non signée. Son nom se fixe au plan (SD13).

**Hors périmètre** : le comportement de `full` et `light` ; un dossier pour un EPIC, qui n'a pas de niveau ; un dossier commun à plusieurs chantiers ; la présentation du dossier en `light` ; l'autopilot, qui relaie déjà les sollicitations sans connaître le niveau ; un contrôle qui refuse le regel quand une assertion disparaît ; la détection d'une assertion neutralisée par des lignes ajoutées (retour anticipé), limite à documenter, dont le reviewer reste la parade (SD15).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **Validation d'une revue** : `reviewValidation` (`lib/review-points-validation.mjs`) traite `light` et `minimal` à l'identique : tout bloquant et tout traitement autre que `corrigé` ou `test ajouté` renvoient à l'utilisateur. À distinguer pour `minimal`, sans changer `light`.
- **Dossier** : logique pure dans un module de son domaine, lecture du disque et de git dans `lib/cli/` (ADR 0026) ; termes dans `VOCABULARY` (ADR 0009). « Modifie du code » suit `reviewCodeFiles` (`lib/review.mjs`), sur les fichiers réellement modifiés par la tranche, pas sur la déclaration du plan.
- **Bornes d'une tranche passée** : `slice_base` ne donne que le début de la tranche en cours. Point fragile à traiter au plan, comme le commit de consignation d'une ligne réécrite.
- **Auteur d'un traitement** : en `minimal`, l'IA écrit `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, …)`. `requalifié (RB4)` a une forme imposée qui ne porte pas d'auteur : un bloquant requalifié figure toujours au dossier. Un traitement sans `Claude` en tête ne dit pas s'il vient de l'utilisateur ou d'un oubli : il figure avec « non marqué Claude » (SD3). `Claude Code 2.1…` dans une parenthèse n'est pas le marqueur. Aucun contrôle existant de `review.md` ne change de forme (EPIC-68 §4).
- **Forme d'un point `OB`** : `review.md` ne porte pas les points de l'overfit-checker. Leur traitement s'écrit dans `decisions.md`, une ligne par point, `- OB3 : écarté (Claude, pourquoi)`, avec les mots de traitement de `review.md`. Un `OB` cité sans traitement lisible sort en première catégorie, avec ce défaut signalé.
- **Chemins d'une assertion perdue** (SB2) : `reopen-tests` est refusé dans une tranche sans TDD et `freeze-tests` ne compare que depuis `slice_base` ; la comparaison doit donc couvrir aussi ces tranches, les réouvertures sans marqueur, et la revue du chantier après une dernière tranche sans TDD.
- **Ordre des commits** : `/atelier:review` ne commite `review.md` qu'après la validation. En `minimal`, la revue du chantier doit être commitée avant, sinon ses décisions n'ont pas de commit à citer.
- **Skills** : `plan` (lecture du niveau), `write-tests`, `build`, `review`, et `sign`, dont l'annonce ne distingue pas `minimal` de `light`.
- **Agents** (SD2) : `test-writer` n'accepte de toucher un test figé que sur un point marqué « décision de l'utilisateur » ; en `minimal`, le brief porte un marquage distinct, « décision de Claude (supervision minimale) ». `implementer` et `reviewer` disent aussi que l'utilisateur tranche.
- **Templates** : `plan.md` (`TDD : non (raison)`, texte déjà toléré par `planSlices`) et `review.md` (ligne `- Validée par :`).
- **ADR** : l'ADR 0036 prévoit que ce lot remplace l'ADR 0006 (TDD décidé par l'humain), que `minimal` contredit. Un ADR en vigueur ne se retouche pas (ADR 0014) : un nouvel ADR réénonce toute la règle et porte `Remplace : 0006` ; il dit aussi qui peut changer le TDD d'une tranche en cours de route (SD9).
- **Site** : `fondations/supervision.md` (encadré « Périmètre déjà livré » à retirer), `agent/autopilot.md`, pages du cycle, `reference/commandes.md`. Changement de comportement de `minimal` à annoncer dans la note de version, version mineure.
- **Preuves ponctuelles** : le retrait d'une preuve nommée au plan ou à la spec n'est ni signalé ni inscrit au dossier (EPIC-68, décision du 2026-12-06) ; c'est la preuve elle-même qui y figure, avec un défaut si aucune entrée `(Claude)` ne la cite (AC-5). La CLI lit les preuves dans la section `## Preuves ponctuelles` du plan, au format posé par FEAT-81, ou dans la même section de la spec sans plan ; en compagnon, un `plan.md` créé pour les seules lignes de lien vaut « sans plan ». Une ligne retirée qui ne se rattache pas à une preuve nommée figure au dossier. La phrase « Atelier ne lit pas cette section » de la skill `plan` est à retirer.
- **Dépendance à FEAT-81** : sa fusion est requise avant la lecture des preuves et avant toute modification des skills, agents, templates et pages du site, qu'il modifie aussi. Le reste de la CLI peut avancer avant.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

**Validation des revues**
- [ ] AC-1 : Étant donné une revue de tranche en `minimal` dont chaque point, bloquant compris, a un traitement reconnu, quand on lance `atelier review-ids --json`, alors `validation` vaut `ai` ; la même revue en `light` avec un bloquant ou un point `écarté` donne toujours `user`.
- [ ] AC-2 : Étant donné une revue de tranche en `minimal` avec un point sans traitement, un point `reporté (tranche N)` non repris dans la tranche N, ou une section de `review.md` illisible, quand on lance `atelier review-ids --json`, alors `validation` vaut `user` et `waiting` liste chaque élément avec sa raison (la skill les règle sans question, puis relance la commande : AC-12) (SD8).
- [ ] AC-3 : Étant donné la revue du chantier, ou la revue unique d'un chantier à tranche unique, en `minimal`, quand on lance `atelier review-ids --json`, alors `validation` vaut `user`, même sans aucun point.

**Dossier de décisions**
- [ ] AC-4 : Étant donné un chantier avec des décisions de l'IA des quatre catégories du §2, quand on lance la commande du dossier, alors elles sortent dans l'ordre du §2, chacune avec sa raison et le commit qui l'a consignée, en texte et en `--json`, sans qu'aucun fichier soit écrit ; un point traité `corrigé` ou `test ajouté` n'y figure pas, ni un point écarté dont la dernière occurrence est `corrigé` ; les entrées de `decisions.md` sans marqueur écrites depuis la signature sont seulement comptées sur la dernière ligne ; une preuve ponctuelle nommée au plan et consignée `(Claude)` dans `decisions.md` sort en quatrième catégorie.
- [ ] AC-5 : Étant donné l'un des cas suivants, quand on lance la commande, alors l'entrée figure au dossier avec son défaut signalé, jamais omise : traitement autre qu'une correction sans `Claude` en tête (« non marqué Claude : décision de l'utilisateur ou marqueur oublié ») ; entrée de `decisions.md` dont `(Claude)` est dans le corps et pas dans le titre ; décision pas encore commitée ; tranche sans TDD dont le plan ne donne pas la raison ; tranche ou réouverture dont un commit est introuvable (rebase, clone superficiel) ou tranche retirée du plan ; `OB` cité dans `decisions.md` sans traitement lisible (en première catégorie) ; preuve ponctuelle nommée au plan, ou à la spec sans plan, qu'aucune entrée de `decisions.md` marquée `(Claude)` ne cite, retirée ou non (en quatrième catégorie, « non marqué Claude : décision de l'utilisateur ou marqueur oublié »). Un bloquant requalifié, `RB` ou `OB`, et un `OB` écarté sortent en première catégorie (SD3, SD4, SD5, SD6).
- [ ] AC-6 : Étant donné une ligne d'un test figé modifiée ou retirée, quand on lance la commande, alors le dossier cite en deuxième catégorie le fichier et la réouverture, ou la tranche si elle est sans TDD, ou « revue du chantier » si la ligne a changé pendant cette revue après une dernière tranche sans TDD ; une réouverture sans marqueur `(Claude)` y figure aussi, signalée « sans marqueur » ; quand des tests ont seulement été ajoutés ou déplacés à l'identique, ou qu'une preuve ponctuelle nommée dans la section `## Preuves ponctuelles` du plan, ou de la spec sans plan, a été retirée, rien n'y figure en deuxième catégorie ; une ligne retirée qui ne se rattache pas à une preuve nommée y figure (SB2).
- [ ] AC-7 : Étant donné un chantier `tdd: yes` dont une tranche « TDD : non » ne modifie que de la documentation et une autre modifie du code, quand on lance la commande, alors seule la seconde figure au dossier, avec la raison donnée dans le plan (`TDD : non (raison)`) ; dans un chantier signé `tdd: no`, les tranches qui modifient du code figurent sur une seule ligne groupée (SB1).
- [ ] AC-8 : Étant donné une ligne de `review.md` ou une entrée de `decisions.md` réécrite après sa consignation, quand on lance la commande, alors le commit cité est celui qui a posé la décision dans sa forme actuelle.
- [ ] AC-9 : Étant donné un chantier sans décision de l'IA, quel que soit son niveau, quand on lance la commande, alors elle dit que le dossier est vide et sort en code 0 ; sans chantier actif, sur un EPIC ou sur une spec non signée, elle refuse avec un message clair.
- [ ] AC-10 : Étant donné un chantier en compagnon, quand on lance la commande, alors les commits de consignation sont ceux du compagnon et les fichiers de tranche ceux du projet.

**Skills** (vérifiés par la revue)
- [ ] AC-11 : Étant donné un chantier en `minimal`, quand on relit la skill `plan`, alors l'IA valide, écrit et commite le plan sans question, consigne ses choix, dont chaque preuve ponctuelle nommée, avec le marqueur `(Claude)`, et s'arrête si la spec doit être amendée ; en `full` et `light`, rien ne change.
- [ ] AC-12 : Étant donné un chantier en `minimal`, quand on relit `plan`, `write-tests`, `build`, `review` et les agents `test-writer`, `implementer` et `reviewer`, alors chaque ligne de la colonne `minimal` de l'ADR 0036 y est appliquée ; aucune sollicitation ne reste hors de la liste « Ce qui arrête encore » du §2 ; l'IA règle les éléments de `waiting` sans question ; après deux revues, une entrée `(Claude)` nomme les points corrigés sans relecture ; une décision de l'IA n'est jamais transmise à un agent comme une décision de l'utilisateur ; plus rien ne dit que `minimal` se conduit comme `light` (SB3, SD2, SD7, SD8, SD9).
- [ ] AC-13 : Étant donné la revue du chantier en `minimal`, quand on relit la skill `review`, alors `review.md` et `decisions.md` sont commités avant la présentation, le dossier est présenté en entier avant la demande de validation, et une entrée contestée suit le §2 : nouveau `RD`, entrée d'origine gardée et annotée, correction de code relue hors plafond (SD10).
- [ ] AC-14 : Étant donné les skills modifiées, quand on les relit, alors chaque sollicitation présente options, recommandation et conséquence, et `sign` annonce ce que `light` et `minimal` délèguent chacun (pas seulement la relecture des tests), en écrivant « la valeur par défaut » ; `site/cycle/signature.md` dit la même chose (FEAT-77/F4).

**Documentation** (vérifiée par la revue)
- [ ] AC-15 : Étant donné le site, quand on le lit, alors `minimal`, le dossier de décisions et sa commande y sont décrits, plus rien ne dit que `minimal` suit `light`, la limite des assertions neutralisées est documentée, et la note de version annonce le changement.
- [ ] AC-16 : Étant donné l'ADR qui remplace l'ADR 0006, quand le chantier se clôt, alors il est accepté par l'utilisateur et dit qui décide du TDD à chaque niveau, y compris en cours de tranche.

**Conduite du chantier** (vérifiée au bilan)
- [ ] AC-17 : Étant donné ce chantier mené par `/atelier:autopilot` en `light` dans une session cloud, quand il se clôt, alors son bilan dit le mode observé, la valeur de `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` face au seuil 2 et comment le mode direct s'est conduit de bout en bout ; si ce mode n'est pas apparu, FEAT-79/F2 est retirée de `rel_origin` par amendement et reste ouverte (SD11).
- [ ] AC-18 : Étant donné les revues de tranche de ce chantier, quand il se clôt, alors `review.md` dit pour chacune qui l'a validée, par une ligne `- Validée par : IA | utilisateur (<raison donnée par la CLI>)` que la skill `review` écrit et que le template porte, et le bilan le reprend (FEAT-79/F4, SD12).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la signature, l'amendement, l'acceptation d'un ADR et la clôture restent un « oui » explicite de l'utilisateur (ADR 0012, 0013). La délégation s'applique par des consignes de skills, pas par une barrière (ADR 0004) ; la commande du dossier est en lecture seule.
- Performance : dossier en moins de 5 s sur un chantier de 11 tranches et une centaine de points ; aucun appel git ajouté à `atelier status`, aux hooks ni au bandeau.
- Accessibilité : N/A, sortie texte en terminal et pages de site au gabarit existant.
- Données personnelles : N/A, le dossier ne reprend que des documents déjà versionnés.
- Compatibilité : aucun format existant ne change de sens, pas de migration ; la raison d'une tranche sans TDD est un ajout facultatif au plan, signalé au dossier quand il manque. Deux autres lectures s'ajoutent, facultatives elles aussi : la section `## Preuves ponctuelles` (format de FEAT-81) et le traitement d'un `OB` dans `decisions.md` ; un journal antérieur, en prose, reste valide, et ses `OB` sortent au dossier avec leur défaut. L'ADR 0037 est respecté : l'ADR 0036 définit déjà le sens de `minimal`, seul le code était en retard. Aucun chantier de ce dépôt n'est signé en `minimal` ; à vérifier aussi dans le projet en compagnon avant la fusion (SD14). La note de version signale le changement. Linux et Windows, Node 22 et 24, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts git de fixture : chantier à plusieurs tranches avec réouverture par l'IA, ligne de revue réécrite, tranche de documentation et tranche de code sans TDD ; chantier à tranche unique ; compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-23 : manques relevés à la conception et alignement sur FEAT-81.
  - Forme d'un point `OB` dans `decisions.md`, avec son défaut s'il est illisible (§2, §3, AC-5), parce que la prose libre des journaux ne se lit pas par la CLI.
  - Lecture des preuves ponctuelles dans la section `## Preuves ponctuelles` posée par FEAT-81, et preuve nommée au plan consignée parmi les choix `(Claude)` (§2, §3, §6, AC-4, AC-6, AC-11), parce que l'AC-6 supposait une forme qui n'existait pas et que l'ADR 0058 (chantier FEAT-81) demande de l'inscrire au dossier en `minimal`.
  - TDD d'un chantier à tranche unique ajouté à « Ce qui arrête encore » (§2), parce que SD9 le réserve déjà à l'utilisateur.
  - Tests figés modifiés pendant la revue du chantier après une dernière tranche sans TDD (§2, §3, AC-6), parce qu'ils changent alors sans réouverture ni tranche en cours.
  - Dépendance à FEAT-81 (`rel_depends_on`, §3), parce qu'il définit la forme des preuves et modifie les mêmes skills, agents, templates et pages du site.
- 2026-12-23 : tests rouverts (gel quitté : 0d97d9b) (Claude) : OD1, OD2 et OD3 : ajouter les cas qu’une omission muette laisserait passer (AC-5), sans modifier d’assertion
- 2026-12-23 : tests regelés : 83e0462
- 2026-12-23 : tests rouverts (gel quitté : 83e0462) : RB1 : retirer du test des formes proches le cas « OB8 et OB9 », décidé par l’utilisateur
- 2026-12-23 : tests regelés : 62a4967
- 2026-12-23 : tests rouverts (gel quitté : e64ce87) (Claude) : OD7, OD8 et OD9 : ajouter trois cas (tranche 1 et fusion ultérieure de la branche par défaut, réouverture ancienne et revue du chantier, marqueur cité dans la raison ; AC-6), sans modifier d’assertion
- 2026-12-23 : tests regelés : 6b8e2a3
- 2026-12-23 : tests rouverts (gel quitté : 844167b) : OB10 : ajouter le cas d’un clone superficiel dont une fusion de la branche par défaut n’a plus de base commune, le dossier avertit en tête (AC-5), sans modifier d’assertion
- 2026-12-23 : tests regelés : 282b3f0
- 2026-12-23 : tests rouverts (gel quitté : 282b3f0) (Claude) : RD4 : ajouter le cas d’une référence qui en préfixe une autre (RB1 et RB10, seul RB10 contesté ; AC-13), sans modifier d’assertion
- 2026-12-23 : tests regelés : f68033b
- 2026-12-23 : une preuve ponctuelle retirée qu'aucune entrée de `decisions.md` ne cite figure au dossier, en quatrième catégorie, avec ce défaut (AC-5 ; §2, §3 et AC-6 alignés), parce qu'une preuve ajoutée au plan sans entrée `(Claude)` cacherait le retrait d'une assertion.
- 2026-12-23 : le défaut vise toute preuve ponctuelle nommée, retirée ou non, qu'aucune entrée de `decisions.md` marquée `(Claude)` ne cite (AC-5 ; §2 et §3 alignés), parce que `/atelier:build` écrit une trace sans marqueur avant chaque retrait : le défaut de l'amendement précédent ne sortirait presque jamais.
- 2026-12-23 : tests rouverts (gel quitté : 3fbcf80) (Claude) : OD11 et OD12 : ajouter deux refus d’exemption (test voisin annoté sur la même ligne ; preuve déplacée dans un autre fichier et affaiblie ; AC-6), sans modifier d’assertion
- 2026-12-23 : tests regelés : c702fc9
- 2026-12-23 : tests rouverts (gel quitté : c702fc9) (Claude) : RD5 : ajouter un test pour trois règles de lecture des preuves (nom cité hors d’une déclaration, nom en double sans « non rattaché », commentaire non refermé au plan ; AC-5, AC-6), sans modifier d’assertion
- 2026-12-23 : tests regelés : 36e410f
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
