# 0082. Une branche ne se déclare supprimable que sur la preuve que son contenu est dans la branche où son chantier est livré

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152
- Remplace : 0029

## Contexte
Les PR de ce dépôt sont fusionnées par squash : le commit livré sur la branche de référence n'est pas un descendant des commits de la branche, et `git branch -d`, qui vérifie la contenance, refuse de supprimer une branche pourtant livrée ; `git branch -D` ne vérifie rien. Une branche locale ou distante de chantier peut aussi porter, après la fusion de sa PR, un commit qui n'a jamais été livré (une correction faite trop tard, un essai). La seule information d'atelier qui dit qu'un chantier est livré est son statut `done` sur la branche de référence ; elle ne dit rien de ce que la branche porte en plus.

L'ADR 0029 en a tiré une règle : pas de suppression sans preuve de contenu, cherchée dans la branche de référence. Cette référence est unique par dépôt. Un correctif livré dans `release/1.x` n'y est donc jamais prouvé tant qu'il n'y est pas reporté, et sa branche reste gardée. À l'inverse, l'enfant d'un EPIC livré d'un bloc ne doit pas être dit livré tant que l'EPIC ne l'est pas.

## Décision
- Atelier ne doit déclarer une branche supprimable, la signaler comme telle ou la supprimer, que sur une preuve que son contenu est dans la branche de livraison de son chantier : soit son dernier commit y est contenu, soit chaque fichier touché par au moins un de ses commits propres (ceux qu'elle porte et que la branche de livraison ne contient pas ; les deux chemins d'un renommage ; pour un commit de fusion de la branche, les fichiers qui diffèrent de tous ses parents) a, à sa pointe, le même contenu que dans l'arbre du commit de fusion de son chantier (premier commit de la branche de livraison, en suivant le premier parent, où le chantier est `done`), l'absence d'un fichier comptant comme un contenu ; soit son dernier commit est un ancêtre d'une ref qui apporte elle-même l'une de ces deux preuves (sa distante, quand la branche locale est seulement en retard sur elle).
- Un fichier dont le contenu ne peut pas être lu ou comparé (sous-module, nom que git ne sait pas désigner) ne prouve rien : il compte comme différent.
- Le statut `done` du chantier sur la branche de livraison ne doit jamais suffire seul : il désigne le commit de fusion à comparer, il ne prouve pas le contenu.
- Faute de preuve (branche de livraison, commit de fusion ou base commune introuvable, fichier différent), la branche doit être gardée.
- Seule exception : la branche d'un chantier abandonné (`abandoned` sur la branche de livraison, comme `done` : une question de livraison, pas d'avancement propre au sens de l'ADR 0083) peut être signalée « supprimable à la main » et supprimée sans preuve de contenu, mais seulement quand l'utilisateur la nomme, jamais par un nettoyage en masse. Le mot « supprimable » seul reste réservé à la preuve de contenu.
- La branche de livraison d'un chantier est sa base ; pour l'enfant d'un EPIC livré d'un bloc, c'est la branche de livraison de cet EPIC. Une branche rattachée à aucun chantier se juge dans la base du projet.
- Une branche protégée (ADR 0085) ne doit jamais être déclarée supprimable, même si son contenu est prouvé.

## Alternatives rejetées
- Le statu quo, la preuve dans la seule branche par défaut : la branche d'un correctif livré ailleurs resterait gardée jusqu'à son report, qui peut ne jamais venir.
- Accepter la preuve dans n'importe quelle base connue : une branche fusionnée au mauvais endroit serait supprimée sans avoir été livrée là où son chantier le demande.
- Le statut `done` seul, la règle la plus simple : un commit posé sur la branche après la fusion serait perdu sans avertissement par un `git branch -D`.
- `git branch -d` seul, la garde de git : inopérant avec la fusion par squash, il refuserait presque toutes les branches livrées et pousserait l'utilisateur vers `-D`, qui ne protège rien.
- Le diff net depuis la base commune : il ne voit pas un fichier rétabli ou supprimé de nouveau après la fusion.
- Aucune règle commune : chaque vue et chaque outil écrirait sa définition de « supprimable », qui divergeraient.

## Conséquences
- Une seule définition de « supprimable » pour toutes les vues et commandes d'atelier, refs locales et distantes.
- Coût : une comparaison de contenu par ref rattachée à un chantier `done`, la distante d'une branche locale en retard comprise, chaque ref n'étant lue qu'une fois (exception de coût prévue par l'ADR 0083).
- Coût accepté : une fusion par rebase suivie d'un commit (montée de version, correction) laisse la branche gardée ; l'utilisateur la supprime à la main.
- Élaguer les distantes (`git fetch --prune`) avant de juger efface la preuve par la distante : une branche locale en retard sur une distante élaguée reste gardée.
- Un fichier qu'un commit de fusion de la branche résout en gardant la version d'un seul parent n'est comparé que si un autre commit propre le touche.
- Dans un projet suivi par un dépôt compagnon, le commit de fusion vit dans un autre dépôt que les branches : aucune branche de chantier n'y est prouvée livrée, et le `done` de l'ADR 0017 ne suffit pas.
- Un historique superficiel rend le commit de fusion introuvable : la branche est gardée tant que l'historique n'est pas complet.
- Coût : la recherche du commit de fusion se fait par branche de livraison distincte, et non plus dans une seule.
- Coût accepté : quand un EPIC livré d'un bloc est fusionné par squash, la branche d'un enfant dont un fichier a été modifié par un enfant suivant reste gardée.
- Coût accepté : une branche de version supprimée après sa fin de vie ne prouve plus rien ; les branches de ses chantiers restent gardées.
