# Décisions : EPIC-97 Réduire l'attente du contrôle de fin de tour

## 2026-12-09 : deux lots, les contrôles réduits d'abord
- Contexte : les deux enfants FEAT-98 et FEAT-99 étaient ouverts en brouillon avant la signature de l'EPIC ; tous deux touchent `lib/checks.mjs` et `gate.json`.
- Écarté : sortir le script de ce dépôt et la mesure dans un TEC séparé, parce que le lot 1 en a besoin pour son critère de durée ; FEAT-99 d'abord, parce que le format à deux niveaux de vert vient du lot 1.
- Conséquence : specs en parallèle, builds séquentiels ; FEAT-99 dépend de FEAT-98.

## 2026-12-09 : un seul ADR pour les niveaux de vert et les sources d'un vert complet
- Contexte : le planner proposait deux ADR (vert réduit ne vaut pas pour la fusion ; contrôle lancé à l'identique par l'agent vaut passage complet).
- Écarté : deux ADR, parce que c'est une seule règle sur ce que vaut un vert ; FEAT-99 n'a qu'à la respecter.
- Conséquence : FEAT-98 propose l'ADR ; FEAT-99 le cite.

## 2026-12-09 : sans vert complet lisible, la fin de tour lance le niveau complet
- Contexte : la base du diff (`lastGreen`) peut manquer ou être élaguée par `git gc`.
- Écarté : se rabattre sur les fichiers non commités, parce que les commits faits depuis le dernier vert échapperaient alors aux contrôles réduits sans bruit.
- Conséquence : le premier tour après l'installation ou un élagage paie la suite complète.

## 2026-12-09 : FEAT-103 (EPIC-61) se construit après la fusion de FEAT-98
- Contexte : FEAT-103 réutilise `decideStop`, dont FEAT-98 change l'appel des contrôles et la forme de l'état.
- Écarté : laisser les deux avancer sans ordre, parce que les deux réécriraient `decideStop` en même temps.
- Conséquence : `rel_depends_on: FEAT-98` à poser dans FEAT-103 ; si FEAT-103 arrive au build le premier, l'ordre s'inverse et FEAT-98 fusionne `main` au début de son build.

## 2026-12-09 : la liste du niveau réduit part du dernier vert, réduit ou complet
- Contexte : relecture de la spec de FEAT-98 (SD3) ; avec la base « dernier vert complet », un fichier partagé touché reste dans la liste à chaque tour jusqu'à la revue, et la commande réduite relance alors toute la suite ; 24 des 32 chantiers fusionnés depuis le 2026-11-20 touchent un tel fichier.
- Écarté : garder la base complète, parce qu'elle ne rattrape rien de plus (un fichier mal sélectionné l'est à chaque tour) ; faire signaler par la commande réduite qu'elle a tout lancé, parce que c'est un protocole de plus entre atelier et le projet.
- Conséquence : amendement du §4 de la spec ; un test oublié par la commande réduite n'est rattrapé qu'au niveau complet (revue, clôture) ; sans vert lisible, toujours le niveau complet.
