---
id: TEC-101
type: TEC
title: Calculs rendus par la CLI
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full
branch: tec/TEC-101-calculs-rendus-cli
created_at: 2026-12-08
signed_by:
signed_at:
rel_parent: EPIC-61
rel_origin: TEC-51/F4
---

# TEC-101 Calculs rendus par la CLI

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Les calculs que des skills refont encore en prose sont rendus par la CLI (écart à l'ADR 0002, suite TEC-51/F4) : `/atelier:sign` affiche `nextStep` au lieu de recalculer l'étape ; `review-ids` liste les points reportés vers la tranche en cours et numérote les requalifications et les relances ; `status --json` donne les AC de la tranche en cours et, pour un SPIKE sans TDD, la prochaine tranche.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
L'ADR 0002 veut que toute règle qui calcule un état soit tenue par la CLI. Un calcul en prose ne s'exécute dans aucun test et peut diverger du code. Brouillon ouvert pour réserver l'identifiant (lot 3 du plan d'EPIC-61) : le reste est à cadrer.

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
