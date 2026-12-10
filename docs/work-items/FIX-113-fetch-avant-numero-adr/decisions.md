# Décisions : FIX-113 Réserver le numéro d'un ADR dès sa création

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-10 : TDD non
- Contexte : le correctif ne touche que la prose des skills, un template et le site.
- Écarté : TDD oui, parce qu'il faudrait des tests de consignes, du type qu'EPIC-55 a retirés.
- Conséquence : les AC se vérifient en revue et par le build du site.

## 2026-12-10 : réserver le numéro par un push immédiat, en plus du fetch
- Contexte : relecture SD1, la chronologie (89e2340 à 22:22, 3b5ce9a à 22:36) montre que les deux ADR 0032 ont été numérotés pendant la discussion des plans, encore locaux.
- Écarté : le fetch seul, parce qu'il ne voit pas un ADR pas encore poussé.
- Conséquence : la recette commite seul et pousse l'ADR aussitôt créé.

## 2026-12-10 : la règle de numérotation devient un ADR qui remplace l'ADR 0023
- Contexte : relecture SD13, la réservation s'impose à tout chantier qui ajoute un chemin de création d'ADR ; un ADR ne peut pas en compléter un autre (ADR 0014).
- Écarté : une simple entrée de journal, parce qu'un chantier futur pourrait regrouper à nouveau les commits sans le savoir.
- Conséquence : ADR 0047 proposé, à accepter par `/atelier:adr 0047` avant la clôture.
- Portée : projet, ADR 0047
