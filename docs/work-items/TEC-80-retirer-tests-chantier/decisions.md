# Décisions : TEC-80 Retirer les tests de chantier restants

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : quatre tranches, `architecture.test.mjs` et le recensement final en dernier
- Contexte : `architecture.test.mjs` est aussi modifié par TEC-95, en cours ; le garde-fou d'EPIC-55 interdit d'y toucher avant sa fusion.
- Écarté : reporter son retrait en suite du bilan, parce que l'AC-1 d'EPIC-55 resterait ouvert ; fusionner les renommages (tranche 3) avec la catégorie D (tranche 2), parce qu'ils touchent dix fichiers sans rapport avec le vocabulaire et qu'une revue courte coûte peu.
- Conséquence : la tranche 4 ne se construit qu'après la fusion de TEC-95, vérifiée au début de la tranche.

## 2026-12-09 : un test réduit garde son étiquette d'origine
- Contexte : la moitié négative d'un test étiqueté (`[TEC-39 AC-1, AC-4]`, `[FEAT-53 AC-13]`) part, la moitié positive reste.
- Écarté : retirer ou réécrire l'étiquette, parce qu'elle relie le test au critère du chantier qui l'a écrit, et que la moitié qui reste en relève toujours.
- Conséquence : la revue vérifie que chaque étiquette gardée couvre encore au moins un des AC cités.

## 2026-12-09 : le recensement de l'AC-4 se fait à la main, pas par un test
- Contexte : l'AC-4 demande de refaire le recensement des tests A et D sur `main` à jour.
- Écarté : un test qui cherche les formes retirées, parce que c'est un test d'absence, interdit par l'AC-3 et la règle d'EPIC-55.
- Conséquence : la commande de recherche et son résultat sont cités au bilan.
