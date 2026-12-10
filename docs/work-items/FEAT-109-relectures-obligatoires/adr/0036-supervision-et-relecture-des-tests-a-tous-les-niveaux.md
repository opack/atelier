# 0036. La supervision se règle par chantier, se fige à la signature, et le relecteur de tests relit les tests à tous les niveaux

- Date :
- Chantiers d'origine : FEAT-109
- Remplace : 0019
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte

L'ADR 0019 (EPIC-68, FEAT-74) laisse régler la place de l'humain dans le cycle par un niveau de supervision, sans toucher aux garanties que l'ADR 0013 lui réserve : dans 4 cas sur 5, l'utilisateur ne faisait que relayer « corrige ».

L'ADR 0035 fait exiger chaque relecture prescrite par la CLI. En `full`, la relecture humaine des tests ne se prouve pas. Cet ADR reprend les règles de l'ADR 0019 et n'en change que le relecteur de tests, lancé à tous les niveaux avec une trace. Il abandonne les mentions propres aux lots d'EPIC-68 et des détails de mise en œuvre, qui ne sont pas des règles : les noms des champs exposés par `status`, l'écriture du défaut par `/atelier:new` à l'ouverture, les options de modèle et d'effort du relecteur.

## Décision
- **Trois niveaux**, clé `supervision` : `full` (le défaut : l'humain intervient sur tout), `light` (la spec, le plan, les décisions, la revue du chantier) et `minimal` (la spec et la revue du chantier). 
- **Résolution**, par une seule règle de la CLI (ADR 0026) : le champ `supervision` de la spec, sinon la clé `supervision` de `.claude/atelier.json`, sinon `full`. Un champ vide vaut « non déclaré ». Une valeur hors des trois (la casse compte), ou une valeur de configuration qui n'est pas du texte, est une erreur, jamais un repli : `check-spec` la signale (`sign` refuse), et `status` répond avec un niveau `null` et le texte du problème. Une spec valide garde son niveau avec une configuration invalide, qui reste signalée.
- **Un EPIC n'a pas de niveau** : y déclarer une valeur est une erreur, ses enfants n'en héritent pas, il se traite comme en `full`.
- **Figé à la signature** : `atelier sign` écrit le niveau résolu dans un champ resté vide ; ensuite il ne change que par un amendement (ADR 0012). Les skills s'arrêtent sur un niveau `null` plutôt que d'en supposer un.
- **Clé de configuration** : `supervision` dans `.claude/atelier.json`, défaut du projet, absente de la configuration par défaut.
- **Visible** : `atelier status --json` expose le niveau, son problème éventuel et `nextCommand` (la commande d'étape à lancer) ; `status`, le démarrage de session et le bandeau affichent le nom du niveau, ou « supervision invalide ».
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
| Validation de la revue du chantier | humain | humain | humain, sur le dossier de décisions, décisions de cette revue comprises |

- **Relecteur de tests** : à tous les niveaux, un sous-agent en lecture seule, `test-reviewer`, doit relire les tests avant leur gel. En `light` et `minimal`, il remplace l'utilisateur ; en `full`, il ne le remplace pas : l'utilisateur relit les tests après lui, et chaque correction directe du relecteur lui est soumise comme une décision.
  - Il cherche l'assertion qui vérifie chaque AC et ses cas limites, pas la présence d'un test : chaque AC de la tranche au premier gel, au regel ceux que vise la réouverture.
  - `/atelier:write-tests` le lance **une fois**, avec la liste des tests nouveaux, les seuls qu'une correction peut toucher, et, au regel, la raison de la réouverture.
  - Il classe chaque point : **correction directe** (la correction ajoute ou renforce un test), **décision**, **information** ; dans le doute, décision. Une correction qui touche la spec, un test figé ou une interface publique est d'office une décision. La skill peut relever un point vers « décision », **jamais l'abaisser**, sauf le retrait d'une preuve ponctuelle nommée au plan ou à la spec, ni signalé ni soumis à décision.
  - En `light` et `minimal`, la skill fait les corrections directes sans question, les repasse par la vérification « échoue pour la bonne raison » **sans relancer le relecteur**, ne sollicite l'utilisateur que pour les décisions, consignées dans `decisions.md` quand elles changent quelque chose, puis gèle sans demander à l'utilisateur de relire. En `full`, elle soumet toutes ses propositions à l'utilisateur, repasse la même vérification sur celles qu'il retient, et l'utilisateur relit ensuite les tests avant le gel. À tous les niveaux, les informations sont rapportées sans arrêt.
  - **Il n'a ni bloquant ni identifiant de point.** Un défaut grave qui se corrige en ajoutant ou en renforçant un test est une correction directe. Son passage laisse une trace, sans son contenu, que le gel des tests exige (ADR 0035) ; ses corrections se voient dans les tests figés, ses décisions dans `decisions.md`.
- **Portée de l'ADR 0006 modifiée** : le TDD reste décidé par l'humain tranche par tranche, mais la relecture humaine des tests avant gel est limitée à `full`, où elle s'ajoute à celle du relecteur de tests. L'ADR 0013 est inchangé : signature, amendement, acceptation d'un ADR et clôture restent un « oui » explicite de l'utilisateur à tous les niveaux.

## Alternatives rejetées
- Un niveau tiré du type de chantier : le niveau dit une confiance, pas la nature du travail.
- Un défaut `light` : l'allègement doit rester un choix.
- Un repli sur le défaut quand la valeur est invalide : une faute de frappe changerait le niveau sans que personne le voie.
- Un niveau qui suit la configuration après signature : changer la configuration rejouerait la supervision d'un chantier en cours.
- Un relecteur de tests qui bloque ou numérote ses points : il ferait doublon avec le reviewer.
- Relancer le relecteur après les corrections : la boucle serait sans fin, et la vérification « échoue pour la bonne raison » suffit.
- Laisser le relecteur modifier les tests : une correction doit passer par la skill et par la vérification.
- La relecture humaine des tests à tous les niveaux : `light` et `minimal` seraient sans effet sur les tests.
- En `full`, garder l'utilisateur comme seul relecteur des tests (ADR 0019) : sa relecture ne se prouve pas, et le niveau le plus exigeant serait le seul dont la relecture des tests peut être sautée sans que rien ne le signale.

## Conséquences
- Le niveau se lit en un endroit, et un programme suit le cycle par `nextCommand`.
- En `light` et `minimal`, la qualité des tests repose sur un seul relecteur, un agent. Une assertion ajoutée au milieu d'un test existant échappe au gel, qui compare des lignes : le reviewer la signale.
- Limite : la table s'applique par des consignes de skills (ADR 0004) ; seuls le champ figé, la configuration et la trace du relecteur de tests sont tenus par la CLI.
- En `full`, la relecture des tests coûte un passage du relecteur en plus de celle de l'utilisateur, qui reçoit ses corrections à trancher.
