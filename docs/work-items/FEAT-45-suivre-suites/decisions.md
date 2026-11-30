# Décisions : {{ID}} {{TITLE}}

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-29 : pas de rappel périodique dans cette version
- Contexte : Didier veut pouvoir « périodiquement fouiller » les suites.
- Écarté : un rappel au démarrage de session ou dans `atelier status`, parce que la commande `atelier follow-ups` et la proposition dans `/atelier:new` couvrent le besoin sans bruit à chaque session.
- Conséquence : à reconsidérer si l'usage montre que les suites sont encore oubliées.

## 2026-11-29 : une suite citée par un chantier abandonné redevient ouverte
- Contexte : un chantier `abandoned` peut citer une suite dans `rel_origin`.
- Écarté : la considérer close, parce que le travail n'a pas été fait.
- Conséquence : AC-3.

## 2026-11-29 : relecture de la spec, points retenus
- Contexte : relecture critique avant signature (SB1 à SB6, SD1 à SD11), validée par Didier.
- Retenus : contrôle de clôture pour tous les types et sur la copie de travail (SB1) ; priorité des états (SB2) ; bilans lus dans l'arbre courant seulement (SB3, SB4) ; migration en exception datée, date des lignes `faite` = `done_at` du chantier traitant, titres reconnus sans numéro (SB5) ; `Fn` jamais renuméroté après clôture (SB6) ; ligne de fermeture = convention non contrôlée (SD1) ; lignes mal formées signalées (SD2) ; texte = première ligne, clés JSON nommées (SD3) ; formes de référence (SD4) ; fichiers oubliés et absence de « Dette et suites » (SD5) ; commentaire non refermé refusé (SD7) ; « Aucune. » seul (SD8) ; « ici » ou branches (SD9) ; repli de `/atelier:new` (SD10) ; module `lib/follow-ups.mjs` (SD11).
- Écarté : relier un point `reporté` de revue à sa suite `Fn` (SD6), parce que ça couple la revue au bilan pour un gain faible ; candidat à une suite de ce chantier.
- Conséquence : AC-4 ajouté (suite citée par plusieurs chantiers), critères renumérotés AC-1 à AC-10.

## 2026-11-29 : plan en 5 tranches, domaine `follow-ups` à part
- Contexte : conception validée par Didier.
- Écarté : greffer la logique dans `relations.mjs` ou `close.mjs`, parce qu'ils approchent déjà du seuil et que FIX-42 travaille à côté ; écarté aussi une migration des bilans sans tableau validé, parce que la répartition dette / suite est un jugement.
- Conséquence : tranche 5 « TDD : non » avec des tests écrits avec les textes, comme TEC-37 ; tests de la tranche 1 après la fusion de FIX-42.

## 2026-11-30 : tranche 1, choix d'implémentation et points de surapprentissage
- Contexte : implémentation de `lib/follow-ups.mjs` et contrôle de surapprentissage (OB aucun, OD1 à OD8), avis validés par Didier.
- Retenus : `visibleLines` réutilisée et déplacée à l'identique dans `lib/common.mjs` plutôt que recopiée (OD4) ; un élément de premier niveau sans `Fn` coupe la suite en cours, une fermeture sans retrait est signalée mal formée (OD1) ; mot-clé de fermeture insensible à la casse (OD2) ; « le » dans `VOCABULARY.followUps.dateMarker` (OD3) ; un titre de niveau 1 ferme la section (OD5) ; le test REF-34 AC-3 rouvert pour accueillir la clé `followUps`, avec les cas d'OD7.
- Choix : premier niveau = retrait de 0 ou 1 espace (2 espaces sous `- F1` = sous-élément, comme CommonMark) ; plusieurs fermetures valides : la première l'emporte ; une date doit être un vrai jour (`2026-02-30` refusée) ; `by` vide pour `open` et `closed`.
- Écarté : retirer un commentaire HTML ouvert en milieu de ligne (OD6), parce que l'effet se limite à du texte parasite affiché ; à revoir si l'usage le montre. `## Suites ##` et `## suites` non reconnus (OD5, reste).
- Conséquence (OD8) : `F0` et `F01` sont lus par le parseur, `close-check` doit les refuser en tranche 2 ; en tranche 3, l'appelant passe `branches: []` pour un citant de l'arbre courant (« ici »).
