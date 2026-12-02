---
id: REF-57
type: REF
title: Ménage du code relevé en revue
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: ref/REF-57-menage-code
created_at: 2026-12-03
signed_by:
signed_at:
rel_origin: FEAT-35/F4, FEAT-43/F1, FEAT-46/F1, FEAT-46/F2, FEAT-47/F1, FEAT-47/F3
---

# REF-57 Ménage du code relevé en revue

<!-- Règle d'or : le comportement ne change pas. S'il change, c'est un FEAT ou un FIX. -->

## 1. Périmètre
<!-- Modules, fichiers, couches concernés. Hors périmètre explicite. -->

## 2. Pourquoi maintenant
<!-- La douleur, si possible mesurable : bugs récurrents, temps perdu, duplication, feature bloquée.
Question si manquant : quel bénéfice concret, et pour quand ? -->
Petites duplications et restes relevés en revue, regroupés en un seul chantier pour ne plus encombrer les suites :
- `write-guard.mjs` recopie `['done', 'abandoned']` au lieu de `CLOSED_STATUSES`, et `tdd.mjs` réécrit `reopeningPending` (FEAT-35/F4) ;
- la lecture des en-têtes de diff est dupliquée entre `unmatchedRemovedLines` et `testFilesChangedByWorkItem` (FEAT-43/F1) ;
- `workItemIdFromText` n'a plus d'appelant dans `lib/`, seulement dans `test/helpers.mjs` (FEAT-46/F1) ;
- `isEpicHeader` et ses équivalents sont dupliqués dans plusieurs modules (FEAT-46/F2) ;
- la règle « modèle refusé → message et code 1 » est écrite dans quatre commandes (`requireTemplate` dans `lib/cli/common.mjs`) (FEAT-47/F1) ;
- `test/architecture-names.test.mjs` ne détecte pas les valeurs `docs` et `work-items` écrites seules dans `lib/` (FEAT-47/F3).

## 3. État actuel → état cible
<!-- Ce qui existe, ce qu'on veut obtenir. -->

## 4. Preuve de non-régression
<!-- Tests existants qui couvrent la zone ; tests de caractérisation à ajouter AVANT de toucher au code ; vérifications manuelles restantes.
Question si manquant : les tests actuels détecteraient-ils une régression ici ? -->

## 5. Stratégie
<!-- Étapes petites et réversibles, chacune fusionnable seule.
Question si manquant : peut-on découper pour que chaque étape soit fusionnable seule ? -->

## 6. Risques
<!-- Ce qui peut casser, impact données, performance, migration. Optionnel. -->

## 7. Critère de fin
<!-- Quand s'arrête-t-on ? Qu'est-ce qui est volontairement laissé en l'état ?
Format : - AC-1 : Étant donné …, quand …, alors … -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->