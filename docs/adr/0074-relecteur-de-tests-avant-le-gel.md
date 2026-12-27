# 0074. Un relecteur relit les tests avant leur gel, à tous les niveaux de supervision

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
Les tests figés servent de preuve : un test qui ne vérifie pas son critère fausse tout ce qui suit. L'ADR 0064 portait cette règle à côté de la table de supervision, alors que l'une peut changer sans l'autre. L'ADR 0073 le remplace pour la table ; celui-ci énonce, sans la changer, la règle du relecteur de tests.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
À tous les niveaux de supervision, un sous-agent en lecture seule, `test-reviewer`, doit relire les tests avant leur gel.

- Il cherche l'assertion qui vérifie chaque AC et ses cas limites : tous les AC de la tranche au premier gel, ceux que vise la réouverture au regel.
- `/atelier:write-tests` le lance **une fois**, avec les tests nouveaux (seuls corrigeables) et, au regel, la raison de la réouverture.
- Il classe chaque point : **correction directe** (la correction ajoute ou renforce un test), **décision**, **information** ; dans le doute, décision. Une correction qui touche la spec, un test figé ou une interface publique est d'office une décision. La skill peut relever un point vers « décision », **jamais l'abaisser**. Seule exception : le retrait d'une preuve ponctuelle nommée n'est ni signalé ni soumis à décision.
- Qui décide de chaque point, et si l'utilisateur relit ensuite les tests, suit la table de l'ADR 0073. Toute correction faite repasse par la vérification « échoue pour la bonne raison », **sans relancer le relecteur**. À tous les niveaux, les décisions qui changent quelque chose sont consignées dans `decisions.md` ; en `full`, une correction directe refusée l'est aussi ; en `minimal`, toutes les décisions le sont, même sans effet (ADR 0073). Les informations sont rapportées sans arrêt.
- **Il n'a ni bloquant ni identifiant de point.** Son passage laisse une trace, sans son contenu, que le gel des tests exige (ADR 0035).

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, cette règle énoncée dans le même ADR que la table de supervision : l'une ne peut pas changer sans réécrire l'autre.
- En `full`, garder l'utilisateur comme seul relecteur des tests : sa relecture ne se prouve pas, et le niveau le plus exigeant serait le seul où elle peut être sautée sans signal.
- Un relecteur qui bloque ou numérote ses points : il ferait doublon avec le reviewer.
- Relancer le relecteur après chaque correction : une boucle sans fin prévisible, chaque passage trouvant un cas de plus.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- En `light` et `minimal`, la qualité des tests repose sur un seul relecteur, un agent (conséquence négative acceptée).
- Une assertion ajoutée au milieu d'un test existant échappe au gel, qui compare des lignes : le reviewer la signale.
- Limite : en `full`, la relecture humaine des tests reste une consigne de skill, sans trace.
- Limite : une correction issue d'une décision, qui peut modifier un test figé, est gelée sans nouveau passage du relecteur ; la vérification de l'échec et la revue de la tranche en répondent.
