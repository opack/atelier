# Décisions : TEC-76 Contrats entre textes et CLI

## 2026-12-08 : forme `../x` et `atelier checks` ajoutées à la spec par amendement
- Contexte : la conception relève que `../x` porte environ 62 liens sur 110, dont la plupart des ancres entre dossiers, et que l'appel `atelier checks` de `build` manquait à la liste du contrat 3.
- Écarté : les couvrir sans amender, parce que ce serait combler la spec en silence.
- Conséquence : plus de liens vérifiés en tranche 2 ; test d'`atelier checks` gardé en tranche 3.

## 2026-12-08 : contrats texte-code de `agent-settings` regroupés dans `agent-settings-docs.test.mjs`
- Contexte : `agent-settings.test.mjs` mêle comportement et contrats, notamment dans le bloc `planner`.
- Écarté : les laisser où ils sont, parce que le mélange comportement / texte est ce que le chantier défait et que le diff est à reprendre de toute façon pour fondre les doublons.
- Conséquence : `agent-settings.test.mjs` ne garde que le comportement (résolution, commande).

## 2026-12-08 : comparaison de `slugify` au HTML construit, obligatoire
- Contexte : `slugify` recopie une règle de VitePress ; des cas choisis à la main peuvent manquer un écart.
- Écarté : comparaison facultative, parce que c'est la seule preuve directe que la règle recopiée est la bonne.
- Conséquence : en tranche 2, `npm run build` dans `site/` et comparaison des `id` produits aux ancres calculées ; sortie citée au bilan, rien de commité.

## 2026-12-08 : toutes les tranches sans TDD
- Contexte : le plan d'EPIC-55 envisageait une tranche TDD sur les ancres.
- Écarté : TDD sur `slugify`, parce que la spec le place dans `test/docs-contracts.test.mjs`, chemin protégé par le gel des tests : il ne pourrait pas être écrit après le gel.
- Conséquence : `slugify` vérifié par ses cas propres, le sabotage (AC-6) et la comparaison au build.

## 2026-12-08 : tranche 1, contrôle des branches ouvertes et fusion de `main`
- Contexte : `main` avait reçu FEAT-74 (`plugin.json`, `configuration.md`, `agent-settings*.test.mjs`, skills) ; `git diff origin/main...<branche>` sur `lib/cli.mjs`, les six fichiers de tests visés, `review.test.mjs` et `docs-contracts.test.mjs` : seule `feat/FEAT-53-detecter-adr` en touche (`lib/cli.mjs`, `docs-process.test.mjs`), comme prévu par la spec.
- Écarté : écrire les contrats 1 et 4 sur la base antérieure à FEAT-74, parce qu'ils vérifieraient des textes déjà dépassés.
- Conséquence : `main` fusionnée dans la branche avant la tranche (1133 tests verts) ; `docs-process.test.mjs` reste traité en dernier (tranche 5).

## 2026-12-08 : contrat 1, blocs de code repérés par leurs seules lignes de clôture
- Contexte : l'extracteur doit savoir si une ligne est dans un bloc de code ; les textes n'utilisent que des blocs entourés de ``` ou ~~~.
- Écarté : traiter aussi les blocs indentés de quatre espaces, parce qu'aucun texte n'en contient et que ce serait du code sans cas réel (ADR 0011).
- Conséquence : un bloc indenté apparu plus tard ne serait pas lu par le contrat 1 ; à ajouter s'il en apparaît.

## 2026-12-08 : RD1, règle des blocs de code recopiée dans le test
- Contexte : le contrat 1 doit repérer les blocs de code selon la règle CommonMark (même caractère, longueur au moins égale) ; `scanVisibleLines` de `lib/common.mjs` l'applique mais n'est pas exporté, et `visibleLines` efface les commentaires HTML que le contrat 1 doit lire.
- Écarté : exporter `scanVisibleLines` ou ajouter une option à `visibleLines`, parce que la spec ne change que l'export de la table des commandes dans le plugin.
- Conséquence : la règle est recopiée en quelques lignes dans `docs-contracts.test.mjs` et fixée par un cas construit (bloc imbriqué, CRLF).

## 2026-12-08 : tranche 2, contrat 2 limité aux formes présentes sur le site
- Contexte : le site n'a que des liens Markdown `](cible)` et des titres ATX (`# …`) ; aucun lien de référence, aucun `<a href>`, aucun titre souligné (vérifié par grep).
- Écarté : lire les liens de référence, le HTML `<a href>` et les titres soulignés, parce que ce serait du code sans cas réel (ADR 0011).
- Conséquence : dans un titre, `slugify` reçoit le texte sans backticks ni `*`, liens réduits à leur libellé ; `_` n'est pas lu comme emphase (un titre `_emphase_` serait mal calculé). Un lien `x` cherche `x.md` puis `x/index.md` : un lien vers un fichier non Markdown serait signalé comme page absente. À étendre s'il en apparaît.

## 2026-12-08 : tranche 2, ancre explicite comptée parmi les ancres vues
- Contexte : un titre en double peut prendre le slug déjà posé par une ancre explicite `{#id}`.
- Écarté : ignorer les ancres explicites dans le décompte des doublons, parce que markdown-it-anchor (VitePress) les compte.
- Conséquence : le doublon se suffixe `-1`, comme au build.

## 2026-12-08 : tranche 2, contrats gardés dans `docs-contracts.test.mjs`
- Contexte : le plan prévoyait de déplacer les contrats 1 et 4 dans `docs-contracts-commands.test.mjs` au-delà de 400 lignes.
- Écarté : la scission, parce que le fichier compte 252 lignes.
- Conséquence : un seul fichier pour les contrats 1, 2 et 4.

## 2026-12-08 : tranche 2, comparaison au build et sabotages (pour le bilan)
- Comparaison au build (VitePress 1.6.4, `npm run build` dans `site/`) : 33 pages, 235 titres, `id` du HTML produit contre `slugify` et `anchorsOf` du test : 0 écart, titres `_3-…` compris. Rien de commité.
- Liens et ancres morts révélés : aucun ; aucun texte du site corrigé.
- Sabotage page inexistante (`../cycle/revueX#…` dans `site/agent/revue.md`) : échec `agent/revue.md: link "../cycle/revueX#_3-traiter-chaque-point" leads to no page`. Sabotage ancre faussée (`#_3-traiter-chaque-pointe`) : échec `… leads to no heading of cycle/revue.md`. Les deux annulés.

## 2026-12-08 : tranche 3, fusion de `main` (FEAT-53, EPIC-50)
- Contexte : `main` avait reçu FEAT-53 et EPIC-50, qui touchent les agents, des skills, `plugin.json` et `site/agent/modes.md`, lus par les contrats de la tranche ; aucune branche ouverte ne touche `agent-settings*.test.mjs` ni `lib/agent-settings.mjs`.
- Écarté : travailler sur la base antérieure, parce que les contrats vérifieraient des textes dépassés.
- Conséquence : `main` fusionnée, seul conflit la ligne prévue de `lib/cli.mjs` (export gardé, entrée `adr` ajoutée) ; 1276 tests verts. FEAT-53 étant fusionné, `docs-process.test.mjs` n'est plus sous le garde-fou en tranche 5.

## 2026-12-08 : tranche 3, tableau test → catégorie de `agent-settings*.test.mjs`
`agent-settings.test.mjs` (372 → 211 lignes) ne garde que le comportement ; `agent-settings-docs.test.mjs` (198 → 93 lignes) regroupe les contrats texte-code, lus dans `AGENT_DEFAULTS`, `MODELS`, `EFFORTS`. La copie `DEFAULTS` disparaît.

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

Aucun nom de test ou de `describe` n'était nommé par l'histoire d'un chantier ; les étiquettes `[<ID> AC-x]` restent.

## 2026-12-08 : tranche 3, cas douteux gardés
- Outils de `test-reviewer` (`Read`, `Grep`, `Glob` exactement), non cité par la spec : même propriété de sécurité que `planner`, déjà testée (FEAT-74 AC-10).
- Appel exact `atelier agent-settings test-reviewer` dans `write-tests`, non listé au contrat 3 : appel dont la skill dépend, déjà testé ; aucun test ajouté pour `adr`.
- Tests de comportement `planner` / `test-reviewer` (argument, mot ignoré) : écarté de les retirer comme redondants, parce que c'est du comportement que la spec garde ; fondus en boucle.

## 2026-12-08 : tranche 3, appel `agent-settings` vérifié sur sa ligne
- Écarté : simple inclusion de la chaîne, parce qu'elle laisserait passer un `--args` ajouté après l'appel de `overfit-checker` ou `test-reviewer`.
- Conséquence : le test lit la ligne qui porte l'appel et y vérifie l'absence de `--args`.

## 2026-12-08 : tranche 4, tableau test → catégorie de `docs.test.mjs` et `docs-placement.test.mjs`
Garde-fou : aucune branche ouverte ne touche `docs.test.mjs`, `docs-placement.test.mjs` ni `review.test.mjs` (`git diff origin/main...<branche>`), `main` déjà fusionnée. `docs.test.mjs` passe de 318 à 61 lignes ; `docs-placement.test.mjs` (65 lignes) est supprimé (`FIX-42/F4`) ; `review.test.mjs` 219 → 218 lignes, imports `node:fs` fusionnés (`FEAT-47/F2`). Les imports morts de `docs.test.mjs` (`join`, `writeFileSync`, `template`, `makeRepository`, `atelier`, `atelierRun`) sont retirés.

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

## 2026-12-08 : tranche 4, inclusion des templates vérifiée par sous-chaîne
- Contexte : la page des templates inclut chaque fichier par `<!--@include: ../../plugins/atelier/templates/<nom>{1,}-->`.
- Écarté : une expression régulière sur la ligne, parce que la recherche de `@include: ../../plugins/atelier/templates/<nom>{` suffit et évite qu'un nom préfixe d'un autre passe.
- Conséquence : un changement du chemin relatif ou de la forme `{…}` de la directive casse le test, à mettre à jour avec la page.

## 2026-12-08 : tranche 5, tableau test → catégorie de `docs-follow-ups.test.mjs` et `docs-process.test.mjs`
Garde-fou : aucune branche ouverte ni `main` (TEC-78) ne touche ces deux fichiers (`git diff origin/main...<branche>`). `docs-follow-ups.test.mjs` passe de 103 à 45 lignes, `docs-process.test.mjs` de 200 à 194 ; imports et helpers devenus inutiles retirés (`readdirSync`, `filesUnder`, `CITATION`, `IDENTIFIER`).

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

Sabotage : `## 7. Suites` renommé dans `report.md` : les deux tests du template échouent ; ligne ajoutée avant le titre de `templates/process.md` : 7 tests de comportement de `check-process` échouent. Annulés.

## 2026-12-08 : tranche 5, D1 titre de la section Process
- Contexte : `checkProcessProblems` (`lib/docs.mjs`) prend la première ligne du template comme titre et repère la fin de la section sur `^#{1,2}\s` ; le libellé `## Process (atelier)` n'est pas dans le code.
- Écarté : garder le libellé comme cas douteux, parce qu'il ne tient qu'aux CLAUDE.md des projets, pas au code.
- Écarté (RD16) : vérifier que la première ligne du template est un titre `## …`, parce que `checkProcessProblems` prend cette ligne comme repère quel que soit son niveau : ce serait un test de forme.
- Conséquence : test retiré ; le contrat réel (aucune ligne du template après la première n'est un titre de niveau 1 ou 2) est tenu par les tests de comportement de `check-process`.

## 2026-12-09 : RD20, sabotages des contrats 1 et 4 (pour le bilan)
- Commande inventée (`atelier agent-setings` dans `skills/build/SKILL.md`) : échec `plugins/atelier/skills/build/SKILL.md:29: command "atelier agent-setings" is not in the CLI table`.
- Variable inventée (`${user_config.implementer_efort}` dans la même ligne) : échec `plugins/atelier/skills/build/SKILL.md:29: variable "${user_config.implementer_efort}" is not in userConfig of plugin.json`.
- Option retirée (ligne `implementer_effort` de `site/reference/configuration.md`) : échec `options missing from site/reference/configuration.md: implementer_effort`.
- Les trois annulés ; refaits sur la branche à la revue du chantier, la revue 1 de la tranche 1 ne les avait que simulés.

## 2026-12-09 : RD21, cas douteux gardés aux tranches 4 et 5
- `(repris)`, `(ex-…)`, reporté, requalifié dans les agents, skills et templates : formes que `review.md` doit porter pour que le code les analyse ; lues dans `VOCABULARY.review` (RD12).
- `integration_branch` dans `spec-epic` : champ de l'en-tête lu par le code ; lu dans `INTEGRATION_FIELD` (RD12).
- Format `- F1 : …` en commentaire de « Suites » : format analysé par `parseFollowUps`, qui vérifie l'exemple du template.
- `baseBranch` dans `review` et `close` : clé de `atelier status --json` dont les skills dépendent. Elle est écrite en littéral dans `lib/cli/next-step.mjs`, sans constante exportée ; écarté de l'exporter, parce que la spec ne change que l'export de la table des commandes : le test la cherche donc en littéral.
