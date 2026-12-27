---
id: {{ID}}
type: TEC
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

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

## 3. Périmètre
<!-- Services, environnements concernés ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Hors périmètre. Optionnel pour une petite tâche. -->

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Un test d'un comportement gardé est durable et reste ; un test qui ne prouve que ce chantier (migration, forme retirée) et ne se réécrit pas en invariant est une preuve ponctuelle, retirée avant la revue de la dernière tranche qui livre du code : la nommer au plan, ou sans plan dans « Preuves ponctuelles ».
Format : - AC-1 : Étant donné …, quand …, alors … -->

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

## Preuves ponctuelles
<!-- Lue seulement sans plan (un plan à section « Tranches » la remplace). Même format qu'au plan, sans les tranches ; « Aucune. » s'il n'y en a pas. Une preuve nomme un test, jamais un groupe (describe).
- <ce qu'elle prouve> : `fichier › nom` -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
