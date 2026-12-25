# Décisions : TEC-80 Retirer les tests de chantier restants

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : quatre tranches, `architecture.test.mjs` et le recensement final en dernier
- Contexte : `architecture.test.mjs` est aussi modifié par TEC-95, en cours ; le garde-fou d'EPIC-55 interdit d'y toucher avant sa fusion.
- Écarté : reporter son retrait en suite du bilan, parce que l'AC-1 d'EPIC-55 resterait ouvert ; fusionner les renommages (tranche 3) avec la catégorie D (tranche 2), parce qu'ils touchent dix fichiers sans rapport avec le vocabulaire et qu'une revue courte coûte peu.
- Conséquence : la tranche 4 ne se construit qu'après la fusion de TEC-95, vérifiée au début de la tranche.

## 2026-12-09 : un test réduit garde son étiquette d'origine
- Contexte : la moitié négative d'un test étiqueté (`[TEC-39 AC-1, AC-4]`, `[FEAT-53 AC-13]`) part, la moitié positive reste.
- Écarté : retirer ou réécrire l'étiquette, parce qu'elle relie le test au critère du chantier qui l'a écrit, et que la moitié qui reste en relève toujours.
- Conséquence : la revue vérifie que chaque étiquette gardée couvre encore au moins un des AC cités.

## 2026-12-09 : le recensement de l'AC-4 se fait à la main, pas par un test
- Contexte : l'AC-4 demande de refaire le recensement des tests A et D sur `main` à jour.
- Écarté : un test qui cherche les formes retirées, parce que c'est un test d'absence, interdit par l'AC-3 et la règle d'EPIC-55.
- Conséquence : la commande de recherche et son résultat sont cités au bilan.

## 2026-12-09 : l'invariant des critères porte l'étiquette `[TEC-80 AC-1]`
- Contexte : tranche 2, test ajouté « the criteria section of each type is one of the sections of that type » (SD9 de la relecture de spec).
- Écarté : le laisser sans étiquette, parce qu'il découle de l'AC-1 (test ajouté comme indiqué au §3) et que l'étiquette le rend traçable.
- Conséquence : le bilan le cite parmi les tests de l'AC-1.

## 2026-12-09 : le test d'`escapeRegExp` va au niveau racine de `common.test.mjs`
- Contexte : AC-5, déplacement du test depuis `vocabulary.test.mjs`.
- Écarté : un `describe` dédié, parce que le déplacement reste ainsi à l'identique ; l'import passe par une ligne ajoutée, les lignes existantes restent telles quelles sauf `test` ajouté à l'import de `node:test`.
- Conséquence : aucune.

## 2026-12-09 : recensement de l'AC-4 sur `main` 8eda450 (après TEC-95)
- Contexte : tranche 4, recensement refait sur `main` à jour (fusionné dans la branche, d4da241), hors `docs*` et `agent-settings*` (lot 4). Candidats : tests étiquetés TEC-37, TEC-39, REF-41, REF-34 et FEAT-53 (`grep` des déclarations), puis noms qui citent une forme retirée ou l'histoire (`grep -iE` sur « plus », « ancien », « avant », « actuel », « aujourd'hui », « legacy », « deferred », « complement », « CA-n », « V-n », anciens noms de fichiers et de clés, « tour »…).
- Résultat : aucun test A ni D restant ; tous les tests étiquetés par les chantiers de migration vérifient un comportement positif (SD5). Quatre noms par l'histoire, absents du recensement du 2026-12-08, sont renommés : « le calcul actuel s'applique » (`merged-code.test.mjs`), « les refus actuels de set-reviewed » (`review.test.mjs`), « ne la fait plus choisir » (`list-versions.test.mjs`), « ancien tableau » (`band-mod-footer.test.mjs`).
- Gardés : « FIXED_NAMES porte exactement la liste fermée » (`architecture-names.test.mjs`), garde d'une règle durable (CLAUDE.md, ADR 0015), pas un instantané de chantier ; « une origine historique » (`spec.test.mjs`), qui désigne une origine hors atelier ; les « n’est plus signé », « n’est plus un ancêtre », « no longer a draft » qui décrivent un état, pas l'histoire du code ; aucun nouveau test de TEC-95, FEAT-86 ni FEAT-74 n'est un test A ou D.
- Complément (revue 1 de la tranche 4, RB1 et RB2, f578ea9) : le recensement avait manqué un test A, « les fonctions de déduction par nom de branche et par commits n’existent plus » (`pointer.test.mjs`, FEAT-46), retiré (moitié positive : « ni le nom de la branche ni les commits [<ID>] ne rendent un chantier actif » du même fichier, et les tests de `branchNameIdentifiers` et `commitSubjectIdentifiers` de `identifiers.test.mjs`), et cinq `describe` nommés par l'histoire, renommés par leur contenu : « step of a chantier: cases added after the review of slice 1 » (`list-step`), « review in a companion: cases postponed from slice 6 (OD37) » (`review-companion`), « ADRs in a companion: cas complémentaires (OB1, OD36, OD38, OD40) » (`adr-companion`), « session start in a companion: overfit check of slice 5 » (`next-step-companion`), « end of the heuristics » (`pointer`). Deux de ces noms sont resserrés sur le contenu de leurs tests (revue 2, RD3, e9cc787) : « review in a companion: reviewed commits and staleness », « ADRs in a companion: end-of-turn notices, listed paths, acceptance author, replacement ». Les `describe` qui nomment d'abord un comportement et ne citent une revue qu'entre parenthèses (« safeguards of the roots (overfit check of slice 2) »…) restent : exception du §3.
- Écarté : retoucher les noms qui contiennent « chantier » en anglais (`stop-hook`, `tdd`) : la règle des identifiants ne vise que le code, et ces noms décrivent un comportement.
