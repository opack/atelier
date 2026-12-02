# Décisions : EPIC-50 Ne plus rater les ADR

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-01 : cadrage, pourquoi un seul ADR
- Contexte : un seul ADR (0001) pour une quarantaine de chantiers. Le seul déclencheur est une ligne en fin de `/atelier:close`, sans critère ni contrôle ; le template du bilan range « les décisions structurantes » dans sa section 3 ; le reviewer accepte « journal ou ADR » ; ni lui ni le spec-critic ne lisent `docs/decisions/` ; les principes de l'utilisateur vivaient dans la mémoire de l'assistant.
- Écarté : garder le déclencheur à la clôture en le renforçant, parce qu'un ADR écrit après coup rationalise au lieu de décider.
- Conséquence : l'ADR s'écrit au moment de la décision, accepté par l'utilisateur, contrôlé à la clôture (spec §4).

## 2026-12-01 : ce qu'on reprend du support WeScale « Maîtriser l'ADR »
- Contexte : support de formation fourni par Didier, pensé pour une organisation à plusieurs équipes.
- Repris : atomicité (une décision, un compromis), pas d'ADR post-hoc, statuts et chaînage « remplace / remplacée par », au moins deux options écartées et une conséquence négative, ADR lus par les agents.
- Écarté : RACI, signature en six dimensions, douze sections, facteurs pondérés, plan de retour arrière, métriques, parce que leur coût d'écriture tuerait la pratique pour un seul décideur.

## 2026-12-02 : un EPIC, deux enfants, pilotés chacun dans leur fil
- Contexte : demande de Didier ; le rattrapage a de la valeur seul, la détection touche tout le plugin.
- Écarté : un seul FEAT, parce qu'il retarderait le rattrapage dont les lots d'EPIC-14 ont besoin maintenant.
- Conséquence : TEC de rattrapage d'abord, FEAT de détection ensuite, sans branche d'intégration.

## 2026-12-02 : relecture de la spec, tout corrigé
- SB1 et SD1 à SD12 corrigés avec l'accord de Didier, ajout des décisions I et J au tableau (SD8).

## 2026-12-02 : plan en deux lots, le FEAT dépend du TEC
- Contexte : plan validé par Didier.
- Écarté : mener les deux lots en parallèle, parce que les contrôles du FEAT doivent accepter les ADR du TEC tels quels.
- Conséquence : le TEC s'ouvre dans son propre fil, le FEAT après la clôture du TEC.
