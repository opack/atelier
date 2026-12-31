---
id: FEAT-93
type: FEAT
title: Publication optionnelle de la vue d'ensemble
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: feat/FEAT-93-publication-vue-ensemble
created_at: 2026-12-07
signed_by:
signed_at:
rel_parent: EPIC-73
rel_depends_on: FEAT-87, FEAT-88, FEAT-89, FEAT-90, FEAT-91, FEAT-92, FEAT-100
---

# FEAT-93 Publication optionnelle de la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 8 de l'EPIC-73 (vue d'ensemble des chantiers), voir son `plan.md` et son `decisions.md`. AC de l'EPIC couverts : AC-4 (publication), AC-5, AC-6.

Objectif : Un projet qui l'accepte dans `/atelier:init` publie la vue d'ensemble sur GitHub Pages (mode autonome ou injecté dans un site existant) : le push de toute branche relance la génération depuis la branche par défaut, atelier épinglé par SHA, aucune adresse mail publiée. Mode injecté sur ce dépôt.

Spec embryonnaire : le reste se construit au cadrage du lot.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Liens « Revue » et « Bilan » de la colonne « Documents » (FEAT-151) : leurs chemins sont relatifs à l'emplacement de la page sur le disque et ne mèneraient nulle part une fois la page publiée. Choisir au cadrage leur adresse dans la page publiée (fichiers chez l'hébergeur du dépôt, ou documents publiés avec la page), ou les retirer de cette page ; en faire un critère d'acceptation.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation :
- Performance :
- Accessibilité :
- Données personnelles :
- Compatibilité :

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
