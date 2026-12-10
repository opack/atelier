# Décisions : FEAT-110 Sortir le bandeau d'état du plugin principal

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.
-->

## 2026-12-10 : le bandeau sort du plugin principal, dans un plugin à part de la même marketplace
- Contexte : le mod du bandeau fait couper tout le plugin dans les fils de Projet ; choix de l'utilisateur de faire le vrai correctif en plus du retrait de la clé par le script cloud.
- Écarté : la Remote Control (l'utilisateur ne veut pas faire tourner son poste) ; le retrait de la clé à l'installation comme seule solution (bricolage hors dépôt).
- Conséquence : deux plugins, `atelier` et `atelier-band`.
- Portée : projet, ADR 0038

## 2026-12-10 : la garde et le contrôle de fin de tour dans les fils de Projet font l'objet d'un chantier à part
- Contexte : sans la clé `modules`, les skills se chargent dans les fils de Projet, mais aucun hook ne s'y exécute (garde d'écriture, contrôle de fin de tour, démarrage) ; la supervision light et l'autopilote en dépendent.
- Écarté : le traiter dans FEAT-110, qui deviendrait bien plus gros (contrôles à porter par la CLI et les skills).
- Conséquence : FEAT-110 documente seulement la limite (AC-10) ; un chantier à ouvrir la traite.

## 2026-12-10 : relecture de la spec intégrée telle que proposée
- Contexte : relecture avant signature (2 bloquants, 10 points à discuter, 4 sur l'ADR 0038), validée par Didier, qui suit les recommandations.
- Conséquence : `.claude/settings.json` de ce dépôt active `atelier-band` ; `/atelier:init` ne le déclare pas.

## 2026-12-10 : le pied de réponse suit le mod tel quel, sans travail pour le garder utile
- Contexte : le pied (`status_footer`) était fait pour le cloud ; il fonctionne mal et sera retiré, Didier le tient pour déjà mort.
- Écarté : décider l'installation d'`atelier-band` dans le cloud selon l'essai, pour y garder le pied.
- Conséquence : l'environnement cloud n'installe qu'`atelier` ; le site ne change que la clé de l'option.

## 2026-12-10 : trois tranches au lieu des cinq proposées
- Contexte : le planner proposait déplacement, versions, recherche de la CLI, documentation, publication.
- Écarté : cinq tranches, parce que chaque tranche s'ouvre dans un nouveau fil ; versions fondues dans le déplacement, documentation fondue dans la publication.
- Conséquence : tranche 3 en TDD non (texte, version, essais).

## 2026-12-10 : essai AC-9 après la revue de la tranche 2
- Contexte : `$.fs.read` hors du projet n'est éprouvable qu'à l'essai réel.
- Écarté : essayer seulement en fin de chantier, parce qu'un échec rouvrirait la tranche 2 après la documentation.
- Conséquence : un éventuel amendement ne touche que la tranche 2.

## 2026-12-10 : `$.env.get` n'est qu'un espion dans le faux moteur
- Contexte : le mod ne lit aucune variable d'environnement (AC-4).
- Conséquence : les tests vérifient qu'il n'est jamais appelé.
