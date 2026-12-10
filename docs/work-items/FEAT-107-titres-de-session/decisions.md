# Décisions : FEAT-107 Titres de session configurables

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : la colonne « Chantier » du plan d'EPIC sort de FEAT-107
- Contexte : la spec prévoyait d'ajouter, remplir et contrôler la colonne. Didier : FEAT-107 gère les titres, il ne fait que lire la colonne.
- Écarté : tout mettre dans FEAT-107 (périmètre mêlé), ou dans FEAT-89 (FEAT-107 dépendrait d'un chantier d'incohérences).
- Conséquence : FEAT-108 livre la colonne, FEAT-89 la vérification croisée ; `rel_depends_on: FEAT-108`.

## 2026-12-09 : session de Projet détectée par `CLAUDE_CODE_ENTRYPOINT=remote_projects`
- Contexte : un fil de Projet ignore `sessionTitle` (sonde du 2026-12-09) ; un seul canal par session, sans doublon (Didier).
- Écarté : rendre toujours `sessionTitle` et `additionalContext` (doublon) ; demander un réglage à l'utilisateur (bruit).
- Conséquence : variable non documentée ; si elle disparaît, repli sur `sessionTitle` et plus de renommage automatique des fils de Projet. Pas d'ADR : règle locale à ce chantier.

## 2026-12-09 : découpage en 6 tranches, `{lot}` en tranche 5
- Contexte : conception (planner). Les tranches 1 à 4 n'ont pas besoin de FEAT-108 ; la 5 attend sa fusion ; la 6 (site, mesure, version) est sans TDD.
- Écarté : attendre FEAT-108 pour commencer ; mettre `{lot}` en tranche 1 avec un lecteur provisoire (double lecture du tableau).
- Conséquence : si FEAT-108 tarde, la tranche 6 peut précéder la 5, sauf la version et les exemples `[E55 L6]`.

## 2026-12-09 : calcul d'état allégé pour le titre
- Contexte : `atelier status --json` mesure 170 à 210 ms avec FEAT-107 actif, à cause de l'index de toutes les branches ; budget de l'AC-19 : 300 ms.
- Écarté : réutiliser `commandStatus` tel quel (budget non tenu sous Windows).
- Conséquence : extraction dans `lib/cli/next-step.mjs` d'un calcul qui ne construit l'index que pour un EPIC actif ; `{epic}` se lit dans `rel_parent`.

## 2026-12-09 : noms des placeholders figés
- Contexte : les formats vivent chez l'utilisateur, hors dépôt, et FEAT-63 rendra la langue réglable.
- Écarté : traduire les noms ; permettre un renommage avec alias.
- Portée : projet, ADR 0031

## 2026-12-09 : réglage utilisateur dans les options du plugin, réglage projet dans `.claude/atelier.json`
- Contexte : le format du titre est une préférence de l'utilisateur ; aucune règle n'écrivait la pratique déjà suivie pour les modèles des sous-agents et `status_footer`.
- Écarté : tout dans `.claude/atelier.json` ; les deux lieux avec priorité à l'utilisateur.
- Portée : projet, ADR 0032

## 2026-12-09 : choix du moteur de titre (tranche 1)
- Contexte : build de la tranche 1, choix rendus par l'implementer et relus par l'overfit-checker.
- `{slice}` et `{slices}` ne sont remplis que pour une tranche numérotée (entier) : la revue du chantier (`chantier`) et la tranche unique (`null`) donnent vide, sans écrire le mot `chantier` dans le module.
- `{progress}` d'un chantier clos (`done`, `abandoned`) vaut l'étape, quelle que soit la tranche où il s'est arrêté (cohérent avec AC-4).
- `{epic}` est le nombre final de l'identifiant de l'EPIC parent.
- Les mots de `{step}` (dont `bilan`) restent en dur dans `lib/title.mjs` ; leur traduction relève de FEAT-63.
- Écarté : une constante de vocabulaire pour `chantier` (aucune n'existe, les autres modules comparent ce mot en dur).
- Surapprentissage (Didier, 2026-12-10) : OD1 corrigé (mots d'un chantier clos dans une constante partagée par `stepWord` et `{progress}`), OD2 corrigé (tranche numérotée seulement avec un nombre de tranches positif), OD3 corrigé (positions d'erreur comptées en caractères) ; OD4 écarté (tous les blancs réduits à une espace : souhaitable pour un titre) ; OD5 : cette entrée.

## 2026-12-10 : revue 1 de la tranche 1
- RD1 (Didier) : `{slice}` et `{slices}` vides pour un chantier clos, comme `{progress}` ; la règle de clôture vit dans `sliceNumber` (`6129a47`). Le champ `status` dans le résumé est écarté pour l'instant : le résumé se construit en tranche 2.
- Surapprentissage de la correction (Didier, 2026-12-10) : OD6 corrigé (commentaires décalés) ; OD7 traité par un commentaire de contrat : un chantier clos se reconnaît à son mot d'étape, donc `step` du résumé doit venir de `stepWord`. À vérifier à la revue de la tranche 2, qui construit le résumé ; option écartée : `status` dans le résumé (réouverture des tests pour un appelant qui n'existe pas encore).

## 2026-12-10 : aucun nom de personne réelle dans le code, les tests ni la spec
- Contexte : les tests des tranches 1 et 2 nommaient le format par défaut d'après Didier ; deux occurrences existaient déjà sur `main` (`test/adr-companion.test.mjs`, `skills/list/SKILL.md`).
- Écarté : un chantier à part pour les deux occurrences de `main` (trop petit, choix de Didier).
- Conséquence : tests corrigés après réouverture (84ee7bd, regel fa8710e), spec amendée ; l'exemple de `skills/list/SKILL.md` se corrige au build de la tranche 2 (code, interdit en phase de tests). Les traces de qui a décidé (« décision de Didier », « validé par Didier ») restent dans les documents de chantier : ce sont des signatures (Didier) ; l'amendement qui les avait retirées de la spec est corrigé.
