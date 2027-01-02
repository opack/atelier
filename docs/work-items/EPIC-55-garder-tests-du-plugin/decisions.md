# Décisions : EPIC-55 Refondre la suite de tests du plugin

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-03 : la version signée et poussée par une session parallèle est gardée
- Contexte : deux relectures de spec menées en parallèle ont produit deux signatures ; celle de l'autre session était déjà poussée.
- Écarté : forcer la version locale, parce qu'elle aurait écrasé une signature publiée ; ses points absents de la version distante (échec de `checks` sans commande, garde-fou des branches ouvertes, chemin hors dépôt) ont été repris par amendement.
- Conséquence : branche remise sur `origin`, amendement du 2026-12-03.

## 2026-12-06 : une règle plutôt qu'un mécanisme pour les tests de chantier
- Contexte : à la conception, seuls 5 à 8 des quelque 85 tests à retirer sont de vraies preuves ponctuelles ; le reste relève de l'ancien modèle, de la formulation, ou de moitiés négatives d'un test positif existant.
- Écarté : un dossier `tests/` du chantier reconnu par la garde, le gel, la revue et `checks`, avec commande de lancement et archivage `.archived`, parce qu'il demandait un lot FEAT lourd, une commande par runner (pytest et jest découvrent les tests dans tout le dépôt) et laissait le mode compagnon de FEAT-52 sans réponse.
- Conséquence : amendement de réduction ; une preuve ponctuelle est un test ordinaire, nommé au plan ou à la spec, retiré avant la revue de la dernière tranche, cité au bilan.

## 2026-12-06 : les preuves ponctuelles sont supprimées, pas déplacées
- Contexte : après la fusion par squash, une preuve retirée n'est plus dans `main`.
- Écarté : la déplacer dans le dossier du chantier avec une extension qu'aucun runner ne lit, parce qu'une preuve sert une fois, que ses imports relatifs ne marchent plus une fois déplacée, et qu'un doute ultérieur s'écrit en invariant positif.
- Conséquence : la trace est le bilan, le commit de la branche et la PR qui le garde (AC-5).

## 2026-12-06 : l'EPIC absorbe la suite rapide et portable
- Contexte : la suite prend 269 s de médiane pour un délai de contrôle de 300 s, des tests cassent sous Windows, aucune CI ne lance les tests ; ces travaux touchent les mêmes utilitaires de test que le nettoyage.
- Écarté : un chantier TEC séparé hors EPIC, parce qu'il devait de toute façon s'ordonner avec les lots du nettoyage ; un nouveau chantier plutôt qu'un amendement, parce que l'EPIC n'avait encore ni plan ni enfant.
- Conséquence : amendement d'extension, AC-8 à AC-10, titre « Refondre la suite de tests du plugin » ; le dossier et la branche gardent leur nom.

## 2026-12-06 : Node 22 minimum, CI sous Node 22 et 24
- Contexte : Node 20, minimum déclaré, est en fin de vie depuis avril 2026 ; Node 22 le sera en avril 2027.
- Écarté : garder Node 20, parce que l'ADR 0011 refuse les replis pour une version d'outil sans cas réel ; tester le seul minimum, parce que la fin de vie de Node 22 imposerait de refaire le travail en avril.
- Conséquence : lot 1 (suite portable) ; `engines` des deux `package.json`, `CLAUDE.md`, site, ADR 0002.

## 2026-12-06 : sept lots, la portabilité séparée de la vitesse
- Contexte : relance du planner après l'extension.
- Écarté : un seul lot pour la portabilité et les dépôts partagés, parce que la CI Windows doit protéger les gains de vitesse avant qu'on touche aux dépôts, et que les corrections révélées par les premiers passages en CI ne doivent pas se mêler à un changement de performance ; fusionner le retrait de l'ancien modèle et le retrait des tests A et D (lots 3 et 6), parce qu'il mêlerait un retrait de code critique (`sliceState`) et des retraits de tests ; fusionner le lot de règle avec celui des contrats ou celui du retrait des tests A et D, parce que leurs attentes diffèrent (EPIC-68 pour la règle, branches ouvertes pour le lot 4).
- Conséquence : mesure de l'AC-9 à la clôture de l'EPIC ; conception du lot 7 confirmée après la mesure des dépôts partagés, avec un éventuel lot REF « moins de git par commande ».

## 2026-12-06 : la suite rapide et portable passe avant le nettoyage
- Contexte : la première numérotation suivait le récit (nettoyage, puis vitesse), pas l'ordre conseillé ; or des suites lancées en parallèle à 269 s dépassent le délai des contrôles.
- Écarté : garder l'ordre du récit en conseillant un autre ordre à part, parce qu'un plan dont l'ordre affiché n'est pas l'ordre à suivre trompe ; laisser la correction au seul journal, parce que le plan venait d'être commité, sans fusion ni lot ouvert.
- Conséquence : lots renumérotés : 1 suite portable, 2 mesure et dépôts partagés, 3 ancien modèle, 4 contrats, 5 règle, 6 retrait A et D, 7 CLI dans le processus ; au plus deux lots en même temps tant que le lot 2 n'est pas livré. La CI protège tous les lots suivants, chacun lance une suite moins coûteuse, et `test/helpers.mjs` est réécrit avant l'ouverture des branches du nettoyage.

## 2026-12-07 : lot 2 sans scission de `test/helpers.mjs` (TEC-75, SD7)
- Contexte : le plan prévoyait de scinder `test/helpers.mjs` au lot 2 ; il compte 311 lignes, sous la limite de 400.
- Écarté : la scission, parce qu'elle grossit le diff et multiplie les conflits avec les branches ouvertes sans rien gagner ; mettre le code des dépôts modèles dans un nouveau fichier suffit, signatures exportées inchangées.
- Conséquence : TEC-75 ajoute un fichier d'utilitaires et laisse `helpers.mjs` entier.

## 2026-12-08 : mesure du lot 2, conception du lot 7 à relancer et AC-9 à amender (TEC-75, RD17, RD19)
- Contexte : TEC-75 mesure une médiane de départ de 123 s (`TEC-75/decisions.md`) : la référence de 269 s du §2 n'est plus valable, et l'AC-9 (au plus 135 s) était déjà tenu avant tout levier. Après le lot 2, la CLI lance plus de `git` que les tests (9 478 contre 6 518), dont environ 63 % de `rev-parse` : la condition posée au plan (« la spec amendée avant le lot 7 si ce levier domine ») est remplie.
- Écarté : garder l'AC-9 et la cible du lot 7 en l'état, parce qu'un critère déjà atteint ne prouverait rien à la clôture.
- Conséquence : avant le lot 7, relancer la conception (CLI dans le processus et REF « moins de `git` par commande ») et amender l'AC-9 sur une nouvelle référence. Le script `npm run measure:tests` repère la CLI à son processus `bin/atelier` : une fois la CLI appelée dans le processus du test, ses `git` seront comptés avec ceux des tests (colonne CLI vers 0) ; sa répartition est à revoir au lot 7, le total reste comparable.

## 2026-12-08 : mesures pour la conception du lot 7 (session hors chantier, EPIC-97)
- Contexte : mesure sous WSL (Ubuntu 26.04, Node 22.23.5, 12 cœurs) : `npm test` de 44 à 54 s ; 214 s en série, fichier par fichier.
- Constats : la suite lance 1188 fois `bin/atelier` (217 `status`, 116 `adr`, 89 `list`) ; un lancement coûte de 55 à 70 ms de plus qu'un appel de `main` dans le processus, soit environ 75 s de CPU sur 214 ; `status --band` lance 21 `git`, dont 7 relisent dans la même commande une valeur déjà lue (`origin/HEAD` 4 fois, `rev-parse --abbrev-ref HEAD` 2 fois) ; l'index des relations relit toutes les branches quand le chantier a des liens.
- Conséquence : entrée pour la conception à relancer du lot 7 ; un cache limité à une commande, vidé après chaque écriture git de la commande, supprime les doublons sans risque de lecture périmée.

## 2026-12-23 : lot 8 sans cache des lectures git, REF-120 abandonné et remplacé par TEC-136
- Contexte : mesure sur `b864350` (Linux, 2 841 tests) : 51 095 `git` sur la suite, dont 27 308 lancés par la CLI. Le cache prévu au lot 8 en éviterait 2 820 (5,5 %), et un seul au plus par hook courant. Détail dans `REF-120/decisions.md`.
- Écarté : le cache, parce que ses règles de vidage et le risque de valeur périmée coûtent plus que ce gain ; transmettre les valeurs déjà lues dans la CLI, parce que le gain (1 613 `git`) ne justifie pas de toucher à du code sensible.
- Conséquence : TEC-136 prend le lot 8 et ne garde que la suite `TEC-75/F1` (5 006 `git` des utilitaires de test). L'objectif du lot 8 écrit au plan ne se réécrit pas (ADR 0030) : cette entrée porte l'écart. Le §4 et l'AC-9 de la spec sont à amender.

## 2026-12-23 : dernier enfant TEC-139 avant la clôture, avec une exception au garde-fou des branches ouvertes
- Contexte : à la clôture, l'AC-1 et l'AC-3 ne tenaient plus. Entre le recensement de TEC-80 (2026-12-09) et la règle de FEAT-81 (2026-12-23), d'autres chantiers ont ajouté des tests de chantier et de formulation. TEC-139 les retire, au lot 6. Il modifie `docs.test.mjs`, que la branche ouverte de FEAT-62 modifie aussi.
- Écarté : clore avec exceptions et reporter le nettoyage en suite, parce que sortir ces tests est l'objet de l'EPIC ; attendre la fusion de FEAT-62 (§4), parce que les blocs modifiés sont distincts et que FEAT-62 ne touche aucun des tests visés.
- Conséquence : exception ponctuelle décidée par l'utilisateur, sans amendement du §4 ; l'EPIC se clôt après la fusion de TEC-139 et la mesure de la médiane.
