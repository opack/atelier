---
id: FEAT-103
type: FEAT
title: Signaler une spec signée modifiée sans amendement
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full
branch: feat/FEAT-103-spec-signee-modifiee
created_at: 2026-12-08
signed_by:
signed_at:
rel_parent: EPIC-61
rel_origin: TEC-51/F5
rel_depends_on: FEAT-98
---

# FEAT-103 Signaler une spec signée modifiée sans amendement

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Suite TEC-51/F5, écart à l'ADR 0004 : une spec signée ne change que par un amendement daté. La garde d'écriture bloque l'outil d'édition, mais une modification faite par le shell passe sans trace.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
`hook-gate` signale une spec signée dont le corps a été modifié (hors champs d'en-tête tenus par la CLI) sans nouvelle entrée dans « Amendements ». Brouillon ouvert pour réserver l'identifiant (lot 5 du plan d'EPIC-61) : le reste est à cadrer.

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
