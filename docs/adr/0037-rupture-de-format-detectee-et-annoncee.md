# 0037. Pas de compatibilité ni de repli pour des usages hypothétiques ; un changement de format lu par atelier est une rupture détectée et annoncée, sans migration ni double lecture

- Date : 2026-12-10
- Chantiers d'origine : TEC-64
- Remplace : 0011

## Contexte
L'ADR 0011 interdisait toute rétrocompatibilité « tant qu'atelier ne sert à aucun projet réel autre que ce dépôt », et prévoyait son propre réexamen au premier vrai projet. Avec TEC-64, atelier sert Envo, en mode compagnon : la condition est fausse.

Ce qui change avec un projet réel : des fichiers qu'atelier relit vivent désormais hors de ce dépôt, et un chantier d'atelier ne peut plus les réécrire au passage. Ce sont le registre des compagnons (dans le dossier de configuration de l'utilisateur), la configuration du compagnon, ce que `/atelier:init` pose dans la copie du client, les documents de chantier et les ADR du compagnon (en-têtes, sections, noms et emplacements, dont `reviewed_companion_commit`), et les chantiers clos, que `list`, `overview` et `follow-ups` relisent encore. Une version du plugin qui change l'un de ces formats rencontre des fichiers écrits par la précédente.

Ce qui ne change pas : atelier a un seul utilisateur, qui en est aussi l'auteur, et un seul projet réel. Une rupture touche une personne qui sait ce qui a changé et peut corriger un fichier à la main, à condition qu'on lui dise lequel et comment. Le vrai danger n'est pas la rupture, c'est la lecture silencieuse de travers : un champ ignoré, un chantier compté comme ouvert, une revue jugée à jour.

Cet ADR réénonce toute la règle de l'ADR 0011. Il change le traitement d'un ancien format : une rupture, permise seulement si une lecture stricte la signale, si elle est annoncée et si elle fait monter la version mineure ; et la condition de réexamen. Il reprend l'interdiction du repli pour une ancienne version d'un outil, celle de la compatibilité pour un usage sans cas réel, et le critère du cas réel, précisé pour les formats persistants.

## Décision
- Un format persistant est tout fichier qu'atelier écrit, ou fait écrire, et relit plus tard, y compris son nom et son emplacement (par exemple : le registre, la configuration du compagnon, ce que `/atelier:init` pose chez le client, les en-têtes, sections, noms et dossiers des documents de chantier et des ADR, les fichiers d'état). Un chantier qui en change un peut rompre avec l'ancien format : il ne doit ni écrire de migration, ni garder de double lecture. Réécrire un fichier au nouveau format par une commande qui ne lit pas son ancienne forme (par exemple supprimer le registre puis relancer `/atelier:init` dans chaque projet) n'est pas une migration.
- Atelier ne doit jamais lire un ancien format en silence : chaque lecture d'un format persistant doit valider strictement ce qu'elle interprète et refuser le reste (clé inconnue, élément requis absent, valeur hors domaine), en nommant le fichier et l'élément fautif. Dans un fichier qu'atelier possède seul (par exemple : registre, configuration du compagnon, `.claude/atelier.json`, en-tête d'un document de chantier ou d'un ADR, fichiers d'état), toutes les clés sont validées ; dans un document, les sections, colonnes et mots-clés qu'atelier lit ; dans un fichier partagé avec un autre outil (réglages de Claude Code, exclusions de git) ou dans de la prose, ce qu'atelier n'interprète pas ne se valide pas. La manière de corriger se décrit dans le bilan et sur le site : aucune lecture ne doit contenir de correction propre à une ancienne forme, ni la reconnaître pour elle-même. Un chantier devenu illisible, quel que soit son statut et la branche où il est lu, est signalé comme tel par les commandes qui le relisent, sans faire échouer la lecture des autres ; jamais compté ni affiché de travers.
- Un changement qui garde la forme d'un élément mais en change le sens doit aussi changer sa forme (nom de clé, de section ou de colonne, domaine de valeurs), pour que la lecture stricte refuse l'ancienne ; sinon, il ne doit pas être fait.
- Une rupture doit être annoncée dans le bilan du chantier et sur le site (section « Mise à jour vers X.Y » de la version qui la livre), avec la correction à faire à la main, et faire monter au moins la version mineure du plugin.
- La version requise d'un outil (Node, git) doit être documentée ; atelier ne doit pas gérer de repli pour une version plus ancienne.
- Un chantier ne doit ajouter aucune compatibilité pour un usage qui n'a pas de cas réel (option, alias, forme d'entrée « au cas où ») : un cas réel constaté justifie un traitement, un cas imaginé jamais ; pour un format persistant, ce traitement est la rupture signalée ci-dessus, jamais une double lecture.
- Cette décision doit être réexaminée, et remplacée par un nouvel ADR si la réponse change, dès qu'atelier sert un utilisateur autre que son auteur.

## Alternatives rejetées
- Le statu quo de l'ADR 0011, aucune règle sur les ruptures : sa condition est fausse, et il laisse la lecture silencieuse d'un ancien format possible, ce qui est le seul vrai risque chez un client.
- La migration outillée (une migration testée à chaque changement de format, recommandée au plan de TEC-64) : du code et des tests à chaque chantier qui touche un format, pour un seul utilisateur capable de corriger un fichier à la main quand on lui dit lequel ; le coût est payé à chaque rupture, le bénéfice n'existe qu'avec des utilisateurs qui ne savent pas ce qui a changé.
- La double lecture avec fenêtre de dépréciation (l'ancien format lu pendant N versions) : deux lectures à tenir et à tester par format, et un modèle qui ne se simplifie qu'à la fin de la fenêtre ; elle protège des utilisateurs qui n'existent pas encore.

## Conséquences
- Le code reste à une seule lecture par format, comme sous l'ADR 0011, mais stricte : une lecture qui ignore une clé inconnue d'un fichier qu'atelier possède seul contredit cette décision.
- Coût accepté : un élément ajouté à la main dans un fichier qu'atelier possède seul, même inoffensif, devient une erreur signalée.
- Une montée de version du plugin peut demander une correction à la main dans le compagnon ou le registre : le bilan et le site disent laquelle.
- Coût accepté : un chantier écrit avant une rupture peut sortir de `list`, `overview` et `follow-ups`, signalé comme illisible, tant qu'on ne l'a pas corrigé à la main.
- La lecture stricte refuse aussi un format plus récent : une version en retard (le plugin de la branche par défaut sous l'ADR 0008, une installation en retard) refuse les documents écrits par une version plus récente. Un chantier qui écrit lui-même un nouveau format se mène avec le plugin de sa branche (`claude --plugin-dir`) ; ce refus est voulu et ne justifie pas d'assouplir la validation.
- Le coût accepté par l'ADR 0020 (changer la normalisation de la clé du registre rend atelier muet sans signal) ne vaut plus : un tel changement doit changer la forme de la clé.
- Coût accepté : le jour où un deuxième utilisateur arrive, les ruptures déjà livrées ne seront pas rattrapées par une migration ; le réexamen de cette décision le dira.
