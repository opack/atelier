# Décisions : FEAT-109 Rendre les relectures obligatoires

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : chaque relecture prescrite est exigée par la commande qui clôt l'étape
- Contexte : la spec de FEAT-89 a été signée sans relecture ; aucune relecture par un sous-agent n'est vérifiée par la CLI (Didier).
- Écarté : un EPIC, parce qu'un seul mécanisme (trace, enregistrement, contrôle) sert toutes les étapes.
- Conséquence : `sign`, `freeze-tests`, `set-reviewed` et `adr accept` refusent sans trace de l'étape en cours.
- Portée : projet, ADR 0031

## 2026-12-09 : la trace prouve au moins un passage du relecteur, pas plus
- Contexte : Didier vise l'oubli, pas la triche.
- Écarté : preuve du traitement des points ou archive de la relecture, parce que la relecture de spec n'est pas archivée (décision du 2026-11-28) et que l'oubli n'en demande pas tant.
- Conséquence : une relecture de spec sur une version antérieure du brouillon suffit ; pour les tranches, un passage dans la tranche en cours.

## 2026-12-09 : test-reviewer relit les tests dans tous les niveaux de supervision
- Contexte : en `full`, la relecture de l'utilisateur ne se prouve pas.
- Écarté : garder l'utilisateur seul relecteur en `full`, parce que le mode le plus exigeant donnerait moins de garanties que `light`.
- Conséquence : en `full`, la relecture de l'utilisateur s'ajoute à celle de `test-reviewer`.

## 2026-12-09 : la trace s'enregistre par une commande de la CLI, pas par un hook
- Contexte : dans les fils de Projet, le plugin n'est pas chargé et ses hooks ne tournent pas.
- Écarté : un hook `SubagentStop`, parce qu'il n'écrirait jamais de trace dans les fils, où toutes les commandes gardées seraient refusées ; hook plus commande en secours, parce que deux mécanismes à coder pour une garantie à peine meilleure contre l'oubli.
- Conséquence : la skill lance la commande d'enregistrement juste après chaque passage du relecteur.
