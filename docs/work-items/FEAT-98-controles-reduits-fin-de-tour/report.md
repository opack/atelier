# Bilan : FEAT-98 Contrôles réduits en fin de tour

## 1. Résumé
La fin de tour peut lancer, pour chaque contrôle qui en déclare une, une commande réduite (`reducedCommand`) qui reçoit la liste des fichiers de code changés depuis le dernier vert, quel qu'en soit le niveau ; un vert réduit ne vaut que pour la fin de tour, `atelier checks`, `close-check` et `set-status done` exigeant un vert complet (ADR 0027).
Pour les utilisateurs d'atelier dont la suite est longue, et pour ce dépôt, qui déclare `node scripts/affected-tests.mjs` comme commande réduite du contrôle `tests`.
État final : 16 AC tenus, 6 tranches et la revue du chantier validées, version 0.27.0 ; fin de tour mesurée à 10,4 s au pire domaine contre 69 s pour la suite complète.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : liste des fichiers depuis le dernier vert, commande réduite lancée | tenu | `stop-hook-reduced.test.mjs`, `checks-reduced.test.mjs` (5 tests) |
| AC-2 : contrôle sans commande réduite lancé au complet | tenu | `stop-hook-reduced.test.mjs` |
| AC-3 : chaque contrôle à son niveau, dans l'ordre, arrêt au premier échec | tenu | `stop-hook-reduced.test.mjs`, `checks-reduced.test.mjs` (bout en bout, 2 contrôles factices) |
| AC-4 : sans vert lisible, suite complète | tenu | `stop-hook-reduced.test.mjs`, `checks-reduced.test.mjs` |
| AC-5 : aucun fichier de code changé depuis le vert, rien lancé | tenu | `stop-hook-reduced.test.mjs` |
| AC-6 : vert réduit sans effet sur `checks`, `close-check`, `set-status done` | tenu | `stop-hook-reduced.test.mjs`, `checks-reduced.test.mjs` |
| AC-7 : vert complet, rien relancé ; un réduit ne l'écrase pas | tenu | `stop-hook-reduced.test.mjs` |
| AC-8 : autres clés de `gate.json` conservées | tenu | `checks-reduced.test.mjs` |
| AC-9 : blocage avec la commande réellement lancée, anti-boucle | tenu | `stop-hook-reduced.test.mjs` |
| AC-10 : `reducedCommand` invalide signalée par `status` et `check-spec`, sans bloquer `sign` | tenu | `checks-config.test.mjs`, `checks-reduced.test.mjs`, `stop-hook-reduced.test.mjs` |
| AC-11 : noms de fichiers spéciaux transmis intacts | tenu | `checks-reduced.test.mjs` |
| AC-12 : sélection des tests du script de ce dépôt | tenu | `affected-tests.test.mjs` (14 tests) |
| AC-13 : pages Configuration et Limites | tenu, vérifié en revue | revues de la tranche 5 et du chantier |
| AC-14 : guide de la commande réduite | tenu, vérifié en revue | revues 1 à 4 de la tranche 5 |
| AC-15 : ADR des niveaux de vert | tenu | ADR 0027, accepté par Didier le 2026-12-10 |
| AC-16 : fin de tour sous 15 s sur deux domaines | tenu, par mesure | `decisions.md` (tranche 6) : voir ci-dessous |

Mesure de l'AC-16 (tranche 6, commit 7937154) : cloud, Linux 4 cœurs, Node 22.23.5, git 2.43.0, worktree temporaire sans pointeur, débrayage `mesure`, commande réduite déclarée dans le worktree, vert complet par `atelier checks` puis `gate.json` restauré avant chaque passage. `hook-gate` après une ligne changée dans le module et son test : `next-step` 10,4 / 10,8 / 10,4 s (médiane 10,4 s, 113 tests) ; `stop-hook` 1,39 / 1,34 / 1,34 s (médiane 1,34 s). Suite complète sur la même machine (`measure:tests -- --suite`) : 66 / 69 / 70 s, médiane 69 s. Ce n'est pas la machine du §2 d'EPIC-97.

Écarts : la ligne `reducedCommand` de `.claude/atelier.json`, prévue comme une proposition à l'utilisateur en tranche 4, a été écrite à la revue du chantier (RD13, choix de Didier). Pages du site corrigées hors plan parce que devenues fausses (`commandes.md`, `limites.md`, `cycle/implementation.md`), consignées dans `decisions.md`.

## 3. Choix techniques
- ADR 0027 : un vert réduit ne vaut que pour la fin de tour ; un vert complet ne vient que d'un passage complet, lancé par atelier ou par l'agent à l'identique.
- `gate.json` à deux niveaux : `lastGreen` (vert complet, inchangé) et `lastAnyGreen` (vert à n'importe quel niveau, base de la liste ; choix de Didier, EPIC-97 amendé).
- Une `reducedCommand` invalide (non texte, vide ou faite d'espaces) fait lancer la commande complète et se signale en note de `check-spec` et dans `checksProblems` de `status`, sans bloquer la signature.
- Liste transmise par un fichier `.atelier/changed-files` (un chemin par ligne, UTF-8) dont le chemin absolu est dans `ATELIER_CHANGED_FILES`, seulement aux commandes réduites ; aucun nom de fichier ne passe par le shell.
- `scripts/affected-tests.mjs` : domaine = premier segment du nom du module ; fichier partagé, non reconnu, module sans test ou liste illisible : toute la suite.

## 4. Éléments de code principaux
- `plugins/atelier/lib/checks.mjs` : `validReducedCommand`, `hasReducedCommands`, `checksPlan`, `anyGreenOn`, `withGreen(state, tree, level)`, `reducedCommandProblems`.
- `plugins/atelier/lib/stop-hook.mjs` : `decideStop` à deux niveaux (ordre des étapes décrit dans `plan.md`).
- `plugins/atelier/lib/cli/checks.mjs` : `changedPathsBetween`, `runChecks(projectRoot, config, plan, changed)` (fichier de liste, variable, arrêt au premier échec), `runChecksOnce` toujours au complet.
- `plugins/atelier/lib/cli/stop-hook.mjs`, `lib/cli/spec.mjs`, `lib/cli/next-step.mjs` : branchement, note de `check-spec`, `checksProblems`.
- `scripts/affected-tests.mjs` : `readChangedFiles`, `selectTests`, `isMain`.
- Site : `site/guide/commande-reduite.md`, `site/reference/configuration.md`, `site/reference/limites.md`.

## 5. Pistes écartées
- Deux ADR (vert réduit, commande de l'agent) : une seule règle sur ce que vaut un vert (AD2 de la relecture de l'ADR).
- Refuser ou bloquer sur une `reducedCommand` invalide : moins de contrôle, ou une faute de configuration qui bloque sa correction.
- Table explicite des domaines dans le script : elle vieillirait à chaque module.
- Une tranche « ADR » sans code : l'ADR est écrit avec le plan.
- OD1 (avancer `lastAnyGreen` au retour sur un vert complet), RD2 à RD4 (liste partagée entre fins de tour simultanées, saut de ligne dans un nom, `--` après les arbres), OD3 à OD6 : sans scénario réaliste ou coût disproportionné, voir `decisions.md` et `review.md`.

## 6. Dette assumée
- Un test que la commande réduite ne sélectionne pas n'est rattrapé qu'au niveau complet, à la revue ou à la clôture (ADR 0027).
- La justesse de la commande réduite est de la responsabilité du projet ; le guide donne des exemples par lanceur vérifiés par recherche web (sites officiels bloqués en cloud), seul go test a été essayé.
- La mesure de l'AC-16 a été faite en cloud, pas sur la machine du §2 d'EPIC-97.
- La commande réduite de ce dépôt n'agit qu'une fois la version 0.27.0 installée depuis `main` (ADR 0008).

## 7. Suites
- F1 : factoriser `hookGate`, dupliqué dans trois fichiers de test, dans `helpers.mjs`, à la prochaine réouverture des tests du domaine (RD5).
- F2 : tester la règle « fichier non reconnu : toute la suite » de `scripts/affected-tests.mjs` (cas paramétrés skill, template, autre script, `plugin.json` → `'all'`), avec F1 (RD7).
- F3 : `scripts/affected-tests.mjs` ne retient que les tests du domaine d'un module, pas ceux des autres domaines qui l'importent (ex. `lib/checks.mjs` ne lance pas `stop-hook-reduced.test.mjs`) ; retenir les tests qui importent le module demande d'amender l'AC-12 (OD2).

## 8. Verdict de revue
Revues : tranche 1 (1 revue), tranche 2 (1), tranche 3 (1), tranche 4 (2), tranche 5 (4), tranche 6 (1), chantier (2) ; aucun bloquant sur tout le chantier. Revue du chantier enregistrée au commit 4bff512.

| Point | Traitement |
|---|---|
| RD1 | exception acceptée (Didier, 2026-12-09) : commit f4cf7e9 hors convention, amendement de l'EPIC parent |
| RD2 | écarté : pas de scénario réaliste |
| RD3 | écarté : pas de scénario réaliste |
| RD4 | écarté : pas de scénario réaliste |
| RD5 | reporté : suite F1 |
| RD6 | corrigé (6aa00f2) |
| RD7 | reporté : suite F2 |
| RD8 | corrigé (15111a1) |
| RD9 | corrigé (b5bd497) |
| RD10 | corrigé (9a37f8a) |
| RD11 | corrigé (02a9bca) |
| RD12 | corrigé (2fadcb6) |
| RD13 | corrigé (54b6744) |
| RD14 | corrigé (54b6744) |
| RD15 | corrigé (54b6744) |

- Verdict : accepté
- Validé par : Didier (Opack)
- Date : 2026-12-10
