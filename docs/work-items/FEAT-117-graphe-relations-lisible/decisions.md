# Décisions : FEAT-117 Graphe des relations lisible

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-11 : la disposition du graphe reste dans la page, hors du modèle JSON
- Contexte : l'app d'EPIC-85 n'importe pas `lib/` ; question de lui fournir la disposition calculée dans `atelier overview --json`.
- Écarté : une section `graph` dans le modèle, parce que le modèle fournit des données et que chaque lecteur choisit sa présentation (graphe, tableau ou autre) : une disposition est de la présentation (ADR 0024, déjà en vigueur).
- Conséquence : `graphLayout` reste propre à la page ; un lecteur qui veut un graphe le calcule à partir de `workItems` et `relations`.

## 2026-12-11 : TDD
- Contexte : la disposition est une fonction pure du modèle.
- Conséquence : `tdd: yes`.

## 2026-12-11 : relecture de la spec intégrée (SB1-SB4, SD1-SD15)
- Contexte : relecture spec-critic avant signature ; toutes les recommandations validées.
- Choix : tous les traits routés, `origin` et `replaces` compris (SB3) ; écarté : limiter la garantie aux dépendances, parce que le graphe garderait le défaut corrigé.
- Choix : enfants clos d'un cadre non dessinés sauf autre relation montrée, nombre « + N clos » en tête du cadre (SD5) ; écarté : les dessiner en grisé, parce que les cadres d'EPIC-14, 55 et 73 seraient surtout gris.
- Choix : au plus 1 200 px de large sur ce dépôt (SD11), au lieu de plus de 1 500.
- Conséquence : 16 AC ; rangs communs, cadres contigus et disjoints, dépendances d'un cadre portées par ses descendants.
