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
