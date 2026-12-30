# La part de l’humain

atelier automatise le mécanique et le déterministe. Le reste revient à l’utilisateur.

## Les décisions non déléguées

| Décision | Moment |
|---|---|
| Le périmètre : ce qu’on fait et ce qu’on ne fait pas | Intention |
| La signature de la spec | Signature |
| Le choix d’approche (en `full` et `light`) | Conception |
| Le TDD de chaque tranche (en `full` et `light` ; en `minimal`, l’IA le décide) | Conception |
| La supervision : le niveau souhaité, et à tous les niveaux tout écart ou changement de niveau d’une tranche | Conception, puis en cours de route |
| La relecture des tests après le relecteur de tests (en supervision `full` ; en `light`, ses seules décisions ; en `minimal`, rien, voir [La supervision](../fondations/supervision)) | Tests d’abord |
| La validation de chaque tranche (en supervision `full` ; en `light`, seulement quand un point ou une décision attend l’utilisateur ; en `minimal`, jamais, voir [La supervision](../fondations/supervision)) | Implémentation, revue |
| La validation de la revue du chantier (en `minimal`, sur le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions)) | Revue |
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
