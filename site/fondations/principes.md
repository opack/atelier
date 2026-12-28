# Principes

Huit principes guident atelier. Dans une situation que ce site ne prévoit pas, ils servent de référence.

## 1. Aucune fiabilité présumée de l’agent

On contraint ce que l’agent peut faire, on vérifie ce qu’il produit, et l’autorité (signer, accepter, fusionner) reste hors de la boucle qui génère. Ce n’est pas de la défiance : c’est la même règle que pour une dépendance externe.

## 2. La signature de l’intention avant la production

Pas de code sans spec signée par l’utilisateur. Les critères d’acceptation portent des identifiants (`AC-1`, `AC-2`…) réutilisés dans les tests.

## 3. Une porte à chaque transition

Un contrôle automatique (types, lint, tests, complétude d’un document) et, quand le jugement ne se délègue pas, une validation humaine.

## 4. La trace produite avec le logiciel

Intention → décision → exécution → verdict restent liés et versionnés. Le prochain changement part d’un système inspectable.

## 5. Historiser, ne pas réécrire

Une spec signée ou une décision ne s’écrase pas : on l’amende avec une entrée datée. Git conserve l’historique.

## 6. Des contrats exécutables plutôt que de la prose

Une règle qui peut devenir un test, une règle de lint ou un schéma doit le devenir. Le `CLAUDE.md` ne garde que ce qu’une machine ne peut pas vérifier.

## 7. La vitesse par des specs courtes, pas par le contournement

Un petit chantier a une spec de quelques lignes, jamais zéro : le *pourquoi* est toujours tracé.

## 8. Le bon code est celui qu’on n’écrit pas

Un ajout sert une exigence nommable (spec, sécurité, ADR en vigueur…), sinon il ne s’écrit pas. Une suppression n’a pas à justifier son intérêt : elle prouve seulement qu’elle ne casse rien.
