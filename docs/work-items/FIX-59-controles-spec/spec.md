---
id: FIX-59
type: FIX
title: Défauts de spec non signalés par check-spec
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: fix/FIX-59-controles-spec
created_at: 2026-12-03
source:
signed_by:
signed_at:
rel_origin: FIX-22/F1, TEC-37/F2
---

# FIX-59 Défauts de spec non signalés par check-spec

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Un commentaire HTML non refermé dans une spec masque tous les critères qui le suivent au rendu, sans que `checkSpec` le signale (FIX-22/F1). Le bilan a déjà ce contrôle (`hasUnclosedComment`).
- `checkSpec` accepte une section de critères qui ne fait que citer un `AC-n` hors d'un élément de liste (« voir AC-2 de FEAT-3 »), alors que `specCriteria` n'en tire aucun critère : l'aligner sur `listedCriteria` (TEC-37/F2).
- Observé :
- Attendu :
- Impact :
- Source :

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->