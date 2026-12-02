---
id: FIX-58
type: FIX
title: Cohérence des tranches, du gel des tests et de la revue
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: fix/FIX-58-coherence-tranches-gel-revue
created_at: 2026-12-03
source:
signed_by:
signed_at:
rel_origin: FIX-20/F1, FIX-20/F2, FIX-20/F3, FIX-48/F1, FIX-48/F3, FEAT-21/F1
---

# FIX-58 Cohérence des tranches, du gel des tests et de la revue

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
Écarts entre commandes sur les tranches, le gel des tests et la revue, constatés à la clôture de plusieurs chantiers :
- pendant une tranche « TDD : non » et la revue du chantier qui la suit, aucun gel ne protège les tests des tranches précédentes (FIX-20/F1) ;
- un chantier `tdd: yes` dont l'unique tranche est « TDD : non » reçoit des messages contradictoires de `reopen-tests` et de la prochaine étape (FIX-20/F2) ;
- `review-ids` dit fermé un point dont la dernière occurrence est « reporté (tranche N) », `close-check` le refuse (FIX-20/F3) ;
- après un regel des tests, `atelier status` compte depuis `tests_commit` et propose « Implémenter » alors que `set-reviewed` accepte la tranche ; l'aligner sur `slice_base` touche FIX-26 AC-9 (FIX-48/F1) ;
- `freeze-tests` refuse une ligne d'import figée qui ne fait que gagner des noms (FIX-48/F3) ;
- aucun test ne couvre `set-reviewed` puis `close-check` d'un EPIC à branche d'intégration de bout en bout (FEAT-21/F1).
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