# Décisions : FEAT-77 Supervision light

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : la validation par l'IA est calculée par `atelier review-ids --json`
- Contexte : l'ADR 0026 interdit à une skill de déduire elle-même de `review.md` qu'aucun point n'attend l'utilisateur.
- Écarté : une nouvelle commande, parce qu'elle ferait une commande de plus pour la même lecture de `review.md`.
- Conséquence : `review-ids --json` gagne `scope`, `reviewCount`, `waiting`, `validation` et `validationReason` ; tranche 1 en TDD, les autres sans TDD (texte de skills, d'agents et site).

## 2026-12-09 : les informations des relecteurs s'écrivent en texte libre sous la section de la revue
- Contexte : un point « information » n'a pas de traitement ; dans un tableau, `set-reviewed` le refuserait.
- Écarté : une ligne dans les tableaux, parce qu'elle exigerait un traitement et changerait la forme de `review.md`.
- Conséquence : comme les idées de relance, sans identifiant.

## 2026-12-09 : `minimal` se comporte comme `light` jusqu'au lot 4
- Contexte : ce lot applique la table pour `full` et `light` ; la délégation de `minimal` vient au lot 4.
- Écarté : `minimal` traité comme `full`, parce qu'il retirerait l'allègement déjà choisi ; `minimal` complet, hors du lot.
- Conséquence : jamais moins d'humain que prévu par la table.

## 2026-12-09 : chantier mené en `light`, `rel_origin: FEAT-74/F3`
- Contexte : le plugin actif est celui de main (ADR 0008), qui contient déjà le relecteur de tests de FEAT-74.
- Écarté : `full`, parce que la suite FEAT-74/F3 (éprouver le relecteur sur un chantier réel) resterait ouverte.
- Conséquence : la tranche 1 (TDD) éprouve le relecteur ; le reste du chantier suit le comportement de main.

## 2026-12-09 : le test TEC-15 AC-10 est reformulé, `next` et `open` comparés un à un
- Contexte : il compare tout le JSON de `review-ids` d'un bloc et casse dès qu'un champ s'ajoute.
- Écarté : mettre la validation derrière une option à part (`--validation`), parce qu'elle ajoute une forme à documenter pour protéger un test trop strict.
- Conséquence : réouverture des tests à l'écriture des tests de la tranche 1, sans assertion perdue.

## 2026-12-09 : « revue enregistrée » = `reviewed_commit` présent, à jour ou obsolète
- Contexte : la spec dit « hors d'une revue, validation vide » sans dire si une revue obsolète en est une.
- Écarté : vérifier par git que `reviewed_commit` est à jour, parce que la règle resterait pure sans git et qu'une revue obsolète se refait en portée chantier ou tranche unique, que l'utilisateur valide de toute façon.
- Conséquence : `reviewed_commit` présent → validation vide.

## 2026-12-09 : deux tests figés rouverts à l'implémentation de la tranche 1, sans le marqueur `Claude`
- Contexte : `implementer` s'est arrêté sur deux tests à revoir : un identifiant français (`chantierReview`) dans un test de la tranche, et la liste exacte de `VOCABULARY` (REF-34 AC-3) sans les termes `Revue` et `chantier`, que la fonction lit.
- Écarté : ajouter aussi le marqueur `Claude` à `VOCABULARY` comme le prévoit le plan, parce qu'aucun code ne le lit (il ne sert qu'aux templates et aux skills, tranches 3 et 4) : choix de l'utilisateur.
- Conséquence : réouverture (ae01557) ; `review.title` et `review.workItemScope` ajoutés. Le terme `chantier` entré dans `VOCABULARY`, `architecture-vocabulary` refuse ses littéraux : ils sont remplacés par `WORK_ITEM_SLICE` (`lib/slices.mjs`) dans 7 modules de `lib/`, sans autre changement. Constat pour le bilan (FEAT-74/F3) : le relecteur de tests n'a vu aucun des deux.

## 2026-12-09 : OB1 et OD1 (surapprentissage, tranche 1) corrigés, tests ajoutés
- Contexte : OB1, une section de revue d'une portée impossible (tranche future, `chantier` hors de la revue du chantier, titre sans portée dans un chantier à tranches) ou placée après la revue en cours était ignorée en silence et l'IA validait ; OD1, un tableau mal titré ou une ligne de point hors tableau dans la portée ne figurait pas dans `waiting`.
- Écarté : laisser `set-reviewed` refuser seul les cas d'OD1, parce que `review-ids --json` annoncerait `ai` à tort entre-temps ; ignorer les sections hors portée placées après la revue, parce que c'est l'échec silencieux d'OB1.
- Conséquence : réouverture des tests (8dbd1c8) ; ces sections et ces lignes attendent l'utilisateur avec `id` null (une ligne hors tableau n'est pas un point lu, son identifiant est cité dans la raison). OD2 (relance) : commentaire de `waitingPoints` replacé et complété.

## 2026-12-09 : règles de lecture de la validation fixées à l'implémentation
- Un point hors de la portée en cours n'attend que s'il est reporté vers cette tranche ou une tranche passée sans reprise ; sans traitement, `set-reviewed` le refuse déjà.
- Une ligne mal formée dans une section de la portée attend, avec `id` null (fermé par défaut).
- `scope` vaut null pour un chantier à tranche unique, un EPIC et un SPIKE sans TDD.
- Un niveau de supervision null sans problème, hors EPIC, donne une validation vide : jamais d'IA par défaut.

## 2026-12-09 : revue 1 de la tranche 1 : RB1, RD1, RD3 corrigés, RD2 par amendement
- Contexte : RB1, une configuration invalide vidait la validation d'une spec au niveau valide, contre l'ADR 0019 ; RD1, sans revue reconnue de la portée, une section mal titrée était tue ; RD2, le marqueur `Claude` retiré de `VOCABULARY` restait exigé par l'AC-9 ; RD3, commentaire, condition, modèle de titre et branche morte inexacts.
- Écarté : rajouter le marqueur `Claude` à `VOCABULARY` en tranche 3 ou 4, parce qu'aucun code ne le lit et que la liste exacte de REF-34 AC-3 serait rouverte une fois de plus.
- Conséquence : tests rouverts et regelés (067591f, puis 6c3a73c pour un nom de `describe` qui portait l'identifiant du chantier), code 411bcf8, amendement 75bb5ac (Description, AC-1, AC-2, AC-9), plan mis à jour.

## 2026-12-09 : OD3 et OD4 (surapprentissage des corrections de la revue 1)
- OD3, un EPIC avec une configuration invalide a une validation vide au lieu de « utilisateur » : exception acceptée par l'utilisateur, parce que le cas est rare, prudent (jamais une validation par l'IA) et que `status` signale déjà la configuration.
- OD4, sans revue consignée, la raison ne citait plus le problème de configuration : corrigé dans 411bcf8, sans test (texte de la raison).

## 2026-12-09 : la liste « Idées » des relances devient « Informations »
- Contexte : en relance, le reviewer et l'overfit-checker rangeaient les remarques sur du code inchangé dans une liste « Idées », sans identifiant ; la tranche 2 crée la catégorie « information », sans identifiant ni place dans les tableaux, que la spec décrit « comme une idée de relance ».
- Écarté : garder les deux listes, parce qu'elles disent la même chose et que la skill aurait deux noms à lire pour un seul traitement (texte libre sous la section de la revue).
- Hors périmètre : `spec-critic` garde sa liste « Idées » (la spec ne vise que le reviewer et l'overfit-checker).

## 2026-12-09 : RD4 à RD7 de la revue 1 de la tranche 2
- RD6 : « fichier que l'utilisateur lit ou écrit » rendait presque toute correction de texte « décision » ; restreint au format d'un fichier lu ou écrit par l'utilisateur ou un programme (configuration, documents de chantier), option (b) choisie par Didier contre (a) laisser tel quel (light n'allège presque rien) et (c) « interface publique » seul (interprétation libre).
- RD7 : le renommage « idées » → « informations » des consommateurs (skills `review` et `build`, `site/cycle/revue.md`) est ajouté au plan, tranches 3, 4 et 5.

## 2026-12-09 : tranche 3, place des informations et forme de la validation en `full`
- Informations : une ligne `- Informations :` sous les tableaux de chaque revue du template `review.md`, en texte libre, qu'aucun code ne lit (seules les lignes de tableau `RB`/`RD` sont lues) ; choix de Didier.
- Écarté : du texte libre sans emplacement, parce que chaque revue les placerait ailleurs.
- Validation en `full` : présentée avec options (valider, reprendre un point nommé), recommandation et conséquence, lecture littérale d'AC-10 ; choix de Didier.

## 2026-12-09 : RD9 de la revue 1 de la tranche 3, règle de relance portée aussi par le reviewer
- Contexte : la skill `review` dit qu'une relance ne remonte que des bloquants et des décisions (AC-8), mais `agents/reviewer.md` acceptait en relance un point causé par une correction « quelle que soit sa gravité », classé éventuellement en correction directe de fond ; en `light`, l'IA aurait pu valider une correction que personne n'a relue.
- Choix de Didier : options (a) + (b) ; la skill rappelle la règle au reviewer en relance et borne les « corrections non relues » à celles des bloquants et des décisions, et `reviewer.md` porte lui-même la règle (une correction directe n'est admise en relance que pour la forme), pour valoir aussi hors de la skill.
- Écart au plan : `agents/reviewer.md`, fichier de la tranche 2, est modifié en tranche 3 (abd222f) ; plan mis à jour.
- Écarté : (c) ne rien faire, parce qu'une correction de fond pouvait passer en validation par l'IA sans relecture.

## 2026-12-09 : tranche 4, commit de `build` sans question et `set-tdd`
- Commit sans question en `light` : aux conditions d'AC-6 s'ajoute « aucune autre décision n'est allée à l'utilisateur » (décision d'`implementer`, écart au plan qui touche le périmètre ou le TDD), plus strict que la spec et conforme à son « seulement si » ; choix de Didier.
- Écarté : la règle mot pour mot d'AC-6, parce qu'une décision tranchée par l'utilisateur pendant la tranche n'empêcherait plus le commit sans question.
- `set-tdd` (`write-tests`) commite désormais `plan.md` et `decisions.md` avec la spec, qu'il modifiait sans les commiter (AC-9) ; choix de Didier.
- La règle de l'écart au plan est écrite une fois dans `build` (section « Écart au plan »), comme dans `review` (information de la revue de la tranche 3).

## 2026-12-10 : revue 1 de la tranche 4
- RD14, option (a) : en `light`, le commit des corrections de revue se fait sans question seulement si tous les points corrigés sont des corrections directes et qu'aucune condition du §3 de `build` ne survient pendant ce lancement ; choix de Didier. Écartés : (b) le choix fait dans `review` suffit, plus léger mais contraire à la décision « plus stricte » de la tranche 4 ; (c) ne rien faire, deux lectures possibles.
- RD18, option (a) : `write-tests` ne repose pas la question d'une assertion figée que l'utilisateur a déjà décidé de modifier (sa raison, jamais une raison écrite par Claude) ; choix de Didier. Écarté : (b) la double question, sûre mais contraire à « ne poser de questions que sur ce qui manque ».
- RD19, option (b) : le marqueur `(Claude)` vaut à tout niveau, et en `full` les décisions consignées pendant la tranche figurent au résumé de validation du commit ; choix de Didier. Écartés : (a) seul, qui laisse en `full` des décisions non présentées ; (c) ne rien faire, des décisions de Claude passeraient pour des accords humains.

## 2026-12-10 : revue 2 de la tranche 4
- RD22, option (a) : en `light`, un lancement de `build` qui reprend une tranche arrêtée (réouverture des tests ou amendement depuis la base de la tranche) fait valider le commit par l'utilisateur ; choix de Didier. Écartés : (b) l'arrêt tranché vaut accord pour la suite, qui lit AC-6 par lancement ; (c) ne rien faire.
- RD25, option (a) : le marqueur `(Claude)` tombe dès que le commit passe par la validation de l'utilisateur, à tout niveau ; choix de Didier. Écartés : (b) ne jamais le retirer, qui change son sens ; (c) ne rien faire.
- Pas de troisième revue après RD22 à RD25 (retouches d'une ou deux lignes) ; choix de Didier.

## 2026-12-10 (Claude) : conflit de la fusion de main dans vocabulary.test.mjs résolu par la version de main
- Contexte : tranche 5, fusion de main (FEAT-87, TEC-106, TEC-80) avant `version:minor`, accord de Didier. TEC-80 a retiré de `test/vocabulary.test.mjs` les tests de valeurs de REF-34 AC-3, dont celui que la tranche 1 avait complété (`review.title`, `review.workItemScope`, ae01557).
- Décision : garder le fichier de main tel quel ; le retrait de TEC-80 est voulu et les termes ajoutés par la tranche 1 restent couverts par les tests de FEAT-77.
- Écarté : réintroduire le test complété, ce qui annulerait le retrait de TEC-80.
- Version : 0.27.0 (main était en 0.26.0), note « Mise à jour vers 0.27 » dans `site/projet/installation.md`.

## 2026-12-10 (Claude) : version 0.28.0 après la fusion de FEAT-98 en 0.27.0
- Contexte : revue 1 de la tranche 5 ; FEAT-98 a été fusionné dans main en 0.27.0 (PR 79) pendant la revue.
- Décision : fusionner main (8608218 ; conflit de `site/reference/commandes.md` résolu par la ligne `checks` de main et la ligne `review-ids` de la branche), passer en 0.28.0 et renommer la note « Mise à jour vers 0.28 » (f8e4eb7). La note décrit FEAT-77 seul : FEAT-98 n'en a pas écrit.
- Écarté : garder 0.27.0, que Claude Code ne verrait pas comme une nouvelle version.

## 2026-12-10 : revue 1 du chantier
- RB2, option (a) : la tranche reprise (RD22) est calculée par la CLI, `workItem.resumedSlice` de `atelier status --json`, et non lue dans la spec ou dans git par l'agent (ADR 0026) ; choix de Didier (« light sert dès la fusion de ce chantier : le système doit être blindé »). Écarté : (b) revenir aux seuls faits de la session, moins cher mais qui allège le contrôle humain. Amendement 4ca33af.
- RD34, option (a) : seule une entrée décidée par l'utilisateur rend la tranche reprise ; une réouverture faite par l'IA seule (en `light`, pour un test ajouté) passe par `atelier reopen-tests --ai`, qui la marque `(Claude)` après le hash du gel quitté (le marqueur ne peut précéder « tests rouverts », que les lecteurs des réouvertures cherchent en tête d'entrée) ; le marqueur entre dans `VOCABULARY` (`amendmentEntries.aiMarker`). Choix de Didier.
- Début de la tranche 1 : le commit qui a ajouté `plan.md`, pour que les amendements de conception ne comptent pas ; choix de Didier (option a).
- RD33, option (b) : `review-ids --json` rend `user` pour une revue enregistrée devenue obsolète (`reviewValidation` reçoit `reviewState`) ; choix de Didier. Écartés : (a) cas particulier dans la skill, (c) ne rien faire. Le test AC-2 de la tranche 1 qui utilisait un `reviewed_commit` inventé (désormais obsolète) prend un vrai commit.
- RD31, RD32 : corrections directes faites sans question (`light`), 96f3d0a et 9992046.

## 2026-12-10 : surapprentissage des corrections de la revue 1 du chantier
- OD6 (Claude) : skills `build` et `write-tests` et site mis à jour avec `resumedSlice` et `reopen-tests --ai` ; correction directe.
- OD7 (Claude) : test ajouté sans plan ni `slice_base`, et `null` pour un EPIC (56d4c39), par une réouverture `--ai`.
- OD8, option (a) : en compagnon, le début d'une tranche est le commit du compagnon qui a écrit son `slice_base` dans la spec (`git log -S`), puisque `slice_base` est un commit du dépôt de code ; choix de Didier. Écarté : documenter la limite (`light` sans effet en compagnon).
- OD9, option (a) : sans `slice_base` ni `plan.md`, le début est la création de la spec (toute entrée compte), et non la base de la branche, qui vaut HEAD sur la branche de base ; amendement de la spec ; choix de Didier. Écarté : (b) tranche reprise quand la base vaut HEAD.
- Commit 14428bd validé par Didier (des décisions lui étaient allées, et `resumedSlice` valait vrai).

## 2026-12-10 : revue 2 du chantier
- RD35 (Claude) : correction de forme du site (réouverture marquée `(Claude)` sur les pages tests et supervision), e572fae.
- RD36, option (a) : pour une revue enregistrée devenue obsolète, `validationReason` le dit et cite le commit revu, et la skill `review` relance une revue sur `<reviewed_commit>..HEAD` sans compter les revues d'avant l'enregistrement ; choix de Didier. Écartés : (b) ne compter que les revues postérieures à l'enregistrement (cas particulier de ~20 lignes) ; (c) ne rien faire. Commit validé par Didier (« reprend »).
- Pas de troisième revue du chantier ; choix de Didier.
- Version : FEAT-88 a pris 0.28.0 dans main (PR 80) ; main fusionné (9a4a574, sans conflit), passage en 0.29.0 et note « Mise à jour vers 0.29 » (632b936), accord de Didier. FEAT-100 a réservé 0.30.0.
