# Décisions : FEAT-143 Tableaux exploitables dans la vue d'ensemble

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-24 : branche officielle de FEAT-143 : claude/brave-cerf-jmgboo → feat/FEAT-143-tableaux-vue-ensemble
- Raison : La branche imposée par la session cloud ne suit pas la convention de nommage du projet ; bascule demandée par l'utilisateur
- Conséquence : claude/brave-cerf-jmgboo existe encore avec son en-tête périmé ; feat/FEAT-143-tableaux-vue-ensemble fait foi.

## 2026-12-24 : le début du travail est une date écrite par la CLI dans la spec
- Contexte : la page et `atelier list --ready` doivent distinguer un chantier prêt d'un chantier déjà pris par quelqu'un (relecture de la spec, SB1, SB2, SD3, SD4, SD12, SD15, SD16, SD18).
- Écarté : déduire le début des commits de la branche postérieurs à la signature, parce que l'ordre n'existe pas entre un compagnon et son projet, qu'un clone superficiel peut ignorer le commit de signature et que l'ADR 0041 fait lire l'avancement dans la version montrée.
- Écarté : garder « commencé dès la signature » pour les FIX, TEC et SPIKE, parce qu'un chantier signé que personne n'a pris passait pour commencé.
- Conséquence : `plan`, `write-tests` et `build` marquent le début ; les traces déjà enregistrées servent de repli.
- Portée : projet, ADR 0067

## 2026-12-27 (Claude) : un seul chantier, en neuf tranches, toutes en TDD
- Contexte : la conception couvre 23 critères ; la spec pressentait cinq tranches.
- Écarté : sortir les tranches 1 à 3 (début, `list --ready`, modèle) dans un chantier à part, parce que la page est leur premier usage.
- Écarté : cinq tranches, parce que chacune dépasserait une relecture de 15 minutes, surtout sur l'échappement et les liens.
- Conséquence : la tranche 5 livre un module que la page n'appelle qu'en tranche 6. Aucune preuve ponctuelle : « les anciens tableaux n'y sont plus » (AC-4) devient un invariant, un seul tableau et une ligne par chantier.

## 2026-12-27 (Claude) : la commande qui marque le début s'appelle `atelier start`
- Contexte : la spec demande une commande sans la nommer.
- Écarté : ajouter `started_at` aux templates de spec, parce que la CLI ajoute elle-même la clé absente.
- Conséquence : elle écrit la spec et affiche la commande `atelier commit-docs` à lancer ; les skills commitent et poussent.

## 2026-12-27 (Claude) : `main` fusionné dans la branche avant la tranche 1
- Contexte : FEAT-62, FIX-142, FEAT-82, EPIC-131 et FEAT-69 étaient sur `main`, les trois premiers dans les fichiers du chantier.
- Écarté : fusionner à la clôture, parce que les tests et le code seraient écrits contre une page et un modèle périmés.
- Conséquence : fusion sans conflit, contrôles verts ; la version de départ est 0.50.

## 2026-12-27 : ADR 0067 rejetée par Opack
