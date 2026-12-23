# 0061. L'ajout de code se justifie ; une suppression prouve seulement qu'elle ne casse rien

- Date :
- Chantiers d'origine : FEAT-133
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

Un agent ajoute plus volontiers qu'il ne retire : une abstraction, une option, un cas « au cas où » passent les tests et se défendent facilement un par un. Retirer du code demande au contraire de prouver qu'il ne sert à rien, si bien que le doute profite toujours à l'ajout. Chaque ligne gardée reste pourtant à relire, à tester et à maintenir par l'utilisateur.

Jusqu'ici, aucune règle ne disait à qui revient la charge de la preuve, et le cycle TDD d'atelier s'arrêtait au premier code qui passe.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

C'est l'ajout de code qui doit se justifier. L'intérêt d'une suppression ne doit jamais avoir à se défendre : elle doit seulement prouver qu'elle ne casse rien. La règle vaut pour tout sous-agent ou skill d'atelier qui conçoit, écrit ou relit du code.

- **Justifier un ajout** : un ajout, écrit ou recommandé, doit servir une exigence nommable (spec, critère d'acceptation, convention du projet, ADR en vigueur, ou l'un des éléments de la limite ci-dessous). Un besoin supposé n'en est pas une. Dans le doute, le code ne s'écrit pas.
- **Ordre de préférence** : l'agent doit d'abord ne pas écrire, puis supprimer, puis réutiliser l'existant du projet, puis utiliser le langage, la plateforme ou une dépendance déjà présente, et seulement ensuite écrire le minimum.
- **Limite** : réduire ne doit jamais sacrifier la lisibilité, la spec, la sécurité, la performance, l'accessibilité, le traitement des erreurs, un test figé, la couverture des critères et de leurs cas limites, ni un point signalé par un relecteur. Moins de code ne veut pas dire code condensé.
- **Preuve d'une suppression** : retirer du code existant doit s'appuyer sur l'une de ces deux preuves, que l'agent nomme :
  - le code est inatteignable : aucun appelant, usages dynamiques et externes compris ;
  - un test exerce le comportement que le code porte, et reste vert après la suppression.
- **Réécriture** : remplacer du code par une forme plus courte doit s'appuyer sur la seconde preuve, y compris pour du code tout juste écrit.
- **Ajout de la tranche en cours** : jusqu'à la fin de la passe de refactorisation, commité ou non, l'agent qui a écrit un ajout sans exigence doit le retirer, sans autre preuve, et le dire.
- **Relecteur en lecture seule** : il doit nommer la preuve ; celui qui corrige doit la constater, et rétablir le code si un test passe au rouge.
- **Sans preuve**, le code doit rester en place et l'agent le signale, sans le présenter comme une correction à faire. Des contrôles verts (types, lint, tests qui n'exercent pas ce code) ne doivent jamais tenir lieu de preuve.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Le statu quo, une consigne de simplicité dans un seul agent : les autres continuent de recommander des ajouts, et rien ne tranche en cas de doute.
- Justifier autant les suppressions que les ajouts : la règle paraît équilibrée, mais garder ne coûte rien à celui qui écrit, donc le code reste.
- Un seuil ou un objectif de lignes : il se contourne en condensant le code, au prix de la lisibilité.
- Supprimer sans preuve, ou sur la seule foi de contrôles verts : un comportement voulu mais non testé disparaîtrait en silence.
- Exiger une preuve même pour un ajout de la tranche en cours : du code sans exigence serait gardé pour avoir été écrit quelques minutes trop tôt.
- Exiger un test dans tous les cas : le code mort, le plus sûr à retirer, n'en a pas et resterait.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Un relecteur peut demander un retrait sans décrire de scénario d'échec, mais doit donner la preuve qu'il ne casse rien, et doit nommer l'exigence quand il demande un ajout.
- Coût : une évolution prévisible n'est pas préparée d'avance ; le jour où elle arrive, il faut reprendre du code qu'une abstraction anticipée aurait évité de toucher.
- Coût : la réduction demande du temps et des jetons à chaque écriture de code, même quand il n'y a rien à retirer.
- Coût : du code superflu mais non testé reste en place tant que personne n'écrit le test ou ne décide de le retirer.
- Coût : un ajout utile dont l'agent ne voit pas l'exigence peut être retiré pendant la passe ; la relecture de conformité à la spec doit le rattraper.
- Limite : c'est l'agent qui juge la preuve d'une suppression ; seule la relecture du diff rattrape une erreur.
- Limite : « exigence nommable » et « lisibilité » restent des jugements d'agent ; aucun contrôle automatique ne les vérifie.
