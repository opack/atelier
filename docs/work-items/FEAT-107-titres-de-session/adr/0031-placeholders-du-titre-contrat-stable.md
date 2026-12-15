# 0031. Les noms des placeholders du titre de session sont un contrat stable, en anglais, jamais traduits

- Date :
- Chantiers d'origine : FEAT-107
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
FEAT-107 laisse chaque utilisateur écrire le format du titre de ses sessions dans une option du plugin (`session_title_format`), avec des placeholders (`{id}`, `{title}`, `{type}`, `{epic}`, `{epic_id}`, `{lot}`, `{slice}`, `{slices}`, `{progress}`, `{step}`, `{branch}`). Ce format est enregistré dans les réglages de l'utilisateur, hors de tout dépôt : atelier ne peut ni le relire ni le migrer. FEAT-63 rendra la langue des textes d'atelier réglable (ADR 0009) et sera tenté de traduire tout ce qui se lit, noms de placeholders compris.

## Décision
Les noms des placeholders du titre de session doivent être un contrat stable : en anglais, identiques dans toutes les langues, jamais traduits ni renommés. Un placeholder peut s'ajouter ; il ne doit jamais changer de nom ni de sens. La langue des valeurs qu'ils rendent (par exemple les mots de `{step}`) ne relève pas de cette décision : elle revient à FEAT-63.

## Alternatives rejetées
- Statu quo, sans règle écrite : un chantier de traduction ou de nettoyage renommerait un placeholder sans voir qu'il casse silencieusement les formats déjà enregistrés.
- Placeholders traduits selon la langue de l'utilisateur : un format écrit en français cesserait de marcher après un changement de langue, et un format partagé entre deux développeurs ne vaudrait que pour l'un d'eux.
- Renommage permis avec un alias de l'ancien nom : une lecture d'ancien format à entretenir sans fin, pour un gain cosmétique.

## Conséquences
- Un format écrit une fois marche dans toutes les langues et toutes les versions suivantes d'atelier.
- Un nom mal choisi reste : on ne peut qu'ajouter un placeholder mieux nommé à côté.
- Un utilisateur francophone écrit des noms anglais dans son format.
