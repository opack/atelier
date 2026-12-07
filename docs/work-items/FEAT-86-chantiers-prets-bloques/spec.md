---
id: FEAT-86
type: FEAT
title: Chantiers prêts et bloqués dans atelier list
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: feat/FEAT-86-chantiers-prets-bloques
created_at: 2026-12-07
signed_by:
signed_at:
rel_parent: EPIC-73
---

# FEAT-86 Chantiers prêts et bloqués dans atelier list

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 1 de l'EPIC-73 (vue d'ensemble des chantiers), voir son `plan.md` et son `decisions.md`. AC de l'EPIC couverts : AC-7, AC-8, AC-9, AC-16 (prêts).

Objectif : `atelier list --ready` (texte et JSON) montre les chantiers prêts à démarrer et les bloqués avec la cause de chaque dépendance, signale la limite de travaux en cours et trie selon la priorité des EPIC. Le chantier pose la projection de l'index des chantiers sur une ref et l'ADR qui précise l'ADR 0001 ; son JSON a déjà la forme de la future section `ready` de la vue d'ensemble.

Spec embryonnaire : le reste se construit au cadrage du lot.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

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
