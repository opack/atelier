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
- Portée : projet, ADR 0061

## 2026-12-23 : la preuve s'étend aux réécritures, pas aux ajouts non commités (SB1, SD1)
- Contexte : relecture de la spec ; condenser du code non testé perd un cas limite en silence, et garder un ajout inutile tout juste écrit vide la passe de son effet sans TDD.
- Écarté : une exception pour les réécritures « évidentes », parce que l'évidence est un jugement ; la preuve partout, parce que la passe ne servirait presque à rien sans TDD.
- Conséquence : `implementer` retire et cite ses ajouts sans exigence ; toute réécriture et toute suppression de code existant gardent leur preuve.
- Portée : projet, ADR 0061

## 2026-12-23 : précisions au cadre d'EPIC-131 (SB2, SD10)
- Contexte : le cadre ne cite pas la performance dans la limite, et borne la passe au « code de la tranche seulement ».
- Écarté : s'en tenir à la lettre, parce qu'un cache partirait avec tous les tests verts et que chaque tranche laisserait du code mort derrière elle.
- Conséquence : la performance entre dans la limite ; la passe couvre aussi le code existant que la tranche rend inutile, toujours avec preuve.

## 2026-12-23 : huitième principe du site
- Contexte : la page Principes en compte sept, aucun sur la quantité de code.
- Écarté : le fondre dans le principe 7 (« La vitesse par des specs courtes »), parce qu'il parle des specs, pas du code.
- Conséquence : « Le bon code est celui qu'on n'écrit pas » devient le principe 8.
