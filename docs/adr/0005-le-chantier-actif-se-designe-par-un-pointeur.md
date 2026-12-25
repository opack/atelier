# 0005. Le chantier actif se désigne par un pointeur local, pas par une convention de branche

- Date : 2026-12-02
- Décision prise le : 2026-12-01
- Statut : acceptée
- Chantiers d'origine : FEAT-46

## Contexte
Presque toutes les règles d'atelier s'appliquent au « chantier actif » : la garde, les tests figés, la revue, la clôture. Il faut donc savoir, dans une copie de travail, quel chantier on mène.

Deux règles se sont succédé sans ADR :
- TEC-1 (2026-11-09) : le chantier actif se déduit du nom de la branche (`<type>/<ID>-<slug>`) ;
- TEC-6 (2026-11-20) : à défaut, il se déduit du commit `[<ID>]` le plus récent propre à la branche, pour les branches imposées des sessions cloud (`claude/…`) ; FEAT-21 (2026-11-26) lit ces commits en `--first-parent`.

Les deux échouent sur un dépôt aux conventions différentes (`feature/JIRA-123`) ou sans convention, ne permettent pas de mener plusieurs chantiers sur une même branche (`dev`) et ont des effets de bord documentés (identifiant lu par hasard dans un nom de branche, chantier clos qui reste actif après un squash, chantier inconnu avant son premier commit). EPIC-14 (atelier sur n'importe quel dépôt) en est bloqué. FEAT-46, lot 1 d'EPIC-14, remplace ces règles. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- Le chantier actif doit se lire d'abord dans le pointeur de la copie de travail, `.atelier/pointer.json`, une table `branche → chantier` jamais versionnée, écrite par `atelier use` (et par `/atelier:new` à travers lui).
- Sans entrée utilisable, il doit être le chantier non clos, s'il est unique, dont l'en-tête `branch:` porte la branche courante ; un EPIC sans branche d'intégration n'est jamais retenu ainsi.
- Une entrée du pointeur vers un chantier clos ne compte qu'à défaut de repli : ce chantier reste alors désigné, et le code est refusé parce qu'il est clos.
- Sinon, aucun chantier n'est actif et l'écriture de code doit être refusée, avec les candidats s'il y en a plusieurs. atelier ne doit jamais deviner le chantier actif à partir du nom de la branche ou des messages de commit.

## Alternatives rejetées
- Garder la règle de TEC-1 puis TEC-6 (branche, puis commits) : inutilisable sur un dépôt client, un seul chantier par branche, et les effets de bord ci-dessus.
- Un fichier versionné qui nomme le chantier actif : il serait fusionné dans la branche par défaut avec la PR, qui aurait alors un chantier actif.
- Un réglage git local (`git config branch.<nom>.atelier`) seul : il disparaît avec un conteneur cloud, et ne se rattrape par rien ; le repli par `branch:` versionné couvre ce cas.

## Conséquences
- Plusieurs chantiers peuvent être menés sur une même branche, et chaque copie de travail (clone, worktree) a le sien.
- Coût : rupture voulue, sans compatibilité (ADR 0011) : un chantier ouvert sans `branch:` n'est plus actif tant qu'on n'a pas lancé `/atelier:use`.
- Coût : dans un conteneur neuf, le pointeur est vide ; le repli ne suffit que si un seul chantier ouvert déclare la branche, sinon il faut relancer `/atelier:use`.
- `branch` rejoint les champs que seule la CLI écrit (ADR 0003).
