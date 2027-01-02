# 0071. La conduite d’un chantier se décide dans son plan, tranche par tranche, jamais dans sa spec

- Date : 2026-12-27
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

Cet ADR remplace l'ADR 0063. Il en reprend : le TDD jamais déduit du type, sa déclaration par tranche, la valeur en vigueur écrite par la CLI seule, l'absence de défaut silencieux. Il en abandonne : le TDD du chantier dans la spec, la question à l'ouverture, la règle propre à la tranche unique et l'exception du SPIKE, sans TDD par défaut : chaque tranche déclare le sien, quel que soit le type. Il change la raison d'une tranche sans TDD : elle est due à tous les niveaux, mais seulement si la tranche livre du code, les autres n'ayant rien à tester. Il renvoie à l'ADR 0072 la phase TDD appliquée par les hooks, à l'ADR 0073 les niveaux de supervision et qui décide à chacun.

Trois autres ADR contredisaient cette règle et sont remplacés avec elle : le 0012, qui figeait `tdd` dans la spec signée, par le 0076 ; le 0064, qui y figeait la supervision, par le 0073 ; le 0045, qui exemptait de revue un SPIKE sans TDD, par le 0075.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- La conduite d'un chantier, c'est-à-dire tout réglage du projet qui fixe les garanties ou les accords exigés pendant une tranche (aujourd'hui le TDD et la supervision), doit se décider dans son plan, tranche par tranche. La spec ne doit jamais porter un tel réglage. Les préférences de l'utilisateur restent régies par l'ADR 0032.
- Tout chantier, quel que soit son type, doit donc avoir un plan accepté par la CLI (`atelier check-plan`) avant que du code ou des tests ne s'écrivent. Qui valide ce plan suit la table de l'ADR 0073. Le plan d'un EPIC le découpe en chantiers : il ne porte aucune conduite.
- Chaque tranche doit déclarer chaque réglage, y compris dans un chantier à tranche unique. Une déclaration absente ou invalide doit être refusée, jamais remplacée par un défaut. Le TDD ne doit jamais se déduire du type du chantier ; une tranche qui livre du code sans TDD doit en porter la raison.
- La valeur en vigueur pour la tranche en cours doit être écrite par la CLI seule, dans l'en-tête de la spec (ADR 0003), à partir du plan. C'est un état, pas une clause du contrat : son changement n'est pas un amendement au sens de l'ADR 0076.
- En cours de route, un changement ne doit toucher que la tranche en cours ou, pour la supervision seule, la revue du chantier ; le TDD ne change que dans les limites de l'ADR 0072. Ce changement doit se tracer dans `decisions.md`, et le plan garder ce qui était prévu. Une tranche à venir se change dans son entrée du plan. Un écart entre la valeur en vigueur et le plan doit être affiché, jamais corrigé en silence.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, le TDD et la supervision dans la spec : ils se choisissent avant la conception, et changer la supervision impose d'amender un contrat qui n'a pas changé.
- Un niveau de chantier dans la spec, que chaque tranche peut changer : deux endroits diraient la même chose, avec une règle de priorité à connaître.
- Un plan allégé, ou pas de plan, pour les petits chantiers : ce second chemin contournerait un défaut de la conception au lieu de le corriger, et il faudrait une autre place pour la conduite.
- Garder la décision du TDD du chantier à la signature, pour que l'utilisateur en garde la garantie en `minimal` : c'est un choix de réalisation, et le dossier de décisions montre chaque tranche de code sans TDD.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Le cycle est le même pour tous les types : spec, signature, plan, tranches, revue, clôture. Seul l'EPIC diffère.
- Un nouveau réglage de conduite se déclare au plan, par tranche, sans nouveau débat sur sa place.
- Coût : un changement d'une ligne passe aussi par un plan (conséquence négative acceptée).
- Coût : en `minimal`, toutes les tranches peuvent sortir du TDD sans accord préalable ; l'utilisateur ne le voit qu'au dossier de décisions, quand le code est écrit.
- L'ADR 0058 admet qu'une preuve ponctuelle soit nommée « dans sa spec sans plan » : ce cas est sans objet, elle se nomme au plan.
