# 0064. La supervision se règle par chantier, se fige à la signature, et sa table dit qui décide

- Date :
- Chantiers d'origine : FEAT-82
- Remplace : 0036
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Cet ADR remplace l'ADR 0036, dont il reprend les règles. L'ADR 0036 se contredisait : sa table confie à l'IA, en `minimal`, les décisions du relecteur de tests, alors que son texte les renvoyait à l'utilisateur en `light` comme en `minimal`. La table prévaut.

Il y intègre ce que l'ADR 0036 laissait à venir : le TDD d'une tranche décidé par l'IA en `minimal` (ADR 0063), le dossier de décisions, et l'effet des preuves ponctuelles (ADR 0058) sur la table. Les renvois à l'ADR 0036 dans les ADR en vigueur, dont le 0058, valent pour celui-ci.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- **Trois niveaux**, clé `supervision`, et aucun autre : `full` (le défaut : l'humain intervient sur tout), `light` (la spec, le plan, les décisions, la revue du chantier) et `minimal` (la spec et la revue du chantier).
- **Résolution** : le niveau doit se résoudre par une seule règle de la CLI (ADR 0026) : le champ `supervision` de la spec, sinon la clé `supervision` de `.claude/atelier.json` (défaut du projet), sinon `full`. Un champ vide vaut « non déclaré ». Une valeur invalide (hors des trois, casse comprise, ou qui n'est pas du texte) est une erreur et ne doit jamais se replier sur un défaut : `check-spec` la signale (`sign` refuse), `status` donne un niveau `null` et le problème. Une spec valide garde son niveau avec une configuration invalide, qui reste signalée.
- **Un EPIC n'a pas de niveau** : y déclarer une valeur non vide est une erreur, ses enfants n'en héritent pas, il se traite comme en `full`.
- **Figé à la signature** : `atelier sign` écrit le niveau résolu dans un champ resté vide, et la question de signature doit l'annoncer ; ensuite il ne doit changer que par un amendement (ADR 0012). Les skills s'arrêtent sur un niveau `null` plutôt que d'en supposer un.
- **Visible** : `atelier status --json` expose le niveau, son problème et `nextCommand` (la commande d'étape à lancer) ; `status`, le démarrage de session et le bandeau affichent le niveau, ou « supervision invalide ».
- **Qui décide quoi**. Principe : ce qui affaiblit une garantie ou change le contrat revient à l'humain ; ce qui la renforce ou la reformule, à l'agent.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d'un ADR, clôture (ADR 0013) | humain | humain | humain |
| Amender la spec | humain | humain | humain |
| TDD du chantier (ADR 0063) | humain | humain | humain |
| Validation du plan, dont le TDD de chaque tranche et les preuves ponctuelles | humain | humain | IA ; une tranche sans TDD qui modifie du code et chaque preuve nommée sont inscrites au dossier de décisions |
| Modifier ou retirer une assertion figée, hors preuve ponctuelle nommée | humain | humain | IA, inscrite au dossier de décisions |
| Ajouter un test, reformuler un test sans changer ses assertions | humain | IA | IA |
| Relecture des tests avant leur gel | relecteur de tests, puis humain, corrections directes comprises | relecteur de tests ; ses points comme ceux d'une revue | relecteur de tests ; ses points comme ceux d'une revue |
| Point de l'overfit-checker | humain | comme un point de revue | comme un point de revue |
| Validation du commit d'une tranche, `build` | humain | IA si aucun point n'attend l'humain | IA |
| Écart au plan en cours de tranche | humain | IA, consigné ; humain s'il touche le périmètre ou le TDD | IA, inscrit au dossier de décisions |
| Point de revue « à discuter » : correction directe | humain | IA | IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) | humain | humain | IA, inscrite au dossier de décisions |
| Point bloquant | humain | humain | IA décide comment le corriger ; tout autre traitement est inscrit au dossier de décisions |
| Validation d'une revue de tranche | humain | IA si aucun point n'attend l'humain | IA |
| Validation de la revue du chantier | humain | humain | humain, sur le dossier de décisions présenté avant la validation, décisions de cette revue comprises |
| Faire ou non la revue facultative d'un SPIKE sans TDD | humain | humain | humain |

- **Dossier de décisions** : en `minimal`, toute décision que l'IA prend à la place de l'utilisateur doit être consignée, attribuée à l'IA et présentée à l'utilisateur avant qu'il valide la revue du chantier. Une entrée que la CLI ne sait pas lire ou attribuer doit y figurer avec ce défaut, jamais être omise. Une décision de l'IA ne doit jamais être transmise à un agent comme une décision de l'utilisateur.
- **Preuve ponctuelle** (définie par l'ADR 0058) : la nommer dans un plan ou une spec validés est la décision que demande la table pour retirer une assertion figée. L'utilisateur donne en plus son accord à la réouverture en `full` ; elle est seulement annoncée en `light` et `minimal`. La CLI lit ces noms pour le seul dossier de décisions ; la revue répond toujours de la règle.
- **Relecteur de tests** : à tous les niveaux, un sous-agent en lecture seule, `test-reviewer`, doit relire les tests avant leur gel. En `light` et `minimal`, il remplace l'utilisateur ; en `full`, l'utilisateur relit les tests après lui.
  - Il cherche l'assertion qui vérifie chaque AC et ses cas limites : tous les AC de la tranche au premier gel, ceux que vise la réouverture au regel.
  - `/atelier:write-tests` le lance **une fois**, avec les tests nouveaux (seuls corrigeables) et, au regel, la raison de la réouverture.
  - Il classe chaque point : **correction directe** (la correction ajoute ou renforce un test), **décision**, **information** ; dans le doute, décision. Une correction qui touche la spec, un test figé ou une interface publique est d'office une décision. La skill peut relever un point vers « décision », **jamais l'abaisser**. Seule exception : le retrait d'une preuve ponctuelle nommée n'est ni signalé ni soumis à décision.
  - En `light` et `minimal`, la skill fait les corrections directes sans question, puis gèle sans demander à l'utilisateur de relire. Les décisions reviennent à l'utilisateur en `light`, à l'IA en `minimal`, qui les consigne. En `full`, la skill soumet aussi les corrections directes à l'utilisateur, qui relit ensuite les tests avant le gel. Toute correction faite repasse par la vérification « échoue pour la bonne raison », **sans relancer le relecteur**. À tous les niveaux, les décisions qui changent quelque chose sont consignées dans `decisions.md`, en `full` aussi une correction directe refusée, et les informations sont rapportées sans arrêt.
  - **Il n'a ni bloquant ni identifiant de point.** Son passage laisse une trace, sans son contenu, que le gel des tests exige (ADR 0035).

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Un niveau tiré du type de chantier : le niveau dit une confiance, pas la nature du travail.
- Un défaut `light` : alléger doit rester un choix.
- Un repli sur le défaut quand la valeur est invalide : une faute de frappe changerait le niveau en silence.
- Un niveau qui suit la configuration après signature : changer la configuration rejouerait la supervision d'un chantier en cours.
- Un relecteur de tests qui bloque ou numérote ses points : il ferait doublon avec le reviewer.
- En `full`, garder l'utilisateur comme seul relecteur des tests (ADR 0019) : sa relecture ne se prouve pas, et le niveau le plus exigeant serait le seul où elle peut être sautée sans signal.
- Garder l'ADR 0036 et noter dans un journal que la table prévaut : la règle en vigueur resterait fausse pour qui la lit.
- En `minimal`, omettre du dossier ce que la CLI ne sait pas lire : une décision mal consignée deviendrait silencieuse, là où la garantie baisse.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Le niveau se lit en un endroit ; un programme suit le cycle par `nextCommand`.
- En `light` et `minimal`, la qualité des tests repose sur un seul relecteur, un agent. Une assertion ajoutée au milieu d'un test existant échappe au gel, qui compare des lignes : le reviewer la signale.
- Limite : la table s'applique par des consignes de skills (ADR 0004) ; le champ figé et la configuration sont protégés par la garde (ADR 0004), qui refuse leur écriture par l'agent ; la trace du relecteur de tests est exigée par `freeze-tests`.
- En `minimal`, l'utilisateur découvre les décisions de l'IA à la revue du chantier : en contester une peut faire reprendre du code déjà écrit (conséquence négative acceptée).
- Le dossier ne montre que ce qui est consigné ou visible dans git : une assertion neutralisée par des lignes ajoutées, ou un point cité nulle part, lui échappe ; la revue en répond.
