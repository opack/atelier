# Décisions : FEAT-134 Modèle et effort par tranche dans le plan

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : une section et un tableau « Champ, Valeur, Détail » par tranche
- Contexte : où écrire modèle et effort dans `plan.md` ; la ligne de tranche est déjà trop longue. Forme validée sur le plan de FEAT-98 réécrit.
- Écarté : un tableau unique de configuration, parce que les réglages se lisent loin de leur tranche.
- Écarté : une sous-ligne « Modèles » sous la ligne de tranche, sans rupture, parce que la tranche reste un pavé.
- Écarté : un en-tête en colonne de gauche, parce que Markdown ne le permet pas sans HTML.
- Écarté : les champs `tdd` et `supervision` en code, parce que le plan est un document qui se lit ; n'est en code que ce qui se tape dans une commande.
- Conséquence : rupture de format (ADR 0037) ; plans ouverts à reprendre à la main, FEAT-132 à amender dans son chantier.

## 2026-12-23 : le plan peut remplacer les modèles et efforts de l'utilisateur
- Contexte : l'autopilote n'accepte aucun modèle, et l'ADR 0032 réserve ce réglage aux options du plugin.
- Écarté : ne régler qu'`implementer` et `reviewer`, parce que les cinq sous-agents des étapes ne coûtent pas plus de code.
- Écarté : laisser l'IA changer un choix en `light`, ou passer par un amendement, parce que l'un engage un coût sans accord et l'autre alourdit un réglage absent de la spec.
- Conséquence : ordre argument, plan, option, défaut ; les choix se valident avec le plan, par l'IA en `minimal` ; ensuite, l'IA n'en change aucun sans l'accord de l'utilisateur, et tout changement laisse une entrée ici.
- Portée : projet, ADR 0062

## 2026-12-23 (Claude) : « sans livrable de code » devient le champ « Livrable : sans code »
- Contexte : ce segment de l'ancienne ligne de tranche n'a pas été discuté avec la forme.
- Écarté : le garder dans le titre ou le texte, parce que toute la configuration se lit dans le tableau.
- Conséquence : à valider avec la signature de la spec.

## 2026-12-23 : branche officielle de FEAT-134 : claude/peaceful-ritchie-0fzytn → feat/FEAT-134-modele-effort-dans-plan
- Raison : nommer la branche selon la convention du projet, à la place de la branche imposée par la session cloud
- Conséquence : claude/peaceful-ritchie-0fzytn existe encore avec son en-tête périmé ; feat/FEAT-134-modele-effort-dans-plan fait foi.

## 2026-12-23 : FEAT-81, FEAT-99 et FEAT-125 avant ce chantier, FEAT-82 puis FEAT-132 après
- Contexte : la rupture de format oblige à reprendre les plans encore ouverts à la fusion.
- Écarté : attendre les sept chantiers ouverts, parce que FEAT-62, FEAT-90, FEAT-110 et FEAT-114 ont plus de 30 tranches devant eux et que reprendre un plan ne change que sa mise en forme.
- Conséquence : dépendance déclarée dans l'en-tête ; quatre plans à reprendre au lieu de sept ; FEAT-132 dépendra de ce chantier, par amendement dans le sien.

## 2026-12-23 : relecture de la spec, SB1, SB2 et SD1 à SD10 retenus
- Contexte : premier passage de `spec-critic` ; l'utilisateur a retenu les 12 points.
- Écarté (SB1) : en `minimal`, n'inscrire au plan que les choix demandés par l'utilisateur, parce qu'il devrait de nouveau penser au bon modèle ; et exiger son accord à tous les niveaux, parce que cela contredit l'ADR 0036.
- Écarté (SB2) : ne contrôler la forme que dans `check-plan`, parce qu'une tranche mal titrée disparaîtrait en silence.
- Conséquence : chaque point est cité dans la spec là où il change quelque chose. Retirés comme inutiles : `follow-ups` d'AC-9 et la « Revue du chantier » répétée d'AC-5.

## 2026-12-23 : FEAT-82 avant ce chantier, FEAT-132 après
- Contexte : FEAT-82 a démarré avant ce chantier, à l'inverse de l'ordre décidé plus haut le même jour. Cette entrée remplace cet ordre ; amendement de la spec du même jour.
- Décision : FEAT-82 se termine et fusionne avant ce chantier, qui peut se concevoir sans l'attendre. FEAT-132 reste après.
- Écarté : interrompre FEAT-82 pour garder l'ordre signé, parce que son plan serait à reprendre à la main sans rien y gagner.
- Conséquence : les plans encore ouverts à la fusion se reprennent à la main ; liste au §3 de la spec, à refaire au bilan.

## 2026-12-28 : la raison d'une tranche sans TDD s'écrit en « Détail » de la ligne TDD
- Contexte : manque relevé à la conception ; exigence et effet dans l'amendement de la spec du même jour (AC-22).
- Écarté : garder « non (raison) » en « Valeur », parce que cela brouille le domaine de la valeur.
- Conséquence : seule exception au « Détail » qu'atelier n'interprète pas ; il est recopié, jamais analysé.

## 2026-12-28 : plan en 8 tranches, toute la reprise des tests en tranche 1
- Contexte : dès la tranche 2, le gel refuse toute ligne de test antérieure modifiée.
- Écarté : une tranche préparatoire pour alléger la première, parce que la bascule des tests tomberait après son gel ; deux commits de tests la rendent relisible.
- Écarté : un EPIC, parce que la rupture de format ne se fusionne pas par morceaux.
- Écarté : refuser le plan illisible dans `requireWorkItemVocabulary`, parce que le plan ne pourrait plus se corriger ni se commiter.
- Conséquence : tranches 6 et 7 sans TDD, parce que la spec fait vérifier ces textes en revue ; tranche 8 sans TDD, parce qu'elle ne livre que des documents du chantier.

## 2026-12-28 : relecture de l'ADR 0062, AB1 et AD1 à AD4 retenus
- AB1, accord de l'utilisateur à tous les niveaux, contraire à l'ADR 0064 en `minimal` : règle gardée et déclarée comme complément de sa table.
- AD1, règle de lieu sans exception annoncée : le plan et la variable d'environnement sont nommés comme exceptions.
- AD2, portée floue : le choix ne vaut que pour sa tranche ou la revue du chantier, et pas pour le sous-agent de l'enchaîneur.
- AD3, raison de « jamais aux deux endroits » perdue avec l'ADR 0032 : alternative écartée reprise.
- AD4, trois formulations inexactes : reprises.

## 2026-12-28 : ADR 0062 acceptée par Opack

## 2026-12-28 : tests de la tranche 1, deux choix à leur relecture
- Skill `plan` et agent `planner` : leurs seules citations de « sans livrable de code » passent à « sans code » dès la tranche 1, au lieu de la 6, parce qu'un test exige qu'ils citent le terme lu par le code. Écarté : retirer ce test, parce que plus rien ne lierait ces textes au code.
- Casse de l'en-tête du tableau ignorée comme le reste (AC-2). Écarté : l'exiger exacte, parce que ce serait une exception de plus à retenir.

## 2026-12-28 : tranche 1, choix de lecture du plan
- En-tête du tableau pris sur sa première ligne, sans contrôle. Écarté : le contrôler dès maintenant, parce que ce refus est l'AC-3 (tranche 2).
- Commentaire HTML ignoré aussi au milieu d'une ligne, « Détail » compris (AC-1). Écarté : n'ignorer que les blocs en début de ligne.
- « Détail » lu comme raison seulement sous « TDD : non ». Écarté : le reprendre aussi sous « oui », où il justifierait autre chose.

## 2026-12-28 : surapprentissage de la tranche 1, OD1 et OD2 corrigés, OD3 écarté
- OD1, quatre comportements du lecteur sans test (casse du titre « Revue du chantier », commentaire en milieu de ligne, tableau du texte libre, AC répété) : tests ajoutés, parce que les tranches 2 à 5 retouchent ce lecteur.
- OD2, une ligne de tableau commentée fait perdre les suivantes : elle est ignorée et la lecture continue. Écarté : la refuser dans `check-plan`, parce que ce serait une règle absente de la spec ; le dire seulement dans le template, parce que la perte resterait silencieuse.
- OD3, un commentaire ouvert en milieu de ligne et fermé plus bas n'est pas ignoré : limite gardée, parce que le cas est improbable et demanderait une seconde règle de commentaire. Même limite pour une ligne de tableau commentée et indentée d'au moins 4 espaces : elle arrête encore le tableau.

## 2026-12-28 : repérage des lignes commentées dans `lib/common.mjs`
- `commentLineNumbers` donne au lecteur du plan les lignes d'un bloc de commentaire, qu'il écarte après les avoir numérotées (OD2). Écarté : un paramètre de `visibleLines`, parce que d'autres lecteurs s'en servent ; redétecter les commentaires dans `slices-plan.mjs`, parce que la règle y serait en double.
- Conséquence : `common.mjs` atteint 399 lignes, le prochain ajout demandera une scission.

## 2026-12-28 : écart au plan, deux modules de plus en tranche 1
- `lib/common.mjs` (lignes commentées, OD2) et `lib/decisions-proofs.mjs` (import de `slicesHeadingOf`, déplacé dans `slices-plan.mjs`) ajoutés à la liste des fichiers du plan. Écarté : garder `slicesHeadingOf` dans `slices.mjs`, parce que le lecteur du plan en a besoin et n'importe pas ce module.

## 2026-12-28 : tranche 2, deux écritures du plan acceptées
- Bloc de code entre le titre et le tableau : ignoré, comme un commentaire au même endroit (AC-1). Écarté : le refuser au titre de « juste sous son titre » (AC-3), parce que rien n'est perdu à la lecture.
- Effort écrit avant le modèle (`high` / `fable`) : accepté. Écarté : n'admettre que l'ordre de la spec, parce que les deux listes n'ont aucun mot en commun et que ce refus n'éviterait aucune erreur.

## 2026-12-28 : tranche 2, ce qui rend un plan illisible
- `planForm(…).problems` ne porte que la forme au sens du §2 ; les tranches 3 et 4 le liront seul. Les refus d'AC-5 et « TDD : oui » sans AC ou sur une tranche sans code restent propres à `check-plan`. Écarté : tout y mettre, parce que le §2 ne les cite pas et que les tranches se lisent quand même.
- Un plan sans section « Tranches » n'a pas de problème de forme ; `check-plan` seul dit « Aucune tranche ». Écarté : le signaler dans la forme, parce que le plan d'un compagnon fait des seuls liens test ↔ critère deviendrait illisible.
- Seule la ligne sous l'en-tête est une ligne de séparation. Écarté : les sauter partout, parce qu'une ligne vide `| | | |` passerait sans être signalée.

## 2026-12-28 : surapprentissage de la tranche 2, OD4 écarté
- OD4, `check-plan` accepte une « tranche 0 », jamais menée, et une tranche sans titre : limite gardée, parce qu'aucun plan du dépôt n'en a et que le template commence à 1. Écarté : resserrer la lecture du titre, au prix d'une réouverture des tests.

## 2026-12-28 : revue de la tranche 2, RD3 laissé tel quel
- RD3, une seconde sous-section « Revue du chantier » remplace la première et une seconde section « Tranches » n'est pas lue, sans message : limite gardée, parce que le cas est improbable et que la commande annonce le modèle qu'elle retient. Écarté : refuser ces doubles, au prix d'un amendement (§2, AC-3).

## 2026-12-29 : tranche 3, un test de FEAT-82 réécrit
- `decisions` refuse un plan au commentaire jamais refermé (AC-7), alors que FEAT-82 (AC-5) le signalait dans le dossier : son test vérifie maintenant ce refus, parce que l'intention reste qu'aucune preuve ponctuelle ne soit masquée en silence. Écartés : retirer le test ; excepter `decisions` d'AC-7, parce que le dossier pourrait oublier des tranches masquées (RD1).

## 2026-12-29 : tranche 3, qui refuse un plan illisible
- `status`, les hooks et le titre ne s'arrêtent que sur un chantier signé ; les commandes d'AC-7 refusent pour tout chantier qui n'est plus un brouillon. Écarté : la même condition partout, parce que `decisions` doit refuser un chantier clos (AC-9) dont l'affichage ne change pas.
- Un chantier abandonné n'affiche plus de tranche, que son plan se lise ou non. Écarté : ne la masquer que pour un plan illisible, parce qu'il faudrait analyser le plan d'un chantier clos à chaque affichage.
- Le message tient sur une ligne, problèmes à la suite. Écarté : une liste à puces, parce qu'elle casserait le bandeau.

## 2026-12-30 : tranche 3, surapprentissage et écart au plan
- OD5, commentaire de `lib/stop-hook.mjs` qui ne nommait que la spec à corriger : corrigé.
- `lib/cli/relations.mjs` s'ajoute aux fichiers touchés, pour `planFileOf`, à côté de `specFileOf`. Écarté : la mettre dans `lib/cli/language.mjs`, son seul lecteur, parce que les deux chemins se construisent de la même façon.

## 2026-12-30 : tranche 4, tests relus avant le gel
- Le test de FEAT-62 qui fige la liste des étapes d'`overview` reçoit `plan-unreadable`. Écarté : une simple inclusion, qui ne verrait plus une étape ajoutée par erreur ; un seul code pour les deux causes, contraire à SD5.
- La cause détaillée du plan n'entre pas dans le modèle d'`overview` : il ne porte que des codes (ADR 0024). Écarté : l'exposer, parce que personne n'en a besoin.

## 2026-12-30 : tranche 4, plan illisible dans la liste
- `versionFacts` porte un fait distinct, `planUnreadable`. Écarté : réutiliser `unreadable`, parce que ses lecteurs attendent une clé d'en-tête et écartent le chantier de leurs calculs.
- Un chantier au plan illisible reste compté « en cours » par `atelier list --ready`, comme avant. Écarté : ne plus le juger, parce que son plan existe et que rien ne le demande.
- OD6, `planProblems` de `lib/work-item-facts.mjs` portait le nom d'une fonction de `lib/slices.mjs` au sens plus large : corrigé, renommée `planFormProblems`.

## 2026-12-30 : tranche 5, valeurs données au planner
- `agent-settings planner` rend une seule clé de plus, `planChoices` (`recommended`, `models`, `efforts`). Écarté : trois clés à la racine, trop proches de `model` et `effort` ; une liste par sous-agent, qui répéterait cinq fois les valeurs admises.

## 2026-12-30 : tranche 5, quand `agent-settings` ne peut pas lire le plan
- Pour un sous-agent réglable, une configuration mal formée ou un compagnon inutilisable arrête la commande avec sa raison ; sans atelier, elle répond comme avant. Écarté : continuer avec l'option, parce que les choix du plan seraient ignorés en silence.
- Le refus d'un plan illisible vaut aussi pour un chantier clos encore actif, et un brouillon n'est pas refusé : la même règle que les autres commandes (tranche 3). Écarté : une règle propre à cette commande.

## 2026-12-30 : tranche 6, ce que proposent les agents et les skills
- Le `planner` ne propose un modèle ou un effort ni pour un EPIC, ni pour un SPIKE sans TDD, ni pour « Revue du chantier » dans un chantier à tranche unique. Écarté : laisser `check-plan` refuser après coup, parce que le plan serait à reprendre.
- À une reconception, il recopie les choix déjà au plan et signale à part celui qui ne convient plus. Écarté : proposer directement une autre valeur, que l'IA pourrait valider en `minimal` sans l'accord de l'utilisateur.
- Écart au plan : la skill `sign` reste inchangée, elle ne cite pas l'ancienne forme et son sous-agent (`spec-critic`) ne se règle pas dans le plan.

## 2026-12-30 : tranche 7, répartition sur le site
- La forme du plan et les règles de choix sont dans `cycle/conception.md`, l'ordre de résolution dans `agent/modes.md`, « Plan illisible » dans `reference/configuration.md` ; les autres pages y renvoient. Écarté : tout réunir dans `modes.md`, parce que le choix se fait à la conception.
- La rupture est annoncée pour la 0.57, première version mineure après la 0.56 de `main` : numéro à revoir à la clôture si `main` avance.
- Écart au plan : hors de la liste du §3 de la spec, `agent/autopilot.md` (arrêt `unreadable`), `reference/limites.md` (modèle refusé) et les descriptions des options dans `plugin.json`, qui oubliaient le plan.

## 2026-12-31 : essai sous l'autopilote (AC-21), réussi
- Contexte : projet jetable, chantier à une tranche sans TDD, supervision `minimal`, plan qui choisit d'autres valeurs que les recommandées. Plugin de la branche à 3443f8c, `claude -p '/atelier:autopilot' --plugin-dir <dépôt>/plugins/atelier` (Claude Code 2.1.358, session cloud, mode `direct`), lancé par Claude avec l'accord de l'utilisateur.
- Constaté : `/atelier:build` annonce « implementer : haiku / low (plan) » et lance ses deux missions ainsi ; `/atelier:review` annonce « reviewer : sonnet / medium (plan) » et le lance ainsi. Le journal de la session montre que les modèles qui ont répondu sont ceux du plan ; pour l'effort, il ne montre que la valeur passée au lancement.
- L'autopilote a mené `build` puis `review`, et s'est arrêté à la validation de la revue du chantier, réservée à l'utilisateur.
- Premier lancement écarté : le `PATH` hérité appelait la commande `atelier` 0.55.0 de `main`, qui ne connaît pas les choix du plan. `--plugin-dir` ne suffit donc pas depuis une session où un autre atelier est déjà dans le `PATH` : y mettre d'abord le `bin/` de la branche.
- Non éprouvé : le mode `step-runner` (l'imbrication des sous-agents est coupée en session cloud). Les skills d'étape y sont les mêmes.
- AC-20 : ADR 0062 accepté le 2026-12-28, 0032 rangé dans `superseded/` ; à revérifier à la clôture.

## 2026-12-31 : fusion de FEAT-147, ce qui a été tranché
- Tests contredits par l'amendement du même jour, sur décision de l'utilisateur : `set-reviewed` refuse un plan où la conduite manque à une tranche déjà passée ou lointaine. Écarté : garder les deux tests de FEAT-147 qui l'acceptaient, parce qu'il aurait fallu tolérer un plan incomplet. Le test de FEAT-82 sur les preuves lues dans la spec est retiré : FEAT-147 a supprimé cette lecture.
- `nextConductRefusal` est retiré : le refus d'un plan illisible couvre déjà ses cas. Le message de ce refus renvoie désormais à `atelier check-plan`.
- La rupture est annoncée pour la 0.60, `main` étant en 0.59 : numéro à revoir à la clôture.
- Les documents de ce chantier passent au format 0.59 dans une nouvelle session, sur décision de l'utilisateur. Écarté : finir avec la 0.55, comme le dit encore le §3 de la spec, à amender en même temps que le retrait de `tdd` et `supervision`.

## 2026-12-31 : reste à faire après la fusion, en tests d'abord
- Code et test : `set-supervision` refuse un plan illisible, avec le même message que les autres commandes, sans rien écrire (AC-7).
- Tests seuls, le comportement étant déjà obtenu :
  - plan illisible jamais accepté : `status` désigne `/atelier:plan` et les commandes refusent (AC-7) ; `list` et `overview` donnent l'étape d'un plan à faire (AC-8) ;
  - supervision absente, répétée ou invalide dans un plan accepté : `status` et `list` disent le plan illisible (AC-7, AC-8) ;
  - niveau écrit avec des accents graves (AC-2) ;
  - `SPIKE` : les choix du plan s'appliquent, et un plan illisible l'arrête (AC-7, AC-10).
- Puis la revue du chantier, jamais faite. Elle porte aussi sur la résolution de la fusion : 53 fichiers en conflit.

## 2026-12-31 : tests d'après la fusion, une raison écrite après le niveau de supervision
- Contexte : AC-4 la refuse, le code aussi, mais aucun test ne le vérifiait (relevé par `test-reviewer`).
- Écarté : compléter la liste d'un test figé de FEAT-147 ; ne rien faire, parce que c'est l'ancienne écriture et qu'un retour à cette tolérance passerait inaperçu.
- Conséquence : test ajouté dans `plan-form.test.mjs`.

## 2026-12-31 : RD15, essai sous l'autopilote (AC-21) rejoué après la fusion, réussi
- Contexte : le premier essai précédait la fusion de FEAT-147, avec un plan sans « Supervision », refusé depuis.
- Même scénario, plan à la forme actuelle, plugin de la branche à bda3f77 avec les corrections RD11 à RD14, `bin/` de la branche en tête du `PATH`, plugin `atelier` installé désactivé dans le projet d'essai ; Claude Code 2.1.358, session cloud, mode `direct`.
- Constaté : `/atelier:build` annonce « implementer : haiku / low (plan) » et lance ainsi ses deux missions ; `/atelier:review` annonce « reviewer : sonnet / medium (plan) » et le lance ainsi. Les modèles qui ont répondu sont ceux du plan ; pour l'effort, seule la valeur passée au lancement est visible.
- L'autopilote s'est arrêté à la validation de la revue, réservée à l'utilisateur. Le mode `step-runner` reste non éprouvé.
- Écarté : accepter en exception, parce que les tests couvrent le choix du modèle, pas son passage au sous-agent.

## 2026-12-31 : RD16, un plan accepté sans titre « Tranches » reste lu comme une tranche unique
- Contexte : ses tranches et ses choix de modèle disparaissent sans message ; `main` a le même défaut.
- Écarté : le rendre illisible, parce qu'il faudrait amender AC-7 et AC-9 et rouvrir deux tests figés pour un titre abîmé à la main sans relancer `check-plan`.
- Conséquence : limite acceptée par l'utilisateur.
