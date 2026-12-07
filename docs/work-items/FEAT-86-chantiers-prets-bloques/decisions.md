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
