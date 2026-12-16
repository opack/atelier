# Décisions : FEAT-122 Rendre le titre de session à atelier par /rename auto

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-16 : le titre réservé `auto` est fixe, jamais traduit ni réglable
- Contexte : SD2 de la relecture de spec ; `/rename auto` est un geste appris, qu'un futur chantier de langue (FEAT-63) serait tenté de traduire.
- Écarté : mot traduit ou réglable, commande d'atelier, statu quo (voir l'ADR).
- Conséquence : une session ne peut pas s'appeler `auto`.
- Portée : projet, ADR 0051

## 2026-12-16 : retouches de l'ADR 0051 après sa relecture (AD1, AD2)
- AD1 : la conséquence négative dit que le titre `auto` n'est remplacé que hors des fils de Projet et quand atelier a un titre à poser, et que le mot est réservé même là où il est un mot courant.
- AD2 : le renommage annoncé comme une rupture (ADR 0037) est ajouté aux alternatives rejetées.
- Écarté : conditionner la règle à la transmission du titre courant par Claude Code (AD2) ; si Claude Code change, l'ADR sera remplacé.

## 2026-12-16 : ADR 0051 acceptée par Opack

## 2026-12-16 : deux tranches, la scission des tests au début de la tranche en TDD
- Contexte : le planner proposait trois tranches, dont une première pour la seule scission de `title.test.mjs` (déplacement sans changement).
- Écarté : une tranche à part pour la scission, parce qu'elle ajoute une revue pour un déplacement ; elle se fait au début de la tranche 1, dans un commit à part, lisible seul à la revue.
- Conséquence : la ligne du tableau `.atelier/` de `configuration.md` est aussi mise à jour à la tranche 2, par cohérence avec AC-7.
