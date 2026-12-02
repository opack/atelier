---
id: FEAT-62
type: FEAT
title: Langue du projet
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: feat/FEAT-62-langue-du-projet
created_at: 2026-12-03
signed_by:
signed_at:
rel_parent: EPIC-14
rel_origin: REF-34/F1, REF-34/F2, REF-41/F1
---

# FEAT-62 Langue du projet

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 4 du plan d'EPIC-14 : réglage de la langue du projet dans la configuration (`fr` par défaut), dictionnaire injectable, templates anglais, preuve par pseudo-langue. Suites reprises :
- limites connues du test de CA-2 de REF-34, à reprendre avec la pseudo-langue (REF-34/F1) ;
- `\b` après un terme qui finit par une lettre accentuée (« sí ») ne trouve pas de frontière (REF-34/F2) ;
- la valeur `"chantier"` de `slice` et l'étape `chantier-review` de `list --json` restent des valeurs françaises en dur dans `lib/` (REF-41/F1).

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