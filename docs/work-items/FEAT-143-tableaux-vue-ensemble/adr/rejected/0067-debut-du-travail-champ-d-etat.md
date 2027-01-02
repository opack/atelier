# 0067. Le début du travail d'un chantier est un champ d'état écrit par la CLI, jamais déduit des commits

- Date :
- Chantiers d'origine : FEAT-143
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Atelier doit dire si un chantier signé attend encore quelqu'un ou s'il est déjà pris, y compris depuis une autre session ou un autre poste. Jusqu'ici, un FIX, TEC ou SPIKE signé passait pour commencé dès sa signature, et un FEAT ou un REF à la présence d'un plan (cadre d'EPIC-73). Un chantier signé que personne n'avait pris était donc compté dans les travaux en cours.

Les commits de la branche semblent porter l'information, mais ne la donnent pas partout : dans un compagnon, la signature et le code sont dans deux dépôts sans ordre entre eux ; un clone superficiel peut ne pas connaître le commit de signature. L'ADR 0041 fait par ailleurs lire l'avancement propre d'un chantier dans la version que montre `atelier list`, et l'ADR 0003 fait vivre son état dans l'en-tête de sa spec.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le début du travail d'un chantier doit être une date portée par l'en-tête de sa spec, écrite une seule fois et par la seule CLI.
- Toute commande d'étape qui peut être la première à travailler sur un chantier signé doit marquer ce début, une fois ses préalables passés et avant tout autre travail, puis le commiter et le partager ; un partage impossible doit être signalé et ne doit jamais arrêter l'étape.
- Un chantier signé sans cette date ne doit passer pour commencé que si ses documents portent une autre trace de travail (plan, gel de tests, tranche, revue) ; la date ne doit alors jamais être ajoutée après coup.
- Le début ne doit jamais être déduit de la signature ni des commits d'une branche.
- Un EPIC n'a pas de date de début : il est commencé dès qu'il a un enfant.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, « commencé dès la signature » pour les types sans plan : un chantier libre passe pour pris, et n'est jugé ni prêt ni bloqué.
- Le premier commit de la branche après la signature : impossible à ordonner dans un compagnon, faux dans un clone superficiel, dépendant d'une liste de fichiers qui ne comptent pas comme du travail, et contraire à l'ADR 0041.
- Un registre des chantiers pris, dans la branche `atelier` : un second endroit pour l'état d'un chantier, que l'ADR 0003 exclut.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Un chantier pris se voit dès son premier commit de documents poussé, avant tout code, et de la même façon en projet et en compagnon.
- L'état se lit sans interroger l'historique git.
- Coût : un commit et un push de plus par chantier, et un appel à ne pas oublier dans toute nouvelle commande d'étape.
- Coût : un travail mené sans les commandes d'atelier ne se voit qu'à sa première trace dans les documents, et un travail pas poussé reste invisible des autres clones.
