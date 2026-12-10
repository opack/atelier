# 0045. Une montée de version déclarée ne périme pas la revue

- Date :
- Chantiers d'origine : FEAT-114
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Claude Code ne récupère une nouvelle version d'un plugin que si son numéro change : sur ce dépôt, chaque chantier monte la version avant sa fusion. Le fichier de version est du code : d'après l'ADR 0007, le monter après la revue périme la revue, et la clôture refuse. Les chantiers ont donc monté la version dans leur dernière tranche, avant la revue, ou relancé une revue pour une seule ligne. Les chantiers parallèles prennent souvent le même numéro (0.27.0, 0.28.0 en double le 2026-12-10) : la remontée, après la fusion d'un autre chantier, périme de nouveau la revue.


## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Un commit qui ne modifie que les fichiers de version déclarés par le projet, et dont chaque ligne modifiée contient l'ancienne ou la nouvelle version, ne doit jamais compter comme code du chantier : il ne périme pas la revue. Toute autre modification de ces fichiers doit compter comme code, comme le prévoit l'ADR 0007.


## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo (monter la version dans la dernière tranche, ou relancer une revue) : une revue pour une ligne, et une seconde quand un chantier parallèle a pris le numéro.
- Exempter les fichiers de version en entier : une autre modification du même fichier (un champ de `plugin.json`, une dépendance de `package.json`) échapperait à la revue.
- Exempter les commits marqués par atelier (trailer) sans regarder leur contenu : une déclaration prouverait la neutralité, ce que l'ADR 0007 refuse pour la revue elle-même.


## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- La version peut se monter à la clôture, après le verdict, et se remonter après la fusion d'un autre chantier, sans nouvelle revue.
- Coût : un fichier de version qui ne porte pas le numéro en clair sur la ligne modifiée (version calculée, encodée) ne bénéficie pas de l'exception ; sa montée périme la revue.
- Coût : une ligne qui contient le numéro par hasard (une dépendance à la même version) passe pour neutre ; le risque est accepté, cette ligne restant dans un fichier déclaré par le projet.

