# Décisions : REF-120 Moins de git par commande de la CLI

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal. -->

## 2026-12-23 : ni cache des lectures git, ni module unique ; les relectures se suppriment à la source
- Contexte : le premier brouillon, comme le lot 8 du plan d'EPIC-55, prévoyait un cache limité à une commande et vidé après chaque écriture. Mesure du 2026-12-23 sur `b864350` : il éviterait 2 820 `git` sur 51 095 (5,5 %), et un seul par appel de `status --band`, `hook-session-start` et `hook-gate`. Les doublons relevés le 2026-12-08 ont en partie disparu : les remotes et la référence de base sont déjà gardés le temps d'un appel de `main`.
- Écarté : le cache, parce qu'il ajoute des règles de vidage à maintenir et un risque de valeur périmée pour ce gain ; le module unique, qui ne servait que le cache ; l'abandon du chantier, parce que quelques valeurs transmises et la suite `TEC-75/F1` retirent environ 13 % des `git` de la suite sans mécanisme nouveau.
- Conséquence : spec réécrite avant signature ; `TEC-75/F1` entre au périmètre (`rel_origin`). L'AC-9 d'EPIC-55 (18 500 `git` au plus) est hors d'atteinte dans les deux cas : à amender avant la clôture de l'EPIC.

## 2026-12-23 : chantier abandonné avant signature
- Contexte : même sans cache, le gain estimé reste faible (environ 13 % des `git` de la suite, quelques secondes sur `npm test` sous Linux, souvent un seul `git` par commande au quotidien), et EPIC-97 a déjà réduit l'attente en fin de tour. La relecture par `spec-critic` a rendu 1 point bloquant et 8 à discuter : le chantier est plus délicat que prévu, sur du code sensible (`set-reviewed`, clôture, hook de fin de tour).
- Écarté : corriger la spec et poursuivre, parce que le coût (plan, tests, revue) dépasse le gain. Cette entrée remplace, sur ce point, celle du même jour qui écartait l'abandon.
- Conséquence : `TEC-75/F1` redevient ouverte ; c'est la partie la plus rentable (jusqu'à 5 285 `git`). EPIC-55 reste à amender avant sa clôture : le cache prescrit à son §4 et l'AC-9 (18 500 `git` au plus, contre 51 095 mesurés).
