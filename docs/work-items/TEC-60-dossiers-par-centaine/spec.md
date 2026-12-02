---
id: TEC-60
type: TEC
title: Dossiers de chantiers rangés par centaine
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: tec/TEC-60-dossiers-par-centaine
created_at: 2026-12-03
signed_by:
signed_at:
rel_origin: FEAT-35/F7, FEAT-45/F1
---

# TEC-60 Dossiers de chantiers rangés par centaine

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Ranger `docs/work-items/` en sous-dossiers par centaine (FEAT-35/F7). Au passage, factoriser la lecture du `report.md` de l'arbre courant, recopiée dans `lib/cli/close.mjs`, `lib/cli/follow-ups.mjs` et `lib/cli/relations.mjs`, et retirer la valeur par défaut `reports = new Map()` de `relationProblems` (FEAT-45/F1).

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