# Décisions : FEAT-74 Niveau de supervision

## 2026-12-06 : `nextCommand` calculé par `nextAction` qui rend `{ step, command }`
- Contexte : AC-6 demande `nextCommand` calculé par la même logique que `nextStep`, sans analyse du libellé.
- Écarté : une fonction `nextCommand` parallèle qui recopie les branches de `nextStep`, parce qu'elle divergera au premier ajout de branche.
- Conséquence : `nextStep(...)` devient `nextAction(...).step`, et ses appelants et tests ne changent pas ; les libellés se construisent à partir des constantes `STEP_COMMANDS`.

## 2026-12-06 : 6 tranches au lieu de 8
- Contexte : le planner proposait 8 tranches, dont « `sign` fige le niveau » à part et « exposition JSON » séparée de « affichage ».
- Écarté : 8 tranches, parce qu'il y a deux cycles tests, build et revue de trop pour des changements qui touchent les mêmes fichiers (`updateSpec` de `sign`) ou la même donnée (l'exposer sans l'afficher ne se relit pas utilement seul).
- Conséquence : `sign` qui fige le niveau rejoint la tranche 1, l'exposition et l'affichage forment la tranche 2.

## 2026-12-06 : tranches 5 (skills) et 6 (ADR, site) sans TDD, malgré `tdd: yes`
- Contexte : la spec est en `tdd: yes`, mais ces tranches ne contiennent que du texte de skill et de la documentation.
- Écarté : des tests sur le texte des skills, parce que le lot 4 d'EPIC-55 les retire ; ces critères se vérifient par revue (AC-9, AC-10, AC-11, AC-12).
- Conséquence : AC-8 (volet skill), AC-9, AC-10, AC-11 et AC-12 se vérifient en revue.

## 2026-12-06 : manques de la spec amendés avant le plan
- Contexte : le planner a relevé trois manques : où vit `supervisionProblem`, l'affichage d'une spec valide avec une configuration invalide, `supervisionProblem` d'un EPIC ou d'un chantier sans spec.
- Écarté : les trancher à la tranche 2, parce qu'ils fixent la forme de `status --json`, une interface publique, et qu'ils risquaient de faire reconcevoir ce qui serait déjà construit.
- Conséquence : amendement du 2026-12-06 (AC-2, AC-3, AC-4, AC-6), en suivant les recommandations du planner.

## 2026-12-06 : modification ciblée de deux tests figés d'autres chantiers à la tranche 2
- Contexte : `vocabulary.test.mjs` [REF-34 AC-3] et `band.test.mjs:55` [FEAT-44 AC-1] font un `deepEqual` que cassent `VOCABULARY.supervision` et le nouveau segment du bandeau.
- Écarté : contourner (pas de clé dans `VOCABULARY`, segment caché dans ce cas), parce que cela violerait l'ADR 0009 ou AC-5.
- Conséquence : à l'écriture des tests de la tranche 2, ces deux assertions s'étendent à la nouvelle clé et au nouveau segment, sans rien changer d'autre.
- Complément (tranche 2) : une troisième assertion casse pour la même raison, le pied complet de `band.test.mjs` [FEAT-65 AC-1] (`atelier status --band donne les lignes et le pied`), étendue de la même façon avec l'accord de l'utilisateur. Le gel refusant une ligne figée modifiée, les tests ont été rouverts pour ces deux lignes de `band.test.mjs`.

## 2026-12-06 : tranche 1, `checkSpec(text, config = DEFAULT_CONFIG)` et libellé du fichier de configuration
- Contexte : `checkSpec` doit contrôler la configuration et nommer son fichier ; une dizaine de tests figés d'autres chantiers appellent `checkSpec(text)`.
- Écarté : un troisième paramètre `configLabel` à `checkSpec`, parce qu'il change la signature du plan ; le libellé se déduit de `configFile(config.atelierRoot)`, qui nomme aussi le bon fichier en compagnon.
- Conséquence : sans configuration, `checkSpec` suit `DEFAULT_CONFIG` (niveau `light`). OD4 (un futur appelant qui oublie la configuration n'est pas averti) est écarté : les deux appelants la passent, le risque est à surveiller en revue.

## 2026-12-06 : tranche 1, nom du champ `supervision` en dur
- Contexte : ADR 0009, termes des documents de chantier dans `VOCABULARY`.
- Écarté : le nom du champ dans `VOCABULARY`, parce que les champs d'en-tête (`tdd`, `status`…) sont tous en dur ; `VOCABULARY.supervision` portera les libellés affichés (tranche 2).
- Conséquence : aucune.

## 2026-12-06 : tranche 1, points de surapprentissage
- OD1 (un problème de configuration compté comme un manque de la spec par `status` et annoncé « Spec incomplète » par `sign`) : reporté à la tranche 2, qui réécrit ce texte et ajoute la ligne dédiée.
- OD2 (le test des templates vérifie la présence de `supervision:`, pas qu'il est vide) : reporté à la réouverture des tests de la tranche 2.
- OD3 (conseil « laisse le champ vide » faux pour une spec signée) : corrigé, le message précise « par amendement si la spec est signée ».

## 2026-12-06 : tranche 2, libellé du fichier de configuration et séparation des problèmes
- Contexte : `status` doit nommer le fichier de configuration dans `supervisionProblem` et sa ligne dédiée ; OD1 (tranche 1) demande de ne plus compter un problème de configuration comme un manque de la spec.
- Écarté : passer le nom relatif à `checkSpec`, parce que cela changeait le comportement de la tranche 1 en compagnon. `status` nomme donc `.claude/atelier.json` en relatif (`configFileLabel`), `check-spec` et `sign` gardent le chemin absolu de `configFile` (remplacé par OD6 : un seul libellé, `configFileLabel`, pour les trois commandes ; RD6, revue 1 de la tranche 2).
- Conséquence : `checkSpec` rend le problème de la spec et celui de la configuration en deux points séparés ; `resolveSupervision` garde un `problem` joint, qui alimente `supervisionProblem`. `specProblems` de `status --json` n'inclut plus le problème de configuration, qui vit dans `supervisionProblem`. `sign` refuse une configuration invalide par « Configuration invalide, signature refusée : … », sans « Spec incomplète » (OD1 traité).

## 2026-12-06 : tranche 2, points de surapprentissage
- OD5 (problème de configuration retiré par égalité de chaînes dans `status` et `sign`) : corrigé, la source est séparée dans le domaine pur.
- OD6 (fichier de configuration nommé en absolu par `check-spec` et `sign`, en relatif par `status`) : corrigé avec OD5, un seul libellé pour les trois.
- OD7 (préfixe doublé de la ligne dédiée au démarrage de session) : corrigé.
- OD8 (tests figés muets sur le démarrage de session avec une spec valide et une configuration invalide, sur l'absence du problème de configuration dans `specProblems`, sur l'absence de ligne dédiée quand tout est valide) : reporté, sans réouverture du gel ; à reprendre si les tests de la tranche sont rouverts.
- Correction d'OD5 : `checkSpecParts(text, config, configLabel)` rend `{ problems, configProblem }` ; `checkSpec` garde sa signature et rend `[...problems, configProblem]`, le problème de configuration passant en dernier. Écarté : une option `{ withConfig: false }` de `checkSpec`, parce qu'un booléen y changerait le sens du résultat.

## 2026-12-07 : tranche 3, commande d'un libellé qui en nomme deux
- Contexte : plusieurs libellés de `nextStep` nomment deux commandes (« /atelier:build ; ensuite faire relire : /atelier:review », « Implémentation commitée : … (ou reprendre /atelier:build) »).
- Écarté : prendre la première commande du libellé par analyse du texte, parce que SD4 l'interdit et qu'un libellé reformulé changerait la commande en silence.
- Conséquence : `nextCommand` est la commande à lancer maintenant, fixée dans chaque branche de `nextAction` : `build` pour « build ; ensuite review » ou « build ; ensuite close » (SPIKE), `review` ou `close` pour une implémentation commitée. `STEP_COMMANDS` est un objet à clés nommées (`writeTests`, `build`…), pas une liste, pour que chaque branche cite sa commande par son nom.

## 2026-12-07 : tranche 3, points de surapprentissage
- OD9 (le commentaire de `STEP_COMMANDS` prétendait que libellé et commande ne peuvent pas diverger) : corrigé, il dit que chaque branche donne sa commande explicitement.
- OD10 (commande du compagnon inutilisable ajoutée à part dans la CLI) : corrigé, `companionProblemStep()` rend `{ step, command }` comme `nextAction`.
- OD11 (rien ne garantit qu'une future branche de `nextAction` ait son cas dans la table des tests) : commentaire de rappel sur `nextAction` et `phaseStep` ; mesurer la couverture des branches est écarté, disproportionné, et le test est figé.
- OD12 (`hookSessionStart` appelait `nextAction(...).step`) : corrigé, il appelle `nextStep(...)`.

## 2026-12-07 : tranche 4, forme de l'agent `test-reviewer`
- Contexte : le brief de `test-reviewer` s'inspire des autres agents en lecture seule (`overfit-checker`, `spec-critic`).
- Écarté : reprendre leurs sections « bilan de chaque point » et « relance », parce que la spec exclut bloquants, identifiants et relance pour ce relecteur (SD5, SD7) ; lui donner `Bash` comme `overfit-checker`, parce qu'AC-10 le veut en `Read, Grep, Glob` exactement.
- Conséquence : rendu en trois listes (corrections directes, décisions, informations), format que la spec ne fixait pas.

## 2026-12-07 : tranche 4, points de surapprentissage
- OD13 (un regel dont la raison ne vise aucun AC laissait un périmètre vide, donc des tests regelés sans relecture) : corrigé, le relecteur relit alors chaque AC de la tranche et le dit en information.
- OD14 (un modèle ou un effort glissé dans les arguments change encore le réglage de `test-reviewer`) : reporté à la tranche 5 ; l'appel de `write-tests` ne doit pas porter `--args`, et l'on étend le test FEAT-27 AC-11 (`agent-settings-docs.test.mjs`) à `test-reviewer`. Écarté : refuser les arguments dans le code, parce que seule la skill peut causer l'erreur et que le changement toucherait aussi `overfit-checker`.
- OD15 (apostrophes typographiques dans les descriptions des deux options du manifeste) : corrigé.

## 2026-12-07 : tranche 4, revue 1
- RD13 (le relecteur de tests ne sait pas quels tests sont figés) : corrigé dans le brief, qui reçoit la liste des tests écrits ou modifiés depuis le dernier gel ; reste à la tranche 5 : `write-tests` la transmet au lancement (les seuls tests écrits depuis le dernier gel, jamais un test existant modifié depuis : RD16).
- RD14 (AC vérifiés hors test) et RD15 (« preuve ponctuelle » non définie) : corrigés dans le brief.

## 2026-12-07 : tranche 5, liste des tests écrits depuis le dernier gel
- Contexte : `write-tests` doit transmettre au relecteur de tests les seuls tests nouveaux (RD13, RD16).
- Écarté : se fier à la mémoire de la session, parce qu'un regel peut survenir dans une autre session ; transmettre tous les tests modifiés, parce que le relecteur croirait pouvoir corriger un test figé.
- Conséquence : la skill l'établit par `git diff` depuis le hash « gel quitté : » de la dernière réouverture si aucun regel ne la suit (réouverture en cours, RB1), sinon `slice_base`, sinon `git merge-base HEAD <baseBranch>`, et ne retient que les tests dont aucun test du même nom (étiquette mise à part) n'existe au point de départ (RD19).

## 2026-12-07 : tranche 5, rédaction des skills
- Arrêt sur `supervision: null` répété dans `new`, `sign` et `write-tests`. Écarté : le mutualiser, parce que chaque skill se lit seule.
- `new` écrit le niveau après `atelier use`, lu dans `atelier status --json`. Écarté : lire la configuration directement, parce que la règle de résolution appartient à la CLI.
- La configuration n'est jamais nommée en dur dans les skills (« le fichier que nomme le problème »), pour rester juste en compagnon. Seule exception, juste aussi en compagnon : la recette de la liste des tests nouveaux de `write-tests` lit `testPaths` dans `<atelierRoot>/.claude/atelier.json` (RD27).
- La question de signature recommande de signer au niveau annoncé, sauf raison tirée de la spec ; changer de niveau passe par le champ de la spec, que `new` remplit dès l'ouverture : le défaut du projet ne s'applique que si ce champ est vide (RD20).
- Test OD14 ([FEAT-74 AC-10], nouveau `it` dans `agent-settings-docs.test.mjs`) : il vérifie l'appel sans `--args` et les trois consignes du test FEAT-27 AC-11. Il ne vérifie pas les consignes « apostrophe » et « organisation », que FEAT-27 AC-11 ne vérifie pas non plus.

## 2026-12-07 : tranche 5, revue 1
- RD18 (la skill recode en prose le point de départ de la liste des tests nouveaux, contraire à l'ADR 0002) : palliatif dans `write-tests` (règle de base de `/atelier:review` §2, `git diff` à la racine du code) ; la vraie correction, `workItem.testsStart` calculé par la CLI, est reportée en suite du bilan. Écarté : la coder dans cette tranche sans TDD.
- RD21 : les arrêts sur `supervision: null` recommandent `light` et disent que la skill reste arrêtée ; la relecture humaine en `full` n'est pas retouchée (« en `full`, rien ne change »).

## 2026-12-07 : tranche 5, revue 2
- RD25 (limites de la définition « nouveau » par le nom) : la règle reste. Un test figé renommé pendant une réouverture passe pour nouveau, et un test nouveau homonyme d'un test existant passe pour figé ; les noms générés (`test.each`, boucles) sont indécidables par le nom. Écarté : « déclaration remplacée au même endroit », qui réintroduit le flou de RD19. Ces cas rares échouent du côté sûr ou presque ; la suite `workItem.testsStart` (RD18) les reprendra.

## 2026-12-07 : suite de RD18 confiée à TEC-95
- Décision de l'utilisateur : RD18 (`workItem.testsStart`, liste des tests nouveaux calculée par la CLI) et la limite de RD25 sont pris en charge par TEC-95 « Sortir les recettes git des skills vers la CLI » (branche `tec/TEC-95-recettes-git-cli`), qui dépend de FEAT-74 et passe avant EPIC-55 / EPIC-68.
- Au bilan : verser RD18 et RD25 comme une suite renvoyant à TEC-95, pas comme une suite isolée.
- Écarté : consigner la leçon de méthode en mémoire ou dans `/atelier:plan`, parce qu'elle est déjà l'ADR 0002, dont TEC-95 ferme la faille (enchaînement des commandes git laissé aux skills).

## 2026-12-07 : tranche 6, ADR et site
- ADR 0019 (numéro vérifié libre sur toutes les branches), statut « proposée » en attendant l'acceptation de l'utilisateur (ADR 0013).
- ADR 0006 : aucun précédent de « portée modifiée » dans `docs/decisions` ; ligne d'en-tête « Portée modifiée par : 0019 » et complément de la ligne de coût du regel. Écarté : réécrire sa « Décision », pour garder l'ajout minimal.
- Site : page `fondations/supervision.md`, parce que la table et la résolution sont citées depuis quatre pages. Écarté : tout mettre dans `reference/configuration.md`.
- La page supervision cite l'ADR 0019 en texte, sans lien : aucune page du site ne lie les ADR, et un lien vers `main` serait mort jusqu'à la fusion.
- La table « qui décide quoi » est reprise complète (AC-11), avec la mention que seule la ligne de la relecture des tests est livrée par ce lot. Écarté : n'afficher que cette ligne.
- `reference/commandes.md` : les entrées `/atelier:new`, `/atelier:sign`, `/atelier:status` ne sont pas retouchées ; le niveau y est décrit par les pages du cycle, la page supervision et la ligne `atelier status`.
- La note de version de la PR (chantiers signés sans champ passés au niveau résolu) s'écrit à l'ouverture de la PR.
- 2026-12-07 : ADR 0019 accepté par l'utilisateur (« oui », en réponse explicite à la question d'acceptation), avant la revue de la tranche 6, à sa demande ; toute correction de revue qui le touche rouvrira son acceptation.

## 2026-12-07 : revue 1 de la tranche 6, ADR 0019 réaccepté
- RD30 : l'ADR 0019 disait que `write-tests` ne transmet pas ses arguments au relecteur de tests ; il lui transmet la raison de la réouverture au regel, et seul `--args` d'`agent-settings` est exclu (SD6, OD14). Corrigé, avec la conséquence sur le gel : le reviewer signale un ajout d'assertion à chaque revue de tranche, pas « à chaque réouverture ».
- RD31 : l'ADR 0019 est né « acceptée » dans fe9e8cf, et la trace de l'accord n'est arrivée que dans c08cdbe ; le statut « proposée » noté plus haut n'a jamais été commité. Écart constaté, réglé par cette réacceptation, commitée avec l'ADR modifié (ADR 0013).
- 2026-12-07 : ADR 0019 corrigé (RD30) réaccepté par l'utilisateur (« oui », en réponse explicite à la question qui proposait la correction et la réacceptation).

## 2026-12-07 : revue 1 du chantier, défaut `full`, ADR 0019 réaccepté
- RD42 : niveau par défaut `full` au lieu de `light`, décision de l'utilisateur (le défaut met le plus l'humain dans la boucle et ne change rien à la mise à jour ; l'allègement se choisit). Specs FEAT-74 et EPIC-68 amendées (f378f48, 8534724), code et tests (e2109bb), site (4e6dfca), ADR 0019 corrigé (défaut, règle, alternative « défaut `light` » rejetée, alternative du repli reformulée : la faute de frappe « changerait le niveau », conséquence sur les chantiers signés).
- Tests du bandeau [FEAT-44 AC-1] et [FEAT-65 AC-1] (`band.test.mjs`) : ils attendaient « supervision légère » pour une fixture sans niveau, donc le défaut ; décision de l'utilisateur : attendre « supervision complète ». Écarté : déclarer `light` dans la fixture partagée.
- RD37 écarté (décision de l'utilisateur) : un chantier actif a toujours un `spec.md` (FEAT-46 AC-6), le cas « chantier actif sans spec » n'existe pas par la CLI ; « sans chantier actif » est couvert par AC-4. Écarté : exporter `supervisionFacts` pour tester un état impossible.
- OD8 et RD7 soldés dans e2109bb (trois tests ajoutés, test des templates déplacé à l'identique).
- 2026-12-07 : ADR 0019 modifié (RD42) réaccepté par l'utilisateur (« oui », en réponse explicite à la question qui proposait la modification et la réacceptation).
