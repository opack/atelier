# Bilan : TEC-139 Retirer les tests de chantier ajoutés après TEC-80

## 1. Résumé
Les tests de `plugins/atelier/test/` qui ne servaient qu'à valider leur chantier, ajoutés après TEC-80 ou manqués par lui, sont retirés, réduits à leur contrat avec le code, ou renommés par ce qu'ils vérifient. Seuls 18 fichiers de test changent (+61 −194 lignes) : 2 957 tests au lieu de 2 986, avant la fusion de `main`. Dernier enfant du lot 6 d'EPIC-55, il rétablit ses AC-1 et AC-3.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | tenu | vérifié en revue ; liste ci-dessous |
| AC-2 | tenu | vérifié en revue ; moitiés positives ci-dessous |
| AC-3 | tenu | recensement ci-dessous, refait par le relecteur ; aucun test d'absence ajouté |
| AC-4 | tenu | CI du 2026-12-23 (run 51456936774) : les dix jobs de la suite verts, Linux et Windows, Node 22 et 24, sur la fusion avec `main` f5874a1 ; le diff ne touche que `plugins/atelier/test/` et les documents de TEC-139 et d'EPIC-55 |

AC-4 : dans ce run, le job `tests` échoue à sa seule étape `check-merge` (FEAT-114), qui refuse la fusion tant que le chantier n'est pas clos. `main` 3ffa26b (FIX-104) est fusionné depuis, sans conflit, contrôles verts sous Linux ; la CI repasse sur le commit de clôture.

**AC-1 et AC-2 : tests retirés ou réduits** (`plugins/atelier/test/`) :

| Fichier › test | Catégorie | Moitié positive, ou perte assumée |
|---|---|---|
| `docs-test-labels` (fichier entier, 22 tests [TEC-64 AC-9]) | C | aucune ; perte assumée : la citation de `mode` = `companion` (SD1) |
| `docs-slices-no-code` › « le template du plan donne en exemple… » | C | remplacé par « l'entrée d'exemple du template du plan, en commentaire, est lue comme une tranche sans livrable de code » |
| `docs-slices-no-code` › « la skill plan et l'agent planner expliquent quand déclarer… » | C | réduit : « la skill plan et l'agent planner citent la déclaration que le code analyse » |
| `docs-slices-no-code` › 5 tests sur la skill `review`, la conception, la revue, la référence des commandes et le site | C | textes non gardés ; comportement dans `slices-no-code.test.mjs` |
| `docs-adr` › « l'étape 4 du §5 porte la recette… » | C, A | réduit : « l'étape de la skill que nomme ADR_CREATION_RECIPE existe et appelle la commande qu'elle donne » ; codes 3 et 5 de la commande dans `registry-adr.test.mjs` ; perte assumée : leur mention dans la skill (SD1) |
| `docs` › « fait créer le squelette d'un compagnon neuf… » (assertion `git init`) | A | appel d'`atelier companion create` sur l'entrée standard, même test |
| `docs` › « signale les contrôles qui parcourent tout le dossier… » (2 tests) | C | aucune : formulation, aucun contrat avec le code |
| `companion-tree-places` (assertion `/arbre/`) | A | « dépôt distinct du projet » et « un dossier qui le contient », même test |
| `problems-command` › « doublon dans l'arbre courant… » et le test des sorties `--json`, `--ready`, `--problems` | A | une seule ligne d'erreur, avec le renvoi ; sortie d'erreur vide pour les autres |
| `ready-git` › « deux dossiers du même identifiant… » | A | sortie d'erreur vide |
| `pointer` › « actif par le repli… » (« déduit des commits ») | A | présence de « (par `branch:`) », absence sous pointeur |
| `conventions` › « une sous-commande hors branch et commit… » (cas `reserves-id`) | A | cas `inconnue` et `['branch', 'commit']` |

**AC-1 : renommages** (étiquettes inchangées) :
- tests : `companion-tree-places`, `problems-command` (2), `ready-git`, `integration-base-options`, `pointer-companion-fetch`, `pointer-move-fetch` (2), `pointer` ;
- `describe` : `title-command`, `remote-git`, `remote-command`, `repo-state`, `review-measures`, `merge-commit`, et `docs-adr`, hors du tableau de la spec.

Les nouveaux noms sont dans `plan.md` et `decisions.md`.

**AC-3 : recensement**
- Noms : recherche des motifs de la spec, élargie à « encore », « toujours », « actuel », « reopening » et « cases added », sur 3 579 déclarations `it`, `test` et `describe`. Les résultats restants décrivent un comportement, un état ou des données, ou citent une revue entre parenthèses (SD3).
- Absences : 412 lignes, dans les fichiers modifiés depuis 9dbc62c, lues à la ligne d'assertion. Le relecteur a refait la recherche et ouvert les tests ambigus : aucun test manqué.
- Tests qui lisent une skill, un agent, un template ou le site : contrats avec le code ou formes interdites seulement.
- Tests arrivés de `main` pendant le chantier (FEAT-114, FIX-104) : noms et absences ajoutés relus dans le diff, rien à retirer.

**Cas douteux gardés, avec leur raison :**
- `adrRecipeProblems` (`helpers-adr.mjs`) et `architecture-adr` › « refuse le commit seul de l'ADR vide et le push pour réserver » : forme interdite par l'ADR 0055, lue dans un message de la CLI ;
- `Statut` dans `adr-new` et `adr-accept` : forme que le contrôle d'un ADR refuse ;
- `stepLabel` dans `overview-contract` : modèle en codes, ADR 0024 ;
- `--args` dans `agent-settings-docs` : appel exact de la commande ;
- `integration` › « le message demande une fusion de la branche distante sans imposer de message de commit » : la convention de commit appartient au projet ;
- `follow-ups-checks` › « une section « Dette et suites » encore présente » : lecture stricte d'un ancien format, exigée par `CLAUDE.md` ;
- `band` et `next-step-fork`, absence de « officiel » : ADR 0050 ;
- `docs` › rappel du remote et « n'indexe dans git que des chemins nommés » : cités par la spec ;
- `describe` qui citent une revue entre parenthèses (`companion-roots`, `companion`, `next-step-companion`, `write-guard-companion`) : exception SD3 ;
- « n'est plus un ancêtre », « ne remplace plus un titre » et semblables : un état, pas l'histoire du code.

## 3. Choix techniques
- Une seule tranche au lieu des deux proposées à la conception : le diff est surtout fait de suppressions et de renommages.
- Un test réduit garde son étiquette d'origine.
- `docs-adr` lit la skill, le paragraphe, l'étape et la commande dans `ADR_CREATION_RECIPE`, sans les recopier.
- « Ni l'ancien avertissement ni la ligne de renvoi » devient un invariant positif : rien sur la sortie d'erreur.
- PR ouverte avant la clôture, pour obtenir la CI Windows qu'exige l'AC-4.

## 4. Éléments de code principaux
Aucun code du plugin. À lire en premier : `docs-adr.test.mjs` et `docs-slices-no-code.test.mjs`, les deux fichiers réécrits.

## 5. Pistes écartées
- Attendre la fusion de FEAT-62, qui touche aussi `docs.test.mjs` : blocs distincts, exception consignée dans EPIC-55.
- Garder `docs-test-labels` pour la seule citation de `mode` = `companion` : disproportionné.
- Prouver le recensement par un test : ce serait un test d'absence.

## 6. Dette assumée
- Les consignes de TEC-64 et de FEAT-111 dans les skills et les agents ne sont plus gardées par un test : la revue en répond (ADR 0058).
- Sortie d'erreur vide exigée sous `--ready` et `--problems` : un avertissement ajouté plus tard fera échouer ces tests, c'est voulu.
- Pas de montée de version : aucun fichier exécuté par le plugin ne change (spec §4), malgré la politique `patch` arrivée avec FEAT-114.

## 7. Suites
- F1 : un commit du `decisions.md` de l'EPIC parent sur la branche d'un enfant est compté comme du code livré : `atelier status` et l'autopilot proposent alors `/atelier:review` avant toute implémentation. `withoutAtelierWrites` n'écarte que le `plan.md` du parent. Constaté sur ce chantier (commit 84df607), toujours vrai en 0.45.0.

## 8. Verdict de revue
Une revue du chantier (tranche unique), commit 6bb1146 : aucun bloquant.

| Point | Traitement |
|---|---|
| RD1. Une « perte assumée » de trop au journal, `describe` de `docs-adr` omis | corrigé (f52de36) |
| RD2. Sujet du commit 84df607 au nom d'EPIC-55 | exception acceptée : Opack, 2026-12-23 |
| RD3. AC-4 sans preuve faute de PR | exception acceptée : Opack, 2026-12-23 ; la preuve est venue ensuite de la CI de la PR |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
