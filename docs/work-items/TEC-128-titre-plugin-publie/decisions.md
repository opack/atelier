# Décisions : TEC-128 Version éprouvée du titre de session avec le plugin publié

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-22 : essai du titre de session avec le plugin publié, en session cloud
- Contexte : les suites FEAT-122/F1 et FIX-121/F1 demandaient d'éprouver le titre de session avec le plugin publié, c'est-à-dire celui de `main` après la fusion (ADR 0008). Essai fait par Opack le 2026-12-22, en session cloud, avec Claude Code 2.1.355 et le plugin publié (version non relevée), titre observé dans la liste des sessions de l'app Desktop.
- Observé : le titre est posé au premier prompt d'une session neuve ; `/rename auto`, tapé tel quel, rend le titre à atelier au prompt suivant ; le titre suit les changements d'étape sans `/rename` ; un titre donné à la main par `/rename` est gardé.
- Conséquence : la page des limites est mise à jour ; les suites FEAT-122/F1 et FIX-121/F1 se ferment à la clôture par `rel_origin`.
