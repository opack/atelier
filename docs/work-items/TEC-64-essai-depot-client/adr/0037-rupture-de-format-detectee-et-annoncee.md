# 0037. Un changement de format lu par atelier est une rupture détectée et annoncée, sans migration ni double lecture

- Date :
- Chantiers d'origine : TEC-64
- Remplace : 0011

## Contexte
L'ADR 0011 interdisait toute rétrocompatibilité « tant qu'atelier ne sert à aucun projet réel autre que ce dépôt », et prévoyait son propre réexamen au premier vrai projet. Avec TEC-64, atelier sert Envo, en mode compagnon : la condition est fausse.

Ce qui change avec un projet réel : des fichiers qu'atelier relit vivent désormais hors de ce dépôt, et un chantier d'atelier ne peut plus les réécrire au passage. Ce sont le registre des compagnons (dans le dossier de configuration de l'utilisateur), la configuration du compagnon, les en-têtes et sections des documents de chantier du compagnon (dont `reviewed_companion_commit`), et les chantiers clos, que `list`, `overview` et `follow-ups` relisent encore. Une version du plugin qui change l'un de ces formats rencontre des fichiers écrits par la précédente.

Ce qui ne change pas : atelier a un seul utilisateur, qui en est aussi l'auteur, et un seul projet réel. Une rupture touche une personne qui sait ce qui a changé et peut corriger un fichier à la main, à condition qu'on lui dise lequel et comment. Le vrai danger n'est pas la rupture, c'est la lecture silencieuse de travers : un champ ignoré, un chantier compté comme ouvert, une revue jugée à jour.

## Décision
- Un chantier qui change un format persistant lu par atelier (registre, configuration du compagnon, en-têtes et sections des documents de chantier, fichiers d'état) peut rompre avec l'ancien format : il ne doit ni écrire de migration, ni garder de double lecture.
- Atelier ne doit jamais lire un ancien format en silence : une lecture qui rencontre un format qu'elle ne reconnaît plus doit le signaler, en nommant le fichier et ce qu'il faut y corriger. Un chantier clos devenu illisible est signalé comme tel par les commandes qui le relisent, jamais compté ni affiché de travers.
- Une rupture doit être annoncée dans le bilan du chantier et sur le site, avec la correction à faire à la main, et faire monter au moins la version mineure du plugin.
- La version requise d'un outil (Node, git) se documente ; atelier ne doit pas gérer de repli pour une version plus ancienne.
- Cette décision doit être réexaminée, et remplacée par un nouvel ADR si la réponse change, dès qu'atelier sert un utilisateur autre que son auteur.

## Alternatives rejetées
- Le statu quo de l'ADR 0011, aucune règle sur les ruptures : sa condition est fausse, et il laisse la lecture silencieuse d'un ancien format possible, ce qui est le seul vrai risque chez un client.
- La migration outillée (une migration testée à chaque changement de format, recommandée au plan de TEC-64) : du code et des tests à chaque chantier qui touche un format, pour un seul utilisateur capable de corriger un fichier à la main quand on lui dit lequel ; le coût est payé à chaque rupture, le bénéfice n'existe qu'avec des utilisateurs qui ne savent pas ce qui a changé.
- La double lecture avec fenêtre de dépréciation (l'ancien format lu pendant N versions) : deux lectures à tenir et à tester par format, et un modèle qui ne se simplifie qu'à la fin de la fenêtre ; elle protège des utilisateurs qui n'existent pas encore.

## Conséquences
- Le code reste à une seule lecture par format, comme sous l'ADR 0011, mais chaque lecture d'un format persistant doit savoir reconnaître ce qu'elle ne sait plus lire.
- Une montée de version du plugin peut demander une correction à la main dans le compagnon ou le registre : le bilan et le site disent laquelle.
- Coût accepté : un chantier clos avant une rupture peut sortir de `list`, `overview` et `follow-ups`, signalé comme illisible, tant qu'on ne l'a pas corrigé à la main.
- Coût accepté : le jour où un deuxième utilisateur arrive, les ruptures déjà livrées ne seront pas rattrapées par une migration ; le réexamen de cette décision le dira.
