# Plan : EPIC-14 Travailler avec atelier sur n'importe quel dépôt

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche
<!-- 2 à 5 lignes : comment la vision se découpe et dans quel ordre on la réalise, et pourquoi. -->

D'abord le pointeur de chantier actif : il a de la valeur seul, dans tout projet atelier, et retire les heuristiques de TEC-6 et FEAT-21 dont le compagnon ne peut pas dépendre. Puis le compagnon, en deux lots : les conventions de branche et de commit déclarées (utiles aussi dans un projet atelier), puis le dépôt compagnon lui-même. Les langues forment une piste indépendante, qui part de REF-34 (EPIC-17). Aucun lot ne démarre avant la fin d'EPIC-17, qui touche les mêmes modules de `lib/`. Le site (AC-10) est mis à jour par chaque lot, dans sa PR.

## Lots
<!-- Un lot = un chantier enfant à ouvrir (/atelier:new, avec rel_parent: EPIC-14), livrable seul. -->

| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | FEAT-46 | Chantier actif par pointeur : table `branche → chantier` dans `.atelier/`, `atelier use`, en-tête `branch:`, repli sur un candidat unique, retrait des détections par nom de branche et par commits (TEC-6, `--first-parent` de FEAT-21), reprise des règles de version de FEAT-35, migration des chantiers ouverts | FEAT | fin d'EPIC-17 | AC-1, AC-2, AC-3, AC-10 |
| 2 | FEAT-47 | Conventions de branche et de commit déclarées dans la configuration : `/atelier:new` (rester sur la branche courante ou format déclaré), reviewer, messages de commit et de fusion des skills | FEAT | lot 1 | AC-4 (conventions), AC-10 |
| 3 | FEAT-52 | Dépôt compagnon : `codeRoot` / `atelierRoot`, registre utilisateur par URL de remote normalisée, garde des specs hors du projet, variante compagnon de `/atelier:init`, exclusions par `.git/info/exclude`, lectures des chantiers dans le compagnon, commits par chemins, sens de `done` | FEAT | lots 1 et 2 | AC-4, AC-5, AC-6, AC-10 |
| 4 | FEAT-62 | Langue du projet : réglage dans la configuration (`fr` par défaut), dictionnaire injectable, templates anglais, preuve par pseudo-langue | FEAT | REF-34 (EPIC-17) | AC-7 (documents), AC-9, AC-10 |
| 5 | FEAT-63 | Langue de l'utilisateur : réglage personnel non commité, catalogue des messages des hooks et de la CLI citant le dictionnaire du projet | FEAT | lot 4 | AC-7 (messages), AC-8, AC-10 |
| 6 | | Skills et agents réécrits en anglais pivot : documents dans la langue du projet, échanges dans celle de l'utilisateur | FEAT | lot 5 | AC-7 (échanges), AC-10 |
| 7 | FEAT-111 | Compagnon à n'importe quel emplacement, y compris dans un dossier du projet ignoré par git (`.atelier/companion/` par défaut) : racine d'atelier testée avant celle du code dans la garde et les lectures, refus des racines imbriquées levé, exclusion posée par `/atelier:init`, clonage d'un compagnon existant par `/atelier:init`, ADR qui remplace l'ADR 0016 (ajouté le 2026-12-10, voir decisions.md) | FEAT | lot 3 | AC-4, AC-5, AC-6, AC-10 |
| 8 | TEC-64 | Essai sur un dépôt client | TEC | — | — |
| 9 | FEAT-146 | Livraison d’un chantier chez le client : lien de la PR, détection et déclaration | FEAT | — | — |

## Risques et points d'attention
<!-- - risque : parade -->

- EPIC-17 touche les mêmes modules de `lib/` (REF-34, lots 3 et 4) : aucun lot avant sa clôture ; ensuite, enchaîner les lots qui touchent les mêmes modules plutôt que les mener de front.
- FEAT-35 fusionné avant le lot 1 : ses règles de version fondées sur le nom de branche sont reprises dans le lot 1 (prévu au cadre).
- Le lot 1 coupe net la détection par branche et par commits : les chantiers ouverts à sa fusion se rattachent par `atelier use <ID>`, que le hook de démarrage de session indique ; le lot le vérifie sur les chantiers ouverts du dépôt.
- Le lot 3 est le plus gros (cœur, CLI, garde, `init`, plusieurs skills) : le découper en tranches (racines séparées, registre, garde, init et exclusions, skills).
- Le compagnon en session cloud est hors périmètre (le scope utilisateur ne survit pas à un conteneur neuf) : à documenter dans le lot 3.
- Le lot 6 réécrit beaucoup de texte avec peu de tests : tranches skill par skill, et revue attentive des consignes déplacées ou perdues.
- Lot 7 : ajouté après la livraison du lot 3 ; il touche la garde et les racines du lot 3, pas les modules des langues, et peut se mener en parallèle des lots 4 à 6.
- Ordre des pistes : si une mission en anglais arrive avant le besoin du compagnon, les lots 4 et 5 passent avant les lots 2 et 3.
