# Décisions : FIX-118 Faire renvoyer les messages ADR de la CLI à la recette de création

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-13 : la recette s'écrit une fois, dans la constante ADR_CREATION_RECIPE de lib/adr.mjs
- Contexte : SD2 de la spec ; implementer.
- Écarté : recopier la recette dans chaque message, parce que trois copies divergeraient et que le test AC-4 contrôlerait chacune.
- Conséquence : seul ce gabarit contient `atelier adr new` dans lib/ (hors USAGE) ; le message de close-check dit « le titre numéroté par la nouvelle création » plutôt que de renommer la commande.

## 2026-12-13 : OD1 retenu, le message de close-check décrit la renumérotation complète de /atelier:close
- Contexte : overfit-checker, passage 1 : suivi à la lettre, l'ancien message faisait recréer un ADR vide puis supprimer l'ancien, sans report du contenu ni mise à jour des citations ; « étapes 1 à 3 de la recette » mal placé.
- Écarté : ajouter un test du report du contenu, parce que le test AC-1 vérifie déjà la recette sur la ligne de conclusion et qu'un test de plus figerait de la formulation sans protéger de comportement.
- Conséquence : correction directe faite (report du contenu, ligne de portée et citations, suppression de l'ancien fichier, commit, push).

## 2026-12-13 : OD2 retenu, le commit de renumérotation nomme atelier commit-docs
- Contexte : overfit-checker, passage 1 : « commite en « renumber » » laissait un agent hors skill faire un `git commit` hors convention, ou dans le mauvais dépôt en compagnon.
- Écarté : laisser le renvoi à /atelier:close seul, parce que le message vise justement l'agent qui ne lit pas la skill.
- Conséquence : le message donne `atelier commit-docs <ID réel> 'renumber ADR <ancien numéro>'` avec l'ancien fichier, le nouveau et decisions.md, puis le push.

## 2026-12-13 : OD3, la recette nomme atelier commit-docs pour la réservation
- Contexte : overfit-checker, passage 1 : « commiter l'ADR seul » laissait la garde, qui parle souvent à un agent hors skill, conduire à un `git commit` hors convention.
- Écarté : laisser tel quel (risque de commit hors commit-docs) ; préciser aussi le remote (`atelier remote --json`), parce que les trois messages s'alourdissent et que le renvoi à /atelier:plan le couvre.
- Conséquence : la recette dit « le commiter seul par atelier commit-docs <ID> 'propose ADR NNNN' <chemin>, puis le pousser pour réserver son numéro ».
