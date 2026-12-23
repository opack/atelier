# Décisions : FIX-130 La fermeture d'une suite ne compte pas comme un livrable

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : seules la fermeture d'une suite et l'inscription dans un lot cessent de compter comme livrées
- Contexte : au cadrage, choisir ce qui ne compte plus parmi les documents des autres chantiers.
- Écarté : exclure tous ces documents, parce que cela annule FIX-48 AC-1 (une tranche de migration de bilans) ; laisser le plan de l'EPIC parent à un autre chantier, parce que la cause est la même.
- Conséquence : les autres documents d'un second chantier mené sur la même branche comptent toujours (SD5).

## 2026-12-23 (Claude) : le plan de l'EPIC parent se trouve par le `rel_parent` de la spec, sans index des chantiers
- Contexte : `parentPlanPath` (`lib/cli/commit-docs.mjs`) calcule déjà ce chemin, mais construit l'index de tous les chantiers.
- Écarté : le réutiliser, parce que `status` paierait cet index même pour un chantier sans parent.
- Conséquence : un parent déclaré seulement dans la version d'une autre branche n'est pas reconnu.

## 2026-12-23 (Claude) : le sujet d'une fermeture se compare sans ses espaces finales
- Contexte : git retire les espaces finales d'un sujet ; un `commitFormat` valide peut finir par une espace.
- Écarté : l'égalité stricte de `closesFollowUp`, qui manquerait ces fermetures.

## 2026-12-23 (Claude) : une seule lecture de git, groupée par commit, pour toutes les tranches
- Contexte : la règle a besoin du sujet de chaque commit.
- Écarté : garder la lecture à plat et ajouter un second `git log` pour les sujets.

## 2026-12-23 (Claude) : points du contrôle de surapprentissage
- OD1 : corrigé, le bilan fermé se compare sans la casse quand `ignoreCase` est vrai, comme le plan parent ; test ajouté (AC-1).
- OD2 : corrigé, commentaires repliés et renvois à `withoutAtelierWrites`.
- OD3 : test ajouté (AC-5), modèles de commit où la description ne finit pas le sujet.
