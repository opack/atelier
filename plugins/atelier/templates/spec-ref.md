---
id: {{ID}}
type: REF
title: {{TITLE}}
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision:         # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch:              # rempli par `atelier use`, ne pas éditer à la main
created_at: {{DATE}}
signed_by:
signed_at:
---

# {{ID}} {{TITLE}}

<!-- Règle d'or : le comportement ne change pas. S'il change, c'est un FEAT ou un FIX. -->

## 1. Périmètre
<!-- Modules, couches concernés ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Hors périmètre explicite. -->

## 2. Pourquoi maintenant
<!-- La douleur, si possible mesurable : bugs récurrents, temps perdu, duplication, feature bloquée.
Question si manquant : quel bénéfice concret, et pour quand ? -->

## 3. État actuel → état cible
<!-- Ce qui existe, ce qu'on veut obtenir. -->

## 4. Preuve de non-régression
<!-- Tests existants qui couvrent la zone ; tests de caractérisation à ajouter AVANT de toucher au code ; vérifications manuelles restantes.
Un test de caractérisation d'un comportement gardé est durable et reste ; un test qui fige les valeurs exactes d'avant le REF est une preuve ponctuelle, retirée avant la revue de la dernière tranche qui livre du code : la nommer au plan, ou sans plan dans « Preuves ponctuelles ».
Question si manquant : les tests actuels détecteraient-ils une régression ici ? -->

## 5. Stratégie
<!-- Étapes petites et réversibles, chacune fusionnable seule.
Question si manquant : peut-on découper pour que chaque étape soit fusionnable seule ? -->

## 6. Risques
<!-- Ce qui peut casser, impact données, performance, migration. Optionnel. -->

## 7. Critère de fin
<!-- Quand s'arrête-t-on ? Qu'est-ce qui est volontairement laissé en l'état ?
Format : - AC-1 : Étant donné …, quand …, alors … -->

## Preuves ponctuelles
<!-- Lue seulement sans plan (un plan à section « Tranches » la remplace). Même format qu'au plan, sans les tranches ; « Aucune. » s'il n'y en a pas. Une preuve nomme un test, jamais un groupe (describe).
- <ce qu'elle prouve> : `fichier › nom` -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
