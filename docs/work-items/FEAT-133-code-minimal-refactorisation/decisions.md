# Décisions : FEAT-133 Code minimal et refactorisation dans le cycle TDD

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : l'ajout de code se justifie, jamais sa suppression
- Contexte : ADR sur le minimalisme prévu par le cadre d'EPIC-131 ; il fallait dire à qui revient la charge de la preuve.
- Écarté : justifier autant les suppressions que les ajouts, parce que le doute profiterait encore à l'ajout.
- Conséquence : un ajout nomme l'exigence qu'il sert ; une suppression prouve seulement qu'elle ne casse rien (preuves : décision suivante).
- Portée : projet, ADR 0061

## 2026-12-23 : une suppression se prouve, des contrôles verts ne suffisent pas
- Contexte : la première rédaction (« garanti par un test ou un contrôle ») laissait supprimer du code non testé sans que rien ne passe au rouge.
- Écarté : exiger un test dans tous les cas, parce que le code mort n'en a pas et qu'il est le plus sûr à retirer.
- Conséquence : preuve par code inatteignable ou par un test qui exerce le comportement ; sinon le code reste et se signale, avec ou sans TDD. Précise l'AC-3 et le cadre d'EPIC-131, sans les contredire.
- Portée : projet, ADR 0066

## 2026-12-23 : la preuve s'étend aux réécritures, pas aux ajouts non commités (SB1, SD1)
- Contexte : relecture de la spec ; condenser du code non testé perd un cas limite en silence, et garder un ajout inutile tout juste écrit vide la passe de son effet sans TDD.
- Écarté : une exception pour les réécritures « évidentes », parce que l'évidence est un jugement ; la preuve partout, parce que la passe ne servirait presque à rien sans TDD.
- Conséquence : `implementer` retire et cite ses ajouts sans exigence ; toute réécriture et toute suppression de code existant gardent leur preuve.
- Portée : projet, ADR 0066

## 2026-12-23 : précisions au cadre d'EPIC-131 (SB2, SD10)
- Contexte : le cadre ne cite pas la performance dans la limite, et borne la passe au « code de la tranche seulement ».
- Écarté : s'en tenir à la lettre, parce qu'un cache partirait avec tous les tests verts et que chaque tranche laisserait du code mort derrière elle.
- Conséquence : la performance entre dans la limite ; la passe couvre aussi le code existant que la tranche rend inutile, toujours avec preuve.

## 2026-12-23 : huitième principe du site
- Contexte : la page Principes en compte sept, aucun sur la quantité de code.
- Écarté : le fondre dans le principe 7 (« La vitesse par des specs courtes »), parce qu'il parle des specs, pas du code.
- Conséquence : « Le bon code est celui qu'on n'écrit pas » devient le principe 8.

## 2026-12-23 : la passe se place entre deux commits
- Contexte : comment garder puis rétablir la version verte (spec §4) ; amendement du même jour.
- Écarté : une copie des fichiers dans `.atelier/`, parce qu'un oubli rend le rétablissement partiel et que git sert à cela ; un `amend` du premier commit, parce qu'il perd la trace de la refactorisation ; une commande CLI, parce que git suffit.
- Conséquence : `HEAD` est la version verte. En `full`, le premier commit précède la validation, que l'ADR 0036 confie à l'humain : il reste local, et la validation porte sur la tranche entière, avant la revue. Les corrections de surapprentissage partagent le second commit avec la refactorisation.

## 2026-12-23 : l'exception à la preuve vise la tranche en cours, pas le code non commité
- Contexte : avec un commit avant la passe, « pas encore commité » ne couvrirait plus jamais rien. Remplace cette formule dans la décision « la preuve s'étend aux réécritures ».
- Écarté : garder la formule, parce que la passe devrait alors prouver le retrait de ses propres ajouts superflus.
- Conséquence : un ajout superflu de la tranche se retire sans preuve jusqu'à la fin de la passe.
- Portée : projet, ADR 0066

## 2026-12-23 : la passe a son propre lancement d'`implementer`
- Contexte : même lancement ou second lancement (spec §4).
- Écarté : le même lancement, moins cher, parce que le premier vert n'y serait que déclaré et que le commit d'avant la passe revient à `build`.
- Conséquence : coût en temps et en jetons mesuré à l'essai ; `implementer` compte les lignes avant et après.

## 2026-12-23 : la passe corrige avant de rétablir, et peut créer un fichier
- Contexte : le premier déroulé rétablissait au premier rouge et interdisait tout nouveau fichier.
- Écarté : rétablir aussitôt, parce qu'une correction simple sauve la réduction ; corriger sans limite, parce que le code était déjà vert ; interdire un nouveau fichier, parce qu'un découpage peut être plus lisible.
- Conséquence : deux essais par réduction fautive, puis elle seule est annulée ; `build` ne rétablit tout que si l'état rendu est rouge ou s'il constate un rouge.

## 2026-12-23 : précisions de la spec tranchées au plan
- Contexte : quatre points que la spec laissait ouverts.
- Écarté : un amendement, parce qu'aucun critère ne change.
- Conséquence :
  - « fichier de code » : ni test, ni Markdown, ni JSON, ni binaire, ni généré ; une tranche qui ne touche que des skills ou le site n'a pas de passe ;
  - « contrôles relancés » (AC-4) : « déjà verts sur cet état du code » suffit, la CLI atteste que l'état est le même ;
  - `build` rétablit la version verte, là où le cadre d'EPIC-131 nomme `implementer` ;
  - essai (AC-7) : l'utilisateur signe la spec d'essai ou mène l'essai (ADR 0013).

## 2026-12-23 : deux ADR au lieu d'un (AD5)
- Contexte : relecture de l'ADR 0061 ; justifier les ajouts et prouver les suppressions sont deux décisions qu'on peut défaire séparément. Spec amendée (§2, AC-8).
- Écarté : garder un seul ADR, parce que changer la seule règle des preuves obligerait à tout remplacer.
- Conséquence : l'ADR 0061 garde les ajouts, l'ordre de préférence et la limite ; l'ADR 0066 reçoit les preuves. Les lignes « Portée » des trois décisions sur la preuve citent désormais l'ADR 0066.
- Portée : projet, ADR 0066

## 2026-12-23 : retouches des deux ADR après relecture (AB1, AD1 à AD4, AD6)
- Contexte : points de la relecture de l'ADR 0061.
- Écarté : borner l'exception de la tranche en cours au rendu du travail par l'agent (AD2), parce que cela s'écarterait de la spec signée ; la passe est définie en une incise.
- Conséquence :
  - ADR 0061 : les exigences sont énumérées comme dans la spec, et un point de relecteur ne vaut exigence que pour celui qui corrige (AD4) ; un ajout sans exigence en place ne bloque pas une revue (AD1) ; l'ADR 0037 est cité (AD6) ;
  - ADR 0066 : un retrait demandé n'exige pas d'autre preuve (AB1) ; passé la passe, un ajout suit la règle du code existant (AD1) ; un test suit l'ADR 0036 (AD3).

## 2026-12-23 : le rétablissement épargne les fichiers non commités avant la passe
- Contexte : essai de la séquence du plan dans un dépôt jetable ; elle rend bien la version verte, mais supprimait aussi un fichier non suivi étranger à la passe.
- Écarté : la séquence du plan telle quelle, parce qu'elle peut détruire du travail de l'utilisateur.
- Conséquence : `build` note les fichiers non commités après le premier commit et ne rétablit que les autres (écart au plan, reporté dans `plan.md`). Limite : un de ces fichiers, s'il est modifié par la passe, n'est pas rétabli.

## 2026-12-23 : la validation a lieu même sans second commit
- Contexte : après le premier commit, une passe sans changement ne laisse rien à commiter ; le raccourci du §0 de `build` serait alors allé droit à la revue.
- Écarté : laisser le raccourci tel quel, parce que la tranche ne serait jamais validée.
- Conséquence : le raccourci ne vaut que si `implementer` n'a rien eu à écrire ; en compagnon, les liens test ↔ critère s'écrivent après la validation, et non plus après « le commit de la tranche », devenu ambigu.

## 2026-12-23 : la trace d'`overfit-checker` s'enregistre une fois la tranche validée (RB1)
- Contexte : le premier commit fait dire à la CLI « implémentation commitée » avant la validation ; une session coupée ensuite passait à la revue en perdant les points à trancher, contre l'ADR 0036.
- Écarté : un champ « tranche validée » écrit par la CLI, parce qu'il demande un amendement, du code et des tests ; ne rien faire, parce que la perte est silencieuse.
- Conséquence : tant que la trace manque, la CLI ramène à `build` ; une reprise relance `overfit-checker`. Limite acceptée : sans TDD, une coupure après le premier commit fait sauter la validation du commit ; il reste la revue de la tranche.

## 2026-12-23 : le rétablissement couvre aussi la documentation (RD2)
- Contexte : `project.uncommittedCode` exclut les chemins libres (`docs/**`, `README.md`) ; une passe annulée y laissait ses changements.
- Écarté : garder cette liste, parce que la documentation resterait fausse en silence.
- Conséquence : `build` lit `project.uncommitted`, après avoir écrit dans `decisions.md` les décisions déjà rendues.

## 2026-12-23 : aucune tranche en TDD ne se passe de validation (RB1, RD4)
- Contexte : après un test ajouté puis une coupure, une exception du §0 de `build` enregistrait la trace sans l'utilisateur ; après un amendement, le raccourci sautait `implementer`.
- Écarté : réserver l'exception aux points de revue, parce que c'est un cas particulier de plus.
- Conséquence : l'étape 3 suit toujours l'étape 2, au prix parfois d'une question de plus en `full` ; le raccourci ne vaut pas pour une tranche reprise.

## 2026-12-23 : une fois la tranche validée, le code commité se compte depuis son début (RB2)
- Contexte : le premier commit peut précéder un regel ; `codeCommitted`, compté depuis le gel, restait `false` et l'autopilot s'arrêtait avant la revue.
- Écarté : déduire « implémentation commitée » de la seule trace, parce que quatre tests existants le contredisent et qu'une tranche sans code partirait vers une revue que `set-reviewed` refuse ; reporter, parce que l'essai buterait dessus.
- Conséquence : retouche de la CLI, écart au plan ; le test FIX-26 AC-9 pose sa trace plus tard, assertions inchangées.

## 2026-12-23 : la règle des preuves est redite dans `overfit-checker` et `reviewer`
- Contexte : l'AC-1 refuse un bloc recopié, l'AC-6 demande le même classement aux deux relecteurs.
- Écarté : renvoyer à `implementer` ou à l'ADR 0066, parce qu'un sous-agent ne lit pas les instructions des autres et que l'ADR n'existe pas dans les projets qui utilisent atelier.
- Conséquence : même règle, formulée pour chaque rôle ; une évolution des preuves se reporte dans `implementer`, `overfit-checker` et `reviewer`.

## 2026-12-23 : une remarque de minimalisme garde les catégories de `planner` et `spec-critic`
- Contexte : ces deux agents n'ont pas de catégorie « information ».
- Écarté : en créer une, parce que la spec ne la demande pas.
- Conséquence : `planner` la met dans l'« Approche », sans rien bloquer ; `spec-critic` la classe à discuter (`SD`), jamais bloquante.

## 2026-12-23 : `test-writer` ne reçoit pas « supprimer » dans son ordre de préférence
- Contexte : l'ordre du cadre d'EPIC-131 place la suppression avant la réutilisation.
- Écarté : le reprendre en entier, parce que le retrait d'un test suit l'ADR 0036, pas cette règle.
- Conséquence : ne pas écrire, puis réutiliser, puis écrire le minimum.

## 2026-12-23 : essai de l'AC-7
- Contexte : projet jetable (ticket de caisse, Node), spec signée par l'utilisateur, supervision `light`, plugin de la branche (commit 525a038) ; `/atelier:write-tests` puis `/atelier:build` menés par `claude -p --plugin-dir`.
- Résultat : AC-7 atteint.
  - Ordre : premier vert, premier commit, passe, contrôles, `overfit-checker`, trace enregistrée en dernier.
  - Code devenu inutile (`padLabel`, `LABEL_WIDTH`) : retiré avec sa preuve (aucune référence restante), dès le premier lancement d'`implementer` et non pendant la passe.
  - Branche superflue, atteignable et non testée (quantité en chaîne) : laissée et signalée, jusque dans le résumé de `build`.
  - Tests figés inchangés, 8 verts ; lignes avant et après : 24 et 24, « déjà minimal, rien à réduire », donc pas de second commit.
- Coût de la passe : 9 s et 14 900 jetons pour `implementer`, environ 20 s avec le premier commit et les contrôles, sur 84 s de `build` (0,68 $ en tout).
- Rétablissement éprouvé à la main dans un clone : fichiers modifié, supprimé, créé, renommé et documentation rétablis ; `decisions.md` et un fichier étranger non suivi intacts.
- Limite : la passe n'a rien eu à réduire ; une réduction réelle, le second commit et un rouge pendant la passe n'ont pas été observés de bout en bout.
- Conséquence : aucune retouche des skills ni des agents. Mots des skills et des agents : 46 373 avant la tranche 1, 47 789 à la fin de la tranche 2 (AC-6 de l'EPIC).

## 2026-12-23 : la règle des preuves n'est expliquée que sur la page de la revue
- Contexte : quatre pages du site en ont besoin.
- Écarté : la redire sur la page de l'implémentation, parce que deux textes divergeraient.
- Conséquence : `cycle/revue.md` la porte, les autres y renvoient. `guide/demarrage-rapide.md` change aussi (écart au plan) : la page disait que tout commit suit l'accord de l'utilisateur.

## 2026-12-23 : les ADR 0061 et 0066 sont alignés sur les agents avant leur acceptation
- Contexte : informations des revues 2 des tranches 1 et 2.
- Écarté : laisser l'écart, parce que l'acceptation fige le texte.
- Conséquence : un ajout sans exigence bloque s'il enfreint l'interdiction précise d'un autre ADR (0061) ; la preuve vaut aussi pour une réécriture qui clarifie (0066).

## 2026-12-23 : `main` se fusionne et la version monte après la revue de la tranche 3
- Contexte : `main` est en 0.43.0, la branche en 0.40.5 ; une version mineure posée maintenant (0.41.0) reculerait. La fusion a cinq conflits, dans des textes déjà revus.
- Écarté : fusionner dans la tranche 3, parce que son diff se compte depuis le début de la tranche et mêlerait tout `main` à la revue.
- Conséquence : fusion, puis `npm run version:minor`, avant la revue du chantier, qui relit les résolutions de conflits ligne à ligne (écart au plan).

## 2026-12-23 : la passe réduit et clarifie, et clarifier le code de la tranche ne demande pas de test
- Contexte : amendement du même jour ; un code court mais peu lisible sortait de la passe sans retouche. Remplace, pour le code de la tranche, la preuve exigée d'une réécriture qui clarifie (RD1, alignement de l'ADR 0066).
- Écarté : exiger un test partout, parce que la passe ne clarifierait presque rien sans TDD.
- Conséquence : clarté avant nombre de lignes ; les clarifications sans test sont citées. Risque accepté : une erreur sur du code non testé, que seule la revue du diff peut rattraper. EPIC-131 est amendé de même. La reprise se fait en tranche 3, les tranches 1 et 2 étant validées.
- Portée : projet, ADR 0066

## 2026-12-23 : essais de la passe après l'amendement
- `build` rejoué sur la spec d'essai (82 s, 0,73 $) : ordre correct, tests figés inchangés, 8 verts, « déjà minimal et clair, rien à reprendre », 22 lignes avant et après. Passe : 9 s, 15 500 jetons. Écart à l'AC-2 : `implementer` signale la branche superflue laissée en place, mais le résumé final de `build` ne la cite pas comme telle. Noté sans ajouter de texte : la skill le demande déjà.
- Passe seule sur du code vert volontairement confus, dont `main.mjs` sans test (24 s, 0,11 $) : 79 lignes deviennent 51, renommages et imbrications aplaties sans test sont cités, la branche existante non testée reste et est signalée. Sortie et code retour identiques avant et après sur sept cas.
- Limite : dans le code sans test, la passe a aussi remplacé `process.exitCode` par `process.exit()`, plus qu'une clarification stricte ; elle l'a rendu comme décision, à relire dans le diff (risque accepté par l'amendement).
- `build` rejoué après RD13 (75 s, 0,70 $) : le résumé porte la ligne « Superflu laissé en place », mais elle dit « aucun » : `implementer` n'a pas jugé superflue la branche qu'il avait signalée aux essais précédents. Le résumé relaie donc bien le compte rendu ; le repérage reste un jugement d'agent, limite écrite dans les ADR.
- Conséquence : à reprendre au bilan ; seuls RD9 (liste fermée des clarifications) et RD13 (ligne obligatoire) changent des textes.

## 2026-12-23 : retouches des ADR 0061 et 0066 avant acceptation (AD7 à AD10, AD15 à AD20)
- ADR 0061 : une demande de l'utilisateur vaut exigence (AD7) ; un test est un ajout, son retrait suit l'ADR 0036 (AD8) ; un ajout apporte un cas, une option ou un point d'extension inutilisé (AD9) ; le coût d'un ajout utile omis est écrit (AD10).
- ADR 0066 : une réécriture ou une clarification demandée n'exige pas d'autre preuve (AD15) ; un point de lisibilité d'un relecteur non plus (AD16) ; la clarification sans test vise le code écrit par la tranche (AD17), selon une liste fermée (AD18) ; sa raison (AD19) et la définition de la passe (AD20) sont écrites ; regrouper du code répété sans toucher aux cas reste permis.
- Écarté : élargir le titre du 0066 (AD21) et reformuler « aucun appelant » (AD22), parce que le texte se comprend.
- Conséquence : agents, skill `build` et site sont alignés sur ces textes pendant la revue de la tranche 3 (RD9 à RD12).

## 2026-12-23 : ADR 0061 acceptée par Claude

## 2026-12-23 : ADR 0066 acceptée par Claude

## 2026-12-23 : l'AC-7 est accepté avec une limite (RD15)
- Contexte : la branche superflue non testée reste en place dans les quatre essais, mais `implementer` ne la signale que dans trois ; le signalement manque au dernier, mené sur les textes finaux. L'AC-7 a été observé en entier au premier essai.
- Écarté : rejouer un essai, qui ne tranche pas vraiment ; faire citer toute branche non testée du code touché, plus bruyant et sans garantie.
- Conséquence : limite à écrire au bilan ; aucun texte d'agent ne change.

## 2026-12-23 (Claude) : la version monte à la clôture, et la fusion de `main` ajuste trois formules
- Contexte : `main` (0.44.0) demande depuis FEAT-114 de monter la version à la clôture, jamais à la main ; la fusion (8107741) a neuf conflits, et `main` apporte le retrait des preuves ponctuelles, écrit pour « un commit par tranche ».
- Remplace, pour la version seulement, « `main` se fusionne et la version monte après la revue de la tranche 3 ».
- Résolutions : en TDD, le retrait d'une preuve vient après la passe, « sans autre commit de code » ; sans TDD, il a son commit à part, en plus de ceux de la tranche ; la question en `full` reste unique.
- Écarté : lancer la passe après le retrait, qui rouvre et regèle les tests, parce que le retrait doit suivre le code définitif.
- Conséquence : clôture par `/atelier:close minor` ; le parcours passe puis retrait n'a pas été éprouvé par un essai.
