# Décisions : TEC-139 Retirer les tests de chantier ajoutés après TEC-80

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal. -->

## 2026-12-23 : une seule tranche
- Contexte : le planner en proposait deux, pour isoler `docs-adr` et `docs-slices-no-code`, les deux vrais jugements.
- Écarté : deux tranches, parce que trois revues coûtent trop pour un diff surtout fait de suppressions et de renommages.
- Conséquence : ces deux fichiers sont signalés au relecteur.

## 2026-12-23 : les contrôles de l'ancienne recette d'ADR dans les messages de la CLI restent
- Contexte : `adrRecipeProblems` (`helpers-adr.mjs`) et « refuse le commit seul de l'ADR vide et le push pour réserver » (`architecture-adr.test.mjs`, FEAT-125) refusent la recette d'avant FEAT-125 ; ils manquent au tableau de la spec.
- Écarté : les retirer (amendement du tableau), parce que cette forme contredit une règle en vigueur, l'ADR 0055, et que le texte lu est un message de la CLI : forme interdite, pas seulement retirée.
- Conséquence : cas douteux gardé, à citer au bilan.

## 2026-12-23 : recherche du recensement élargie, autres cas douteux gardés
- Contexte : la méthode de l'AC-3 ne trouve ni les absences vérifiées par un `.test(` nié, ni certains noms.
- Décidé : chercher aussi les `.test(` niés et les noms en « encore », « toujours », « actuel », « reopening », « cases added » ; renommer « schemaVersion vaut toujours 1 » en « vaut 1 » (`problems-command`).
- Gardés, avec leur raison : `Statut` dans `adr-new` et `adr-accept` (forme que le contrôle d'un ADR refuse) ; `stepLabel` dans `overview-contract` (modèle en codes, ADR 0024) ; `--args` dans `agent-settings-docs` (appel exact de la commande) ; les `describe` qui citent une revue entre parenthèses (`companion-roots`, `companion`, `next-step-companion`, `write-guard-companion` : SD3) ; « n'est plus un ancêtre », « ne remplace plus un titre » et semblables (un état, pas l'histoire du code).

## 2026-12-23 (Claude) : tests touchés, essais et recensement
- Suite : 2 986 tests avant, 2 957 après (22 retirés de `docs-test-labels`, 5 de `docs-slices-no-code`, 2 de `docs`), 0 échec, 3 ignorés.

Retraits et réductions (`plugins/atelier/test/`) :

| Fichier › test | Catégorie | Moitié positive, ou perte assumée |
|---|---|---|
| `docs-test-labels` (fichier entier, 22 tests `[TEC-64 AC-9]`) | C | aucune : perte assumée par la spec, `mode` = `companion` compris |
| `docs-slices-no-code` › « le template du plan donne en exemple… » | C | remplacé par « l'entrée d'exemple du template du plan, en commentaire, est lue comme une tranche sans livrable de code » (`noCodeSlices` rend `[2]`) |
| `docs-slices-no-code` › « la skill plan et l'agent planner expliquent quand déclarer… » | C | réduit : « la skill plan et l'agent planner citent la déclaration que le code analyse » |
| `docs-slices-no-code` › 5 tests sur la skill `review`, la conception, la revue, la référence des commandes et le site | C | textes non gardés ; comportement dans `slices-no-code.test.mjs` |
| `docs-adr` › « l'étape 4 du §5 porte la recette… » | C, A | réduit : « l'étape de la skill que nomme ADR_CREATION_RECIPE existe et appelle la commande qu'elle donne » ; codes 3 et 5 de la commande dans `registry-adr.test.mjs`, leur mention dans la skill n'est plus vérifiée |
| `docs` › « fait créer le squelette d'un compagnon neuf… » (assertion `git init`) | A | appel d'`atelier companion create` sur l'entrée standard, même test |
| `docs` › « signale les contrôles qui parcourent tout le dossier… » (2 tests) | C | aucune : formulation, aucun contrat avec le code |
| `companion-tree-places` (assertion `/arbre/`) | A | « dépôt distinct du projet » et « un dossier qui le contient », même test |
| `problems-command` › « doublon dans l'arbre courant… » et le test des sorties `--json`, `--ready`, `--problems` | A | une seule ligne d'erreur, avec le renvoi ; sortie d'erreur vide pour les autres |
| `ready-git` › « deux dossiers du même identifiant… » | A | sortie d'erreur vide |
| `pointer` › « actif par le repli… » (« déduit des commits ») | A | présence de « (par `branch:`) », absence sous pointeur |
| `conventions` › « une sous-commande hors branch et commit… » (cas `reserves-id`) | A | cas `inconnue` et `['branch', 'commit']` |

Renommages : ceux du plan, tous faits (tests et `describe`). S'y ajoute le `describe` de `docs-adr` : « /atelier:plan : recette de création d'un ADR » devient « ADR creation recipe cited by the CLI messages ».

Essais de mise en échec, source cassée puis restaurée, tous concluants : `docs-slices-no-code` (template, skill, planner, `noCodeSlices`), `docs-adr` (étape retirée, commande changée, constante reformulée), `problems-command`, `ready-git`, `conventions`, `pointer`.

Recensement de l'AC-3 :
- noms : 3 579 déclarations `it`, `test`, `describe` ; les résultats restants décrivent un comportement, un état ou des données, ou citent une revue entre parenthèses (SD3) ;
- absences : 412 lignes, dans les fichiers modifiés depuis 9dbc62c, lues à la ligne d'assertion (sans ouvrir chaque test), complétées par la recherche des motifs absents du code actuel mais présents dans son historique ;
- lecteurs des skills, agents, templates et du site : contrats avec le code ou formes interdites seulement.

Cas douteux gardés, en plus des entrées ci-dessus :
- `integration` › « le message demande une fusion de la branche distante sans imposer de message de commit » : la convention de commit appartient au projet (`commitFormat`), imposer un sujet est une forme interdite ;
- `follow-ups-checks` › « une section « Dette et suites » encore présente » : lecture stricte d'un ancien format, exigée par `CLAUDE.md` ;
- `band` et `next-step-fork`, absence de « officiel » : règle de l'ADR 0050 ;
- `docs` › « n'indexe dans git que des chemins nommés » et le rappel du remote : cités par la spec ;
- commentaires « Slice 5… » de `repo-state` : ils ne décrivent rien de retiré.
