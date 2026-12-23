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
