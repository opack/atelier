# 0010. Les noms de fichiers et de dossiers des chantiers sont fixes, en anglais, dans toutes les langues

- Date : 2026-12-02
- Décision prise le : 2026-11-28
- Chantiers d'origine : TEC-39
- Remplacée par : 0015

## Contexte
Les chantiers vivaient dans `docs/chantiers/`, avec `revue.md`, `bilan.md` et un scope de commit `docs(chantiers)`. Avec deux langues (ADR 0009), il faut décider si ces noms se traduisent. Ce ne sont pas des mots lus par un humain dans une phrase : ce sont des identifiants que le code cherche sur le disque, que git suit dans l'historique, et que les liens du site et des autres chantiers citent.

TEC-39 (clos le 2026-11-28) a renommé les noms en anglais et les a rassemblés dans `FIXED_NAMES` (`lib/common.mjs`), distinct du vocabulaire traduisible. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- Les noms des fichiers de chantier (`spec.md`, `plan.md`, `review.md`, `report.md`, `decisions.md`), les dossiers par défaut (`docs/work-items`, `docs/decisions`) et le scope de commit `docs(work-items)` doivent être les mêmes dans toutes les langues ; ils ne doivent jamais passer par `VOCABULARY`.
- Le code de `lib/` doit les lire dans `FIXED_NAMES` et ne doit jamais les écrire en dur (`test/architecture-names.test.mjs`).
- Un projet peut déplacer ses dossiers par la configuration (`workItemsDir`, `decisionsDir`), mais pas renommer les fichiers.

## Alternatives rejetées
- Le statu quo, des noms français (`chantiers`, `revue.md`, `bilan.md`) : un projet anglais aurait des noms français, ou il faudrait les traduire.
- Des noms traduits selon la langue du projet : changer de langue renommerait les fichiers et casserait l'historique, les liens et la lecture d'un chantier écrit dans l'autre langue ; le code devrait chercher chaque nom dans chaque langue.
- Garder les anciens noms en lecture de repli : aucun projet tiers n'existait (ADR 0011).

## Conséquences
- Un chantier se retrouve au même chemin quelle que soit la langue du projet ou de l'utilisateur.
- Coût : un projet francophone a des noms de fichiers anglais à côté de documents français.
- Coût : la migration a été une rupture, sans lecture des anciens noms ; les chemins cités dans les specs des chantiers clos antérieurs sont restés tels quels et ne se résolvent plus.
