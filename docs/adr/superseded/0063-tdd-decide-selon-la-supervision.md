# 0063. Le TDD d'un chantier se décide par l'utilisateur ; celui d'une tranche, par l'utilisateur en full et light, par l'IA en minimal

- Date : 2026-12-24
- Chantiers d'origine : FEAT-82
- Remplace : 0006
- Remplacée par : 0071
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Cet ADR remplace l'ADR 0006. Écrire les tests d'abord protège la logique métier et coûte plus qu'il ne rapporte sur une page du site, une montée de version ou une configuration. Les consignes en prose se perdent ; un agent qui fait passer des tests en les modifiant défait le TDD sans bruit. L'ADR 0006 a donc confié la décision à l'humain, tranche par tranche, et son application aux hooks.

La table de supervision (ADR 0036, puis celui qui le remplace) confie à l'IA, en `minimal`, la validation du plan, dont le TDD de chaque tranche. L'ADR 0006 dit l'inverse. Cet ADR en reprend toute la règle et n'en change que l'auteur de la décision, tranche par tranche, et les traces que cela demande.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le TDD d'un chantier (`tdd`) doit être décidé par l'utilisateur, à tous les niveaux de supervision, jamais déduit du type : `/atelier:new` pose toujours la question avec une recommandation, et la réponse s'écrit par `atelier set-tdd`. Deux exceptions, sans question : un EPIC, qui n'implémente rien, est toujours en `tdd: no` (`set-tdd yes` est refusé) ; un SPIKE, au code jetable, est en `tdd: no` sauf demande de l'utilisateur, ce que `/atelier:new` lui dit.
- Chaque tranche du plan doit déclarer « TDD : oui » ou « TDD : non ». Cette déclaration doit être décidée par l'utilisateur en `full` et en `light`, par l'IA en `minimal`. Exception : dans un chantier à tranche unique, le TDD de la tranche est celui du chantier, que l'utilisateur décide à tous les niveaux ; le plan ne doit pas déclarer autre chose. En `minimal`, une tranche sans TDD d'un chantier `tdd: yes` doit porter sa raison au plan ; toute tranche sans TDD qui modifie du code doit figurer au dossier de décisions.
- En cours de route, le TDD d'une tranche numérotée ne doit être changé que par l'utilisateur ou, en `minimal`, aussi par l'IA ; un changement fait par l'IA doit être consigné dans `decisions.md` avec le marqueur `(Claude)`. L'entrée que `atelier set-tdd` écrit alors dans la spec est une trace de la CLI, pas un amendement au sens de l'ADR 0012.
- La valeur effective (`slice_tdd`, sinon `tdd`) doit être écrite par la CLI seule et calculée par une seule règle (`effectiveTdd`).
- En tranche TDD, la phase doit être appliquée par les hooks : pendant l'écriture des tests, seuls les fichiers de test sont modifiables ; une fois les tests figés (`tests_commit`), ils ne doivent plus changer, sauf réouverture tracée (`/atelier:write-tests`, entrée « tests rouverts » dans la spec) ou passage du chantier en `tdd: no` par `atelier set-tdd no`, tracé en amendement (sans effet sur le gel à la revue du chantier ; refusé dans une tranche numérotée dont les tests sont figés, ou rouverts et pas encore regelés).
- Après la signature, `tdd` ne doit changer que par `atelier set-tdd`, tracé en amendement.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, le TDD de chaque tranche décidé par l'humain à tous les niveaux : `minimal` s'arrêterait au plan de chaque chantier, et la table de supervision serait contredite par un ADR en vigueur.
- L'IA décide aussi du `tdd` du chantier en `minimal` : c'est un choix de la spec, que l'utilisateur signe ; le déléguer viderait la signature d'une garantie.
- Interdire « TDD : non » à l'IA en `minimal` : une tranche de documentation ou de version demanderait des tests de complaisance.
- En `minimal`, l'IA n'écarte seule le TDD que d'une tranche sans code, l'utilisateur décide pour les autres : `minimal` s'arrêterait au plan, alors que la table de supervision lui délègue ce choix contre une inscription au dossier de décisions.
- Le TDD comme consigne en prose : c'est l'oubli que la méthode veut éviter.
- Le TDD imposé par type de chantier : il produit des tests inutiles là où le contenu ne s'y prête pas, et ne protège pas un TEC sensible.
- Le TDD décidé une fois pour tout le chantier : une tranche de site ou de version dans un chantier TDD ne pourrait ni geler ni avancer.
- Une valeur par défaut silencieuse : celui qui décide doit trancher, pas hériter d'un choix qu'il n'a pas vu.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Les tests figés sont une preuve : l'implémentation ne peut pas les adapter à son code sans que ça se voie.
- En `minimal`, une tranche de code, voire toutes, peut sortir du TDD sans accord préalable : l'utilisateur ne le voit qu'au dossier de décisions, avant de valider la revue du chantier, quand le code est écrit (conséquence négative acceptée).
- Coût : une question à l'ouverture de chaque chantier, et une déclaration par tranche dans le plan, avec sa raison en `minimal` quand le TDD est écarté.
- Coût : corriger un test faux demande une réouverture, un nouveau gel et une nouvelle relecture.
- Limite : une implémentation codée en dur passe les tests ; seuls `overfit-checker` et la revue peuvent la repérer.
