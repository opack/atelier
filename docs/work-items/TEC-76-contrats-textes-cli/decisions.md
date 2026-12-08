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
