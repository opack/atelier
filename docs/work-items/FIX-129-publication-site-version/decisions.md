# Décisions : FIX-129 Publication du site bloquée par le contrôle de version

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-22 (Claude) : contrôle du site écrit comme une fonction pure sur le HTML des pages
- Contexte : `scripts/check-site.mjs` doit se tester sans construire le site.
- Décision : `siteProblems(pages, version)` reçoit le HTML (`null` pour une page absente) et rend tous les problèmes ; les balises sont remplacées par une espace, pour que deux blocs voisins ne forment pas un faux numéro.
- Écarté : une fonction qui lit un dossier de sortie, parce que ses tests écriraient des fichiers pour rien ; revalider la version du manifeste, parce que `config.mjs` le fait déjà pendant la construction.
- Conséquence : le contrôle suppose que la construction vient de réussir, ce que garantit `postbuild`.
