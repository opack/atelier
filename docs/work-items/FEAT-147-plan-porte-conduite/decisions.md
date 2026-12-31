# Décisions : FEAT-147 Le plan porte la conduite du chantier

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-27 : un seul chantier, qui remplace FEAT-132
- Contexte : plan obligatoire, TDD et supervision au plan touchent les mêmes skills, le même format et les mêmes pages du site.
- Écarté : trois chantiers, parce que chacun réécrirait les mêmes textes et que le format changerait trois fois ; amender FEAT-132, parce que le périmètre triple.
- Conséquence : FEAT-132 (spec signée, sans code) est à abandonner.

## 2026-12-27 : plan obligatoire pour tous les types, sans plan allégé
- Contexte : sans plan, le TDD et la supervision n'ont pas d'autre place que la spec.
- Écarté : un plan court écrit sans le planner pour les petits chantiers, parce qu'un second chemin contournerait un défaut du planner au lieu de le corriger.
- Conséquence : deux règles de découpage pour le planner, effort faible pour un changement microscopique.
- Portée : projet, ADR 0071

## 2026-12-27 : tout écart au niveau souhaité demande l'accord de l'utilisateur
- Contexte : en `minimal`, l'IA valide le plan et fixerait donc seule sa supervision.
- Écarté : un plafond de souplesse, plus compliqué à expliquer ; laisser l'IA durcir seule (FEAT-132), parce qu'un seul principe suffit.
- Conséquence : l'IA ne change jamais un niveau seule ; `set-supervision` n'a pas d'option `--ai`.
- Portée : projet, ADR 0073

## 2026-12-27 : le niveau souhaité n'est pas conservé
- Contexte : la revue du chantier n'appartient à aucune tranche ; il lui faut un niveau.
- Écarté : garder l'intention au plan, parce qu'elle y est déjà traduite tranche par tranche.
- Conséquence : la revue du chantier suit le niveau le plus strict déclaré au plan.
- Portée : projet, ADR 0073

## 2026-12-27 : l'IA peut écarter le TDD sur tout le chantier en `minimal`
- Contexte : l'ADR 0063 l'écartait, pour ne pas vider la signature d'une garantie.
- Écarté : garder le TDD du chantier dans la spec, parce que c'est un choix de réalisation.
- Conséquence : chaque tranche de code sans TDD est motivée et figure au dossier de décisions ; l'ADR 0063 est à remplacer.
- Portée : projet, ADR 0071

## 2026-12-27 : le `SPIKE` suit le cycle commun
- Contexte : sans TDD, il a aujourd'hui un parcours à part et une revue facultative.
- Écarté : garder cette exception, parce qu'un plan minimal suffit à le faire entrer dans le cycle.
- Conséquence : sa revue devient obligatoire.
- Portée : projet, ADR 0075

## 2026-12-27 : branche officielle de FEAT-147 : claude/gifted-edison-wd9dvg → feat/FEAT-147-plan-porte-conduite
- Raison : branche nommée selon la convention d’atelier, à la demande de l’utilisateur
- Conséquence : claude/gifted-edison-wd9dvg existe encore avec son en-tête périmé ; feat/FEAT-147-plan-porte-conduite fait foi.

## 2026-12-27 : relecture de la spec, SB1 à SB6 et SD1 à SD12 retenus
- Contexte : premier passage de `spec-critic` ; l'utilisateur a retenu les 18 points, avec une variante pour SB3 et SD2.
- Écarté : pour SB3, contrôler aussi les chantiers clos, qui portent tous les anciennes clés ; pour SD2, garder dans la spec la trace des tranches menées en `minimal`, parce que le dossier de décisions suffit à dire s'il est à présenter.
- Conséquence : chaque point est cité dans la spec là où il change quelque chose. Les numéros des ADR et leur ligne de portée s'ajoutent à la conception, quand ils sont réservés (SD7).

## 2026-12-27 : plan en 8 tranches, validé par l'utilisateur
- Contexte : la première conception en comptait 14 ; l'utilisateur a demandé d'en réduire le nombre sans perdre en qualité.
- Écarté : 14 tranches, parce que plusieurs changent pour la même raison ; fusionner encore (1 et 3, 2 et 3, 4 et 5, 6 et 7), parce que la relecture serait trop longue ou mêlerait des sujets sans lien.
- Conséquence : les tranches 6 à 8, faites de textes, sont sans TDD ; aucune preuve ponctuelle.

## 2026-12-27 : le niveau souhaité se résout dans `atelier agent-settings planner`
- Contexte : `/atelier:plan` reçoit dans un même argument le niveau, le modèle et l'effort.
- Écarté : une commande à part, parce que deux analyseurs liraient le même argument et que l'un signalerait les mots de l'autre comme ignorés.
- Conséquence : pour le planner, la commande lit aussi la configuration et le chantier actif.

## 2026-12-27 : cinq ADR, dont un seul porte une règle nouvelle
- Contexte : un ADR porte une seule décision (ADR 0014) ; les 0063 et 0064 en portaient chacun deux.
- Écarté : un ADR sur le `SPIKE`, parce que tous les types suivent le même cycle ; un seul ADR pour remplacer les 0063 et 0064, parce que la table, le relecteur de tests et la phase TDD restent des règles distinctes ; un ADR à part pour le plan obligatoire, parce qu'il découle de la conduite portée au plan.
- Conséquence : 0071 (conduite au plan, remplace 0063), 0072 (phase TDD), 0073 (table de supervision, remplace 0064), 0074 (relecteur de tests), 0075 (preuve de la revue, remplace 0045).
- Portée : projet, ADR 0071
- Portée : projet, ADR 0072
- Portée : projet, ADR 0073
- Portée : projet, ADR 0074
- Portée : projet, ADR 0075

## 2026-12-27 : l'ADR 0012 reste en vigueur
- Contexte : il cite `tdd` parmi les champs figés à la signature, champ qui disparaît.
- Écarté : le remplacer à titre identique sans `tdd`, parce qu'une clause sans objet peut rester si un ADR le dit (précédent : l'ADR 0037 pour le 0020).
- Conséquence : l'ADR 0071 le dit ; le remplacement reste le repli si la relecture bloque.

## 2026-12-27 : manques de la spec à amender avant la tranche 1
- Contexte : la conception a relevé des points que la spec ne dit pas, ou dit autrement.
- Écarté : les laisser à l'implémentation, parce que plusieurs changent un critère.
- Conséquence : `/atelier:amend` pour
  - a : pour un EPIC, la présence de `plan.md` vaut plan accepté (AC-1) ;
  - b : une entrée seulement « non marquée Claude » n'est pas une entrée illisible (AC-12) ;
  - c : `source` et `notion` sont des clés connues (AC-14) ;
  - d : `set-reviewed` refuse aussi l'entrée dans la revue du chantier si un niveau déclaré est invalide (AC-23) ;
  - e : pendant la revue du chantier, `check-plan` écrit le niveau le plus strict s'il manque (AC-24) ;
  - f : un défaut de projet invalide ne bloque plus `check-spec` ni `sign` ;
  - g : `set-supervision` remplace aussi un niveau en vigueur invalide ;
  - i : `sign` signale aussi les clés inconnues ; dire pourquoi un chantier clos n'est pas contrôlé, malgré l'ADR 0037 ;
  - j : AC-22 et le §3 suivent la liste des ADR 0071 à 0075, le 0012 restant en vigueur.

## 2026-12-27 : ADR 0072 retouché après relecture, AD1 à AD5 retenus
- Contexte : premier passage de `spec-critic` en mode ADR, aucun bloquant.
- Écarté : AD6 (déplacer dans l'ADR 0071 la règle du calcul unique du TDD), parce que la redite est sans conséquence.
- Conséquence : l'ADR dit que les tests figés le restent à la revue du chantier (AD1), ce qui change par rapport au 0063 (AD2), que le plan ne fait pas non plus sortir du gel (AD3, repris en tranche 1 au plan), que les documents restent modifiables (AD4) et la limite du gel après sa tranche (AD5).

## 2026-12-27 : ADR 0072 acceptée par Opack

## 2026-12-27 : ADR 0074 retouché après relecture, AD7 à AD9 retenus
- Contexte : premier passage de `spec-critic` en mode ADR, aucun bloquant.
- Écarté : AD10 (décider de l'ADR 0073 avant le 0074), parce que l'ADR 0064 porte les mêmes règles dans l'intervalle.
- Conséquence : l'ADR renvoie à la table du 0073 au lieu de la recopier (AD7), dit que toute décision se consigne en `minimal` (AD8) et qu'une correction issue d'une décision est gelée sans nouveau passage du relecteur (AD9).

## 2026-12-27 : ADR 0074 acceptée par Opack

## 2026-12-27 : l'ADR 0012 est remplacé par le 0076 (AB1)
- Contexte : l'entrée « l'ADR 0012 reste en vigueur » le disait seulement sans objet. La relecture de l'ADR 0071 montre une contradiction : retirer `tdd` d'une spec signée par amendement (AC-14) est ce que le 0012 interdit, et il dit lui-même que le permettre le remplacerait.
- Écarté : le garder avec une mention dans le 0071, parce que sept EPIC signés devraient suivre une consigne qu'un ADR en vigueur interdit.
- Conséquence : le 0076 reprend le 0012 au même titre, sans `tdd` ; la spec est à amender (§3, AC-22) : ADR 0071 à 0076, quatre remplacements (0012, 0045, 0063, 0064).
- Portée : projet, ADR 0076

## 2026-12-27 : ADR 0071 et 0073 retouchés après relecture du 0071, AB2 et AD11 à AD15 retenus
- Contexte : premier passage de `spec-critic` en mode ADR, deux bloquants (AB1, AB2) et cinq points à discuter.
- Écarté : ne corriger que les bloquants, parce qu'un ADR accepté ne se retouche plus.
- Conséquence : le 0071 dit les règles du 0063 qui changent (AB2), les ADR remplacés avec lui (AD11), ce qu'est un plan accepté (AD12), une conduite limitée aux garanties et aux accords (AD13) et le TDD inchangé à la revue du chantier (AD15) ; le niveau de cette revue et le niveau souhaité passent au 0073 (AD14).

## 2026-12-27 : ADR 0071 acceptée par Opack

## 2026-12-27 : ADR 0076, 0073 et 0075 retouchés après relecture, AB3 à AB5 et AD16 à AD23 retenus
- Contexte : premier passage de `spec-critic` en mode ADR sur chacun, points renumérotés à la suite : 0076 (AB3, AD16, AD17), 0073 (AB4, AD18 à AD21), 0075 (AB5, AD22, AD23).
- Écarté : ne corriger que les bloquants, parce qu'un ADR accepté ne se retouche plus.
- Conséquence, 0076 : un champ qu'un autre ADR fige le reste, dont `language` (AB3) ; raison des champs figés (AD16) ; écarts avec le 0012 annoncés (AD17).
- Conséquence, 0073 : règles du 0064 rétablies sur la configuration invalide et `status --json` (AB4) ; attribution à l'IA à tout niveau (AD18) ; une tranche ajoutée suit le niveau en cours, tout autre niveau revient à l'humain (AD19) ; changement possible à la revue du chantier (AD20) ; changements et ajouts annoncés (AD21).
- Conséquence, 0075 : le retrait du code d'un SPIKE ne périme pas sa revue, règle de FIX-54 (AB5) ; utilité de cette revue (AD22) ; chantiers d'origine rétablis (AD23).

## 2026-12-27 : ADR 0076 acceptée par Opack

## 2026-12-27 : ADR 0073 acceptée par Opack

## 2026-12-27 : ADR 0075 acceptée par Opack

## 2026-12-28 : `check-plan` écrit tout TDD manquant, sauf un « non » qui ferait sortir du gel
- Contexte : AC-24 demande d'écrire ce qui manque à la tranche en cours, le plan demandait de garder la condition de `checkPlanValues`, qui n'écrit rien dès que des tests sont figés ou rouverts, ou qu'une revue est enregistrée. Le cas ne se présente que pour un chantier repris de l'ancien format.
- Décision : écrire le TDD du plan dans tous les cas, sauf « non » quand les tests de la tranche sont figés, ou rouverts et pas regelés (ADR 0072).
- Écarté : ne rien écrire après une revue enregistrée, une condition de plus pour un cas quasi inexistant et un écart à AC-24 ; garder la condition actuelle, parce qu'une tranche aux tests figés resterait sans TDD écrit et perdrait son gel une fois retiré le repli sur le `tdd` du chantier.
- Conséquence : un « oui » écrit après une revue faite sans tests figés fait réclamer ces tests à la clôture ; le plan doit alors dire « non ». Ligne du plan corrigée, test ajouté.

## 2026-12-28 : tranche 1, relecture des tests, C1 à C4 et D1 à D3 retenus
- Contexte : passage de `test-reviewer` avant le premier gel, quatre renforcements (C1 à C4) et trois décisions (D1 à D3).
- D1 : l'assertion de `plan.test.mjs` qui exigeait que `check-plan` n'écrive rien pour un `SPIKE` sans TDD est retirée ; écarté : l'inverser dès la tranche 1, parce que l'entrée du `SPIKE` dans le cycle est l'objet de la tranche 2, qui ajoute le test positif.
- D2 : AC-24 sera amendé pour dire qu'un TDD « non » n'est pas écrit quand il ferait sortir du gel ; écarté : un message de `check-plan` pour ce cas, du code pour un cas quasi inexistant.
- D3 : pendant la revue du chantier, `check-plan` affiche l'écart entre le niveau en vigueur et le plus strict du plan, et propose `set-supervision`, jamais `set-tdd` (ADR 0071) ; écarté : ne rien afficher, parce qu'un ancien niveau resterait en silence après une reconception.
- Conséquence : tests complétés avant le gel, amendement de la spec à faire par l'utilisateur avant le gel.

## 2026-12-28 : tranche 1, écarts au plan et choix d'implémentation
- Contexte : décisions rendues par `implementer`, validées avec la tranche.
- Scission de `lib/slices.mjs` : ce que livre une tranche part dans `lib/slices-delivered.mjs`, réexporté par `slices.mjs`. Écarté : `lib/slices-plan.mjs`, prévu au plan, parce que `architecture-vocabulary-calls.test.mjs` exige que les fonctions de lecture du plan restent définies dans `slices.mjs`.
- Niveaux de supervision : ils restent dans `lib/spec.mjs`, avec `strictestLevel`. Écarté : créer `lib/supervision.mjs` dès cette tranche, parce que l'ancienne résolution, importée de `spec.mjs` par ses tests, n'est retirée qu'en tranche 3.
- Réouverture en attente : `reopeningPending` passe dans `slices.mjs`, `lastPendingReopening` reste dans `tdd.mjs` et porte la même règle. Écarté : les réunir, parce que `architecture-vocabulary-calls.test.mjs` exige la seconde dans `tdd.mjs` et que l'import inverse créerait un cycle.
- Dossier de décisions : la raison d'un « TDD : non (…) » s'arrête avant le segment « Supervision ». Écarté : attendre la tranche 4, parce que le segment apparaît dès celle-ci. Aucun test ne le couvre encore.
- Raison d'un niveau : la ligne est découpée sur les tirets longs, y compris entre parenthèses ; voir OD2 ci-dessous. Écarté : un découpage qui tient compte des parenthèses, qui changerait la lecture des autres segments.

## 2026-12-28 : tranche 1, points de surapprentissage OD1 à OD3
- Contexte : un passage d'`overfit-checker`, aucun bloquant. FEAT-134 remplacera la ligne de tranche par un tableau « Champ, Valeur, Détail » : les trois points n'ont d'effet que d'ici là.
- OD2, corrigé : la raison d'un niveau peut contenir un tiret long (AC-4) ; la parenthèse fermante n'est plus exigée, donc une parenthèse oubliée passe. Sans test : vérifié par un script jetable.
- OD1, écarté : la raison d'un « TDD : non (…) » s'arrête avant « Supervision », sans test ; le code est juste.
- OD3, écarté : `set-reviewed` passe à la revue du chantier si le plan n'a plus de tranche lisible ; `check-plan` le signale, et FEAT-134 prévoit que `set-reviewed` refuse un plan illisible.
- Écarté : rouvrir les tests figés pour OD1 et OD2, parce que FEAT-134 les ferait réécrire.

## 2026-12-28 : tranche 2, tests existants adaptés au cycle unique
- Contexte : une quarantaine de tests figés décrivent l'ancien comportement (`SPIKE` sans TDD hors du cycle et exempté de revue, `FIX` et `TEC` sans plan, repli sur le TDD du chantier) ou s'appuient dessus, contre AC-1 à AC-3.
- Décision : une seule réouverture ; les assertions que la spec contredit changent ou partent, les autres tests ne changent que de données de départ (plan accepté, revue enregistrée).
- Écarté : décider les assertions une par une, un aller-retour de plus sans autre issue possible ; laisser les tests, qui resteraient rouges.
- Conséquence : un enfant `SPIKE` clos sans revue bloque la clôture d'un EPIC à branche d'intégration ; le dépôt n'en a aucun.

## 2026-12-28 : tranche 2, un champ `needsPlan` dans `atelier status --json`
- Contexte : le bandeau ne reçoit que le type et les fichiers du chantier, pas l'acceptation du plan.
- Décision : `workItem.needsPlan` vaut `true` tant que le plan reste à faire, déclaré dans `types/index.d.ts` ; absent, le plan compte comme accepté.
- Écarté : le déduire du niveau en vigueur, qui anticipe la tranche 3 et fait reprendre toutes les données de test du bandeau.

## 2026-12-28 : `check-plan` sur une spec en brouillon, rien de prévu
- Contexte : lancé avant la signature, il écrit le niveau, et le plan compte comme accepté dès la signature.
- Écarté : ne rien écrire, ou refuser, sur un brouillon, parce que `/atelier:plan` s'arrête déjà sans signature et que le cas est trop improbable.

## 2026-12-28 : tranche 2, retouches après la relecture des tests
- C1 : un test dit ce que vaut `sliceCriteria` pour un `SPIKE` sans TDD (les AC de la tranche en cours) ; sans lui, garder `null` passerait.
- D4 : `tdd-language.test.mjs`, réouverture en revue du chantier : un gel est ajouté à l'historique de départ. Écarté : garder la lecture du `tdd` du chantier dans `reopenTestsRefusal`, contraire au plan.
- D5 : `ready.test.mjs`, deux chantiers en cours reçoivent un plan accepté. Écarté : changer le résultat attendu, qui ne suivrait plus l'exemple de FEAT-86.

## 2026-12-28 : tranche 2, choix d'implémentation
- Contexte : décisions rendues par `implementer`, validées avec la tranche.
- `needsPlan` vit dans `lib/slices.mjs`. Écarté : la laisser dans `lib/next-step.mjs`, que la garde aurait dû importer en entier.
- Un `tests_commit` rempli suffit à garder les tests figés, quel que soit `slice_tdd`. Écarté : lever le gel sur `slice_tdd: no`, contraire à l'ADR 0072.
- Des tests rouverts gardent la phase d'écriture si `slice_tdd` est vide ; avec `no`, la phase reste `none`, comme le plan le déclare.
- `isReviewExempt` reste, pour le seul EPIC sans branche d'intégration.
- `set-tdd` écrit déjà `slice_tdd` pour une tranche unique signée, sans quoi il n'aurait plus d'effet. Conséquence : d'ici la tranche 4 (AC-11), `set-tdd no` n'est pas refusé sur une tranche unique aux tests figés, qui restent figés, ni aux tests rouverts, que la garde ne protège alors plus.

## 2026-12-28 : tranche 2, points de surapprentissage OD4 à OD7
- Contexte : un passage d'`overfit-checker`, aucun bloquant.
- OD4, OD5, OD6, corrigés : code devenu inutile sans le modèle `none` ni le repli sur `tdd` (`readStatus`, `declaredSliceTdd`, `isSpikeWorkItemReviewed`).
- OD7, corrigé : `set-reviewed` refuse sans plan accepté ; un chantier de l'ancien format pouvait sinon se clore sans plan ni test figé. Un EPIC sans `plan.md` est refusé de même.
- OD7, test : écrit avec ceux de la tranche 3, pour ne pas rouvrir les tests ; d'ici là, vérifié par un script jetable.
- Écarté (OD7) : refuser aussi dans `close-check`, qui bloquerait un chantier déjà relu sous l'ancien format ; ne rien faire.

## 2026-12-28 : tranche 3, tests existants et place du défaut du projet
- D6 : une seule réouverture pour les tests qui décrivent l'ancienne résolution (spec, puis projet, puis `full`) : 16 retirés, 6 adaptés, 4 doublons des nouveaux tests retirés. Écarté : garder les doublons, à reprendre en tranche 5 ; préparer dès maintenant les données de la tranche 5, qui demandera une réouverture de toute façon.
- D7 : `supervisionDefaultProblem` vit dans `workItem`, à côté de `supervisionProblem`. Écarté : la racine de `status --json`, qui le signalerait même sans chantier actif.
- D8 : un défaut du projet invalide n'est signalé que par le texte de `status` et du démarrage de session quand la tranche a un niveau valide. Écarté : l'avertir aussi dans le bandeau et `review-ids`, alors qu'il ne change rien à la tranche (ADR 0073).
- D9 : jusqu'à la tranche 5, `atelier sign` écrit lui-même le défaut du projet, sinon `full`. Écarté : garder `resolveSupervision` pour lui seul ; avancer son changement, hors de la tranche.
- C1, C2 (relecture de `test-reviewer`), corrigés : les tests donnent à l'ancien champ `supervision` de la spec une autre valeur que le niveau en vigueur ; le texte de `status` est vérifié quand les deux réglages sont invalides.
- D10 : groupe de `review-points-validation.test.mjs` renommé `unrecognized titles`, il ne teste plus la configuration.

## 2026-12-28 : tranche 3, choix d'implémentation
- Contexte : décisions rendues par `implementer`, validées avec la tranche.
- `lib/supervision.mjs` est créé dès cette tranche, avec le code de supervision de `lib/spec.mjs` déplacé à l'identique. Écarté : le laisser dans `spec.mjs`, qui restait sous 400 lignes, mais mêlait deux domaines.
- `lib/spec.mjs` réexporte `SUPERVISION_LABELS`, que deux fichiers de tests figés y lisent. Écarté : rouvrir ces tests pour un import.
- Le message d'un niveau en vigueur illisible renvoie à `atelier set-supervision`, livrée en tranche 4. Écarté : demander de corriger l'en-tête à la main, ce que la garde refuse.
- L'autopilot lit « plan à faire » dans `needsPlan` : un brouillon au défaut du projet invalide s'arrête donc sur ce défaut.
- `supervisionDefaultProblem` n'est pas dans le contrat du bandeau (`types/index.d.ts`), qui ne le lit pas (D8).

## 2026-12-29 : tranche 3, points de surapprentissage OD8 et OD9
- Contexte : un passage d'`overfit-checker`, aucun bloquant.
- OD8, corrigé : `supervisionInForce` et `supervisionLabel` perdent trois précautions contre des cas qu'aucune commande ne produit. Conséquence : un `slice_supervision` écrit à la main dans un EPIC ne serait plus ignoré.
- OD9, corrigé : le commentaire de la réexportation de `SUPERVISION_LABELS` dans `lib/spec.mjs` dit que seuls des tests figés la lisent ; elle part à la réouverture de la tranche 5. Écarté : rouvrir les tests maintenant pour deux imports.

## 2026-12-29 : tranche 4, tests existants, dossier de décisions et formes
- D11 : une réouverture pour les tests qui décrivent l'ancienne trace de `set-tdd` (amendements) : 4 retirés, déjà remplacés, et le cas « TDD » d'un cinquième. Écarté : garder ce cas, qui n'arrive plus.
- D12 : le regroupement « TDD écarté à la signature » (`signedWithoutTdd`) part en tranche 5, avec le champ `tdd` de la spec qu'il lit. Écarté : le retirer en tranche 4, avec quatre fichiers de tests de plus à rouvrir.
- D13 : en `light` et `full`, seules une entrée marquée `(Claude)` et une entrée illisible rendent le dossier à présenter. Écarté : y ajouter toute tranche sans TDD, qui présenterait de nouveau à l'utilisateur son propre choix. Limite : des lignes de test perdues pendant la revue du chantier figurent au dossier sans le rendre à présenter.
- D14 : `set-tdd` avec la valeur déjà en vigueur le dit et n'écrit rien, comme `set-supervision`. Écarté : écrire une entrée qui ne change rien.
- D15 : clé `toPresent` à la racine de `atelier decisions --json` ; code 2 pour un refus dû à l'état du chantier, 0 pour une valeur déjà en vigueur ; entrée `## AAAA-MM-JJ : TDD de la tranche N : …` ; une tranche unique est nommée « tranche 1 ».
- C3, C4 (relecture de `test-reviewer`), corrigés : un test vérifie qu'une tranche sans TDD motivée au plan ne rend pas le dossier à présenter ; un niveau déjà en vigueur doit être dit « déjà » en vigueur.
- D16 : imports doubles de `slices.test.mjs` et `tdd-slice.test.mjs` fusionnés pendant la réouverture.

## 2026-12-29 : tranche 4, choix d'implémentation
- Contexte : décisions rendues par `implementer`, validées par l'utilisateur avec la tranche.
- `set-tdd` et `set-supervision` partagent leurs refus d'état (`conductChangeRefusal`) : EPIC, brouillon, chantier clos, plan pas accepté. Écarté : des refus propres à chaque commande. Conséquence : `set-tdd` refuse désormais un brouillon.
- Tests rouverts et pas regelés : `set-tdd no` est refusé, `set-tdd yes` dit que la tranche est déjà en TDD. Écarté : refuser aussi `yes`, qui ne change rien.
- Dossier à présenter : compte toute entrée de `review.md`, de `decisions.md` ou de preuve attribuée à Claude ou illisible, et une réouverture marquée ou dont un commit est introuvable. Écarté : déduire la règle de la catégorie de l'entrée.
- Un niveau en vigueur illisible à la revue ne rend pas à lui seul le dossier à présenter. Écarté : le traiter comme `minimal`.
- `toPresent` n'est que dans `--json`, pas dans la sortie texte (AC-12).
- L'écriture dans `decisions.md` est partagée (`lib/cli/decisions-log.mjs`) par `set-tdd`, `set-supervision`, `adr accept|reject` et `move`. Écarté : une copie de plus de la création depuis le template.

## 2026-12-29 : tranche 4, points de la vérification de surapprentissage
- OD10, corrigé : le commentaire de `sliceResumed` ne cite plus le TDD, qui ne fait plus reprendre la tranche.
- OD11, corrigé : `plannedConduct` utilise `currentSlice`.
- OD12, test ajouté : une preuve ponctuelle nommée au plan, qu'aucune entrée marquée ne cite, ne rend pas le dossier à présenter.
- OD13, corrigé (option A) : une tranche sans TDD dont le début ou la fin est introuvable compte comme une entrée illisible, comme une réouverture dans le même cas. Précise D13. Même règle, sans test, pour l'entrée groupée d'un chantier signé sans TDD, retirée en tranche 5 (D12). Écarté : noter la limite sans code, contraire à AC-12.

## 2026-12-29 (Claude) : portée du nouveau message de RD4
- Contexte : RD4 (option A, choisie par l'utilisateur) devait changer le défaut dès que le plan ne déclare pas « TDD : non ». Un test figé (`decisions-language.test.mjs`, FEAT-62 AC-6) s'y oppose pour un plan anglais qui écrit « non ».
- Choix : le nouveau texte ne s'affiche que si le plan déclare « TDD : oui ». Écarté : rouvrir ce test.
- Conséquence : une tranche dont le plan ne dit rien de lisible sur le TDD garde l'ancien message.

## 2026-12-30 : tranche 5, réouverture des tests et formes
- Contexte : retirer `tdd` et `supervision` de la spec contredit 76 tests figés (prototype jetable). Choix de l'utilisateur, option A partout.
- D17 : une seule réouverture, qui retire et adapte les tests contredits. Écarté : décider test par test.
- D18 : les tests restés verts dont l'en-tête garde `tdd` sont nettoyés dans la même réouverture. Écarté : les laisser montrer un format périmé.
- D19 : la lecture des preuves ponctuelles dans la spec est retirée dans cette tranche, avec la section « Preuves ponctuelles » des templates `spec-ref` et `spec-tec`. Écarté : attendre la tranche 7, sans TDD.
- D20 : `atelier agent-settings planner` rend le niveau souhaité dans une clé à part, `"supervision": { "level", "source" }`, `source` valant `argument`, `project` ou `recommended`. Écarté : le mêler à `sources`.
- D21 : sur un EPIC sans argument, `level` et `source` valent `null`, même si le défaut du projet est invalide ; `status` signale toujours ce défaut. Écarté : refuser.
- D22 : le signalement d'une clé inconnue donne l'adresse complète de la page des mises à jour du site ; un test vérifie que la page existe. Écarté : le nom de la page seul.
- Une clé inconnue fait sortir `check-spec` et `sign` en code 2 ; `status` la signale sans échouer, et elle n'arrête pas l'autopilot.
- D23 (relecture de `test-reviewer`), corrigé : le commentaire d'en-tête de `decisions-language.test.mjs` ne cite plus l'entrée groupée retirée par D12.
- D24 : imports en double fusionnés dans sept fichiers de tests déjà rouverts.

## 2026-12-30 : tranche 5, choix d'implémentation
- Contexte : décisions rendues par `implementer`, validées par l'utilisateur avec la tranche. Vérification de surapprentissage : aucun point.
- Les clés connues de l'en-tête vivent dans `lib/spec-fields.mjs` (nouveau), avec les champs écrits par la commande. Écarté : `lib/spec.mjs`, qui créerait un cycle d'imports.
- `checkSpecParts(text)` rend le tableau des problèmes. Écarté : un objet à une seule clé.
- Une clé inconnue passe par `specProblems` dans `status --json`. Écarté : un champ de plus.
- Le démarrage de session ne signale pas les clés inconnues : AC-14 ne nomme que `check-spec`, `sign` et `status`.
- `agent-settings` ne lit la configuration du projet que pour `planner` ; un `--recommended-effort` inconnu est une erreur d'usage (code 1).
- Les preuves ponctuelles se lisent au plan même s'il n'a pas de section « Tranches ». Écarté : garder cette condition, qui servait à choisir entre le plan et la spec.
- `checkSpecParts` devient `checkSpecInHeaderLanguage` (refactorisation) : la variante nommée que `lib/cli/` appelle. Écarté : `checkSpec(text, null)` aux deux appels.

## 2026-12-30 : tranche 5, nettoyage des tests (RD7)
- Contexte : la revue de la tranche a trouvé des données de test qui portaient encore `tdd` dans l'en-tête, oubliées par D18. Dernière tranche en TDD, donc dernière réouverture prévue.
- Décision : une seule réouverture nettoie tout, sauf `next-step`, `next-step-command` et `list-step`, qui s'en servent comme paramètre. Écarté : reporter à la tranche 7, où des tests changeraient sans trace ; ne rien faire.
- `test-reviewer` a signalé deux oublis de plus (`plan`, `pointer-use-fetch`), traités de même.
- Dans `templates.test.mjs`, `branch` et `status` remplacent `tdd` : la clé y provoque un écart entre les versions française et anglaise.

## 2026-12-30 : tranche 6, textes jusqu'au plan
- Contexte : choix faits à la rédaction, validés par l'utilisateur avec la tranche.
- Changer la supervision d'une tranche déjà au plan demande toujours l'accord de l'utilisateur, `minimal` compris : la règle de reconception ne citait pas ce cas.
- Un écart affiché par `check-plan` ne s'aligne jamais d'office : `set-supervision` attend l'accord de l'utilisateur, `set-tdd` suit la règle d'écart au plan.
- La page de la signature perd son tableau « Délégation annoncée ». Écarté : le déplacer à la conception, alors que la page de la supervision porte cette répartition.
- Les repères « TDD plutôt oui ou non » passent de `new` au `planner` et à la page de conception. Écarté : les supprimer.
- `check-plan` ne refuse pas une tranche de code sans TDD qui n'en donne pas la raison : le dossier de décisions la signale. Limite acceptée.
- Écart au plan : la voie rapide, le démarrage rapide, l'accueil et les responsabilités rejoignent la tranche 6. Écarté : la tranche 7, déjà la plus chargée.

## 2026-12-30 : reconception, une tranche qui garde son niveau n'est pas un écart (RD10)
- Contexte : assouplir la suite d'un chantier (`/atelier:plan light` sur un plan en `full`) faisait redemander l'accord pour chaque tranche déjà acceptée, tranches finies comprises.
- Décision : seuls un niveau changé et le niveau d'une tranche ajoutée se comparent au niveau souhaité. Écarté : une consigne de plus au `planner` ; ne rien faire.

## 2026-12-30 : tranche 7, textes après le plan
- Contexte : choix faits à la rédaction, validés par l'utilisateur avec la revue de la tranche.
- La page « Débrayage » réunit l'urgence et les changements de conduite (`set-supervision`, `set-tdd`). Écarté : garder « Urgence : le débrayage », qui ne couvre pas les deux commandes.
- `build`, `write-tests` et `review` portent le même paragraphe sur le niveau en vigueur. Écarté : un renvoi à une seule skill, chacune étant lue seule.
- Un niveau absent sans problème cité renvoie à `/atelier:plan`. Écarté : proposer `set-supervision`, que la CLI refuse sans plan accepté.
- Un `SPIKE` garde deux règles : ni passe de refactorisation, ni preuve ponctuelle. Rien dans la spec ni dans les ADR ne les change.
- L'ancre `#dossier-de-decisions-en-minimal` est conservée sous le titre « Dossier de décisions ». Écarté : la renommer avant la tranche 8, dont les pages la citent.
- `lib/next-step.mjs` affiche toujours « sans TDD pour ce chantier » pour un chantier à tranche unique, texte vérifié par `next-step.test.mjs`. Écarté : le changer dans une tranche de textes.
- Page ajoutée au périmètre : `projet/compagnon.md`, qui décrivait un chantier sans plan.

## 2026-12-30 : revue d'un `SPIKE` et tranche unique sans livrable de code (RD19, RD20)
- RD19 : la réponse d'un `SPIKE` s'écrit et se commite dans `decisions.md` avant sa revue, et le relecteur la confronte au code jetable. Écarté : retirer la phrase du site, la revue critiquerait alors la qualité d'un code à supprimer.
- RD20 : `build` indique lui-même `/atelier:review` après une tranche sans livrable de code. Écarté : corriger la CLI dans cette tranche de textes.
- Suite à porter au bilan : `sliceIsDeclaredNoCode` (`lib/slices.mjs`) ne reconnaît pas une tranche unique. `atelier status` y propose `/atelier:build` une fois le document commité, et l'autopilot s'arrête sur `no-progress`.

## 2026-12-30 : tranche 8, référence et mises à jour
- Contexte : choix faits à la rédaction, validés par l'utilisateur avec la tranche.
- Une clé inconnue se retire d'une spec signée par `/atelier:amend`. Écarté : l'édition à la main sans entrée, contraire à l'ADR 0076.
- La référence perd ses deux passages sur d'anciens formats : seule la page des mises à jour compare à l'état antérieur. Écarté : les réécrire.
- La limite de RD20 (tranche unique sans livrable de code) est documentée en attendant sa correction.
- ADR en vigueur relus : le 0058 cite l'ADR 0036 et une preuve nommée « dans sa spec sans plan » ; les ADR 0073 et 0071 déclarent déjà ce que ces renvois deviennent. Rien à remplacer.
- Marche à suivre éprouvée à la revue de la tranche, y compris sur un chantier aux tests figés, en pleine revue et sur un `EPIC`.
- Suite à porter au bilan : après la fusion, reprendre les chantiers ouverts de ce dépôt, `EPIC` compris, selon la page des mises à jour.

## 2026-12-30 : un argument mal écrit de `/atelier:plan` (RD21)
- Contexte : `/atelier:plan ligth` est ignoré avec un avertissement, et le niveau devient le défaut du projet ; `Light` est accepté. L'ADR 0073 demande une erreur.
- Décision : la page dit ce que fait la commande ; le refus devient une suite, à porter au bilan. Il rendra aussi exact l'AC-1 d'EPIC-68.
- Écarté : le refus dès ce chantier, du code dans une tranche sans code pour un cas qui reste visible.
- Autre suite à porter au bilan : `atelier check-commits` refuse le commit qui amende un `EPIC` depuis la branche d'un enfant (`bd552f6`), car il n'accepte que les chantiers dont `branch:` est la branche courante.

## 2026-12-31 : version du modèle de la vue d'ensemble (RB1)
- Contexte : un chantier n'est plus commencé avant l'acceptation de son plan. `step`, `state`, `ready`, `blocked` et `wip.count` changent donc de sens dans `atelier overview --json`, ce que l'ADR 0024 fait suivre d'une nouvelle `schemaVersion`.
- Décision : `schemaVersion` passe de 4 à 5 ; les sept assertions de tests d'autres chantiers qui citaient 4 citent 5.
- Écarté : tenir ces codes pour inchangés, contre le précédent de FEAT-143, et sans rien signaler à un script qui les lit.
- Suite : FEAT-146, fusionné avant ce chantier, prend la version 5 pour ses propres changements ; celle-ci devient 6 dans la fusion 144668e.

## 2026-12-31 : tests venus de `main` et nouveau sens de « commencé »
- Contexte : les tests de FEAT-143 et FEAT-151 supposaient un chantier commencé par son `plan.md` ou, pour un `FIX` ou un `TEC`, par sa signature.
- Décision : adapter leurs seules données de départ (plan accepté ou non dans l'en-tête) et deux titres, dans les commits de fusion 3cca75e et a369ced. Aucune assertion n'y change.
- Suite : même chose dans la fusion 144668e pour quatre fichiers de tests de FEAT-146. Un `SPIKE` y reçoit une revue enregistrée, que sa clôture exige désormais.
