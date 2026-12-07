# Décisions : FEAT-86 Chantiers prêts et bloqués dans atelier list

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-07 : `parent` est une liste dans `list --ready --json`
- Contexte : `atelier list --json` donne `parent` en chaîne jointe (`listItem`), et le modèle de `atelier overview --json` (EPIC-73, AC-17) reprendra les deux.
- Écarté : la chaîne de `list --json`, parce qu'un contrat de données donne une liste pour une valeur multiple, sans qu'un consommateur ait à la découper.
- Conséquence : deux formes coexistent jusqu'au lot 2 de l'EPIC-73, qui harmonise la section `workItems` avant de fixer `schemaVersion: 1`.

## 2026-12-07 : la branche de référence introuvable est un avertissement de `list --ready`, pas une clé `unavailable`
- Contexte : le plan de l'EPIC-73 prévoit `unavailable: [{ section, reason }]` au niveau du modèle, que le lot 1 ne produit pas.
- Écarté : une clé `unavailable` dans la sortie de `--ready`, parce qu'elle dupliquerait au niveau de la section ce que le modèle porte au niveau supérieur.
- Conséquence : `warnings` porte `no-reference-branch` ; le lot 2 le reporte dans le `unavailable` du modèle.

## 2026-12-07 : la version du disque est rangée dans `branches` de l'index projeté, marquée `uncommitted`
- Contexte : la définition du §2 et l'AC-17 se contredisaient (relevé par le planner).
- Écarté : un champ à part (option B), parce que `describeRelation` et `relationCloseProblems` diraient introuvable un chantier qui n'existe que sur le disque, ou devraient changer, contre l'AC-17.
- Conséquence : amendement du 2026-12-07 ; seule une cause de blocage écarte cette version de ses `branches`.

## 2026-12-07 : `parent` du JSON est celui de la version montrée
- Contexte : la version montrée peut n'avoir aucun `rel_parent` alors qu'une autre version en a un (base et rang viennent alors du premier de l'union).
- Écarté : le parent de l'union, parce que `atelier list` montre celui de la version montrée.
- Conséquence : `parent` peut être vide alors que le rang vient d'un EPIC de l'union.

## 2026-12-07 : HEAD détaché ou sans commit
- Contexte : la « branche courante » n'est pas définie en HEAD détaché (compagnon compris).
- Écarté : refuser la commande, parce qu'une vue en lecture ne doit rien bloquer.
- Conséquence : l'arbre lu est celui du commit HEAD ; sans commit, il est tenu pour vide.

## 2026-12-07 : l'avertissement des dossiers multiples reste sous `--ready`
- Contexte : la spec ne dit pas s'il est gardé avec `--ready`.
- Écarté : le retirer dès ce lot, parce que le lot 4 le remplace par le signalement des doublons.
- Conséquence : même index, aucun coût ; retiré au lot 4.

## 2026-12-07 : `base-fallback` est émis même quand la branche de référence est introuvable
- Contexte : le candidat replié n'est alors pas jugé.
- Écarté : le taire, parce que le repli révèle une erreur de `rel_parent` indépendante de la branche de référence.
- Conséquence : `base-fallback` et `no-reference-branch` peuvent coexister.

## 2026-12-07 : cinq tranches, la partie git scindée dès le plan
- Contexte : le planner proposait quatre tranches, la troisième à scinder si sa revue dépassait 15 minutes.
- Écarté : scinder à mi-revue, parce que la scission se décide mieux avant les tests ; une tranche de documentation sans TDD, parce qu'un cycle de revue de plus pour peu.
- Conséquence : tranche 3 (référence et compagnon), tranche 4 (intégration et repli), configuration et documentation en tranche 5.
