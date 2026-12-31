# Décisions : FEAT-81 Règle des tests de chantier

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : la règle va dans `spec-tec.md`, pas dans `process.md`
- Contexte : le plan d'EPIC-55 (lot 5) citait les templates `plan.md`, `report.md`, `spec-ref.md` et `process.md`.
- Écarté : `process.md`, parce que skills et agents portent déjà la règle et qu'une ligne de plus rendrait incomplète la section Process du `CLAUDE.md` de chaque projet installé (`atelier check-process`).
- Conséquence : écart au plan de l'EPIC, à reprendre dans son bilan ; `spec-tec.md` est ajouté, parce que les migrations sont souvent des `TEC`.

## 2026-12-23 : en `full`, rouvrir les tests pour retirer une preuve nommée reste soumis à l'utilisateur
- Contexte : retirer une preuve d'une dernière tranche en TDD passe par la réouverture des tests ; en `full`, rouvrir est toujours la décision de l'utilisateur.
- Écarté : tenir le plan validé pour un accord à tous les niveaux (journal d'EPIC-68, 2026-12-06), parce que l'utilisateur veut garder la main sur chaque réouverture en `full`.
- Conséquence : l'entrée d'EPIC-68 ne vaut plus que pour `light` et `minimal`, où l'agent retire et annonce ; à tous les niveaux, `test-reviewer` et `reviewer` ne signalent pas le retrait.

## 2026-12-23 : chantier sans TDD
- Contexte : le chantier ne modifie que des textes.
- Écarté : des tests sur le texte des skills et des agents, parce que la règle posée ici les interdit et que TEC-76 vient de les retirer.
- Conséquence : tous les critères se vérifient en revue ; les tests de contrat existants continuent de tourner.

## 2026-12-23 : la preuve est retirée avant le commit du code en TDD (SB1)
- Contexte : après un regel, `atelier status` et l'autopilot comptent le code livré depuis le nouveau `tests_commit` ; un retrait après le commit du code les ferait désigner `/atelier:build` sans fin.
- Écarté : un `FIX` préalable (FIX-48/F1, dans FIX-58), parce qu'il retarde le chantier pour un défaut que l'ordre évite ; une dernière tranche toujours « TDD : non », parce qu'elle coûte une tranche et contredit l'AC-4 d'EPIC-55.
- Conséquence : le commit cité contient la preuve, pas le code final ; la limite reste pour une preuve retirée à la revue du chantier.

## 2026-12-23 : une skill renvoie à l'agent qui énonce la règle (SD7)
- Contexte : l'AC-6 d'EPIC-55 demande que `write-tests` et `build` énoncent la règle.
- Écarté : la recopier dans les skills, parce que les copies dériveraient.
- Conséquence : `write-tests` et `build` renvoient à `test-writer` et à `implementer` ; lecture de l'AC-6 à reprendre dans le bilan de l'EPIC.

## 2026-12-23 : un test de chantier devient un invariant durable, ou une preuve ponctuelle nommée puis retirée
- Contexte : la règle d'EPIC-55 (§4) s'impose à tous les chantiers suivants ; l'AC-10 demande un ADR.
- Écarté : garder les preuves dans la suite ; un dossier de tests du chantier ; déplacer la preuve au lieu de la supprimer (raisons dans l'ADR).
- Conséquence : l'ADR ne remplace pas l'ADR 0036, il dit comment les deux s'accordent.
- Portée : projet, ADR 0058

## 2026-12-23 : une section « Preuves ponctuelles » au plan
- Contexte : question ouverte du §4 de la spec.
- Écarté : une ligne sous la tranche, parce qu'elle se confond avec les lignes `- AC-x : fichier › nom du test` du compagnon et qu'il faudrait lire toutes les tranches.
- Conséquence : `build`, `reviewer` et `close` lisent un seul endroit ; atelier ne lit pas cette section.

## 2026-12-23 : conduite du retrait
- Contexte : trois choix laissés ouverts par la spec.
- Écarté : une question par commit sans TDD en `full`, parce que le retrait est déjà décidé au plan ; un worktree pour rejouer une preuve, parce qu'il ne voit pas le code non commité ; le marqueur `(Claude)` sur la trace, parce que l'accord est celui du plan validé.
- Conséquence : une seule question pour les deux commits ; la preuve se rejoue en restaurant son fichier depuis le commit cité.

## 2026-12-23 : précisions sur la spec, sans amendement
- Contexte : le planner relève deux imprécisions au §3 et au §6. La mauvaise étape affichée après un regel ne touche pas la revue d'un chantier en plusieurs tranches, mais celle de la dernière tranche en TDD ou d'un chantier à tranche unique, et seulement si la session s'interrompt. `overfit-checker` ne passe une seule fois que dans le parcours normal : un `RB` à cette revue le fait repasser.
- Écarté : un amendement, parce qu'aucun critère n'en dépend.
- Conséquence : cette entrée porte la version exacte et corrige la conséquence de l'entrée SB1 ci-dessus ; la limite va dans les suites du bilan, pas dans l'ADR 0058, qui ne décrit pas un défaut du code (AB1).

## 2026-12-23 : relecture de l'ADR 0058
- Contexte : AB1, AB2 et AD1 à AD7 de `spec-critic`, tous retenus.
- Écarté : déplacer le nommage des tests et la liste blanche dans `CLAUDE.md` (AD1), parce que l'AC-10 veut la règle dans l'ADR ; ils y restent sous un principe unique.
- Conséquence : les textes livrés reprennent les formulations de l'ADR, plus précises que le §2 de la spec : un test sur un texte peut aussi vérifier l'absence d'une forme interdite (ADR 0049, AB2) ; une forme retirée n'a aucun test durable (AD2) ; en `minimal`, une preuve nommée est inscrite au dossier de décisions (AD4).

## 2026-12-23 : ADR 0058 acceptée par Claude

## 2026-12-23 (Claude) : rédaction de la règle dans les agents (tranche 1)
- Contexte : choix d'`implementer` en écrivant la règle dans `test-writer`, `implementer` et `reviewer`.
- Écarté : une version adaptée à chaque rôle, à cause du risque de dérive ; garder la phrase de `test-writer` sur « la moitié négative d'un test », qui redit « une forme retirée n'a aucun test durable » et peut se lire comme une permission de retirer une assertion figée ; laisser `implementer` retirer une preuve en TDD, parce que la garde lui refuse l'écriture dans les tests.
- Conséquence : les six puces sont identiques mot pour mot dans les trois agents ; `implementer` ne retire une preuve que sans TDD. La tranche 3 fait passer `decisions.md` à `overfit-checker` par `build`, et y décrit le dernier lancement, la trace et le rejeu, que les agents supposent faits par la commande.

## 2026-12-23 (Claude) : nommer et citer une preuve (tranche 2)
- Contexte : choix d'`implementer` et de la relecture avant commit.
- Écarté : recopier la règle entière dans `planner` et les templates, à cause du risque de dérive (une définition courte suffit) ; ajouter le lien de la PR au bilan de tous les chantiers en projet, hors de l'AC-8 ; une colonne ou une section nouvelle au bilan ; reconstituer une trace absente depuis git ou de mémoire.
- Conséquence : en projet, le lien de la PR ne s'ajoute après la clôture que si le bilan cite une preuve ; une preuve nommée sans trace arrête `/atelier:close`, qui demande de la rejouer ou d'écrire qu'elle n'est pas tracée. Si le lien de la PR n'est jamais donné, le bilan garde « pas de PR ».

## 2026-12-23 : FEAT-81 se termine avant FEAT-82, et `plan` n'a pas de consigne propre à `minimal` (RD13)
- Contexte : `plan` demandait d'inscrire chaque preuve au dossier de décisions, qui n'existe pas encore. La spec signée de FEAT-82 en fait un dossier calculé par la CLI, notamment à partir des entrées `(Claude)` de `decisions.md`, où iront les choix du plan en `minimal`.
- Écarté : attendre FEAT-82, qui n'a ni plan ni code et dont l'AC-6 a besoin de savoir quelles preuves le plan nomme ; écrire comme si FEAT-82 était livrée, parce que les textes décriraient un comportement absent entre les deux fusions ; garder la phrase sous condition, parce qu'elle serait provisoire.
- Conséquence : à porter dans les suites du bilan pour FEAT-82 : partir après la fusion de FEAT-81 ou ne pas toucher avant aux fichiers communs ; lire les preuves dans la section « Preuves ponctuelles » du plan (ou dans la spec sans plan), ce que l'énoncé « atelier ne lit pas cette section » de `plan` devra suivre ; compter chaque preuve nommée parmi les choix du plan consignés `(Claude)`.

## 2026-12-23 : fin de la revue de la tranche 2 (RD15, RD16)
- Contexte : après RD13, les trois agents gardaient l'inscription au dossier de décisions en `minimal` ; et `close` ne disait pas comment reconnaître une preuve jamais écrite.
- Écarté : garder la phrase dans les agents, parce qu'aucune étape ne peut la remplir avant FEAT-82 ; demander à chaque clôture, parce qu'une preuve réécrite en invariant est le bon résultat ; une troisième revue, vu la taille des corrections.
- Conséquence : la phrase de l'ADR 0058 sur `minimal` sera appliquée par FEAT-82 (à porter dans les suites du bilan) ; « jamais écrite » exige un appui dans les documents ou l'invariant dans la suite ; les corrections de RD14 à RD16 sont à relire à la revue du chantier.

## 2026-12-23 (Claude) : procédure de retrait (tranche 3)
- Contexte : choix d'`implementer` et de la relecture avant commit.
- Écarté : redemander l'accord dans `review` en `full` pour un `RB` « preuve encore présente », à cause de la double question ; titrer la trace « preuve retirée », faux si l'utilisateur refuse ensuite la réouverture ; annoter le plan du compagnon en même temps que la trace, pour la même raison.
- Conséquence : en `light`, ce `RB` se corrige sans question, comme le veut l'AC-4 (« de la même façon ») ; l'écarter ou le requalifier revient à l'utilisateur. Une session interrompue entre le retrait et l'annotation du compagnon peut la laisser manquer.

## 2026-12-23 (Claude) : la tranche 3 touche aussi deux agents et `close`
- Contexte : `implementer` limitait « sans TDD » à la tranche et ne couvrait pas la revue du chantier ; `test-writer` attendait l'échec d'une preuve qui fige les valeurs d'avant un `REF` ; `close` devait renvoyer au rejeu décrit dans `build`.
- Écarté : ne le dire que dans les briefs, parce que le texte de l'agent les contredirait.
- Conséquence : écart au plan, qui rangeait les agents en tranche 1 et `close` en tranche 2 ; périmètre et TDD inchangés.

## 2026-12-23 (Claude) : l'ordre du retrait en TDD est éprouvé avec la CLI
- Contexte : il ne venait que de la lecture du code (SB1).
- Écarté : s'en tenir à la lecture, parce que c'est le point le plus fragile du chantier.
- Conséquence : joué dans un dépôt jetable en `light`, deux tranches (dernier lancement, trace, réouverture `--ai`, retrait, regel, code commité, rejeu, `set-reviewed`) : chaque étape désigne la bonne commande. Non éprouvés : `full`, sans TDD, compagnon, `RB` tardif.

## 2026-12-23 : une preuve ponctuelle encore présente n'admet pas d'exception (RD26)
- Contexte : la clôture refuse une preuve encore dans la suite, même écartée ou acceptée à la revue ; la boucle n'avait pas d'issue.
- Écarté : laisser la clôture accepter une `exception acceptée`, parce qu'un test de chantier resterait pour toujours, contre l'ADR 0058.
- Conséquence : pour garder le test, l'utilisateur le fait réécrire en invariant positif durable ou ne le nomme plus preuve au plan (ou à la spec). La skill refuse aussi un report ou une requalification qui laisserait le test en place.

## 2026-12-23 (Claude) : ce que le site dit des preuves ponctuelles (tranche 4)
- Contexte : choix d'`implementer`, relus avant commit.
- Écarté : modifier les cellules de la table de supervision, qui deviendraient illisibles (l'exception est écrite dessous) ; n'aligner que les passages sur l'assertion figée, alors qu'un `RB` « preuve encore présente » se retire aussi sans question en `light` ; répéter l'exception du relecteur de tests dans `fondations/supervision.md`.
- Conséquence : la ligne « Point bloquant » de la table a la même exception ; la validation de la revue reste à l'utilisateur. Le site ne dit rien du dossier de décisions de `minimal` pour ces preuves (RD13, RD15) : c'est à FEAT-82.

## 2026-12-23 : un test de chantier découvert après coup ne devient pas une preuve (RB1)
- Contexte : `build` et `review` laissaient nommer preuve un test déjà écrit, avec l'accord de l'utilisateur ; l'ADR 0058 veut la preuve nommée avant d'être écrite.
- Écarté : supprimer la phrase sans rien dire du cas ; garder la pratique par un nouvel ADR, disproportionné.
- Conséquence : ce test se réécrit en invariant positif durable, ou l'utilisateur décide de son retrait, noté ici ; un `AC` que lui seul couvrait est à couvrir de nouveau.
