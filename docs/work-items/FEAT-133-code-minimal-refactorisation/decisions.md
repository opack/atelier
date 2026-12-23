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
- Conséquence : un ajout nomme l'exigence qu'il sert ; une suppression doit seulement garder le comportement voulu, garanti par un test ou un contrôle.
- Portée : projet, ADR 0061

## 2026-12-23 : huitième principe du site
- Contexte : la page Principes en compte sept, aucun sur la quantité de code.
- Écarté : le fondre dans le principe 7 (« La vitesse par des specs courtes »), parce qu'il parle des specs, pas du code.
- Conséquence : « Le bon code est celui qu'on n'écrit pas » devient le principe 8.
