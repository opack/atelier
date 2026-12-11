---
id: FIX-104
type: FIX
title: Signataire juste en session cloud
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full
branch: fix/FIX-104-signataire-session-cloud
created_at: 2026-12-08
source:
signed_by:
signed_at:
rel_parent: EPIC-61
rel_origin: TEC-51/F6, TEC-95/F11
---

# FIX-104 Signataire juste en session cloud

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : en session cloud, `atelier sign` (et l'acceptation d'un ADR) écrit dans `signed_by` le `git config user.name` du conteneur, c'est-à-dire le nom de l'agent (« Claude »), corrigé ensuite à la main.
- Attendu : `signed_by` porte le nom de la personne qui signe, sans édition à la main (ADR 0003 et 0013).
- Impact : la preuve qu'une décision humaine a été prise est fausse dans chaque spec signée en cloud.
- Source : suite TEC-51/F6.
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
À cadrer. Brouillon ouvert pour réserver l'identifiant (lot 6 du plan d'EPIC-61).

Pistes retenues avec l'utilisateur (2026-12-10), à intégrer en rédigeant la spec :
- Périmètre élargi : toute trace de décision écrite par le plugin porte le nom de celui qui a décidé, pas seulement `signed_by` et la trace d'acceptation d'un ADR (AC-5 d'EPIC-61) ; par exemple le verdict de clôture ou la validation d'une revue.
- Quand c'est Claude qui tranche (supervision `light` ou `minimal`), c'est bien lui qui apparaît : le marqueur `(Claude)` reste voulu.
- Source du nom : un réglage utilisateur lu par atelier, hors git, qui l'emporte sur `git config user.name` ; la valeur proposée par défaut est `user.name`.
- Piège à trancher : en session cloud, `user.name` vaut justement le nom de l'agent, et le dossier personnel du conteneur ne persiste pas d'une session à l'autre. Le réglage doit vivre dans un endroit durable (par exemple une variable de l'environnement cloud) ; sinon atelier refuse plutôt que d'écrire ou de proposer le nom de l'agent.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
