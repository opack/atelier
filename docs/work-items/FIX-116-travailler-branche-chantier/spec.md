---
id: FIX-116
type: FIX
title: Travailler sur la branche du chantier en session cloud
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full
branch: fix/FIX-116-travailler-branche-chantier
created_at: 2026-12-11
source:
signed_by:
signed_at:
---

# FIX-116 Travailler sur la branche du chantier en session cloud

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : une session cloud démarre sur une branche imposée `claude/…`, et l'environnement interdit d'en pousser une autre sans accord explicite. En reprenant un chantier qui a déjà sa branche (`branch:` de la spec, par exemple `feat/FEAT-89-…`), l'agent est tenté de rester sur la branche imposée. `/atelier:use <ID>` rattache alors le chantier à la branche courante : il réécrit `branch:` vers `claude/…` et commite ce changement, avec au mieux un avertissement « une ancienne branche de ce chantier existe encore ». `/atelier:new` propose même explicitement de « rester sur la branche courante » quand elle est imposée.
- Attendu : un chantier qui a déjà une branche se reprend sur cette branche. Le plugin le garantit, au lieu de compter sur une consigne écrite dans un `CLAUDE.md` ou dans une mémoire.
- Impact : tout utilisateur d'atelier en session cloud. Le travail d'un chantier se disperse sur plusieurs branches, `branch:` perd la trace de la branche du chantier, et la PR ne part pas de la bonne branche.
- Source : discussion du 2026-12-10 sur la bascule du mode Projets vers des conversations Claude Code. La règle « jamais la branche `claude/…` » ne vivait que dans la mémoire du Projet.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
`atelier use` (`lib/cli/pointer-use.mjs`) rattache toujours le chantier à la branche courante, conformément à sa description (« Rattache un chantier de l'arbre courant à la branche courante ») : une branche existante et différente dans `branch:` ne donne qu'un avertissement. Confiance : forte, à confirmer par un test en tête de chantier.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
À cadrer. Pistes (2026-12-11) :
- `atelier use`, quand `branch:` désigne une autre branche qui existe (en local ou sur le remote), propose de basculer dessus au lieu de rattacher. Rattacher ailleurs ne se fait plus que sur demande explicite.
- Le SessionStart signale un chantier dont `branch:` diffère de la branche courante, avec la commande pour basculer.
- `/atelier:new` ne propose plus de rester sur une branche imposée, sauf demande explicite.
- Le site (limites, sessions cloud) dit que pousser sur la branche du chantier demande l'accord de l'utilisateur dans une session cloud, et comment le donner une fois pour toutes.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
