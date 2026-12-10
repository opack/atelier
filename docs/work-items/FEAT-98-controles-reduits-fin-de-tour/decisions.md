# Décisions : FEAT-98 Contrôles réduits en fin de tour

## 2026-12-09 : un seul ADR pour les niveaux de vert et les sources d'un vert complet
- Contexte : EPIC-97 confie à ce chantier la règle de portée projet sur ce que vaut un vert ; FEAT-99 la respecte.
- Écarté : deux ADR (vert réduit, contrôle lancé par l'agent), parce que c'est une seule règle sur ce que vaut un vert.
- Conséquence : l'ADR proposé est écrit avec le plan ; à accepter par `/atelier:adr 0027` avant la clôture.
- Portée : projet, ADR 0027

## 2026-12-09 : une commande réduite invalide fait lancer la commande complète
- Contexte : l'ADR 0019 dit d'une valeur de `supervision` invalide « une erreur, jamais un repli » ; `reducedCommand` suit son modèle de signalement.
- Écarté : refuser de lancer le contrôle, ou bloquer le hook, parce que ce serait moins de contrôle ou une faute de configuration qui bloque sa correction ; l'ADR 0019 ne porte que sur `supervision`, dont le repli affaiblirait la supervision.
- Conséquence : le repli va vers la commande complète, plus stricte ; le problème reste signalé par `status` et `check-spec`.

## 2026-12-09 : une clé invalide est une note de check-spec, pas un manque
- Contexte : `/atelier:sign` s'arrête tant que `check-spec` liste des points ; l'AC-10 veut que la signature ne soit pas bloquée.
- Écarté : la mêler à `configProblem`, parce que `sign` refuserait alors toute signature.
- Conséquence : `check-spec` affiche la ligne en note, sans changer son code de sortie (tranche 3).

## 2026-12-09 : une commande faite d'espaces est invalide
- Contexte : AC-10 dit « texte non vide ».
- Écarté : l'accepter, parce que le shell lancerait une commande vide qui réussit, donc un vert réduit sans rien vérifier.
- Conséquence : validation après suppression des espaces (tranche 3).

## 2026-12-09 : le domaine d'un module est le premier segment de son nom
- Contexte : `lib/list-open.mjs`, `lib/review-points.mjs` ont leurs propres fichiers de test ; on ne sait pas toujours si un nom composé est un domaine ou un sous-domaine.
- Écarté : une table explicite des domaines, parce qu'elle vieillit à chaque module ajouté.
- Conséquence : `scripts/affected-tests.mjs` retient `<segment>.test.mjs` et `<segment>-*.test.mjs`, sur-ensemble des deux lectures ; un module sans test trouvé lance toute la suite (tranche 4).

## 2026-12-09 : l'ADR est écrit avec le plan, pas dans une tranche
- Contexte : le planner proposait une tranche « ADR » sans code.
- Écarté : une tranche à part, parce que `/atelier:plan` crée l'ADR retenu dans le commit du plan et qu'une tranche sans code ne mérite pas un fil.
- Conséquence : 6 tranches.

## 2026-12-09 : tranche 1, parties pures d'AC-1 et AC-4 testées d'avance ; arrêt au premier échec testé en tranche 2
- Contexte : `decideStop` filtre la liste par `nonCodePaths` et passe au complet sans base lisible dès la tranche 1, alors que le plan range AC-1 et AC-4 en tranche 2 ; l'arrêt de la série au premier échec (AC-3) est une propriété du lanceur de la CLI, qui ignore encore le plan en tranche 1.
- Écarté : laisser ce code de la tranche 1 sans test jusqu'à la tranche 2 ; tester l'arrêt au premier échec par un test pur, impossible avec un lanceur unique.
- Conséquence : deux tests purs étiquetés AC-1 et AC-4 en tranche 1 ; en tranche 2, un test de bout en bout avec deux contrôles factices (le premier échoue, le second ne tourne pas), étiqueté AC-3 (accord de Didier).

## 2026-12-09 : tranche 1, choix de l'implémentation
- La commande réduite est lancée sans les espaces qui l'entourent (`validReducedCommand` rend le texte nettoyé). Écarté : lancer la valeur brute, sans intérêt.
- `withGreen(state, tree, level)` vaut `'full'` par défaut. Écarté : un niveau obligatoire, parce que le défaut garde corrects les appelants existants ; `runChecksOnce` le passe quand même explicitement.

## 2026-12-09 : OD1 écarté (retour sur un vert complet sans avancer `lastAnyGreen`)
- Contexte : quand l'état revient sur `lastGreen`, la fin de tour passe sans noter `lastAnyGreen` ; la liste du tour suivant est alors un sur-ensemble (fichiers déjà vérifiés verts).
- Écarté : la correction (2 lignes), parce qu'elle demande de rouvrir les tests figés pour un cas rare (modification annulée puis reprise) qui ne coûte que des tests en trop, jamais un contrôle perdu.
- Conséquence : aucune sur la justesse ; un peu de temps en trop dans ce cas (accord de Didier).

## 2026-12-09 : tranche 3, signalement d'un `reducedCommand` invalide
- `check-spec` affiche le problème en note (ligne brute, comme la note sur les relations), hors des problèmes qui donnent le code 2. Écarté : le ranger parmi les problèmes de la spec, ce qui changerait le code de sortie et ferait refuser `sign` (contraire à AC-10).
- `reducedCommandProblems` lit `config.checks` directement, sans passer par `checkSpecParts` : la clé ne concerne pas la spec. Elle réutilise `validReducedCommand`, celle de la fin de tour : une valeur signalée est exactement une valeur remplacée par la commande complète.
- Fin de tour : rien à changer, `checksPlan` passait déjà par `validReducedCommand`.

## 2026-12-09 : tranche 4, choix de `scripts/affected-tests.mjs`
- Un fichier que le script ne reconnaît pas (skill, agent, template, site, autre script, `plugin.json`) lance toute la suite, comme un module de `lib/` sans test de domaine. Écarté : l'ignorer, parce qu'on ne sait pas quels tests le lisent (les tests `docs*` lisent le site et les skills).
- Les tests d'architecture ne s'ajoutent que pour un module de `lib/` ou `lib/cli/` ; un fichier de test changé est lancé seul (spec et test figé).
- `main` ne tourne qu'en lancement direct, sans shell, `cwd` à la racine, et rend le code de sortie de `node --test` (1 sur signal ou erreur de lancement) ; une sélection vide sort 0.

## 2026-12-09 : tranche 4, majorant du domaine `next-step`
- `npm run measure:tests -- next-step*.test.mjs architecture*.test.mjs` (commit 967a8ec + script non commité, Node 22.23.5, git 2.43.0, Linux 4 cœurs, cloud) : 9,4 s pour `next-step*`, 1,2 s pour `architecture*`, 10,5 s en série. Sous les 15 s : pas d'alerte.
- Lancement réel du script (fichiers en parallèle), 3 passages : `lib/next-step.mjs` 9,0 à 9,9 s (10 fichiers, 113 tests) ; `lib/stop-hook.mjs` 1,0 à 1,1 s (9 fichiers, 76 tests). Suite complète (`npm test`) sur la même machine : 66 s.
- La mesure d'AC-16 (tranche 6) reste à faire avec `hook-gate` et la clé déclarée.

## 2026-12-09 : tranche 4, points du contrôle de surapprentissage (choix de Didier)
- OD2 reporté au bilan (Suites) : un module ne retient que les tests de son domaine, pas ceux des autres domaines qui l'importent (ex. `lib/checks.mjs` ne lance pas `stop-hook-reduced.test.mjs`). Écarté pour cette tranche : retenir les tests qui importent le module, parce qu'il faut amender AC-12 et rouvrir les tests ; la régression reste vue à la revue et à la clôture, qui relancent tout. Le guide (tranche 5) cite ce cas comme exemple de commande trop étroite.
- OD3 écarté : un test modifié seul ne lance pas les tests d'architecture ; le défaut de convention est vu à la revue, et la correction demanderait d'amender la spec.
- OD4 écarté : `main` n'a pas de test ; il est correct à la lecture et la mesure de la tranche 6 le fait tourner.

## 2026-12-09 : tranche 4, correction de RD6 (choix de Didier)
- `main` tourne quand `realpathSync(process.argv[1])` vaut le chemin réel du script (commit 6aa00f2) : Node résout déjà les liens et jonctions du fichier principal dans `import.meta.url`.
- L'appel est dans un `try/catch` qui rend « pas un lancement direct ». Écarté : l'expression seule, parce que `test-names.test.mjs` charge les tests en `--eval`, où `argv[1]` n'est pas un chemin (ENOENT à l'import du script).
- OD5 écarté : le `catch` muet pourrait refaire un vert réduit sans test si `isMain()` se trompait ; aucun scénario réel, et la revue comme la clôture relancent la suite complète. Correction possible si le script est retouché : séparer la logique pure du point d'entrée.
- OD6 écarté : le cas `--eval` n'est couvert que par `test-names.test.mjs` ; une régression y reste bruyante à la suite complète, et la couvrir demanderait de rouvrir les tests.

## 2026-12-09 : tranche 5, site et guide (validé par Didier)
- L'ADR 0027 n'est pas cité par son numéro : le site ne cite que des ADR acceptés, et une mention « proposé » deviendrait fausse à l'acceptation. Écarté : le citer comme proposé.
- Entrée « La commande réduite » en fin de la section « Commencer » de la barre latérale : la page vit dans `site/guide/`, et le plan parlait d'une section « Guide » qui n'existe pas. Écarté : « Préparer le projet », dont les pages vivent sous `site/projet/`.
- `reducedCommand` a sa propre section dans `configuration.md`, et la ligne `checks` du tableau y renvoie. Écarté : une ligne de premier niveau dans le tableau, parce que la clé appartient à un contrôle, pas au fichier.
- Pages corrigées hors plan parce qu'elles étaient devenues fausses : la ligne `atelier checks` de `commandes.md` et la garantie sur les contrôles de `limites.md`. `cycle/implementation.md` reçoit une puce de renvoi vers le guide.
- Les options des lanceurs (jest, vitest, nx, testmon) ne sont confirmées que par recherche web, car leurs sites officiels sont bloqués par le réseau du cloud. Le guide invite à les vérifier ; le script go test a été essayé sur un module Go temporaire.

## 2026-12-09 : tranche 6, mesure de l'AC-16
- Conditions : cloud, Linux 4 cœurs, Node 22.23.5, git 2.43.0, commit 7937154, worktree temporaire détaché sans pointeur de chantier, débrayage `mesure`, `"reducedCommand": "node scripts/affected-tests.mjs"` ajoutée au contrôle `tests` dans le worktree seulement (non commitée), vert complet par `atelier checks` (72 s) puis copie de `.atelier/gate.json` restaurée avant chaque passage. Ce n'est pas la machine du §2 d'EPIC-97 : suite complète mesurée sur la même machine, `npm run measure:tests -- --suite` : 66, 69 et 70 s, médiane 69 s (1418 tests).
- `next-step` (une ligne de commentaire dans `lib/next-step.mjs` et `test/next-step.test.mjs`) : `hook-gate` 10,4 ; 10,8 ; 10,4 s, médiane 10,4 s. Fichiers lancés : les 4 `next-step*.test.mjs` et les 6 `architecture*.test.mjs` (113 tests).
- `stop-hook` (même geste) : 1,39 ; 1,34 ; 1,34 s, médiane 1,34 s. Fichiers lancés : les 3 `stop-hook*.test.mjs` et les 6 `architecture*.test.mjs`.
- Chaque passage rend la main sans blocage et n'écrit que `lastAnyGreen` (`lastGreen` inchangé) : le niveau réduit a bien tourné, avec la liste attendue dans `.atelier/changed-files` (le module et son test). Les deux médianes sont sous 15 s : AC-16 tenu, gain de 69 s à 10 s au pire domaine mesuré.

## 2026-12-10 : relecture de l'ADR 0027 avant acceptation (choix de Didier)
- AD1 : ajout de la conséquence « l'environnement du shell de l'agent n'est pas vu » et de l'alternative « ne reconnaître aucune commande de l'agent » ; le Contexte situe la règle face à l'ADR 0004 (elle crédite un résultat, elle ne bloque rien).
- AD2 : le titre nomme les deux sources d'un vert complet (atelier, agent à l'identique). Écarté : scinder en deux ADR, contraire au choix d'EPIC-97 d'un seul ADR.
- AD3 : la puce 2 pose la propriété d'un vert complet au lieu de la liste des commandes, passée dans le Contexte ; la puce 1 dit « doit lancer ». La conséquence « le site explique… » est retirée (livrable, pas conséquence).

## 2026-12-10 : ADR 0027 acceptée par Claude
