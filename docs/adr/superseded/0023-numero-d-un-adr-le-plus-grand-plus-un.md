# 0023. Le numéro d'un ADR est le plus grand numéro vu sur toutes les branches, plus un, jamais réutilisé

- Date : 2026-12-08
- Chantiers d'origine : EPIC-50, FEAT-53
- Remplacée par : 0047

## Contexte
Jusqu'à EPIC-50, le numéro d'un ADR se choisissait à la main, avec un risque de collision entre chantiers menés en parallèle sur des branches différentes, déjà vécu pour les identifiants de chantier (FIX-42, FEAT-43). Un ADR ne se modifie plus une fois en vigueur, remplacé ou rejeté (ADR 0014) : un numéro en double ne se corrige donc pas après coup. Le chemin d'un ADR change avec son état (ADR 0014) : seul son numéro reste stable.

## Décision
- Le numéro d'un nouvel ADR doit être le plus grand numéro trouvé dans le dossier des ADR et dans les dossiers `adr/` des chantiers, sous-dossiers compris, dans l'arbre courant et toutes les branches connues, plus un.
- Un numéro ne doit jamais être réutilisé, ni un trou comblé.
- Un ADR doit se citer par son numéro, jamais par son chemin.

## Alternatives rejetées
- Le statu quo, un numéro choisi à la main : il reproduit les collisions déjà vécues pour les identifiants de chantier.
- Attribuer le numéro à l'acceptation, avec un numéro provisoire avant : les citations faites pendant le chantier (journal, plan, spec) changeraient de numéro.
- Un fichier registre des numéros : chaque chantier le modifierait, source de conflits de fusion entre branches.

## Conséquences
- Un numéro se lit sans ambiguïté dans un journal, un plan ou une spec, d'une branche à l'autre.
- Coût : la numérotation ne voit que l'arbre courant et les branches déjà récupérées ; une branche jamais poussée depuis un autre poste peut porter le même numéro. La collision apparaît à l'acceptation si l'autre branche a été récupérée entre-temps, sinon au plus tard quand les deux ADR se retrouvent dans un même arbre ; l'ADR encore proposé se recrée alors sous un numéro libre.
- Coût : si les deux ADR en double sont déjà en vigueur, la règle ne prévoit aucune sortie, puisqu'un ADR en vigueur ne se modifie pas et qu'un numéro ne se réutilise pas : il faudra remplacer cette règle.
- Les numéros des ADR rejetés ou abandonnés laissent des trous. Une branche supprimée sans avoir été fusionnée libère ses numéros, qui peuvent être redonnés : « jamais réutilisé » ne vaut que pour les numéros encore visibles.
