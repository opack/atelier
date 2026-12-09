# Décisions : FEAT-98 Contrôles réduits en fin de tour

## 2026-12-09 : un seul ADR pour les niveaux de vert et les sources d'un vert complet
- Contexte : EPIC-97 confie à ce chantier la règle de portée projet sur ce que vaut un vert ; FEAT-99 la respecte.
- Écarté : deux ADR (vert réduit, contrôle lancé par l'agent), parce que c'est une seule règle sur ce que vaut un vert.
- Conséquence : l'ADR proposé est écrit avec le plan ; à accepter par `/atelier:adr 0027` avant la clôture.
- Portée : projet, ADR 0027

## 2026-12-09 : une commande réduite invalide fait lancer la commande complète
- Contexte : l'ADR 0019 dit d'une valeur de `supervision` invalide « une erreur, jamais un repli » ; `reducedCommand` suit son modèle de signalement.
- Écarté : refuser de lancer le contrôle, ou bloquer le hook, parce que ce serait moins de contrôle ou une faute de configuration qui bloque sa correction ; l'ADR 0019 ne porte que sur `supervision`, dont le repli affaiblirait la supervision.
- Conséquence : le repli va vers la commande complète, plus stricte ; le problème reste signalé par `status` et `check-spec`.

## 2026-12-09 : une clé invalide est une note de check-spec, pas un manque
- Contexte : `/atelier:sign` s'arrête tant que `check-spec` liste des points ; l'AC-10 veut que la signature ne soit pas bloquée.
- Écarté : la mêler à `configProblem`, parce que `sign` refuserait alors toute signature.
- Conséquence : `check-spec` affiche la ligne en note, sans changer son code de sortie (tranche 3).

## 2026-12-09 : une commande faite d'espaces est invalide
- Contexte : AC-10 dit « texte non vide ».
- Écarté : l'accepter, parce que le shell lancerait une commande vide qui réussit, donc un vert réduit sans rien vérifier.
- Conséquence : validation après suppression des espaces (tranche 3).

## 2026-12-09 : le domaine d'un module est le premier segment de son nom
- Contexte : `lib/list-open.mjs`, `lib/review-points.mjs` ont leurs propres fichiers de test ; on ne sait pas toujours si un nom composé est un domaine ou un sous-domaine.
- Écarté : une table explicite des domaines, parce qu'elle vieillit à chaque module ajouté.
- Conséquence : `scripts/affected-tests.mjs` retient `<segment>.test.mjs` et `<segment>-*.test.mjs`, sur-ensemble des deux lectures ; un module sans test trouvé lance toute la suite (tranche 4).

## 2026-12-09 : l'ADR est écrit avec le plan, pas dans une tranche
- Contexte : le planner proposait une tranche « ADR » sans code.
- Écarté : une tranche à part, parce que `/atelier:plan` crée l'ADR retenu dans le commit du plan et qu'une tranche sans code ne mérite pas un fil.
- Conséquence : 6 tranches.
