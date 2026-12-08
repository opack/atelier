# Décisions : FEAT-100 Nettoyer les branches locales des chantiers terminés

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-08 : un chantier sous EPIC-73 porte la règle de l'AC-12 et la suppression ; FEAT-91 ne fera qu'afficher
- Contexte : l'AC-12 d'EPIC-73 définit déjà quand une ref est supprimable (FEAT-91, lot 6, brouillon vide), mais EPIC-73 exclut toute suppression ; le besoin est une commande de nettoyage utilisable tout de suite.
- Écarté : compléter FEAT-91, parce qu'il hérite de l'exclusion d'EPIC-73 et attend les lots 4 et 5 ; un chantier hors EPIC-73 avec sa propre règle (statut seul), parce que deux définitions de « supprimable » divergeraient (ADR 0002).
- Conséquence : amendement d'EPIC-73 (hors périmètre, plan) ; FEAT-91 dépendra de FEAT-100 ; FEAT-90 réutilisera la primitive du commit de fusion.

## 2026-12-08 : la sécurité vient de la comparaison de contenu, pas du seul statut
- Contexte : fusions par squash, `git branch -d` inopérant ; la règle initiale acceptait une branche avec des commits non poussés si son chantier était livré.
- Écarté : le statut `done` seul, parce qu'il ne voit pas un commit fait sur la branche après la fusion, qui serait perdu par `-D`.
- Conséquence : une branche n'est supprimable que si chaque fichier modifié depuis la base commune est identique dans le commit qui a passé le chantier à `done`.

## 2026-12-08 : une branche de chantier `abandoned` est supprimable à la main, jamais nettoyée en masse
- Contexte : un chantier abandonné garde la trace d'une piste écartée, pour ne pas la reproposer sans se reposer la question ; il n'a pas de commit de fusion.
- Écarté : la garder sans recours, parce que l'utilisateur doit pouvoir forcer ; la traiter comme supprimable, parce qu'un nettoyage de masse effacerait cette trace.
- Conséquence : troisième verdict `manual` ; `--delete` sans nom l'ignore, `--delete <branche>` la supprime.

## 2026-12-08 : une branche sans chantier contenue dans la branche de référence est supprimable par `git branch -d`
- Contexte : branches hors convention créées par Orca (`opack/*`), qui pointent sur des commits de `main`.
- Écarté : les signaler seulement, parce que git garantit ici qu'aucun commit n'est perdu.
- Conséquence : `-d` pour elles, `-D` pour les branches de chantier livrées ; une branche sans chantier non contenue reste gardée.

## 2026-12-08 : la commande ne lance ni `git fetch` ni `git worktree prune`
- Contexte : `[gone]` et la branche de référence dépendent du dernier fetch ; un worktree `prunable` bloque la suppression de sa branche.
- Écarté : un fetch implicite, parce qu'une liste doit rester sans effet de bord et hors ligne, et que l'app de gestion (EPIC-85) gère ses fetchs.
- Conséquence : le skill `/atelier:branches` les propose ; chaque étape reste faisable à la main.

## 2026-12-08 : non disponible dans un compagnon
- Contexte : le commit qui passe un chantier à `done` vit dans le compagnon, sans base commune avec les branches du projet (même limite que l'AC-16 d'EPIC-73).
- Écarté : un repli sur le seul statut, parce qu'il n'offre pas la preuve de contenu (ADR 0011 : pas de cas réel).
- Conséquence : message clair, `unavailable` en JSON, rien supprimé.
