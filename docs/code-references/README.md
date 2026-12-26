# Fichiers de référence

Code à imiter pour son style : découpage, noms, commentaires. Ce sont des copies figées : ni les règles métier ni les API qu'elles contiennent ne sont à reprendre, et elles peuvent différer du code dont elles sont tirées. Seul l'utilisateur modifie ce dossier.

- `identifiers.mjs` (logique pure) : des fonctions courtes qui font une seule chose ; des expressions régulières nommées d'après ce qu'elles reconnaissent ; des commentaires qui donnent le contrat (exemple, cas `null`) ou la raison d'un choix, jamais le déroulé.
- `list-open.mjs` (entrées et sorties) : des commandes qui se lisent comme un sommaire ; les accès au disque, à git et aux processus dans des fonctions nommées, les décisions et les messages d'erreur dans le module pur ; chaque cas d'échec traité puis quitté aussitôt, le cas normal en dernier.
