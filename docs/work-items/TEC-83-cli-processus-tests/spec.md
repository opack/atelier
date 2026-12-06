---
id: TEC-83
type: TEC
title: CLI dans le processus des tests
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: tec/TEC-83-cli-processus-tests
created_at: 2026-12-06
signed_by:
signed_at:
rel_parent: EPIC-55
rel_depends_on: TEC-75, TEC-76, TEC-80
---

# TEC-83 CLI dans le processus des tests

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Brouillon ouvert d'avance pour le suivi du plan de EPIC-55 (lot 7) : à compléter quand le chantier démarre (/atelier:new sur cette branche, après avoir fusionné la branche par défaut).

CLI appelée dans le processus par les utilitaires de test (aucun changement dans `lib/`), tests de bout en bout sur le binaire réel, médiane au plus de 135 s visée et consignée ; conception à confirmer après la mesure du lot 2. AC d'EPIC-55 visé : AC-9 (le gain).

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
