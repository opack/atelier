# Décisions : REF-141 Alléger les skills et les agents

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

<!-- Les entrées du 2026-12-23 viennent du journal de REF-131, que ce chantier reprend. -->

## 2026-12-23 : livrer d'abord le FEAT « Modèle et effort par tranche dans le plan »
- Contexte : l'utilisateur veut que le modèle et l'effort de chaque tranche soient respectés sans y penser, autopilote compris. `atelier agent-settings` ne lit que l'argument, l'option du plugin et le défaut.
- Écarté : passer le modèle en argument à chaque commande (oubli probable, impossible par l'autopilote) ; régler `implementer` dans les options du plugin le temps du chantier (vaut pour tous les projets, à retirer ensuite).
- Conséquence : le plan de ce chantier s'écrit après la fusion de ce FEAT sur `main` (ADR 0008), dans son format. Ce FEAT est FEAT-134.

## 2026-12-23 (Claude) : répartition des modèles à proposer au plan
- Contexte : aucun test ne voit une règle perdue, et le défaut d'`implementer` est sonnet / medium.
- Proposition, à valider avec le plan : (complétée le 2026-12-24 pour les agents) tranches 1 à 4, `implementer` en fable / high ; tranche 5, `implementer` en opus / medium ; tranche 6 (agents), `implementer` en fable / high ; revues de tranche, `reviewer` en opus / high (le défaut), pour un regard différent de celui du rédacteur ; revue du chantier, `reviewer` en fable / high.
- Écarté : fable partout, parce qu'on perd le regard croisé entre modèles.

## 2026-12-24 : REF-141 reprend REF-131 et devient le lot 3 d'EPIC-131
- Contexte : REF-131 et EPIC-131, signés le même jour dans deux sessions, portent le même numéro et visent le même travail.
- Écarté : changer l'identifiant de REF-131, parce que sa spec est signée et qu'EPIC-135 et FEAT-134 le citent ; amender REF-131, parce que la collision de numéro resterait avec son propre parent ; ouvrir le lot 3 à part, parce que les mêmes textes seraient réécrits deux fois.
- Conséquence : spec alignée sur le lot 3 (agents, règles qui passent dans la CLI, total en mots avec la prose déplacée) ; REF-131 abandonné. EPIC-135 (lot 4) attend désormais REF-141.

## 2026-12-24 : la réduction se fixe en ratio, pas en nombre de mots
- Contexte : 32 400 mots valaient 30 % de moins que la référence de l'EPIC ; les skills et les agents ont grossi depuis (46 338 mots, puis 53 492 le lendemain), et la même cible demanderait 39 %. EPIC-55 avait eu le même problème avec la durée des tests (AC-9, amendement du 2026-12-23).
- Écarté : garder un total fixe et décompter à part les ajouts des autres chantiers, parce que ce décompte est à refaire à chaque fusion.
- Conséquence : AC-2 vise 30 % de moins que le dernier `main` fusionné dans la branche. Le plafond testé reste un nombre, fixé en fin de chantier sur la taille obtenue. L'AC-6 d'EPIC-131 est à amender dans le même sens.
