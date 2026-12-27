# 0036. La supervision se règle par chantier, se fige à la signature, et le relecteur de tests relit les tests à tous les niveaux

- Date : 2026-12-13
- Chantiers d'origine : FEAT-109
- Remplace : 0019
- Remplacée par : 0064
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte

Cet ADR remplace l'ADR 0019. Dans 4 cas sur 5, l'utilisateur ne faisait que relayer « corrige » : l'ADR 0019 (EPIC-68, FEAT-74) a donc laissé régler la place de l'humain dans le cycle par un niveau de supervision, sans toucher aux garanties que l'ADR 0013 lui réserve.

L'ADR 0035 fait exiger chaque relecture prescrite par la CLI ; en `full`, la relecture humaine des tests ne se prouve pas. Cet ADR reprend les règles de l'ADR 0019 et n'en change que le relecteur de tests, lancé à tous les niveaux avec une trace. La ligne « Portée modifiée par : 0019 » de l'ADR 0006 et sa conséquence sur la relecture des tests décrivent l'ancien partage, remplacé ici. Le TDD fixé par l'IA en `minimal` arrive avec ce niveau (EPIC-68, lot 4), qui devra remplacer l'ADR 0006 ; d'ici là, le TDD reste décidé par l'humain. Il abandonne des détails de mise en œuvre (champs de `status`, défaut écrit par `/atelier:new`, clé absente de la configuration par défaut, options du relecteur).

## Décision
- **Trois niveaux**, clé `supervision`, et aucun autre : `full` (le défaut : l'humain intervient sur tout), `light` (la spec, le plan, les décisions, la revue du chantier) et `minimal` (la spec et la revue du chantier). 
- **Résolution** : le niveau doit se résoudre par une seule règle de la CLI (ADR 0026) : le champ `supervision` de la spec, sinon la clé `supervision` de `.claude/atelier.json` (défaut du projet), sinon `full`. Un champ vide vaut « non déclaré ». Une valeur invalide (hors des trois, casse comprise, ou qui n'est pas du texte) est une erreur et ne doit jamais se replier sur un défaut : `check-spec` la signale (`sign` refuse), `status` donne un niveau `null` et le problème. Une spec valide garde son niveau avec une configuration invalide, qui reste signalée.
- **Un EPIC n'a pas de niveau** : y déclarer une valeur non vide est une erreur, ses enfants n'en héritent pas, il se traite comme en `full`.
- **Figé à la signature** : `atelier sign` écrit le niveau résolu dans un champ resté vide, et la question de signature doit l'annoncer ; ensuite il ne doit changer que par un amendement (ADR 0012). Les skills s'arrêtent sur un niveau `null` plutôt que d'en supposer un.
- **Visible** : `atelier status --json` expose le niveau, son problème et `nextCommand` (la commande d'étape à lancer) ; `status`, le démarrage de session et le bandeau affichent le niveau, ou « supervision invalide ».
- **Qui décide quoi**. Principe : ce qui affaiblit une garantie ou change le contrat revient à l'humain ; ce qui la renforce ou la reformule, à l'agent.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d'un ADR, clôture (ADR 0013) | humain | humain | humain |
| Amender la spec | humain | humain | humain (avec l'acceptation d'un ADR, seuls arrêts en cours de route) |
| Validation du plan, dont le TDD de chaque tranche | humain | humain | IA ; une tranche sans TDD qui modifie du code est inscrite aux décisions |
| Modifier ou retirer une assertion figée | humain | humain | IA, inscrite au dossier de décisions |
| Ajouter un test, reformuler un test sans changer ses assertions | humain | IA | IA |
| Relecture des tests avant leur gel | relecteur de tests, puis humain ; les corrections directes du relecteur sont soumises à l'humain | relecteur de tests ; ses points suivent les lignes des points de revue | relecteur de tests ; ses points suivent les lignes des points de revue |
| Point de l'overfit-checker | humain | comme un point de revue (lignes ci-dessous) | comme un point de revue (lignes ci-dessous) |
| Validation du commit d'une tranche, `build` | humain | IA si aucun point n'attend l'humain | IA |
| Écart au plan en cours de tranche | humain | IA, consigné ; humain s'il touche le périmètre ou le TDD | IA, inscrit au dossier de décisions |
| Point de revue « à discuter » : correction directe | humain | IA | IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) | humain | humain | IA, inscrite au dossier de décisions |
| Point bloquant | humain | humain | IA décide comment le corriger ; tout autre traitement est inscrit au dossier de décisions |
| Validation d'une revue de tranche | humain | IA si aucun point n'attend l'humain | IA |
| Validation de la revue du chantier | humain | humain | humain, sur le dossier de décisions présenté avant la validation, décisions de cette revue comprises |

- **Relecteur de tests** : à tous les niveaux, un sous-agent en lecture seule, `test-reviewer`, doit relire les tests avant leur gel. En `light` et `minimal`, il remplace l'utilisateur ; en `full`, il ne le remplace pas : l'utilisateur relit les tests après lui, et chaque correction directe du relecteur lui est soumise comme une décision.
  - Il cherche l'assertion qui vérifie chaque AC et ses cas limites : tous les AC de la tranche au premier gel, ceux que vise la réouverture au regel.
  - `/atelier:write-tests` le lance **une fois**, avec les tests nouveaux (seuls corrigeables) et, au regel, la raison de la réouverture.
  - Il classe chaque point : **correction directe** (la correction ajoute ou renforce un test), **décision**, **information** ; dans le doute, décision. Une correction qui touche la spec, un test figé ou une interface publique est d'office une décision. La skill peut relever un point vers « décision », **jamais l'abaisser**. Seule exception : le retrait d'une preuve ponctuelle nommée au plan ou à la spec n'est ni signalé ni soumis à décision.
  - En `light` et `minimal`, la skill fait les corrections directes sans question, ne sollicite l'utilisateur que pour les décisions, puis gèle sans lui demander de relire. En `full`, elle lui soumet aussi les corrections directes, et il relit ensuite les tests avant le gel. Toute correction faite repasse par la vérification « échoue pour la bonne raison », **sans relancer le relecteur**. À tous les niveaux, les décisions qui changent quelque chose sont consignées dans `decisions.md`, en `full` aussi une correction directe refusée, et les informations sont rapportées sans arrêt.
  - **Il n'a ni bloquant ni identifiant de point.** Son passage laisse une trace, sans son contenu, que le gel des tests exige (ADR 0035).
- **Relecture humaine des tests** : en `full` seulement, après le relecteur de tests. L'ADR 0013 (« oui » explicite pour la signature, l'amendement, l'acceptation d'un ADR et la clôture) est inchangé.

## Alternatives rejetées
- Un niveau tiré du type de chantier : le niveau dit une confiance, pas la nature du travail.
- Un défaut `light` : alléger doit rester un choix.
- Hériter du niveau de l'EPIC parent : un EPIC n'implémente rien, et chaque enfant a sa propre confiance à régler.
- En `full`, appliquer les corrections directes du relecteur de tests sans les soumettre : `full` deviendrait `light` pour les ajouts de tests.
- Un repli sur le défaut quand la valeur est invalide : une faute de frappe changerait le niveau en silence.
- Un niveau qui suit la configuration après signature : changer la configuration rejouerait la supervision d'un chantier en cours.
- Un relecteur de tests qui bloque ou numérote ses points : il ferait doublon avec le reviewer.
- Relancer le relecteur après les corrections : boucle sans fin ; la vérification « échoue pour la bonne raison » suffit.
- La relecture humaine des tests à tous les niveaux : `light` et `minimal` seraient sans effet sur les tests.
- En `full`, garder l'utilisateur comme seul relecteur des tests (ADR 0019) : sa relecture ne se prouve pas, et le niveau le plus exigeant serait le seul où elle peut être sautée sans signal.

## Conséquences
- Le niveau se lit en un endroit ; un programme suit le cycle par `nextCommand`.
- En `light` et `minimal`, la qualité des tests repose sur un seul relecteur, un agent. Une assertion ajoutée au milieu d'un test existant échappe au gel, qui compare des lignes : le reviewer la signale.
- Limite : la table s'applique par des consignes de skills (ADR 0004) ; le champ figé et la configuration sont protégés par la garde (ADR 0004), qui refuse leur écriture par l'agent ; la trace du relecteur de tests est exigée par `freeze-tests`. En `full`, la relecture humaine qui suit le relecteur reste une consigne de skill, sans trace.
