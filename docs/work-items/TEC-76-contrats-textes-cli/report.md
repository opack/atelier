# Bilan : TEC-76 Contrats entre textes et CLI

## 1. Résumé
Lot 4 d'EPIC-55. Les tests qui lisent les skills, les agents, les templates, le site et le `README.md` ne vérifient plus que des contrats avec le code : commandes et variables citées, liens et ancres du site, options documentées, plus les contrats déjà tenus (défauts des sous-agents, appels de commandes, templates inclus, sections du bilan). Les tests de formulation (C), d'absence d'une forme retirée (A) et d'instantané (D) des six fichiers visés ont quitté la suite ; `docs-placement.test.mjs` est supprimé. Seul changement du plugin : `lib/cli.mjs` exporte sa table de commandes.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Tenu | `docs-contracts.test.mjs` : « the extractor reads commands in code only, with CommonMark fences », « every cited atelier command and ${user_config.x} variable exists » [TEC-76 AC-1] |
| AC-2 | Tenu | `docs-contracts.test.mjs` : « anchors follow the VitePress rule… », « links are resolved to pages and headings, case and bad encoding included », « every internal link of the site leads to an existing page and heading » [TEC-76 AC-2] |
| AC-3 | Tenu | `docs-contracts.test.mjs` : « every option of userConfig and of DEFAULT_CONFIG is documented in configuration.md » [TEC-76 AC-3] |
| AC-4 | Tenu, vérifié en revue | Contrat 3 : `docs.test.mjs` (`review-ids`, `check-commits`, `base --parent`), `docs-follow-ups.test.mjs` (`follow-ups`, `follow-ups --json`), `agent-settings-docs.test.mjs` (appel exact d'`agent-settings`, `atelier checks`). Contrats gardés : `agent-settings-docs.test.mjs` (défauts lus dans `AGENT_DEFAULTS`, `MODELS`, `EFFORTS` ; outils des agents), `docs.test.mjs` (chaque template inclus, 13 au lieu de 2), `docs-follow-ups.test.mjs` (sections de `report.md` lues dans `VOCABULARY`, « Suites » par `readFollowUpsSection`) |
| AC-5 | Tenu, vérifié en revue | Tableaux ci-dessous ; cas douteux et raisons plus bas ; aucun fichier laissé par le garde-fou (FEAT-53 fusionné avant la tranche 5), aucun solde pour le lot 6 |
| AC-6 | Tenu, vérifié en revue | Sabotages ci-dessous, tous en échec puis annulés |
| AC-7 | Tenu | `docs.test.mjs` sans import mort, `node:fs` fusionné dans `review.test.mjs` (et dans `docs-process.test.mjs`) ; plus long fichier touché : `docs-contracts.test.mjs`, 290 lignes ; `npm test` vert (1191 tests) |

Écarts par rapport à la spec : l'amendement du 2026-12-08 ajoute la forme `../x` au contrat 2 et l'appel `atelier checks` de `build` au contrat 3. Le plan prévoyait « docs-process : renommages seuls » ; FEAT-53 étant fusionné, ce fichier a aussi perdu ses tests A/C, comme le §3 l'exige pour les six fichiers.

**Recensement et preuves.**
- Contrat 1 : 378 citations et 10 variables recensées sur `main` au départ, toutes existantes ; aucune citation morte à corriger.
- Contrat 2 : comparaison au build (VitePress 1.6.4, `npm run build` dans `site/`), 33 pages, 235 titres : `id` du HTML produit contre `slugify` et `anchorsOf` du test, 0 écart ; 181 liens lus ; aucun lien ni ancre mort, aucun texte du site corrigé. Rien de commité.
- Sabotages (AC-6) :
  - commande inventée (`atelier agent-setings` dans `skills/build/SKILL.md`) : `plugins/atelier/skills/build/SKILL.md:29: command "atelier agent-setings" is not in the CLI table` ;
  - variable inventée (`${user_config.implementer_efort}`) : `plugins/atelier/skills/build/SKILL.md:29: variable "${user_config.implementer_efort}" is not in userConfig of plugin.json` ;
  - page inexistante (`../cycle/revueX#…` dans `site/agent/revue.md`) : `agent/revue.md: link "../cycle/revueX#_3-traiter-chaque-point" leads to no page` ;
  - ancre faussée (`#_3-traiter-chaque-pointe`) : `… leads to no heading of cycle/revue.md` ;
  - option retirée (`implementer_effort` de `configuration.md`) : `options missing from site/reference/configuration.md: implementer_effort` ;
  - en plus : `## 7. Suites` renommé dans `report.md` fait échouer les deux tests du template ; une ligne ajoutée avant le titre de `templates/process.md` fait échouer 7 tests de comportement de `check-process`.

**Tests retirés ou renommés (AC-5).** Catégories : A absence d'une forme retirée, C formulation ou contrat entre deux textes, D instantané.

`agent-settings.test.mjs` (372 → 211 lignes) et `agent-settings-docs.test.mjs` (198 → 93 lignes) :

| Fichier d'origine | Test ou `describe` | Sort |
|---|---|---|
| agent-settings | defaults and user options : 6 tests [FEAT-27 AC-1, 2, 3, 3, 6, 8] | gardés ; AC-1 lit `AGENT_DEFAULTS` (couvre `planner`, `test-reviewer`) |
| agent-settings | command argument : 5 tests [FEAT-27 AC-4, 5, 7, 8, 9] | gardés |
| agent-settings | atelier agent-settings command : 3 tests [FEAT-27 AC-5, 7, 7] | gardés |
| agent-settings | defaults declared : manifeste, en-têtes, `modes.md` [FEAT-27 AC-10] | regroupés dans `-docs` |
| agent-settings | implementer peut éditer, section « Interdit », « Arrêt : test à revoir » [FEAT-27 AC-13] | scindé : « peut éditer » regroupé ; le reste retiré C (contrat entre deux textes) |
| agent-settings | planner : défaut opus / high [FEAT-49 AC-1] | fondu dans la boucle des défauts |
| agent-settings | planner : argument l'emporte, mot ignoré [FEAT-49 AC-1] | gardés, renommés « `<agent>` : … », boucle `planner` / `test-reviewer` |
| agent-settings | planner : manifeste `planner_*` [FEAT-49 AC-2] | fondu dans la boucle du manifeste |
| agent-settings | planner : opus / high, lecture seule [FEAT-49 AC-3] | scindé : défauts fondus ; outils regroupés dans `-docs` |
| agent-settings | test-reviewer : défaut, options, mot ignoré, manifeste, en-tête [FEAT-74 AC-14] | fondus dans les boucles génériques |
| agent-settings | test-reviewer : commande `agent-settings test-reviewer` [FEAT-74 AC-14] | gardé, renommé « rend le défaut sans option, les valeurs des options sinon » |
| agent-settings | test-reviewer en lecture seule [FEAT-74 AC-10] | regroupé dans `-docs` avec `planner` |
| -docs | sign, review, build résolvent leurs sous-agents [FEAT-27 AC-11] | regroupé : appel exact (sign, review, build, plan, write-tests) ; consignes en phrases retirées C |
| -docs | write-tests résout test-reviewer sans `--args` [FEAT-74 AC-10] | regroupé (appel exact) ; consignes retirées C |
| -docs | build : overfit-checker sans `--args` [FEAT-27 AC-11] | regroupé |
| -docs | build confie le code à implementer et lance `atelier checks` [FEAT-27 AC-12] | scindé : `atelier checks` gardé, réduit à l'appel ; sections, `atelier:implementer`, « Écris le code » retirés C |
| -docs | documentation : `modes.md` ordre de résolution [FEAT-27 AC-14] | retiré C |
| -docs | documentation : `configuration.md` liste les 8 options [FEAT-27 AC-14] | retiré, absorbé par le contrat 4 ; renvoi vers `modes` retiré C |
| -docs | documentation : `commandes.md`, `limites.md`, `argument-hint` [FEAT-27 AC-14] | retirés C |
| -docs | /atelier:plan : `argument-hint` [FEAT-49 AC-4] | retiré C |
| -docs | /atelier:plan résout planner et lance `atelier:planner` [FEAT-49 AC-4] | scindé : appel exact regroupé ; consignes et lancement retirés C |
| -docs | /atelier:plan : plan existant, tranche, relance [FEAT-49 AC-4] | retiré C |
| -docs | /atelier:plan ne recommande plus le mode plan [FEAT-49 AC-4] | retiré A |
| -docs | site : `modes.md` planner opus / high, pas d'`opusplan` [FEAT-49 AC-5] | scindé : défauts regroupés ; `opusplan` retiré A |
| -docs | site : `commandes.md` décrit planner [FEAT-49 AC-5] | retiré C |
| -docs | site : `configuration.md` liste `planner_*` [FEAT-49 AC-5] | retiré, absorbé par le contrat 4 |
| -docs | site : `conception.md` cite planner, ni mode plan ni `opusplan` [FEAT-49 AC-5] | retiré A et C |

`docs.test.mjs` (318 → 61 lignes), `docs-placement.test.mjs` (supprimé), `review.test.mjs` (219 → 218 lignes) :

| Fichier d'origine | Test ou `describe` | Sort |
|---|---|---|
| docs | `site chantier types` : six types, `## EPIC`, spec-epic et plan-epic inclus [FEAT-4 AC-13] | scindé : « Six types » et `## EPIC` retirés C ; inclusion généralisée à chaque template (`readdirSync`, 13), `describe` renommé `templates on the site` |
| docs | `vocabulary of the review` : « tour » [FEAT-7 AC-27] | retiré A |
| docs | `prefixes…` : `<fichier>` mentionne RB et RD… (9 fichiers) [TEC-15 AC-11] | retiré C |
| docs | `prefixes…` : la skill amend cite un identifiant [TEC-15 AC-11] | retiré C |
| docs | `prefixes…` : review, sign, build appellent `atelier review-ids` [TEC-15 AC-11] | gardé (contrat 3) |
| docs | `prefixes…` : `(repris)`, `(ex-…)`, reporté, requalifié [TEC-15 AC-11] | gardé, cas douteux ; `describe` renommé `review points in agents, skills and templates` |
| docs | `site reference pages` : `commandes.md`, glossaire [TEC-15 AC-19] | retirés C |
| docs | `calibrated review points` [FEAT-30 AC-1 à 6] | retirés C |
| docs | `calibrated review points in the documentation` [FEAT-30 AC-7] | retiré C (ancres couvertes par le contrat 2) |
| docs | EPIC : `atelier check-commits` dans review et close [FEAT-21 AC-11] | gardé (contrat 3), renommé « `<fichier>` appelle atelier check-commits » (l'ancien nom décrivait `--first-parent`, non vérifié) |
| docs | EPIC : `baseBranch`, `atelier base --parent`, branche d'intégration dans plan [FEAT-21 AC-12] | scindé : `baseBranch` (review, close) gardé, cas douteux ; `atelier base --parent` dans new gardé (contrat 3) ; plan retiré C |
| docs | EPIC : close, commit de fusion, revue d'ensemble, enfant correctif, rebase [FEAT-21 AC-12] | retiré C |
| docs | EPIC : reviewer « revue d'ensemble », spec-epic `integration_branch` [FEAT-21 AC-12] | scindé : reviewer retiré C ; `integration_branch` gardé, cas douteux |
| docs | EPIC : le site décrit la branche d'intégration et `atelier base` [FEAT-21 AC-12] | retiré C |
| docs | `describe` EPIC | renommé `commands and fields used by the EPIC skills and template` |
| docs | ancien préfixe `CA` [TEC-37 AC-6] | retiré A |
| docs | nomenclature, barre latérale, glossaire → nomenclature [TEC-37 AC-7] | retirés C |
| docs | `documentation of moved tests` [FEAT-43 AC-6, AC-7] | retirés C |
| docs | `suites des bilans sur le site` [FEAT-45 AC-10] | retirés C |
| docs | `README as a summary` [TEC-56 AC-2] | retiré : sections détaillées absentes, A ; 50 lignes au plus, taille d'un texte sans contrat avec le code (§1 de la spec : un test sur un texte ne vérifie qu'un contrat avec le code), hors A, C et D (RD13) |
| docs-placement | `placement and labelling rules in the instructions` : 9 tests [FIX-42 AC-4 à 7] | fichier supprimé, tous retirés C |

`docs-follow-ups.test.mjs` (103 → 45 lignes) et `docs-process.test.mjs` (200 → 194 lignes) :

| Fichier d'origine | Test ou `describe` | Sort |
|---|---|---|
| docs-follow-ups | sections « Dette assumée » et « Suites » de `report.md` [FEAT-45 AC-8] | gardé (contrat gardé du §3), titres lus dans `VOCABULARY.followUps`, section « Suites » cherchée par `readFollowUpsSection` (RD17) ; `describe` renommé `follow-ups in the report template` |
| docs-follow-ups | même test : absence de « Dette et suites » | retiré A |
| docs-follow-ups | format `- F1 : …` en commentaire de « Suites » [FEAT-45 AC-8] | cas douteux gardé, vérifié par `parseFollowUps` (ids F1, F2, F3) au lieu d'un motif en dur |
| docs-follow-ups | consigne FIX citant le numéro de « Suites » [FEAT-45 AC-8] | retiré C |
| docs-follow-ups | close, new, review décrivent « Suites », Fn, `<ID>/Fn` (3 tests) [FEAT-45 AC-8] | retirés C |
| docs-follow-ups | new appelle `atelier follow-ups` et dit quoi faire en cas d'échec [FEAT-45 AC-8] | scindé : appel gardé (contrat 3) ; consigne d'échec retirée C ; `describe` renommé `skills calling atelier follow-ups` |
| docs-follow-ups | `plus de « Dette et suites »` dans templates, skills, agents, hooks, bin, README, CLAUDE.md, site [FEAT-45 AC-8] | retiré A |
| docs-follow-ups | skill `follow-ups` : description, `argument-hint`, `$ARGUMENTS` [FEAT-45 AC-11] | retiré C |
| docs-follow-ups | skill `follow-ups` : `atelier follow-ups --json`, « langage naturel » [FEAT-45 AC-11] | scindé : appel gardé (contrat 3) ; formulation retirée C |
| docs-follow-ups | proposition de `/atelier:new` avec `rel_origin: <ID>/Fn` [FEAT-45 AC-11] | retiré C |
| docs-follow-ups | ligne `/atelier:follow-ups` de `commandes.md` [FEAT-45 AC-11] | retiré C |
| docs-process | le template existe et parle de l'EPIC et des relations [FEAT-4 AC-12] | retiré C, libellé `## Process (atelier)` compris (D1, RD16) |
| docs-process | `template process` imprime la section « d'aujourd'hui » [FEAT-47 AC-13] | renommé « la section par défaut » |
| docs-process | commentaire d'en-tête citant FEAT-47 | renommé, mention du chantier retirée |
| docs-process | autres tests (`check-process`, `template process`, compagnon, `adrDir`) | gardés (comportement) |

**Cas douteux gardés, avec leur raison.**
- Outils de `test-reviewer` (`Read`, `Grep`, `Glob` exactement) : même propriété de sécurité que `planner`.
- Appel exact `atelier agent-settings test-reviewer` dans `write-tests` : appel dont la skill dépend.
- `(repris)`, `(ex-…)`, reporté, requalifié dans les agents, skills et templates : formes que `review.md` doit porter pour que le code les analyse ; lues dans `VOCABULARY.review`.
- `integration_branch` dans `spec-epic` : champ lu par le code ; lu dans `INTEGRATION_FIELD`.
- Format `- F1 : …` en commentaire de « Suites » : vérifié par `parseFollowUps`.
- `baseBranch` dans `review` et `close` : clé de `atelier status --json`, écrite en littéral dans `lib/cli/next-step.mjs` sans constante exportée ; la spec n'autorise que l'export de la table des commandes, d'où le littéral dans le test.

## 3. Choix techniques
- `lib/cli.mjs` : `export const commands`, rien d'autre (conflit minimal avec FEAT-53).
- `slugify` et la résolution des liens sont du code de test, dans `docs-contracts.test.mjs` : ils recopient la règle de VitePress 1.6, prouvée par la comparaison au build.
- Contrat 1 : blocs de code repérés selon la règle CommonMark (même caractère, longueur au moins égale, quelle que soit l'indentation, pour lire les blocs des sous-points de liste), recopiée dans le test parce que `scanVisibleLines` n'est pas exporté et que `visibleLines` efface les commentaires HTML que le contrat doit lire (RD1, RD3).
- Contrat 2 : page cherchée dans le listing de chaque dossier, casse comprise segment par segment ; une ancre mal encodée retombe sur le fragment brut (RD6).
- Contrats texte-code d'`agent-settings` regroupés dans `agent-settings-docs.test.mjs` ; `agent-settings.test.mjs` ne garde que le comportement. L'appel d'`agent-settings` est vérifié sur sa ligne, pour refuser un `--args` ajouté.
- Inclusion des templates vérifiée par sous-chaîne `@include: ../../plugins/atelier/templates/<nom>{`.
- Les contrats gardés lisent leurs valeurs dans le code (`AGENT_DEFAULTS`, `MODELS`, `EFFORTS`, `VOCABULARY`, `INTEGRATION_FIELD`, `readFollowUpsSection`) ; la copie `DEFAULTS` du test a disparu.
- Toutes les tranches sans TDD : `slugify` vit sous `test/`, chemin gelé en TDD, il n'aurait pas pu être écrit après le gel.
- Aucun ADR créé ; ADR 0002, 0009, 0011 et 0015 respectés.

## 4. Éléments de code principaux
- `plugins/atelier/test/docs-contracts.test.mjs` : contrats 1, 2 et 4 ; extracteur des citations, `slugify`, `anchorsOf`, résolution des liens, cas construits.
- `plugins/atelier/test/agent-settings-docs.test.mjs` : contrats texte-code des sous-agents.
- `plugins/atelier/test/docs.test.mjs`, `docs-follow-ups.test.mjs` : contrat 3 et contrats gardés.
- `plugins/atelier/lib/cli.mjs` : table `commands` exportée.

## 5. Pistes écartées
- Exporter `scanVisibleLines` ou ajouter une option à `visibleLines` : la spec ne change que l'export de la table des commandes.
- Lire les liens de référence, `<a href>` et les titres soulignés, et les blocs de code indentés de quatre espaces : aucun cas réel (ADR 0011).
- Scinder `docs-contracts.test.mjs` en `docs-contracts-commands.test.mjs` : 290 lignes, sous la limite.
- TDD sur `slugify` : voir les choix techniques.
- Garder le libellé `## Process (atelier)` ou le niveau du titre du template comme contrat : `checkProcessProblems` ne dépend ni de l'un ni de l'autre (RD16).
- Reporter en suite les imports `node:fs` en double de `docs-process.test.mjs` : fusionnés dans la tranche (RD18).

## 6. Dette assumée
- Contrat 1 : seul le premier mot après `atelier ` est vérifié (sous-commande ou option mal écrite non vue) ; un nom cité sans `atelier ` n'est pas lu ; une ligne de bloc qui commence par « atelier ne… » est un faux positif, à reformuler.
- Contrat 2 : titres inclus par `@include` dans `site/reference/templates.md` invisibles (aucun lien ne les vise) ; titre `_emphase_` mal calculé (`_` pas lu comme emphase) ; lien vers un fichier non Markdown signalé comme page absente ; cible hors du site non traitée (RD6, le build VitePress la refuse) ; liens de référence, `<a href>`, titres soulignés et blocs indentés de quatre espaces non lus.
- Contrat 4 : le nom d'une option cité n'importe où dans la page suffit ; une ligne de tableau retirée passe si le nom reste cité ailleurs.
- `baseBranch` cherché par un littéral dans `docs.test.mjs`.
- Test du format F1 : un titre « Suites » sans numéro casserait sur un `TypeError` plutôt que sur le message (RD19).
- Assertion `slugify('C:\x y')` en double (RD7).

## 7. Suites
- F1 : `lib/follow-ups.mjs` détecte encore l'ancienne section « Dette et suites » (`FOLLOW_UPS.debtAndFollowUps`) alors que le test A correspondant a quitté la suite : forme morte connue du code, à retirer selon l'ADR 0011 (lot 6 d'EPIC-55 ou chantier dédié).

## 8. Verdict de revue
Revues des tranches 1 (3 revues), 2, 3, 4 et 5 (2 revues chacune), puis 3 revues du chantier (la troisième après la fusion de `main` et la montée de version 0.23.2) ; commit revu `639be37`. Aucun point bloquant sur tout le chantier.

| Point | Traitement |
|---|---|
| RD1. Blocs de code repérés par simple bascule, pas par la règle CommonMark de `scanVisibleLines` : un bloc imbriqué désynchronise la lecture et des commandes ne sont plus vérifiées, sans signal | corrigé (09f7d1f) |
| RD2. Extracteur sans cas construit : seul un compte non nul le garde, une perte partielle de lecture (blocs, CRLF) passerait inaperçue | corrigé (09f7d1f) |
| RD3. Blocs de code indentés de plus de 3 espaces (sous-point de liste) plus reconnus depuis la correction de RD1 : leurs commandes ne sont plus vérifiées | corrigé (b05e817) |
| RD4. Lecture des liens gardée par un seul compte (> 50, une ancre) : perte de la lecture de `config.mjs` ou du frontmatter de `index.md`, ou forme de lien toujours valide, sans signal ; ancre explicite dans le décompte des doublons fixée par aucun cas | corrigé (a893e44) |
| RD5. `slugify` infidèle à VitePress : barre oblique inverse absente de la classe de caractères ; commentaire attribuant le suffixe `-1` à `slugify` | corrigé (a893e44) |
| RD6. `findPage` ne vérifie la casse que du nom de fichier (`../Cycle/revue` passe sous Windows), accepte une cible hors du site, et une ancre mal encodée lève une `URIError` sans nommer la source | corrigé (a893e44) : casse de chaque segment et repli sur le fragment brut ; cible hors du site non traitée, limite acceptée par l'utilisateur (aucun cas réel, le build VitePress la refuse) |
| RD7. Assertion `slugify('C:\x y')` en double dans le test de résolution des liens (déjà fixée par le test des ancres) ; commentaire de `slugify` mal ponctué | exception acceptée (Opack, 2026-12-08) : doublon inoffensif, une revue de plus pour une ligne de propreté ne vaut pas son coût |
| RD8. Type `string` et caractère facultatif des options du manifeste plus vérifiés après le regroupement, retrait non consigné | corrigé (10c5e62) |
| RD9. Titre du test des appels qui oublie `write-tests` ; étiquettes FEAT-49 sur des cas de `test-reviewer` venus de FEAT-74 | corrigé (10c5e62) : titre complété, étiquette par agent dans la boucle `planner` / `test-reviewer` ; les deux tests regroupés de `-docs` gardent leur étiquette principale (appels de `plan` et `write-tests`, outils de `test-reviewer` regroupés, voir le tableau du journal) |
| RD10. Ligne vide manquante entre deux `describe` ; règle des clés d'option recalculée dans `call` au lieu d'`optionKey` | corrigé (10c5e62) |
| RD11. Nombres de lignes du journal (209 et 92) faux depuis 10c5e62 (211 et 93) | corrigé (commit de la revue de la tranche 3) |
| RD12. Cas douteux gardés (`(repris)`, `(ex-…)`, reporté, requalifié, `integration_branch`) avec les valeurs du code recopiées en dur | corrigé (2d7eb95) : motifs construits depuis `VOCABULARY.review.markers`, `VOCABULARY.review.treatments` et `INTEGRATION_FIELD` |
| RD13. Test du README classé A alors que sa limite de 50 lignes n'est ni A, ni C, ni D | corrigé (commit de la revue de la tranche 4) : retrait gardé, limite de taille classée hors A, C et D au tableau du journal (taille d'un texte sans contrat avec le code) |
| RD14. `pluginText` défini deux fois dans `docs.test.mjs` | corrigé (2d7eb95) |
| RD15. Nombre de lignes de `docs.test.mjs` (59) faux depuis 2d7eb95 (61) | corrigé (commit de la revue de la tranche 4) |
| RD16. Test D1 du titre Process : niveau `##` que `check-process` n'exige pas, contrat déjà tenu par les tests de comportement | corrigé (c3cc462) : test retiré, ligne classée C et entrée D1 récrite au journal |
| RD17. Section « Suites » cherchée par une regex du test au lieu du lecteur du code | corrigé (c3cc462) : présence vérifiée par `readFollowUpsSection` |
| RD18. Imports `node:fs` en double reportés en suite alors que le fichier est déjà modifié | corrigé (c3cc462) : imports fusionnés, entrée du journal retirée |
| RD19. Test du format F1 : présence vérifiée par `readFollowUpsSection`, découpage par `heading()` plus strict : un titre sans numéro casse sur un `TypeError` au lieu du message | exception acceptée (utilisateur, 2026-12-08) : verdict du relecteur suivi, échec immédiat et bruyant, seul le diagnostic est moins clair ; une revue de plus pour une ligne n'en vaut pas le coût |
| RD20. Sabotages de l'AC-6 sur les contrats 1 et 4 non consignés (seulement simulés en revue) | corrigé (4e917cd) : trois sabotages refaits sur la branche, messages d'échec au journal |
| RD21. Cas douteux des tranches 4 et 5 gardés sans leur raison (AC-5), littéral `baseBranch` inexpliqué | corrigé (4e917cd) : une raison par cas au journal, littéral de `baseBranch` justifié |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-09
