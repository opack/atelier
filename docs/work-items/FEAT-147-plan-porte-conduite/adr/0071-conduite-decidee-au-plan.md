# 0071. La conduite d’un chantier se décide dans son plan, tranche par tranche, jamais dans sa spec

- Date :
- Chantiers d'origine : FEAT-147
- Remplace : 0063
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
La spec dit ce qui est attendu, le plan dit comment s'y prendre. L'ADR 0063 plaçait pourtant le TDD du chantier dans la spec signée, avec une question à l'ouverture, et l'ADR 0064 y plaçait la supervision, figée à la signature. L'utilisateur réglait donc la conduite avant toute conception, quand il connaît le moins le travail à faire, et devait amender le contrat pour la changer. Le plan n'était obligatoire que pour certains types : sans lui, ces réglages n'avaient pas d'autre place.

Cet ADR remplace l'ADR 0063. Il en reprend : le TDD jamais déduit du type, sa déclaration par tranche, la valeur en vigueur écrite par la CLI seule, l'absence de défaut silencieux. Il en abandonne : le TDD du chantier dans la spec, la question à l'ouverture et la règle propre à la tranche unique. Il renvoie à l'ADR 0072 la phase TDD appliquée par les hooks, à l'ADR 0073 qui décide à chaque niveau.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- La conduite d'un chantier, c'est-à-dire tout réglage qui dit comment le travail se mène et non ce qui est attendu (aujourd'hui le TDD et la supervision), doit se décider dans son plan, tranche par tranche. La spec ne doit jamais porter un tel réglage.
- Tout chantier, quel que soit son type, doit donc avoir un plan accepté avant que du code ou des tests ne s'écrivent. Le plan d'un EPIC le découpe en chantiers : il ne porte aucune conduite.
- Chaque tranche doit déclarer chaque réglage, y compris dans un chantier à tranche unique. Une déclaration absente ou invalide doit être refusée, jamais remplacée par un défaut. Le TDD ne doit jamais se déduire du type du chantier ; une tranche qui livre du code sans TDD doit en porter la raison.
- La valeur en vigueur pour la tranche en cours doit être écrite par la CLI seule, dans l'en-tête de la spec (ADR 0003), à partir du plan. C'est un état, pas une clause du contrat : son changement n'est pas un amendement au sens de l'ADR 0012.
- La revue du chantier n'appartient à aucune tranche : elle doit suivre le niveau de supervision le plus strict déclaré au plan.
- En cours de route, un changement ne doit toucher que la tranche en cours, ou la revue du chantier pendant celle-ci. Il doit se tracer dans `decisions.md`, et le plan garder ce qui était prévu. Une tranche à venir se change dans son entrée du plan. Un écart entre la valeur en vigueur et le plan doit être affiché, jamais corrigé en silence.
- Le niveau de supervision que l'utilisateur souhaite sert de direction à la conception. Il ne doit pas être conservé : le plan le traduit tranche par tranche.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, le TDD et la supervision dans la spec : ils se choisissent avant la conception, et changer la supervision impose d'amender un contrat qui n'a pas changé.
- Un niveau de chantier dans la spec, que chaque tranche peut changer : deux endroits diraient la même chose, avec une règle de priorité à connaître.
- Un plan allégé, ou pas de plan, pour les petits chantiers : ce second chemin contournerait un défaut de la conception au lieu de le corriger, et il faudrait une autre place pour la conduite.
- Garder la décision du TDD du chantier à la signature, pour que l'utilisateur en garde la garantie en `minimal` : c'est un choix de réalisation, et le dossier de décisions montre chaque tranche de code sans TDD.
- Conserver le niveau souhaité au plan : une fois traduit tranche par tranche, il ne sert plus qu'à contredire le plan.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Le cycle est le même pour tous les types : spec, signature, plan, tranches, revue, clôture. Seul l'EPIC diffère.
- Un nouveau réglage de conduite se déclare au plan, par tranche, sans nouveau débat sur sa place.
- Coût : un changement d'une ligne passe aussi par un plan (conséquence négative acceptée).
- Coût : en `minimal`, toutes les tranches peuvent sortir du TDD sans accord préalable ; l'utilisateur ne le voit qu'au dossier de décisions, quand le code est écrit.
- L'ADR 0012 cite `tdd` parmi les champs figés à la signature, et `atelier set-tdd` pour le changer dans la spec : cette mention est sans objet, le champ n'existe plus. Le retirer d'une spec signée suit la règle des champs libres de l'ADR 0012, avec son entrée d'amendement.
- L'ADR 0058 admet qu'une preuve ponctuelle soit nommée « dans sa spec sans plan » : ce cas est sans objet, elle se nomme au plan.
