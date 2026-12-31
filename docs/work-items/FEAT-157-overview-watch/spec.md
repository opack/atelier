---
id: FEAT-157
type: FEAT
title: Régénérer la vue d'ensemble quand les chantiers changent
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-157-overview-watch
created_at: 2026-12-31
signed_by:
signed_at:
rel_parent: EPIC-73
rel_origin: FEAT-151
rel_depends_on: FEAT-151
---

# FEAT-157 Régénérer la vue d'ensemble quand les chantiers changent

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
La page de `/atelier:overview` est une photo : elle se périme dès qu'un chantier avance, et il faut relancer la commande pour la mettre à jour. L'utilisateur l'a relevé en l'essayant pendant FEAT-151.

Brouillon : le reste se construit au cadrage.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
`/atelier:overview --watch` garde la commande active et réécrit la page, à son emplacement, quand l'état des chantiers change.

Hors périmètre : toute action depuis la page, et la vue en continu de l'app de gestion (EPIC-85).

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- EPIC-73 (§5) exclut tout rafraîchissement automatique de la page : il est à amender avant la signature, et ce chantier à inscrire dans un lot de son plan.
- Qu'est-ce qui déclenche une réécriture : les refs et les documents du dépôt local seulement, ou aussi le remote, et à quel intervalle ?
- La page déjà ouverte se recharge-t-elle seule ? Si oui, que deviennent les filtres, les tris et les champs en cours ?
- Que fait la commande dans une session Claude, où elle ne rend pas la main ?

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
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
