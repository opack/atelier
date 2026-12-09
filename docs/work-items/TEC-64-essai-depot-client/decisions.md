# Décisions : TEC-64 Essai d'atelier sur un dépôt client

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : l'ADR qui remplace 0011 se rédige avant l'essai
- Contexte : une friction corrigée pendant l'essai peut toucher un format lu par le code (registre, configuration du compagnon, en-têtes) ; il faut savoir quelle règle suivre.
- Écarté : le rédiger à la clôture, parce que les corrections de l'essai seraient faites sous une règle déjà caduque.
- Conséquence : tranche 3, avant l'essai ; l'ADR reste proposé, donc modifiable après l'essai, et s'accepte en tranche 6. Le fond (migration outillée, rupture détectée et annoncée, double lecture) se tranche en tranche 3 avec Didier.

## 2026-12-09 : seules les tranches de code suivent le TDD
- Contexte : `tdd: yes` dans la spec ; ADR, essai et clôture n'ont pas de paire entrée / sortie à tester.
- Écarté : tout en TDD, parce que des tests sur un constat manuel ou une version seraient factices.
- Conséquence : tranches 1 et 2 en TDD, 3 à 6 sans ; une tranche de correction insérée pendant l'essai est en TDD.
