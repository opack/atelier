---
id: TEC-64
type: TEC
title: Essai d'atelier sur un dépôt client
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: tec/TEC-64-essai-depot-client
created_at: 2026-12-03
signed_by:
signed_at:
rel_parent: EPIC-14
rel_depends_on: FEAT-52
rel_origin: TEC-1/F1, FIX-18/F1, FEAT-21/F2
---

# TEC-64 Essai d'atelier sur un dépôt client

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Premier usage réel d'atelier sur un dépôt client, une fois le dépôt compagnon livré (FEAT-52), et corrections qu'il fera apparaître :
- essai réel sur envo-admin (TEC-1/F1) ;
- liste blanche de préfixes, pour qu'un `[JIRA-4521]`, une branche `feature/JIRA-123` ou `renovate/node-20` ne fassent plus sauter le compteur (FIX-18/F1) ;
- relire le cadre pointeur d'EPIC-14 maintenant que l'option existe (FEAT-21/F2).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->