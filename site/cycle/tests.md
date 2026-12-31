# 4. Tests d’abord (TDD)

Objectif : écrire la spécification exécutable du chantier avant le code, pour que l’agent puisse ensuite se vérifier lui-même.

Cette étape s’applique quand la tranche en cours est en TDD : déclarée `TDD : oui` dans le [plan](./conception) (recopié dans `slice_tdd`), ou à défaut `tdd: yes` du chantier. Une tranche `TDD : oui` d’un chantier `tdd: no` passe donc aussi par les tests d’abord. Une tranche `TDD : non` saute la phase « tests d’abord » : ses tests s’écrivent avec le code ([Implémentation](./implementation)).

## Intérêt des tests d’abord

Écrits après le code, par le même agent, les tests épousent l’implémentation, bugs compris. Écrits avant, à partir des critères d’acceptation, ils décrivent ce que le code doit faire. L’agent dispose alors d’une cible claire, et l’utilisateur d’une preuve.

atelier suit le workflow « write tests, commit; code, iterate, commit » recommandé par [Anthropic](https://www.anthropic.com/engineering/claude-code-best-practices) :

1. Écrire les tests à partir des paires entrée / sortie attendues.
2. Les lancer et confirmer qu’ils échouent, sans écrire d’implémentation.
3. Les commiter une fois le résultat satisfaisant.
4. Écrire le code qui les fait passer, sans modifier les tests ([Implémentation](./implementation)).
5. Commiter le code une fois le résultat satisfaisant.

Cette page couvre les étapes 1 à 3.

## Le TDD par tranche

Le TDD se décide tranche par tranche : atelier recopie la déclaration de la tranche en cours dans la spec (`slice_tdd`), à l’écriture du plan pour la tranche 1, puis à la validation de la revue de chaque tranche. Ce champ n’est écrit que par les commandes.

Pour un chantier découpé en tranches, on n’écrit pas d’un coup les tests de tous les critères : seulement ceux des AC de la tranche en cours, que le plan lui attribue et que donne `workItem.sliceCriteria` d’`atelier status --json`, et la preuve ponctuelle que le plan fait écrire dans la tranche. Les tests des tranches suivantes s’écrivent après la revue de celle-ci, avec ce qu’elle a appris. Le cycle tests → implémentation → [revue](./revue) se répète pour chaque tranche.

Les tests des tranches précédentes restent figés : on ajoute des tests, on ne modifie ni ne supprime les leurs (seule exception : le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`, voir [Tests du projet et tests de chantier](#tests-du-projet-et-tests-de-chantier)). Un test peut seulement se déplacer à l’identique (autre place, autre fichier de tests, fichier d’origine supprimé ; par exemple pour une scission, voir [Ranger les tests](#ranger-les-tests)) sans réouverture. Comme ils vivent souvent dans le même fichier, la règle est vérifiée au gel, ligne par ligne : `atelier freeze-tests` accepte une ligne de test présente au début de la tranche qui réapparaît ajoutée ailleurs dans les tests (espaces, indentation et fins de ligne ignorés ; lignes vides ignorées ; décompte à l’occurrence : une ligne retirée deux fois et ajoutée une fois n’est pas retrouvée). Il refuse si une ligne retirée n’est pas retrouvée, en listant les fichiers concernés, chacun avec ses trois premières lignes non retrouvées. Pour que le déplacement passe, les lignes d’origine doivent rester telles quelles, imports du fichier quitté compris : le nettoyage d’un import devenu inutile demande une réouverture (`/atelier:write-tests <raison>`). Si la vérification de style refuse les imports inutilisés, la scission se fait par une réouverture. Limite : le gel compare des lignes, il ne voit ni une assertion ajoutée au milieu d’un test existant ni une assertion supprimée recopiée dans un test neuf ; le relecteur vérifie le reste. Pendant une tranche `TDD : non`, et pendant la revue du chantier qui suit une telle tranche, il n’y a pas de gel : les tests des tranches précédentes ne sont alors protégés que par la revue.

## Avec atelier

```text
/atelier:write-tests
```

La commande confie l’écriture des tests et la vérification de leur échec (les étapes 1 et 2 ci-dessous) à un sous-agent `test-writer` neuf, à tous les niveaux de supervision. Il part d’un contexte vierge : son brief ne porte que les chemins du chantier, le dossier des fichiers de référence, la tranche, ses critères, la raison d’une réouverture et les points à traiter. Il n’écrit aucune implémentation, ne commite pas et ne tranche rien : une assertion figée à modifier, un TDD inadapté, un amendement ou un test de chantier que ni le plan ni la spec ne nomme, il les rend comme des décisions, que la commande soumet à l’utilisateur (en `minimal`, l’agent principal les tranche, hors amendement et TDD du chantier). La commande garde la réouverture, la relecture (celle de l’utilisateur ou celle du `test-reviewer`), les décisions, le commit et le gel. Toute correction des tests après la relecture, ou après le choix de l’utilisateur sur une décision, passe par un `test-writer` neuf, avec la liste des points à traiter. Il ne modifie ou ne retire un test figé que sur une décision de l’utilisateur, ou en `minimal` une « décision de Claude (supervision minimale) », portée par ce brief, ou pour le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`. Son modèle et son effort se règlent au [plan](./conception#modele-et-effort-dans-le-plan) ou par les options `test_writer_model` et `test_writer_effort` ([Modèle et effort des sous-agents](../reference/configuration#modele-et-effort-des-sous-agents)).

### Étape 1 : écrire les tests

Chaque `AC-x` testable de la spec donne au moins un test, dont le nom se termine par l’étiquette du critère, identifiant du chantier compris (hors [compagnon](../projet/compagnon), où il n’y a pas d’étiquette) :

```js
test('refuse un montant négatif [FEAT-12 AC-2]', () => { … })
```

- **FEAT** : un test par critère d’acceptation de la tranche.
- **TEC** : un test par critère testable ; un critère que la spec dit vérifié hors test (revue, CI, déploiement, mesure) n’en demande pas.
- **FIX** : un test qui reproduit le bug.
- **REF** : des tests de caractérisation, qui figent le comportement actuel. Exception : eux doivent passer dès maintenant. Chacun porte l’étiquette du critère du « Critère de fin » qu’il protège (hors compagnon). Un test qui fige les valeurs exactes d’avant le `REF` est une [preuve ponctuelle](#preuve-ponctuelle), qui passe elle aussi dès son écriture.

Hors compagnon, l’étiquette vaut pour tout test issu d’un critère, quel que soit le type du chantier. Si le nom du test ne peut pas la contenir telle quelle (framework qui refuse les crochets, par exemple), elle va dans un commentaire sur la ligne au-dessus de la déclaration du test, avant ses décorateurs ou annotations. En compagnon, aucune étiquette n’entre dans le nom ni dans un commentaire d’un test du projet : le lien test ↔ critère s’écrit dans le `plan.md` du chantier, sous le tableau de la tranche, à raison d’une ligne `- AC-x : fichier › nom du test` par couple test ↔ critère (un test qui couvre deux critères donne deux lignes, un critère couvert par plusieurs tests en donne plusieurs). Un chantier sans `plan.md` en reçoit un pour ces seules lignes : un fichier nu, sans le modèle ni section « Tranches ». Ces lignes sont commitées dans le compagnon, et la revue les lit là.

### Lisibilité des tests

Un test figé peu lisible le reste : son code se soigne avant le gel. `test-writer` lit les [fichiers de référence](../projet/pret-pour-ia#les-fichiers-de-reference) et suit les [règles de lisibilité](./implementation#les-regles-de-lisibilite), appliquées aux tests : un test se lit comme un sommaire (situation, action, résultat attendu), les détails de préparation vont dans des fonctions nommées. Il ne retire, ne fusionne ni ne réécrit un utilitaire de test existant pour les appliquer : il le signale.

### Ranger les tests

Chaque test va dans le fichier de tests de son **domaine** : le comportement ou la partie du code qu’il vérifie, jamais le chantier qui l’a écrit. Si le projet est déjà rangé par domaine, on suit ce rangement. Sinon (un fichier unique, un fichier par ticket ou par chantier), on crée le fichier du domaine, nommé d’après le module ou le comportement testé.

Quand le fichier du domaine dépasse déjà 400 lignes, ou les dépasserait avec l’ajout, on le scinde : on crée `<domaine>-<sous-domaine>` et on y déplace, à l’identique (sans les réécrire ni les renommer), tous les tests existants de ce sous-domaine, avant d’y ajouter les nouveaux. Un sous-domaine ne vit ainsi jamais dans deux fichiers.

Le code est importé depuis l’endroit où il devra exister, même s’il n’existe pas encore.

::: danger Aucune implémentation, même factice
Pas de stub, pas de mock de la fonctionnalité à construire, pas de valeur codée en dur. Le hook d’atelier refuse toute écriture hors des fichiers de test et des [chemins libres](../reference/configuration#claude-atelier-json) pendant cette phase.
:::

### Étape 2 : confirmer qu’ils échouent pour la bonne raison

- **Bonne raison** : l’assertion métier échoue, ou le module à construire n’existe pas encore.
- **Mauvaise raison** : erreur de syntaxe, de configuration, test mal écrit. On corrige le test, jamais en ajoutant du code de production.

L’agent présente un tableau : test, critère couvert, résultat, raison. Un test qui passe déjà signale un critère déjà satisfait, ou un test qui ne teste rien, hors caractérisation d’un `REF` et preuve qui fige les valeurs d’avant un `REF`.

### Étape 3 : relire, commiter, figer

Les tests sont la spécification exécutable : ils sont relus avant le gel, par `test-reviewer` à tous les niveaux de supervision. Son passage est enregistré par `atelier record-review test-reviewer` (une date dans l’en-tête de la spec, sans le contenu de la relecture), et la spec est commitée aussitôt. Puis :

1. commit des tests seuls ;
2. `atelier freeze-tests` : refuse sans trace de relecture des tests, quel que soit le niveau (même débrayé), s’il reste des tests non commités, si le dernier commit ne contient aucun test, ou si une ligne d’un test d’une tranche précédente a été modifiée ou supprimée sans réouverture (un test seulement déplacé passe) ; note le commit dans la spec (`tests_commit`, et `slice: 1` au premier gel) ;
3. commit de la spec seule, aussitôt (`freeze tests`).

À partir de là, les tests sont figés : l’agent ne peut plus les modifier.

### Relecture des tests

La relecture des tests dépend du niveau de supervision du chantier, figé à la [signature](./signature) (voir [La supervision](../fondations/supervision)).

Le sous-agent `test-reviewer` les relit à tous les niveaux, une seule fois ; ce qui change d’un niveau à l’autre, c’est ce qu’il advient de ses points et la relecture par l’utilisateur.

- **`full`** : l’agent soumet à l’utilisateur chaque correction directe du relecteur, comme une décision, et ne fait que celles que l’utilisateur retient ; puis l’utilisateur relit lui-même les tests avant le gel, et l’agent lui propose les options : les figer tels quels, ou corriger ceux que l’utilisateur nomme.
- **`light` et `minimal`** : le relecteur les relit à la place de l’utilisateur, qui n’a pas à les relire.

Au premier gel, il relit chaque critère de la tranche ; au regel après une réouverture, les critères que vise la raison de la réouverture. Il cherche l’assertion qui vérifie chaque critère et ses cas limites, pas la simple présence d’un test, et classe chaque point :
- **correction directe** (ajouter ou renforcer un test, ou reformuler un test nouveau sans changer ses assertions) : en `light` et `minimal`, l’agent la fait sans demander à l’utilisateur (en `full`, il la lui soumet), puis refait la vérification « échoue pour la bonne raison », sans relancer le relecteur ;
- **décision** : en `full` et `light`, l’utilisateur tranche, avec options, recommandation et conséquence, et la décision qui change quelque chose va dans `decisions.md` ; en `minimal`, l’agent tranche et consigne chaque décision sous le marqueur `(Claude)`, même sans rien changer. Une correction qui touche la spec, un test figé (modifier ou retirer une assertion) ou une interface publique est toujours une décision, et l’agent ne ramène jamais une décision à une correction directe. Le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`, n’est ni signalé ni soumis à décision, pas plus qu’un critère qu’elle seule vérifiait ;
- **information** : rapportée, sans arrêt.

Un test redondant n’est jamais une correction directe : information, ou décision quand le relecteur recommande de le retirer.

Le relecteur juge aussi la lisibilité, avec les mêmes références et les mêmes règles. Il signale un test dont la lecture ne dit pas ce qu’il vérifie, avec la règle ou la référence en cause et la réécriture proposée :

- **test nouveau** : correction directe, qui le reformule sans changer ses assertions ;
- **test figé d’un critère relu, ou test d’un fichier « à relire en entier »** (voir ci-dessous) : décision ;
- **test figé hors des critères relus, ou utilitaire de test existant** : information.

Il reçoit deux listes que calcule `atelier new-tests --json` ([Ligne de commande](../reference/commandes#ligne-de-commande-atelier)), jamais l'agent à partir de git : les tests écrits depuis le dernier gel, et les fichiers « à relire en entier », dont les tests nouveaux ne se distinguent pas des anciens avec certitude. Pour un tel fichier, il relit chaque test et toute correction qui touche un test de ce fichier est une décision, y compris pour un test nouveau. Si la commande sort en erreur (branche par défaut introuvable, point de départ perdu après un rebase…), `/atelier:write-tests` s'arrête et cite le motif : le relecteur n'est pas lancé et les tests ne sont pas figés tant que ce n'est pas réglé.

Le relecteur de tests n’a ni bloquant ni identifiant de point. Son modèle et son effort se règlent au [plan](./conception#modele-et-effort-dans-le-plan) ou par les options `test_reviewer_model` et `test_reviewer_effort` ([Modèle et effort des sous-agents](../reference/configuration#modele-et-effort-des-sous-agents)). Au regel, il reçoit la raison de la réouverture (les arguments de `/atelier:write-tests` ou l’entrée « tests rouverts » de la spec) ; ces arguments ne règlent ni son modèle ni son effort.

Quand la supervision d’un chantier hors EPIC est invalide, `/atelier:write-tests` s’arrête et cite le problème, à corriger dans la configuration ou dans la spec (voir [La supervision](../fondations/supervision#resolution-du-niveau)).

## Pas de test pour le principe

Un test par comportement qui compte. Pas de test redondant, pas de test d’un détail d’implémentation. Mille tests inutiles ralentissent autant que zéro test.

## Tests du projet et tests de chantier

Un test de la suite protège un comportement durable du projet. Un test qui ne sert qu’à valider le chantier qui l’écrit (migration, renommage, forme retirée, valeurs d’avant un `REF`) est un **test de chantier** : il se réécrit en invariant positif durable (« on ne lit que X »), qui reste ; à défaut, c’est une preuve ponctuelle.

- **Forme retirée ou interdite.** Une forme retirée n’a aucun test durable ; une forme interdite par une règle durable (`CLAUDE.md`, ADR) garde le sien.
- **Liste blanche.** Un nouveau garde-fou s’écrit en liste blanche chaque fois que la règle s’énonce ainsi.
- **Test sur un texte.** Il ne vérifie qu’un contrat avec le code, ou l’absence d’une forme interdite par une règle durable ; jamais la présence d’une formulation.
- **Nom du test.** Il dit le comportement vérifié, jamais l’histoire du chantier (l’étiquette de critère en suffixe, hors compagnon, n’est pas concernée).

Un test qui vérifie un comportement qu’un `REF` doit garder est durable ; un test qui fige les valeurs exactes d’avant le `REF` est une preuve ponctuelle. Les `SPIKE` (dont le code et les tests sont retirés avant la clôture) et les `EPIC` (dont chaque enfant applique la règle) n’ont pas de preuve à nommer.

### Preuve ponctuelle

Une **preuve ponctuelle** est un test de chantier qu’aucun invariant ne remplace. Elle vit dans la suite le temps du chantier :

1. **Nommer**, avant de l’écrire, dans le plan ([Conception](./conception#preuves-ponctuelles)), ou dans la spec sans plan.
2. **Écrire** comme un test ordinaire : même emplacement, mêmes contrôles, gel compris en TDD.
3. **Retirer** dans la dernière tranche qui livre du code, avant sa revue, après un dernier lancement tracé ; la rejouer si une correction ultérieure touche ce qu’elle vérifiait ([Implémentation](./implementation#retrait-d-une-preuve-ponctuelle)).
4. **Citer** au bilan ([Clôture](./cloture#preuves-ponctuelles-au-bilan)).

Un test de chantier que ni le plan ni la spec ne nomme n’est pas écrit : l’agent le rend comme une décision. Si l’utilisateur (en `minimal`, l’IA) l’accepte, la preuve est d’abord inscrite au plan (ou à la spec, par [amendement](./amendement), sans plan). En compagnon, un `plan.md` créé pour les seules lignes du lien test ↔ critère vaut « sans plan ». La [revue](./revue#tests-de-chantier-et-preuves-ponctuelles) vérifie la règle.

## Rouvrir les tests

Un test manquant ou faux ne se corrige pas en silence : on rouvre les tests explicitement, raison à l’appui, en relançant la même commande.

```text
/atelier:write-tests AC-3 mal compris : le seuil est inclusif
```

1. La raison est tracée dans la spec : `- AAAA-MM-JJ : tests rouverts (gel quitté : <hash>) : <raison>`, et la spec est commitée aussitôt. Les traces de relecture des tests et du surapprentissage sont effacées : le regel exige un nouveau passage de `test-reviewer`, et la revue de la tranche une nouvelle trace d’`overfit-checker` (sans nouveau passage quand `/atelier:build` a atteint sa [limite](./revue#relance)).
2. Retour en phase « tests d’abord » : aucune implémentation, seulement des tests.
3. Les tests sont écrits ou corrigés, relus par `test-reviewer` (et par l’utilisateur en `full`), commités, puis figés à nouveau. Le regel est tracé à son tour : `- AAAA-MM-JJ : tests regelés : <hash>`.

Ce qui est permis à la réouverture :

- **ajouter** un test (cas oublié, remarque de revue) est normal ;
- **modifier** un test existant, seulement s’il était faux ou si la spec a été [amendée](./amendement) ;
- **supprimer** un test, seulement si un critère a disparu, donc après un amendement. Seule exception : le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`.

Qui décide de rouvrir dépend du [niveau de supervision](../fondations/supervision) :

- **`full`** : rouvrir les tests est toujours la décision de l’utilisateur ;
- **`light`** : pour ajouter un test, ou en reformuler un sans changer ses assertions, sur un point de revue ou de surapprentissage traité `test ajouté`, l’agent rouvre sans demander à l’utilisateur, et l’en informe. La raison tracée est l’identifiant du point et ce qu’il vise. Cette réouverture est marquée `(Claude)` dans les amendements de la spec (« tests rouverts (gel quitté : …) (Claude) : … », écrite par `atelier reopen-tests --ai`) : elle ne rend pas la tranche reprise, et le commit de la tranche peut encore se faire sans question (voir [Implémentation](./implementation#valider-puis-commiter)). Pour le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`, l’agent rouvre de la même façon, sans question, et l’annonce ;
- **`minimal`** : l’IA décide de toute réouverture, quelle que soit la raison, et la marque `(Claude)` ; une réouverture que l’utilisateur a décidée (entrée contestée, par exemple) reste sans marqueur.

En `full` et `light`, modifier ou retirer une assertion figée arrête l’agent et revient à l’utilisateur, avec les options (modifier le test parce qu’il est faux, amender d’abord la spec, ou laisser le test tel quel), la recommandation de l’agent et leur conséquence, sauf si l’utilisateur l’a déjà décidé pour cette assertion. Seule exception : le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`. Nommer la preuve dans un plan ou une spec validés vaut décision de la retirer ; en `full`, l’utilisateur donne en plus son accord à la réouverture. Une correction qui demande d’amender la spec l’arrête aussi, à tous les niveaux. En `minimal`, une assertion figée modifiée ou retirée figure au [dossier de décisions](../fondations/supervision#le-dossier-de-decisions).

Un test d’une tranche précédente se rouvre de la même façon, pendant la phase « tests d’abord » de la tranche en cours (à partir de la tranche 2) : le gel quitté est alors le début de la tranche. Si c’est la spec qui change, on l’[amende](./amendement) d’abord. Il n’y a pas d’option pour passer outre au moment du gel.

Depuis une tranche sans TDD, un test figé se rouvre en repassant d’abord la tranche en TDD : dans une tranche numérotée, `atelier set-tdd yes <raison>` (voir [ci-dessous](#changer-la-decision-tdd)), puis `/atelier:write-tests <raison>` ; la tranche reste ensuite en TDD. Pendant la revue du chantier, `/atelier:write-tests <raison>` se lance directement.

La réouverture est refusée pour une spec non signée, pour un chantier sans TDD ou une tranche `TDD : non` (pas de tests figés), pour des tests pas encore figés (phase « tests d’abord » de la tranche 1, ou, à la revue du chantier ou dans un chantier à tranche unique, chantier signé `tdd: no` dont aucune tranche n’a figé de test), et deux fois de suite avant le regel (« tests déjà rouverts »).

## Changer la décision TDD

Quand le TDD s’avère inadapté, la décision se change par `atelier set-tdd yes|no <raison>`. Ce changement est tracé lui aussi, et la spec est commitée aussitôt. Dans un chantier en tranches, elle ne change que la tranche courante (l’agent corrige aussi `plan.md`, avec une entrée dans `decisions.md`, commités avec la spec) ; elle est refusée si les tests de la tranche sont figés, et `no` l’est pendant une réouverture. La décision revient à l’utilisateur en `full` et `light`. En `minimal`, l’IA décide du TDD d’une tranche numérotée d’un chantier à plusieurs tranches, avec une entrée `(Claude)` dans `decisions.md` ; le TDD du chantier reste à l’utilisateur. Tant que la spec est en brouillon, le champ `tdd` se modifie librement ; une fois signée, seule cette commande peut le changer, et elle l’inscrit dans les amendements.
