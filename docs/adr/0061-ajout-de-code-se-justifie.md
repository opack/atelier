# 0061. Tout ajout de code sert une exigence nommable

- Date : 2026-12-23
- Chantiers d'origine : FEAT-133
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

Un agent ajoute plus volontiers qu'il ne retire : une abstraction, une option, un cas « au cas où » passent les tests et se défendent facilement un par un. Chaque ligne gardée reste pourtant à relire, à tester et à maintenir par l'utilisateur.

Jusqu'ici, seul l'ADR 0037 disait à qui revient la charge de la preuve, et pour la compatibilité seulement ; il reste en vigueur. Pour le reste du code, le doute profitait à l'ajout.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

Tout ajout de code, écrit ou recommandé, doit servir une exigence nommable. La règle vaut pour tout sous-agent ou skill d'atelier qui conçoit, écrit ou relit du code.

- **Exigence nommable** : la spec, un critère d'acceptation, une demande de l'utilisateur, une convention du projet, un ADR en vigueur, la sécurité, la performance, l'accessibilité ou une erreur à traiter. Un besoin supposé n'en est pas une. Dans le doute, le code ne s'écrit pas. Extraire, déplacer ou renommer du code déjà justifié n'est pas un ajout, même dans un nouveau fichier ; en est un ce qui apporte un cas, une option ou un point d'extension que le code présent n'utilise pas.
- **Point d'un relecteur** : il vaut exigence pour l'agent qui corrige, jamais pour le relecteur, qui doit nommer celle que sert l'ajout qu'il recommande.
- **Ordre de préférence** : l'agent doit d'abord ne pas écrire, puis supprimer, puis réutiliser l'existant du projet, puis utiliser le langage, la plateforme ou une dépendance déjà présente, et seulement ensuite écrire le minimum. Un test est un ajout comme un autre ; son retrait suit l'ADR 0036.
- **Limite** : réduire ne doit jamais sacrifier la lisibilité, la spec, la sécurité, la performance, l'accessibilité, le traitement des erreurs, un test figé, la couverture des critères et de leurs cas limites, ni un point signalé par un relecteur. Moins de code ne veut pas dire code condensé.
- **Ajout sans exigence déjà en place** : il se retire selon l'ADR 0066. Sa seule présence ne doit jamais bloquer une revue, sauf s'il enfreint l'interdiction précise d'un autre ADR en vigueur.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Le statu quo, une consigne de simplicité dans deux agents seulement : les autres continuent de recommander des ajouts, et rien ne tranche en cas de doute.
- Un seuil ou un objectif de lignes : il se contourne en condensant le code, au prix de la lisibilité.
- Admettre la lisibilité comme exigence : elle justifierait presque toute abstraction ; elle reste une limite à la réduction.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Un relecteur doit nommer l'exigence quand il demande un ajout.
- Coût : une évolution prévisible n'est pas préparée d'avance ; le jour où elle arrive, il faut reprendre du code qu'une abstraction anticipée aurait évité de toucher.
- Coût : un ajout utile dont l'agent ne voit pas l'exigence n'est pas écrit ; la relecture de conformité à la spec doit le rattraper.
- Coût : chercher à réduire demande du temps et des jetons à chaque écriture de code, même quand il n'y a rien à retirer.
- Limite : « exigence nommable » et « lisibilité » restent des jugements d'agent ; aucun contrôle automatique ne les vérifie.
