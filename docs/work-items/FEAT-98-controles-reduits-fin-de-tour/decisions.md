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

## 2026-12-09 : tranche 1, parties pures d'AC-1 et AC-4 testées d'avance ; arrêt au premier échec testé en tranche 2
- Contexte : `decideStop` filtre la liste par `nonCodePaths` et passe au complet sans base lisible dès la tranche 1, alors que le plan range AC-1 et AC-4 en tranche 2 ; l'arrêt de la série au premier échec (AC-3) est une propriété du lanceur de la CLI, qui ignore encore le plan en tranche 1.
- Écarté : laisser ce code de la tranche 1 sans test jusqu'à la tranche 2 ; tester l'arrêt au premier échec par un test pur, impossible avec un lanceur unique.
- Conséquence : deux tests purs étiquetés AC-1 et AC-4 en tranche 1 ; en tranche 2, un test de bout en bout avec deux contrôles factices (le premier échoue, le second ne tourne pas), étiqueté AC-3 (accord de Didier).

## 2026-12-09 : tranche 1, choix de l'implémentation
- La commande réduite est lancée sans les espaces qui l'entourent (`validReducedCommand` rend le texte nettoyé). Écarté : lancer la valeur brute, sans intérêt.
- `withGreen(state, tree, level)` vaut `'full'` par défaut. Écarté : un niveau obligatoire, parce que le défaut garde corrects les appelants existants ; `runChecksOnce` le passe quand même explicitement.

## 2026-12-09 : OD1 écarté (retour sur un vert complet sans avancer `lastAnyGreen`)
- Contexte : quand l'état revient sur `lastGreen`, la fin de tour passe sans noter `lastAnyGreen` ; la liste du tour suivant est alors un sur-ensemble (fichiers déjà vérifiés verts).
- Écarté : la correction (2 lignes), parce qu'elle demande de rouvrir les tests figés pour un cas rare (modification annulée puis reprise) qui ne coûte que des tests en trop, jamais un contrôle perdu.
- Conséquence : aucune sur la justesse ; un peu de temps en trop dans ce cas (accord de Didier).

## 2026-12-09 : tranche 3, signalement d'un `reducedCommand` invalide
- `check-spec` affiche le problème en note (ligne brute, comme la note sur les relations), hors des problèmes qui donnent le code 2. Écarté : le ranger parmi les problèmes de la spec, ce qui changerait le code de sortie et ferait refuser `sign` (contraire à AC-10).
- `reducedCommandProblems` lit `config.checks` directement, sans passer par `checkSpecParts` : la clé ne concerne pas la spec. Elle réutilise `validReducedCommand`, celle de la fin de tour : une valeur signalée est exactement une valeur remplacée par la commande complète.
- Fin de tour : rien à changer, `checksPlan` passait déjà par `validReducedCommand`.
