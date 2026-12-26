# Templates

Ces templates sont ceux du plugin, et `/atelier:new` les remplit. Sans le plugin, les copier dans `docs/work-items/<ID>-<slug>/`.

Les commentaires `<!-- -->` donnent les questions à se poser pour chaque section.

## Templates anglais

Chaque template reproduit ici existe aussi en anglais (`templates/en/` dans le plugin), avec les mêmes sections et les mêmes consignes ; le template de spec anglais porte en plus `language: en`. `atelier template <nom>` affiche celui de la [langue](./configuration#langue-des-documents) qui s’applique : la langue du projet pour une spec et pour `process`, celle du chantier actif pour les autres documents (du projet sans chantier actif). Pour une spec, `--language` en choisit une autre :

```bash
atelier template spec-feat --language en
```

## Spec FEAT

````markdown
<!--@include: ../../plugins/atelier/templates/spec-feat.md{1,}-->
````

## Spec FIX

````markdown
<!--@include: ../../plugins/atelier/templates/spec-fix.md{1,}-->
````

## Spec REF

````markdown
<!--@include: ../../plugins/atelier/templates/spec-ref.md{1,}-->
````

## Spec TEC

````markdown
<!--@include: ../../plugins/atelier/templates/spec-tec.md{1,}-->
````

## Spec SPIKE

````markdown
<!--@include: ../../plugins/atelier/templates/spec-spike.md{1,}-->
````

## Spec EPIC

````markdown
<!--@include: ../../plugins/atelier/templates/spec-epic.md{1,}-->
````

## Plan

````markdown
<!--@include: ../../plugins/atelier/templates/plan.md{1,}-->
````

## Plan d’EPIC

````markdown
<!--@include: ../../plugins/atelier/templates/plan-epic.md{1,}-->
````

## Journal de décisions

````markdown
<!--@include: ../../plugins/atelier/templates/decisions.md{1,}-->
````

## Revue

````markdown
<!--@include: ../../plugins/atelier/templates/review.md{1,}-->
````

## Bilan

````markdown
<!--@include: ../../plugins/atelier/templates/report.md{1,}-->
````

## Section Process du CLAUDE.md

Ajoutée par `/atelier:init` ; `atelier check-process` signale les lignes manquantes.

La section reproduite ci-dessous porte les valeurs par défaut : `atelier template process` rend la section avec le `workItemsDir`, l'`adrDir` et les conventions de branche et de commit déclarés dans la [configuration](./configuration.md), et c'est ce rendu que `/atelier:init` écrit et que `atelier check-process` compare. Il est dans la [langue du projet](./configuration#langue-des-documents) : après un changement de langue, `/atelier:init` remplace la section entière.

````markdown
<!--@include: ../../plugins/atelier/templates/process.md{1,}-->
````

## ADR

Créé par `atelier adr new` dans le dossier `adr/` du chantier, sans statut écrit : l’emplacement du fichier dit s’il est proposé, en vigueur, remplacé ou rejeté (voir [Les ADR](../projet/pret-pour-ia#les-adr)).

````markdown
<!--@include: ../../plugins/atelier/templates/adr.md{1,}-->
````
