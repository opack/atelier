# Décisions : EPIC-135 Atelier avec d'autres agents que Claude Code

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : cinq lots, les textes partagés arrivent avec le premier adaptateur
- Contexte : place de la génération des skills et des agents, de la syntaxe des commandes et des modèles dans le découpage.
- Écarté : un lot « textes neutres » à part (six lots), parce qu'il livrerait un générateur sans utilisateur ; tout le cœur en un lot, parce que la garde attendrait des chantiers qui ne concernent que les textes.
- Conséquence : le lot 4 est le plus gros et le lot 5 en dépend ; si Copilot échoue à son SPIKE, le lot 5 reprend la partie commune.

## 2026-12-23 : FEAT-62 et FEAT-134 ne bloquent pas les lots 3 et 4
- Contexte : le planner les plaçait avant ces lots ; FEAT-62 en est à la tranche 2 sur 14, FEAT-134 est un brouillon qui dépend de trois autres chantiers.
- Écarté : les attendre, parce que l'EPIC dépendrait de chantiers longs ou pas encore signés.
- Conséquence : chacun passe avant s'il est livré à temps ; sinon il fusionne `main` ensuite et règle ses conflits.

## 2026-12-24 : REF-131 devient REF-141
- Contexte : REF-131 (skills allégées), cité dans la spec et le plan, est abandonné : son numéro était aussi celui d'EPIC-131. REF-141 le remplace (`rel_replaces`) et couvre aussi les agents.
- Écarté : amender la spec pour ce seul identifiant, parce que cette entrée suffit à retrouver le chantier.
- Conséquence : lire REF-141 partout où la spec et le plan citent REF-131 ; le lot 4 attend REF-141.
