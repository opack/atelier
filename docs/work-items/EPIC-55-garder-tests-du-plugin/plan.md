# Plan : EPIC-55 Refondre la suite de tests du plugin

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche
Deux pistes. Le nettoyage (lots 1 à 4) retire de la suite ce qui ne protège aucun comportement durable et pose la règle qui empêche d'y remettre des tests de chantier, sans aucun mécanisme nouveau. La suite rapide et portable (lots 5 à 7) rend d'abord la suite portable et protégée par une CI Linux et Windows, puis la rend rapide, mesure en main, sans dépendance.

Les tests sont partagés entre lots par fichier, non par catégorie, pour éviter que deux lots modifient les mêmes fichiers de test. Les lots qui retirent des tests appliquent la règle par avance : aucun test d'absence pour prouver un retrait, la preuve est la relecture et le bilan. La mesure finale de l'AC-9 appartient à la clôture de l'EPIC, sur `main` après la fusion du dernier lot ; les lots 6 et 7 consignent chacun leur médiane dans leur bilan pour voir l'écart venir.

## Lots

| Ordre | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|
| 1 | Retirer l'ancien modèle d'avant les tranches : code et tests de la catégorie B (`sliceState`, `isReviewExempt`, `LEGACY_ROUND`, `legacyRound`), seule l'assertion « old format » du test tdd ; suite `TEC-51/F8` entière. TDD : non. | TEC | — | AC-2, AC-1 (partiel) |
| 2 | Contrats entre textes et CLI : les quatre contrats de l'AC-3 (`lib/cli.mjs` exporte sa table de commandes), retrait des tests C et des tests A ou D de `docs*.test.mjs` et `agent-settings*.test.mjs`, renommages dans ces fichiers ; suites `FIX-42/F4`, `FEAT-47/F2`. TDD : non (au plus une tranche sur le calcul des ancres VitePress). | TEC | — | AC-3, AC-1 (partiel) |
| 3 | La règle : `write-tests`, `build`, `plan`, `close`, agents implementer, reviewer et planner (et tout agent d'écriture des tests d'EPIC-68), templates `plan.md`, `report.md`, `spec-ref.md`, `process.md`, site ; l'ADR ; `CLAUDE.md`. TDD : non. | FEAT | lot 2 ; lots d'EPIC-68 qui réécrivent les mêmes textes, à vérifier au démarrage | AC-4, AC-5, AC-6, AC-7 |
| 4 | Retirer les tests A et D restants (`migration.test.mjs`, `architecture-old-names.test.mjs`, instantanés de `vocabulary.test.mjs`, moitiés négatives), renommages restants, recensement final sur `main` ; suite `REF-34/F5`. TDD : non. | TEC | lot 1 (fichiers partagés) | AC-1 (solde) |
| 5 | Suite portable : isolation de la configuration git au chargement des utilitaires de test (`GIT_CONFIG_NOSYSTEM`, `XDG_CONFIG_HOME` vide, `GIT_CONFIG_GLOBAL` propre aux tests avec identité, `autocrlf`, `templateDir` vide), `tmpdir` résolu, CI `npm test` Node 22 et 24 sur Linux et Windows, contrôle obligatoire sur `main`, Node 22 minimum (`engines` des deux `package.json`, `CLAUDE.md`, site, ADR 0002), montée de version ; tranche de corrections révélées par la CI ; suite `FIX-25/F1`. TDD : oui pour la tranche d'isolation, non pour le reste. | TEC | — | AC-8, AC-10 |
| 6 | Mesurer puis accélérer : durée par fichier et compte des processus `git` (`GIT_TRACE2_EVENT`) et `node`, médiane de départ ; dépôts de test modèles créés une fois et copiés, scission de `helpers.mjs` ; médiane consignée au bilan ; suite `TEC-23/F1`. TDD : non. | TEC | lot 5 | AC-9 (partiel) |
| 7 | CLI appelée dans le processus par les utilitaires de test (aucun changement dans `lib/`), tests de bout en bout sur le binaire réel (entrée, codes de sortie, hooks qui lisent l'entrée standard), médiane au plus de 135 s visée et consignée. Conception à confirmer après la mesure du lot 6. TDD : oui pour le harnais (même `{ status, output }` en processus et par le binaire), non pour la bascule. | TEC | lots 2, 4 et 6 | AC-9 (le gain) |

Ordre : les lots 1, 2 et 5 peuvent partir tout de suite ; le 3 après le 2, le 4 après le 1, le 6 après le 5, le 7 après les 2, 4 et 6. Mesure de l'AC-9 à la clôture de l'EPIC.

## Risques et points d'attention
- Lot 1, zone critique : `sliceState` commande la garde, le gel et l'étape suivante ; relecture ligne à ligne. Le modèle `legacy` n'est plus atteignable par les commandes (`freeze-tests` et `set-reviewed` écrivent `slice: 1` au premier cycle) ; vérifier au démarrage qu'aucun enfant d'EPIC-68 en cours ne s'appuie sur `parsed.legacy`.
- Lot 2 : la règle d'ancres de VitePress réimplémentée peut diverger de la vraie : cas tirés de titres réels du site (accents, ancres explicites), et pas de faux liens morts sur les pages générées au build.
- Lot 3 et EPIC-68 : collision de fond, pas seulement de texte (relecture des assertions perdues à la réouverture, niveaux de supervision, agent d'écriture des tests) : un retrait de preuve nommé au plan validé n'est ni une assertion perdue ni une décision nouvelle (entrée du 2026-12-06 au journal d'EPIC-68) ; porter l'AC-6 par des ajouts localisés.
- Lot 4 : les branches d'EPIC-68 toucheront `test/` ; la vérification `git diff main...<branche>` peut faire attendre ; un cas douteux reste dans la suite.
- AC-5 et le squash : le commit cité au bilan n'est plus joignable depuis `main` après la fusion ; la PR le garde. L'ADR le dit comme limite.
- Lot 5 : neutraliser la configuration globale retire l'identité git dont la CLI a besoin pour commiter : le fichier de configuration des tests la fournit. Les premiers passages en CI révéleront des échecs (chemin court `RUNNER~1` de `mkdtempSync` face au chemin long de `git rev-parse`, casse des fichiers) : tranche dédiée. Relecture ligne à ligne de la neutralisation.
- Lot 7 : une sortie simulée avalée par un `catch` de `lib/cli` (38 `catch` dans 16 modules), un `process.exitCode` qui fuit, une commande qui lit l'entrée standard : le harnais échoue si `main` rend la main après une sortie, remet `exitCode` à zéro dans un `finally`, et refuse `hook-guard` et `hook-gate`. Relecture ligne à ligne.
- AC-9 : estimation du planner, sans mesure, de 150 à 170 s avec les lots 6 et 7 seuls. Le troisième levier, moins de `git` lancés par chaque commande de la CLI (REF, profitable aussi aux hooks), n'est pas au §4 : la conception est relancée après la mesure du lot 6, et la spec amendée avant le lot 7 si ce levier domine.
- Comparabilité de l'AC-9 : la référence va de 261 à 300 s selon la charge ; consigner l'état de la machine avec chaque médiane, refaire la référence si la machine a changé.
- `test/helpers.mjs` est touché par les lots 5, 6 et 7 et par beaucoup de branches : garder les signatures exportées, mettre le nouveau code dans de nouveaux fichiers, vérifier `git diff main...<branche> -- plugins/atelier/test/helpers*.mjs` au début de chaque lot.
- Lancer plusieurs lots en même temps : un worktree par lot ; leurs suites de tests lancées en même temps se ralentissent et peuvent dépasser le délai des contrôles (300 s) tant que le lot 6 n'est pas livré.
- Numéros d'ADR : à prendre selon la règle des ADR en vigueur sur `main` au moment de la rédaction (des numéros sont déjà pris par des branches en cours).
