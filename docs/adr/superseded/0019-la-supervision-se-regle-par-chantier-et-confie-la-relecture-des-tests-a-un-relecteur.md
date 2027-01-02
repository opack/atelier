# 0019. La supervision se règle par chantier, se fige à la signature, et confie la relecture des tests à un relecteur en `light` et `minimal`

- Date : 2026-12-07
- Chantiers d'origine : EPIC-68, FEAT-74
- Remplacée par : 0036

## Contexte
Mesure sur les revues de ce dépôt (EPIC-68, 2026-12-03) : 427 points de revue, dont 79 % traités par « corrigé ». L'utilisateur ne fait, dans 4 cas sur 5, que relayer « corrige » : la vigilance s'use et les chantiers en parallèle deviennent impossibles. La méthode doit laisser régler la place de l'humain dans le cycle, sans toucher aux garanties que l'ADR 0013 lui réserve.

Le lot 1 d'EPIC-68 (FEAT-74) pose le niveau de supervision : déclaré, résolu par une seule règle, visible, figé à la signature. Il le fait agir à un seul endroit, la relecture des tests avant leur gel, l'affaiblissement le plus fort de l'EPIC, d'où cet ADR dès ce lot. Les lots suivants (classement des points de revue, autopilot, délégation de `minimal`) s'appuient sur lui.

## Décision
- **Trois niveaux**, clé `supervision` : `full` (supervision complète, le défaut : l'humain intervient sur tout, comme avant la supervision réglable), `light` (supervision légère : la spec, le plan, les décisions, la revue du chantier) et `minimal` (supervision minimale : la spec et la revue du chantier). Dans ce lot, `light` et `minimal` ne diffèrent de `full` que par la relecture des tests ; le reste de la table ci-dessous s'applique au fil des lots suivants.
- **Résolution**, par une seule règle de la CLI (ADR 0002) : le champ `supervision` de la spec, sinon la clé `supervision` de `.claude/atelier.json`, sinon `full`. Le défaut est le niveau qui met le plus l'humain dans la boucle : la mise à jour ne change rien, et l'allègement se choisit, par projet ou par chantier. Un champ vide vaut « non déclaré ». Une valeur hors des trois (la casse compte), ou une valeur de configuration qui n'est pas du texte, est une erreur, jamais un repli : `check-spec` la signale (ce qui fait refuser `sign`), et `status` répond quand même, avec un niveau `null` et le texte du problème, pour que le bandeau et les hooks continuent de fonctionner. Une spec valide garde son niveau avec une configuration invalide, qui reste signalée.
- **Un EPIC n'a pas de niveau** : le champ ne s'y applique pas (y déclarer une valeur non vide est une erreur), ses enfants n'en héritent pas, et il se traite comme en `full`.
- **Figé à la signature** : `atelier sign` écrit le niveau résolu dans un champ resté vide ; `/atelier:new` écrit le défaut du projet dès l'ouverture, `/atelier:sign` l'annonce dans sa question. Ensuite il ne change que par un amendement (ADR 0012), et la garde refuse déjà l'écriture de `.claude/atelier.json` par l'agent. Les skills `new`, `sign` et `write-tests` s'arrêtent sur un niveau `null` plutôt que d'en supposer un.
- **Clé de configuration** : `supervision` dans `.claude/atelier.json`, défaut du projet. Elle n'est pas dans la configuration par défaut : son absence se distingue d'une valeur invalide.
- **Visible** : `atelier status --json` expose `workItem.supervision` et `workItem.supervisionProblem`, et, au premier niveau, `nextCommand` (la commande d'étape à lancer maintenant, pour qu'un programme suive le cycle sans lire le libellé `nextStep`). Le texte de `status`, le message de démarrage de session et le bandeau affichent le nom du niveau (termes pris dans `VOCABULARY`), ou « supervision invalide ».
- **Qui décide quoi**, table d'EPIC-68. Principe : ce qui affaiblit une garantie ou change le contrat revient à l'humain ; ce qui la renforce ou la reformule revient à l'agent.

| Sujet | `full` | `light` | `minimal` |
|---|---|---|---|
| Signature de la spec, acceptation d'un ADR, clôture (ADR 0013) | humain | humain | humain |
| Amender la spec | humain | humain | humain (avec l'acceptation d'un ADR, seuls arrêts en cours de route) |
| Validation du plan, dont le TDD de chaque tranche | humain | humain | IA ; une tranche sans TDD qui modifie du code est inscrite au dossier de décisions |
| Modifier ou retirer une assertion figée | humain | humain | IA, inscrite au dossier de décisions |
| Ajouter un test, reformuler un test sans changer ses assertions | humain | IA | IA |
| Relecture des tests avant leur gel | humain, seul, sans relecteur de tests | relecteur de tests ; ses points suivent les lignes des points de revue | relecteur de tests ; ses points suivent les lignes des points de revue |
| Point de l'overfit-checker | humain | comme un point de revue (lignes ci-dessous) | comme un point de revue (lignes ci-dessous) |
| Validation du commit d'une tranche, `build` | humain | IA si aucun point n'attend l'humain | IA |
| Écart au plan en cours de tranche | humain | IA, consigné ; humain s'il touche le périmètre ou le TDD d'une tranche | IA, inscrit au dossier de décisions |
| Point de revue « à discuter » : correction directe | humain | IA | IA |
| Point de revue « à discuter » : décision (compromis, périmètre, report, exception, écarté) | humain | humain | IA, inscrite au dossier de décisions |
| Point bloquant | humain | humain | IA décide comment le corriger ; tout autre traitement (écarté, exception, reporté, requalifié) est inscrit au dossier de décisions |
| Validation d'une revue de tranche | humain | IA si aucun point n'attend l'humain | IA |
| Validation de la revue du chantier | humain | humain | humain, sur le dossier de décisions présenté avant la validation, décisions de cette revue comprises |

  Les lignes sur les points de revue, le plan, les écarts, le dossier de décisions et la validation par l'IA sont livrées par les lots 2 à 4 d'EPIC-68 ; ce lot ne livre que la ligne de la relecture des tests.
- **Relecteur de tests** : en `light` et `minimal`, un sous-agent en lecture seule, `test-reviewer`, relit les tests avant leur gel à la place de l'utilisateur ; en `full`, il n'est pas lancé et l'utilisateur reste le seul relecteur. Les tests ont ainsi une seule relecture à chaque niveau : le relecteur remplace l'humain, il ne s'y ajoute pas.
  - Il cherche l'assertion qui vérifie chaque AC et ses cas limites, jamais la simple présence d'un test. Périmètre : chaque AC de la tranche au premier gel ; au regel après une réouverture, les AC que vise la raison de la réouverture.
  - `/atelier:write-tests` le lance **une fois**, avec la liste des tests nouveaux, les seuls qu'une correction peut toucher, et, au regel, la raison de la réouverture (ses arguments ou l'entrée « tests rouverts » de la spec). Ses arguments ne règlent ni le modèle ni l'effort du relecteur : `atelier agent-settings test-reviewer` est lancé sans `--args`. Son modèle et son effort se règlent comme ceux des autres sous-agents : options `test_reviewer_model` et `test_reviewer_effort` du plugin (`atelier agent-settings test-reviewer`), recommandés `opus` et `high`.
  - Il classe chaque point : **correction directe** (la correction ajoute ou renforce un test), **décision**, **information** ; dans le doute, décision. Une correction qui touche la spec, un test figé (modification ou retrait d'une assertion) ou une interface publique est d'office une décision. La skill peut relever un point vers « décision », **jamais l'abaisser**. Seule exception : le retrait d'une preuve ponctuelle nommée au plan ou à la spec n'est ni signalé ni soumis à décision.
  - La skill fait les corrections directes sans question, les repasse par la vérification « échoue pour la bonne raison » **sans relancer le relecteur**, ne sollicite l'utilisateur que pour les décisions (options, recommandation, conséquence), consigne dans `decisions.md` celles qui changent quelque chose, rapporte les informations sans arrêt, puis gèle sans demander à l'utilisateur de relire.
  - **Il n'a ni bloquant ni identifiant de point.** Un défaut grave qui se corrige en ajoutant ou en renforçant un test est une correction directe (ligne « ajouter un test » de la table), pas un bloquant. Il ne laisse pas non plus de trace dédiée : les corrections se voient dans les tests figés, les décisions dans `decisions.md`, et son passage se vérifie par la revue de la skill.
- **Portée de l'ADR 0006 modifiée** : le TDD reste décidé par l'humain tranche par tranche, mais la relecture humaine des tests avant gel est limitée à `full`. Le TDD fixé par l'IA en `minimal` sera livré avec ce niveau (lot 4). L'ADR 0013 est inchangé : signature, amendement, acceptation d'un ADR et clôture restent un « oui » explicite de l'utilisateur à tous les niveaux.

## Alternatives rejetées
- Un niveau tiré du type de chantier : le niveau dit la confiance que l'utilisateur place dans l'agent sur ce chantier, pas la nature du travail.
- Un défaut `light` : il aurait retiré la relecture humaine des tests à tous les projets dès la mise à jour, sans qu'ils l'aient choisi ; l'allègement doit rester un choix.
- Un repli sur le défaut quand la valeur est invalide : une faute de frappe changerait le niveau sans que personne le voie ; l'erreur est signalée, jamais corrigée en silence.
- Un niveau qui suit la configuration après signature : changer la configuration (ou la version du plugin) rejouerait la supervision d'un chantier en cours ; le niveau figé ne baisse qu'avec l'accord de l'utilisateur, par amendement.
- Hériter du niveau de l'EPIC parent : un EPIC n'implémente rien, et chaque enfant a sa propre confiance à régler.
- Un relecteur de tests qui bloque ou numérote ses points : il ferait doublon avec le reviewer et alourdirait une relecture qui remplace un coup d'œil humain ; un défaut grave est une correction directe de plus.
- Relancer le relecteur après les corrections : la boucle serait sans fin, et la vérification « échoue pour la bonne raison » contrôle déjà les tests corrigés.
- Laisser le relecteur modifier les tests : il n'a que la lecture, pour qu'une correction passe par la skill et par la vérification.
- Garder la relecture humaine des tests à tous les niveaux : c'est l'étape où l'utilisateur ne fait que relayer, et la garder rendrait `light` et `minimal` sans effet sur les tests.

## Conséquences
- Le niveau se lit en un endroit (`atelier status --json`), et un programme (l'autopilot du lot 3) suit le cycle par `nextCommand`.
- Les chantiers déjà signés sans le champ passent au niveau résolu, sans compatibilité (ADR 0011) : `full` sauf configuration du projet, donc sans changement par défaut ; la note de version de la PR le dit.
- En `light` et `minimal`, la qualité des tests repose sur un seul relecteur, un agent. Le gel compare des lignes : une assertion ajoutée au milieu d'un test existant lui échappe, et le reviewer signale cet ajout à chaque revue de tranche.
- Limite : la liste des tests nouveaux transmise au relecteur est encore une recette en prose dans `write-tests` (`git diff` et comparaison des noms de test), contraire à l'ADR 0002 ; elle a des cas limites (test renommé, noms générés). TEC-95 la sort vers la CLI (`workItem.testsStart`).
- Limite : le niveau et la table s'appliquent par des consignes de skills, que la garde ne peut pas imposer (ADR 0004) ; seuls le champ figé et la configuration sont tenus par la garde.
- Les lots 2 à 4 d'EPIC-68 complètent la table, et ce chantier ne profite pas lui-même du relecteur de tests (ADR 0008) : sa relecture des tests reste humaine.
