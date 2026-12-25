# 0015. Les noms de fichiers et de dossiers des chantiers et des ADR sont fixes, en anglais, dans toutes les langues

- Date : 2026-12-07
- Chantiers d'origine : TEC-39, FEAT-53
- Remplace : 0010

## Contexte
L'ADR 0010 (TEC-39) a fixé en anglais, dans toutes les langues, les noms des fichiers et dossiers des chantiers, dont le dossier des ADR `docs/decisions` et sa clé de configuration `decisionsDir`. FEAT-53 (2026-12-02) a fait de l'emplacement d'un ADR son état (ADR 0014) : de nouveaux dossiers s'ajoutent, `adr/` et `adr/rejected/` dans le dossier d'un chantier, `superseded/` dans le dossier des ADR.

Le mot « decisions » désignait alors deux objets : `decisions.md`, le journal d'un chantier, et `docs/decisions/`, les ADR du projet. Un dossier `adr/` dans le chantier à côté d'un `docs/decisions/` pour les mêmes documents aurait ajouté une troisième façon de les nommer. L'utilisateur a choisi le 2026-12-02 de renommer le dossier des ADR en `docs/adr`. Cette décision réénonce toute la règle de l'ADR 0010 avec ces noms.

## Décision
- Les noms des fichiers de chantier (`spec.md`, `plan.md`, `review.md`, `report.md`, `decisions.md`), les dossiers par défaut (`docs/work-items`, `docs/adr`), les dossiers des ADR (`adr/` et `adr/rejected/` dans un chantier, `superseded/` dans le dossier des ADR) et le prefix et le scope des commits de documents (`docs`, `work-items`) doivent être en anglais et les mêmes dans toutes les langues ; ils ne doivent jamais passer par `VOCABULARY`.
- `decisions.md` doit désigner le journal d'un chantier, et `adr` les ADR, partout ; le dossier des ADR par défaut (`docs/adr`) ne doit jamais s'appeler `decisions`, un projet restant libre du chemin qu'il donne à `adrDir`.
- Le code de `lib/` doit lire ces noms dans `FIXED_NAMES` et ne doit jamais les écrire en dur.
- Un projet peut déplacer ses dossiers par la configuration (`workItemsDir`, `adrDir`), mais ne doit jamais renommer les fichiers de chantier ni les dossiers `adr/`, `rejected/` et `superseded/`.

## Alternatives rejetées
- Le statu quo de l'ADR 0010, `docs/decisions` et `decisionsDir` : « decisions » désignerait à la fois le journal et les ADR, et le dossier `adr/` d'un chantier n'aurait pas le même nom que le dossier où ses ADR entrent.
- Nommer `decisions/` le dossier des ADR d'un chantier : il serait voisin de `decisions.md`, qui n'en contient pas.
- Des noms fixes en français, comme avant TEC-39 : un projet en anglais aurait des noms français, ou il faudrait les traduire.
- Des noms traduits selon la langue du projet : changer de langue renommerait les fichiers et casserait l'historique, les liens et la lecture d'un chantier écrit dans l'autre langue ; le code devrait chercher chaque nom dans chaque langue.
- Garder `decisionsDir` en lecture de repli : aucun projet tiers n'existe (ADR 0011).

## Conséquences
- Un chantier et ses ADR se retrouvent au même chemin quelle que soit la langue du projet ou de l'utilisateur, et chaque mot désigne un seul objet.
- Coût : un projet francophone a des noms de fichiers anglais à côté de documents français.
- Coût : le renommage est une rupture sans lecture de l'ancienne clé ; une clé `decisionsDir` restée dans une configuration est ignorée sans message et le dossier des ADR retombe sur `docs/adr`, si bien que les ADR rangés ailleurs ne sont plus vus ; et les chemins `docs/decisions/` cités par les chantiers clos ne se résolvent plus.
