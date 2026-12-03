# Décisions : FEAT-67 Fermer une suite depuis /atelier:follow-ups

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-03 : la fermeture d'une suite « en cours » est refusée
- Contexte : une suite citée par un chantier ni `done` ni `abandoned` est déjà prise en charge ; la fermer à la main ferait doublon avec la fermeture automatique à la clôture de ce chantier.
- Écarté : prévenir sans refuser, parce que la suite fermée resterait citée par un chantier qui croit la traiter.
- Conséquence : AC-5 ; pour l'écarter vraiment, abandonner le chantier qui la traite ou retirer la référence de son `rel_origin`.

## 2026-12-03 : le texte de fermeture passe par l'entrée standard
- Contexte : relecture de la spec ; un texte entre guillemets doubles fait exécuter ses backticks par le shell, une apostrophe casse un texte entre apostrophes simples.
- Écarté : la règle d'échappement `'\''` des autres skills, parce que c'est précisément l'échappement qu'un modèle rate ; l'entrée standard n'a qu'un chemin.
- Conséquence : `atelier close-follow-up <ID>/Fn <done|dismissed>` sans texte en argument (AC-1, AC-8).

## 2026-12-03 : aucune fermeture sur la branche par défaut
- Contexte : relecture de la spec ; sur la branche par défaut, « la fermeture compte une fois la branche fusionnée » est faux, et la branche par défaut passe par PR.
- Écarté : avertir sans refuser, parce que le commit resterait local ou divergerait ; même règle que `/atelier:new`, qui ne laisse jamais de brouillon sur la branche par défaut.
- Conséquence : AC-9 ; le skill propose de créer une branche d'abord.

## 2026-12-03 : chantier renuméroté de FEAT-65 en FEAT-67
- Contexte : collision d'identifiant ; un autre chantier, `feat/FEAT-65-statut-en-fin-de-reponse`, a pris FEAT-65 vingt minutes plus tôt dans une session parallèle, avant que son brouillon soit visible au `next-id` de celui-ci.
- Écarté : renuméroter l'autre, parce qu'il est arrivé en premier et qu'il est plus avancé (tests de la tranche 1 écrits).
- Conséquence : spec et journal recopiés sans autre changement que l'identifiant, signature conservée (contenu signé identique) ; la branche `feat/FEAT-65-fermer-suites` est supprimée.
