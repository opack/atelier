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
