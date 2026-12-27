# 0072. En tranche TDD, les hooks appliquent la phase : les tests figés ne changent que par une réouverture tracée

- Date : 2026-12-27
- Chantiers d'origine : FEAT-147
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Les consignes en prose se perdent, et un agent qui fait passer des tests en les modifiant défait le TDD sans bruit. L'ADR 0063 portait cette règle avec une autre, qui décide du TDD. L'ADR 0071 le remplace pour la seconde ; celui-ci énonce la première. Il n'en change que l'effet d'`atelier set-tdd` : le passage de tout un chantier en `tdd: no` n'existe plus, et le refus vaut pour toute tranche, unique comprise, et à la revue du chantier.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Dans une tranche en TDD, la phase doit être appliquée par les hooks, jamais par la seule consigne :
- pendant l'écriture des tests, aucun code hors des fichiers de test ne doit être modifiable ; les documents et les chemins libres le restent ;
- une fois les tests figés (`tests_commit`), ils ne doivent plus changer, sauf réouverture tracée (`/atelier:write-tests`, entrée « tests rouverts » dans la spec) ;
- le TDD en vigueur doit être calculé par une seule règle de la CLI ;
- aucun changement du TDD, par `atelier set-tdd` ou depuis le plan, ne doit faire sortir du gel : `atelier set-tdd` doit être refusé quand les tests de la tranche sont figés, et vers `no` quand ils sont rouverts et pas encore regelés ;
- à la revue du chantier, les tests figés le restent, et `atelier set-tdd` doit y être refusé.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, cette règle énoncée dans le même ADR que la décision du TDD : l'une ne peut pas changer sans réécrire l'autre.
- Le TDD comme consigne en prose : c'est l'oubli que la méthode veut éviter.
- Un contrôle des tests à la seule revue : l'implémentation aurait déjà été écrite contre des tests affaiblis.
- Des tests figés sans réouverture possible : un test faux imposerait une implémentation fausse.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Les tests figés sont une preuve : l'implémentation ne peut pas les adapter à son code sans que ça se voie.
- Coût : corriger un test faux demande une réouverture, un nouveau gel et une nouvelle relecture (conséquence négative acceptée).
- Limite : une implémentation codée en dur passe les tests ; seuls `overfit-checker` et la revue peuvent la repérer.
- Limite (ADR 0004) : par le shell, rien n'empêche de modifier un test figé ; la comparaison au commit du gel le montre.
- Limite : dans une tranche sans TDD, ou à la revue du chantier qui la suit, les hooks n'empêchent pas de modifier un test figé par une tranche précédente ; le dossier de décisions et la revue le montrent.
