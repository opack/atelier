---
id: TEC-105
type: TEC
title: Version du plugin en session cloud
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full
branch: tec/TEC-105-version-plugin-cloud
created_at: 2026-12-08
signed_by:
signed_at:
rel_parent: EPIC-61
rel_origin: TEC-51/F7
---

# TEC-105 Version du plugin en session cloud

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Version du plugin en session cloud (écart à l'ADR 0008, suite TEC-51/F7) : documenter le vrai script d'installation (`marketplace update`, réinstallation du plugin) dans `site/projet/installation.md` et `/atelier:init`, retirer la promesse « dernière version », et faire signaler au démarrage une version installée plus ancienne que celle de la branche par défaut.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Constaté le 2026-12-02 : 0.13.0 installée en session cloud, 0.16.1 sur `main`. Une session qui tourne sur une vieille version applique de vieilles règles sans que personne ne le voie. Brouillon ouvert pour réserver l'identifiant (lot 7 du plan d'EPIC-61) : le reste est à cadrer.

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
