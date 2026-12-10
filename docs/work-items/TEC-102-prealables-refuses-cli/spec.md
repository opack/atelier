---
id: TEC-102
type: TEC
title: Préalables refusés par les commandes
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full
branch: tec/TEC-102-prealables-refuses-cli
created_at: 2026-12-08
signed_by:
signed_at:
rel_parent: EPIC-61
rel_origin: TEC-51/F3, TEC-96/F2
---

# TEC-102 Préalables refusés par les commandes

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Les préalables que seules les skills vérifient sont refusés par les commandes (écart à l'ADR 0002, suite TEC-51/F3) : `check-plan` refuse une spec non signée, contrôle le plan d'un EPIC et la numérotation des tranches par rapport au plan commité ; le préalable de `/atelier:amend` (spec signée et commitée) est tenu par une commande ; `set-reviewed` refuse une tranche qui laisse un point reporté vers elle. À trancher au cadrage : y ajouter le refus, par `set-reviewed` et `close-check`, d'une branche d'intégration divergée quelle que soit la portée (partie de TEC-51/F2 que TEC-96 ne traite pas).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Un préalable écrit seulement dans une skill est contourné dès qu'on appelle la commande directement ou qu'un agent saute l'étape. L'ADR 0002 veut que la commande fasse foi. Brouillon ouvert pour réserver l'identifiant (lot 4 du plan d'EPIC-61) : le reste est à cadrer.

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
