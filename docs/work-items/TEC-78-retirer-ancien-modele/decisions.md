# Décisions : TEC-78 Retirer l'ancien modèle d'avant les tranches

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-08 : les termes des entrées de `set-tdd` vont dans `VOCABULARY.amendmentEntries` (RD2)
- Contexte : la spec (§3) laissait l'emplacement au plan, et le chantier n'a pas de plan.
- Retenu : clés `sliceTdd`, `tdd`, `enabled`, `disabled` à côté de `reopened`, `refrozen`, `leftFreeze`, parce que ce sont des termes d'entrées d'amendement.
- Écarté : une section `VOCABULARY.tdd` à part, parce qu'elle séparerait des termes du même usage.
- Conséquence : texte produit inchangé pour les quatre formes (vérifié en revue 1).

## 2026-12-08 : le cas FEAT-25 de `list-step.test.mjs` est gardé (RD2)
- Contexte : le §3 vise le cas « sans `slice`, avec `tests_commit` et `reviewed_commit` » du test « revue enregistrée » ; deux cas y répondent, FIX-23 (sans plan) et FEAT-25 (plan sans tranche).
- Retenu : retirer FIX-23, garder FEAT-25 : sous le modèle actuel, c'est une tranche unique revue avec un plan, un comportement durable ; FIX-23 n'en était que le doublon sans plan, déjà couvert par le cas TEC-24.
- Écarté : retirer les deux, parce que le cas « tranche unique revue avec un plan » ne serait plus couvert.
