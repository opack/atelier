# 0073. La supervision a trois niveaux, et une seule table dit qui décide à chacun

- Date : 2026-12-27
- Chantiers d'origine : FEAT-147
- Remplace : 0064
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0064 réglait la supervision par chantier, dans la spec, et la figeait à la signature. L'ADR 0071 place désormais ce réglage au plan, tranche par tranche. Cet ADR remplace l'ADR 0064 et en reprend : les trois niveaux, l'erreur sur une valeur invalide, l'absence de niveau pour un EPIC, l'affichage, le principe et la table, le dossier de décisions, l'effet des preuves ponctuelles.

Il change le dossier, présenté à tout niveau dès qu'il porte une décision de l'IA ou une entrée illisible, et la preuve ponctuelle, nommée au plan seul. Il ajoute le niveau de la revue du chantier, l'accord de l'humain sur tout écart de niveau et la règle du plus strict entre deux tranches.

Il en abandonne : le champ de la spec, le niveau figé à la signature, et les lignes de la table sur le TDD du chantier et sur la revue facultative d'un SPIKE, qui n'existent plus. Il renvoie à l'ADR 0074 le relecteur de tests. Les renvois aux ADR 0019, 0036 et 0064 dans les ADR en vigueur valent pour celui-ci, et pour l'ADR 0074 quand ils portent sur le relecteur de tests.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- **Trois niveaux**, et aucun autre, du plus strict au plus souple : `full` (l'humain intervient sur tout), `light` (la spec, le plan, les décisions, la revue du chantier) et `minimal` (la spec et la revue du chantier).
- **Quel niveau s'applique** : une tranche suit le niveau en vigueur (ADR 0071), de l'écriture des tests à la validation de sa revue. La conception suit le niveau souhaité, résolu par une seule règle de la CLI (ADR 0026) : l'argument de l'utilisateur, sinon la clé `supervision` de `.claude/atelier.json`, sinon `full`. Ce niveau souhaité ne doit pas être conservé : le plan le traduit tranche par tranche. La revue du chantier, qui n'appartient à aucune tranche, doit suivre le niveau le plus strict déclaré au plan, sauf changement décidé par l'utilisateur pendant cette revue (ADR 0071) ; un changement fait pendant une tranche n'y compte pas.
- **Valeur invalide** (hors des trois, casse comprise) : c'est une erreur, qui ne doit jamais se replier sur un défaut. Les skills doivent s'arrêter plutôt que de supposer un niveau. Une clé `supervision` invalide dans la configuration ne doit rien changer à une tranche dont le niveau en vigueur est valide : elle reste signalée, et n'arrête que la résolution du niveau souhaité sans argument.
- **Un EPIC n'a pas de niveau** : lui en donner un est une erreur, ses enfants n'en héritent pas, il se traite comme en `full`.
- **Visible** : `atelier status`, le démarrage de session et le bandeau doivent afficher le niveau en vigueur, ou « supervision invalide ». `atelier status --json` doit exposer ce niveau, son problème et la commande d'étape à lancer (`nextCommand`).
- **Qui décide quoi**. Principe : ce qui affaiblit une garantie ou change le contrat revient à l'humain ; ce qui la renforce ou la reformule, à l'agent. En `minimal`, l'IA décide aussi du reste, sauf là où la table garde l'humain.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d'un ADR, clôture (ADR 0013) | humain | humain | humain |
| Amender la spec | humain | humain | humain ; seuls autres arrêts avant la revue du chantier : acceptation d'un ADR, écart ou changement de niveau, écart au plan qui touche une tranche plus stricte |
| Tranche dont le niveau s'écarte du niveau souhaité, ou changement de niveau en cours de route, plus strict ou plus souple | humain | humain | humain ; l'IA peut le proposer |
| Validation du plan, dont le TDD de chaque tranche et les preuves ponctuelles | humain | humain | IA ; une tranche sans TDD qui modifie du code et chaque preuve nommée sont inscrites au dossier |
| Modifier ou retirer une assertion figée, hors retrait d'une preuve ponctuelle nommée | humain | humain | IA, inscrite au dossier |
| Ajouter un test, reformuler un test sans changer ses assertions | humain | IA | IA |
| Relecture des tests avant leur gel | relecteur de tests, puis humain, corrections directes comprises | relecteur de tests ; ses points comme ceux d'une revue | comme en `light` |
| Point de l'overfit-checker | humain | comme un point de revue | comme en `light` |
| Validation du commit d'une tranche, `build` | humain | IA si aucun point n'attend l'humain | IA |
| Écart au plan en cours de tranche | humain | IA, consigné ; humain s'il touche le périmètre, le TDD ou une preuve ponctuelle | IA, inscrit au dossier |
| Point de revue « à discuter » : correction directe | humain | IA | IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) | humain | humain | IA, inscrite au dossier |
| Point bloquant | humain | humain | IA décide comment le corriger ; tout autre traitement est inscrit au dossier |
| Validation d'une revue de tranche | humain | IA si aucun point n'attend l'humain | IA |
| Validation de la revue du chantier, ou de la revue unique d'un chantier à tranche unique | humain | humain | humain, sur le dossier de décisions présenté avant la validation, décisions de cette revue comprises |

- **Écart au plan qui touche une autre tranche** (découpage, périmètre, critères, TDD) : il doit suivre le plus strict du niveau en cours et de celui de la tranche touchée. À une reconception, le niveau souhaité tient lieu de niveau en cours. Une tranche ajoutée suit le niveau en cours ; lui en donner un autre est un écart de niveau, qui revient à l'humain.
- **Dossier de décisions** : à tout niveau, une décision que l'IA prend seule et que la table dit consignée ou inscrite doit être consignée et lui être attribuée. Le dossier doit être présenté à l'utilisateur avant qu'il valide la revue du chantier quand celle-ci est en `minimal` et, à tout niveau, dès qu'il contient une décision attribuée à l'IA ou une entrée illisible. Une entrée que la CLI ne sait pas lire ou attribuer doit y figurer avec ce défaut, jamais être omise. Une décision de l'IA ne doit jamais être transmise à un agent comme une décision de l'utilisateur.
- **Preuve ponctuelle** (définie par l'ADR 0058) : la nommer dans un plan validé est la décision que demande la table pour retirer une assertion figée. L'utilisateur donne en plus son accord à la réouverture en `full` ; elle est seulement annoncée en `light` et `minimal`. La CLI lit ces noms pour le seul dossier de décisions ; la revue répond toujours de la règle.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, un niveau par chantier figé à la signature : une tranche délicate impose son niveau à toutes les autres, ou l'inverse.
- Un niveau tiré du type de chantier : le niveau dit une confiance, pas la nature du travail.
- Un défaut `light` : alléger doit rester un choix.
- Un repli sur le défaut quand la valeur est invalide : une faute de frappe changerait le niveau en silence.
- Laisser l'IA durcir seule un niveau, ou l'assouplir jusqu'à un plafond : un seul principe suffit, l'IA ne change jamais sa propre supervision.
- Conserver le niveau souhaité au plan : une fois traduit tranche par tranche, il ne sert plus qu'à contredire le plan.
- En `minimal`, omettre du dossier ce que la CLI ne sait pas lire : une décision mal consignée deviendrait silencieuse.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- En `minimal`, l'utilisateur découvre les décisions de l'IA à la revue du chantier : en contester une peut faire reprendre du code déjà écrit (conséquence négative acceptée).
- Coût : une seule tranche en `full` suffit à mettre la revue du chantier en `full`.
- Limite : la table s'applique par des consignes de skills (ADR 0004) ; la garde refuse seulement que l'agent écrive le niveau en vigueur ou la configuration.
- Le dossier ne montre que ce qui est consigné ou visible dans git : une assertion neutralisée par des lignes ajoutées, ou un point cité nulle part, lui échappe ; la revue en répond.
