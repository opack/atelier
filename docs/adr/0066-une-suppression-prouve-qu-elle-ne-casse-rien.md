# 0066. Une suppression de code prouve seulement qu'elle ne casse rien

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

Retirer du code demandait jusqu'ici de prouver qu'il ne sert à rien, si bien que le doute profitait toujours au code en place. À l'inverse, un agent libre de supprimer peut faire disparaître en silence un comportement voulu mais non testé : les contrôles restent verts.

Il faut donc dire ce qu'un agent doit prouver, et par quoi, avant de retirer du code.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

L'intérêt d'une suppression ne doit jamais avoir à se défendre : l'agent doit seulement prouver qu'elle ne casse rien. La règle vaut pour tout sous-agent ou skill d'atelier qui conçoit, écrit ou relit du code.

- **Portée** : ces preuves valent pour ce que l'agent retire ou propose de retirer de lui-même. Un retrait, une réécriture ou une clarification que demande la spec, un ADR en vigueur ou l'utilisateur s'appuie sur cette demande, comme un déplacement à l'identique que demande une convention du projet. Le retrait d'un test ne relève pas de ces preuves : il suit l'ADR 0036.
- **Preuves admises** : l'agent doit nommer l'une de ces deux preuves pour retirer du code existant :
  - le code est inatteignable : aucun appelant, usages dynamiques et externes compris ;
  - un test exerce le comportement que le code porte, et reste vert après la suppression.
- **Réécriture** : remplacer du code par une autre forme, plus courte ou plus claire, doit s'appuyer sur la seconde preuve, y compris pour du code tout juste écrit, sauf la clarification ci-dessous.
- **Clarification du code écrit par la tranche en cours** : jusqu'à la fin de la passe de refactorisation (l'étape où l'agent réduit et clarifie le code de la tranche, une fois les contrôles verts), l'agent peut clarifier ce code sans test (seulement renommer un élément interne, extraire ou déplacer une fonction, aplatir une imbrication, retirer un commentaire devenu inutile), et le dit. Il ne doit alors retirer, fusionner ni modifier aucun cas, effet ou interface publique ; regrouper du code répété sans toucher aux cas reste permis. Au moindre doute, la règle de la réécriture s'applique.
- **Ajout de la tranche en cours** : jusqu'à la fin de cette passe, commité ou non, l'agent qui a écrit un ajout sans exigence doit le retirer, sans autre preuve, et le dire. Ensuite, cet ajout suit la règle du code existant.
- **Relecteur en lecture seule** : il doit nommer la preuve ; celui qui corrige doit la constater, et rétablir le code si un test passe au rouge. Un point de lisibilité (nom, commentaire, forme) n'est pas soumis à cette preuve : il se traite comme tout point de revue.
- **Sans preuve**, le code doit rester en place et l'agent le signale, sans le présenter comme une correction à faire. Des contrôles verts (types, lint, tests qui n'exercent pas ce code) ne doivent jamais tenir lieu de preuve.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Le statu quo, justifier l'intérêt d'une suppression : garder ne coûte rien à celui qui écrit, donc le code reste.
- Supprimer sans preuve, ou sur la seule foi de contrôles verts : un comportement voulu mais non testé disparaîtrait en silence.
- Exiger une preuve même pour un ajout de la tranche en cours : du code sans exigence serait gardé pour avoir été écrit quelques minutes trop tôt.
- Exiger un test pour clarifier aussi le code de la tranche : la passe ne clarifierait presque rien dans le code écrit sans TDD.
- Exiger un test dans tous les cas : le code mort, le plus sûr à retirer, n'en a pas et resterait.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Un relecteur peut demander un retrait sans décrire de scénario d'échec, mais doit donner la preuve qu'il ne casse rien.
- Coût : du code superflu mais non testé reste en place tant que personne n'écrit le test ou ne demande de le retirer.
- Coût : un ajout utile dont l'agent ne voit pas l'exigence peut être retiré pendant la passe ; la relecture de conformité à la spec doit le rattraper.
- Coût : une erreur de clarification sur du code non testé passe les contrôles ; seule la relecture du diff la rattrape.
- Limite : c'est l'agent qui juge la preuve ; seule la relecture du diff rattrape une erreur.
