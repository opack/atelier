---
id: TEC-128
type: TEC
title: Version éprouvée du titre de session avec le plugin publié
status: done
branch: claude/titre-publie-179794333528043
created_at: 2026-12-22
signed_by: Opack
signed_at: 2026-12-22
rel_origin: FEAT-122/F1, FIX-121/F1
spec_reviewed_at: 2026-12-22
reviewed_commit: 40b7fef43de10c9d47ec227bebb547a60c8e3258
slice: 1
done_at: 2026-12-22
---

# TEC-128 Version éprouvée du titre de session avec le plugin publié

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->

Mettre à jour la section « Le titre de session » de `site/reference/limites.md` : l'enchaînement complet en session cloud, avec le plugin publié, est éprouvé avec Claude Code 2.1.355 dans la liste des sessions de l'app Desktop. La phrase « Restent à éprouver avec le plugin publié… » est retirée (SD3).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

Les suites FEAT-122/F1 et FIX-121/F1 demandaient d'éprouver le titre de session avec le plugin publié, après la fusion, puis de mettre à jour la page des limites. L'essai est fait (Opack, 2026-12-22, session cloud, Claude Code 2.1.355, plugin publié, titre observé dans la liste des sessions de l'app Desktop, SD2) : le titre d'atelier est posé dès le premier prompt d'une session neuve (SD1), `/rename auto` tapé tel quel rend le titre à atelier au prompt suivant, le titre suit les changements d'étape sans `/rename`, et un titre donné à la main par `/rename` reste protégé. Sans ce chantier, le site annonce comme à faire une vérification faite, et les deux suites restent ouvertes.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->

- `site/reference/limites.md`, section « Le titre de session » : le paragraphe « Version de Claude Code », et la version citée dans la puce « Sessions cloud » pour la protection d'un titre donné à la main (2.1.348).
- Hors périmètre : le code et les tests (rien ne change), FIX-121/F2 (retrait du contournement cloud, attend la correction de anthropics/claude-code#104473), le numéro de lot (`{lot}`), toujours pas observé.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

Aucun : texte du site seulement.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné la page des limites, quand on lit le paragraphe « Version de Claude Code » du titre de session, alors il dit, en vouvoyant le lecteur, qu'avec le plugin publié et Claude Code 2.1.355, en session cloud, dans la liste des sessions de l'app Desktop, le titre d'atelier est posé au premier prompt, `/rename auto` le rend à atelier au prompt suivant, il suit les changements d'étape sans `/rename` et un titre donné à la main reste protégé ; il ne présente plus ces points comme restant à éprouver. L'essai hors session cloud (2.1.347) et la phrase sur `{lot}` restent ; les mentions de l'essai en 2.1.351 (hook lancé à la main, « `/rename auto` passe par le même titre local ») sont remplacées par l'observation en 2.1.355, sans empiler les versions (SD3). La puce « Sessions cloud » cite 2.1.355 pour la protection d'un titre donné à la main. Aucune version du plugin n'apparaît sur la page. Vérifié par relecture à la revue.
- AC-2 : Étant donné l'essai du 2026-12-22, alors il est noté dans `decisions.md` avec la version de Claude Code, l'app où le titre a été observé et ce qui a été observé. Vérifié par relecture à la revue.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

Revert du commit du site.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: no` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
