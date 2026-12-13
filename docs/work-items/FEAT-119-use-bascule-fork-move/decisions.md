# Décisions : FEAT-119 /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.
-->

## 2026-12-13 : trois commandes pour trois intentions : use (bascule), use --here (fork), move [branche] (branche officielle)
- Contexte : `use` refuse un chantier absent de l'arbre courant et réécrit `branch:` à chaque rattachement ; l'utilisateur veut surtout basculer sur la branche du chantier, pour collaborer sur une seule branche au nom clair.
- Écarté : une commande `/atelier:switch` à côté de `use`, parce que c'est la même intention ; amener le chantier sur la branche courante par défaut, parce que ça multiplie les branches d'un chantier ; changer `branch:` par `use --here`, parce que le fork n'aurait plus de commande.
- Conséquence : `move` agit depuis la branche courante ; une branche cible donnée y amène d'abord (créée depuis la branche officielle si elle manque).
- Portée : projet, ADR 0048

## 2026-12-13 : branche locale en retard lors d'une bascule : avertir, sans fast-forward automatique
- Contexte : question ouverte de la spec (§4) ; `use` bascule sur une branche locale qui peut être en retard sur sa branche distante.
- Écarté : fast-forward automatique, parce que `use` ne doit pas modifier une branche sans que l'utilisateur le voie.
- Conséquence : AC-6.

## 2026-12-13 : raison d'un move : demandée par la skill, facultative pour la CLI
- Contexte : question ouverte de la spec (§4) ; l'entrée de `decisions.md` écrite par `move` porte une raison.
- Écarté : raison obligatoire dans la CLI, parce qu'un appel hors skill (script) n'a personne à qui la demander.
- Conséquence : AC-16.
