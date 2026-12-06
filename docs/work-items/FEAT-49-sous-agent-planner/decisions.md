# Décisions : FEAT-49 Sous-agent planner et site recentré sur la méthode

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-01 : ménage du site, page par page (tableau §2 de la spec)
- Contexte : Didier veut retirer du site ce qui ne relève pas directement de la méthode atelier.
- Écarté : retirer les worktrees de `agent/sessions.md`, parce qu'ils y sont décrits dans le cadre d'atelier ; supprimer `projet/claude-md.md` et `projet/contexte.md`, parce qu'un projet prêt pour l'IA est un prérequis de la méthode (fusionnées en tête de « Préparer le projet ») ; supprimer toute la section Équipe, parce que le partage des artefacts et le cadre client restent utiles (page « Collaborer »).
- Conséquence : sept principes ; titres de page courts (« Projet prêt pour l'IA », « Collaborer »).

## 2026-12-01 : adresses du site en français
- Contexte : Didier a envisagé des slugs en anglais.
- Écarté : les renommer dans ce chantier ou dans un TEC dédié, parce que Didier les traitera avec l'i18n.
- Conséquence : les nouvelles pages ont des noms en français (`projet/pret-pour-ia.md`, `agent/collaborer.md`).

## 2026-12-01 : deux tranches
- Contexte : plan.
- Écarté : séparer le planner de sa doc en deux tranches TDD, parce que la seconde aurait exigé de rouvrir le test figé `opusplan`.
- Conséquence : la version monte en tranche 2, la dernière.

## 2026-12-01 : points du contrôle de surapprentissage, tranche 1
- OD1, OD2 corrigés (tranche en cours lue dans `workItem.slice` ; `tdd` de la spec comme valeur par défaut du planner).
- OD3 corrigé : les critères de conception ne vivent que dans `agents/planner.md` ; `/atelier:plan` présente la proposition telle quelle, son avis à part. Écarté : garder deux copies, parce qu'elles divergent.
- OD4 écarté : renforcer les tests de relance et de lancement demanderait une réouverture ; l'implémentation est juste et la revue ligne à ligne de la skill couvre le risque.
- `plan/SKILL.md` : résolution du modèle en §2 (comme `sign`), étapes renumérotées 3 Concevoir, 4 Proposer, 5 Écrire.

## 2026-12-02 : tranche 2
- Version 0.17.0 (AC-8 : mineure suivant `main`, en 0.16.0 depuis FEAT-45). Écarté : réserver 0.18.0 pour laisser 0.17.0 à FEAT-47, parce que l'AC fixe la version au moment de la fusion ; le second à fusionner prend la suivante (FEAT-47 prévenu).
- RD2 : tests scindés par sous-domaine par déplacement à l'identique (`agent-settings.test.mjs` : résolution, défauts, commande, planner ; `agent-settings-docs.test.mjs` : skills et site). Le `resolve(options)` du planner, homonyme du `resolve(agent, options)` existant, est isolé dans un bloc `{ … }`. Écarté : renommer le helper ou ses appels (déplacement non identique) et changer la signature existante (test figé).
- `guide/vue-ensemble.md` : « le socle » devient « la base », pour ne pas évoquer le socle commun retiré.
- Mentions de Solario (« gouvernance ») et de « mesure » au sens de moyen de vérification : laissées, elles ne renvoient à aucune page retirée.
