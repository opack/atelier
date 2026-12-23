# La part de l’humain

atelier automatise le mécanique et le déterministe. Le reste revient à l’utilisateur.

## Les décisions non déléguées

| Décision | Moment |
|---|---|
| Le périmètre : ce qu’on fait et ce qu’on ne fait pas | Intention |
| Le TDD : oui ou non | Intention |
| La signature de la spec | Signature |
| Le choix d’approche | Conception |
| La relecture des tests après le relecteur de tests (en supervision `full` ; sinon ses seules décisions, voir [La supervision](../fondations/supervision)) | Tests d’abord |
| La validation de chaque tranche (en supervision `full` ; en `light`, seulement quand un point ou une décision attend l’utilisateur, voir [La supervision](../fondations/supervision)) | Implémentation, revue |
| Le verdict | Clôture |
| « L’IA me ralentit-elle ici ? » | Tout le temps |

## Les zones critiques

Sur ces zones, l’utilisateur écrit ou relit chaque ligne :

- paiement et abonnements ;
- concurrence et transactions ;
- règles de sécurité ;
- authentification et autorisation ;
- migrations de données ;
- secrets.

## Savoir expliquer chaque ligne

C’est le test final : l’utilisateur doit pouvoir expliquer, à voix haute, chaque ligne qu’il fusionne. Si ce n’est pas le cas, le code n’est pas prêt.
