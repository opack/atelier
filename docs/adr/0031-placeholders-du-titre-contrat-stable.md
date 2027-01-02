# 0031. Le format du titre de session est un contrat stable : des noms anglais jamais traduits, des ajouts seulement

- Date : 2026-12-15
- Chantiers d'origine : FEAT-107
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
FEAT-107 laisse chaque utilisateur écrire le format du titre de ses sessions dans une option du plugin (`session_title_format`), avec des placeholders (`{id}`, `{title}`, `{type}`, `{epic}`, `{epic_id}`, `{lot}`, `{slice}`, `{slices}`, `{progress}`, `{step}`, `{branch}`). Ce format est enregistré dans les réglages de l'utilisateur, hors de tout dépôt : atelier ne peut ni le relire ni le migrer. FEAT-63 rendra la langue des textes d'atelier réglable (ADR 0009) et sera tenté de traduire tout ce qui se lit, noms de placeholders compris.

L'ADR 0011 accepte les ruptures pendant l'amorçage, annoncées dans le bilan plutôt qu'amorties. Cette règle n'en dépend pas et ne tombe pas à son réexamen : le format vit hors de tout dépôt, là où une rupture ne s'annonce dans aucun bilan et ne se migre par aucun chantier. Elle ne demande d'ailleurs aucun code de compatibilité, ce qui s'accorde avec l'ADR 0011.

## Décision
Le langage du format du titre de session doit être un contrat stable : les noms des placeholders et leur sens, la syntaxe des groupes `{?…}` et leur règle de disparition, et la valeur `off`. Les noms sont en anglais, identiques dans toutes les langues, jamais traduits. Ce langage ne peut que s'étendre (un placeholder, une syntaxe nouvelle) ; rien n'en est retiré, renommé ni changé de sens. Le sens de référence est celui que décrit la page de configuration du site. La langue des valeurs que rendent les placeholders (par exemple les mots de `{step}`) ne relève pas de cette décision.

## Alternatives rejetées
- Statu quo, sans règle écrite : un chantier de traduction ou de nettoyage renommerait ou retirerait un placeholder, et casserait à la mise à jour le format de chaque utilisateur, qui devrait le corriger à la main dans ses réglages, hors de tout dépôt ; un changement de sens sous le même nom, ou de la règle des groupes, fausserait les titres sans rien signaler.
- Placeholders traduits selon la langue de l'utilisateur : un format écrit en français cesserait de marcher après un changement de langue, et un format partagé entre deux développeurs ne vaudrait que pour l'un d'eux.
- Renommage permis avec un alias de l'ancien nom : une lecture d'ancien format à entretenir sans fin, pour un gain cosmétique.

## Conséquences
- Un format écrit une fois marche, et rend le même titre pour le même état, dans toutes les langues et toutes les versions suivantes d'atelier.
- Un nom ou une règle mal choisis restent : on ne peut qu'ajouter mieux à côté.
- Un utilisateur francophone écrit des noms anglais dans son format.
