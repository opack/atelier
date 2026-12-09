---
id: TEC-64
type: TEC
title: Essai d'atelier sur un dépôt client
status: draft
tdd: yes             # yes | no : décision humaine, obligatoire avant signature
supervision: full     # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: tec/TEC-64-essai-depot-client
created_at: 2026-12-03
signed_by:
signed_at:
rel_parent: EPIC-14
rel_depends_on: FEAT-52
rel_origin: TEC-1/F1, FIX-18/F1, FEAT-21/F2, FEAT-52/F1, FEAT-52/F5
---

# TEC-64 Essai d'atelier sur un dépôt client

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
Premier usage réel d'atelier en mode compagnon, sur Envo (`opack/envo`), en menant un vrai bug d'Envo de bout en bout (les échéances mensuelles des défis qui débordent sur les mois courts, n° 444 de la page Notion « Fonctionnalités », version 1.23), sans aucune trace d'atelier dans le dépôt d'Envo. Avant l'essai, la garde refuse l'écriture du registre des compagnons dans tous les modes (FEAT-52/F1). Les frictions de l'essai sont corrigées ici quand elles bloquent, sinon elles deviennent des suites.

## 2. Pourquoi
Le mode compagnon (FEAT-52) n'a jamais servi sur un vrai dépôt : ses tests couvrent des dépôts jetables, pas une session Claude Code sur un projet réel avec son outillage (Nuxt, contrôles, remote GitHub). envo-admin, prévu au départ (TEC-1/F1), est mené en mode intégré : il ne dit rien du compagnon. Envo a des bugs réels à corriger : c'est la mission qui éprouve le parcours.

Sans la correction de la garde, un agent qui travaille dans un projet atelier (ce dépôt compris) peut vider `companions.json`, et atelier devient muet sur Envo sans aucun signal : la garde du dépôt d'Envo tombe sans qu'on le voie.

Envo devient le premier projet réel d'atelier : la règle d'amorçage de l'ADR 0011 (pas de rétrocompatibilité tant qu'atelier ne sert à aucun projet réel) doit être réexaminée (FEAT-52/F5).

## 3. Périmètre
- Garde d'écriture (`lib/write-guard.mjs`, `lib/cli/write-guard.mjs`) : le registre des compagnons est protégé dans un projet atelier et dans un dépôt où atelier est muet, plus seulement en session compagnon. Site : la limite « Le registre est modifiable depuis un projet atelier » de `site/projet/compagnon.md` est retirée.
- Essai sur Envo, sur la machine de Didier (le compagnon n'est pas retrouvé en session cloud) : `/atelier:init` en compagnon, puis le bug n° 444 d'Envo (échéances mensuelles des défis : un mois après le 31 janvier donne le 3 mars ; déjà reproduit par deux tests `it.fails`, côté client et côté Cloud Functions), mené de `/atelier:new` à `/atelier:close` dans le compagnon.
- Compagnon : `C:\data\YED\projects\envo-atelier`, à côté d'Envo, avec pour remote le dépôt privé `opack/envo-atelier`.
- Journal de l'essai dans le `decisions.md` de TEC-64 : chaque friction, avec son traitement (corrigée dans TEC-64, ou suite Fn du bilan).
- Suites reprises : FIX-18/F1 est vérifiée par l'essai (`next-id` du compagnon ignore les identifiants d'Envo) ; FEAT-21/F2 est écartée (le pointeur est livré par FEAT-46) ; FEAT-52/F5 est tranchée (ADR proposé ou décision datée).
- Hors périmètre : le contenu du bug d'Envo lui-même (il est jugé dans son chantier du compagnon) ; envo-admin, qui reste en mode intégré ; les lots 4 à 6 d'EPIC-14.

## 4. Impacts indirects
- Un agent qui doit légitimement modifier `companions.json` (retirer une entrée) ne le peut plus : l'utilisateur le fait à la main, comme le site le dit déjà.
- Envo reçoit une branche, des commits et une PR pour le bug, aux conventions d'Envo, sans rien d'atelier (ADR 0021).

## 5. Vérification
- AC-1 : Étant donné un projet atelier et un registre des compagnons existant, quand l'agent écrit ou modifie `companions.json` (y compris par un chemin écrit autrement qui mène au même fichier), alors la garde refuse avec un motif qui nomme le registre.
- AC-2 : Étant donné un dépôt git où atelier est muet (ni configuration, ni compagnon enregistré), quand l'agent écrit ou modifie `companions.json`, alors la garde refuse avec le même motif, et toute autre écriture dans ce dépôt reste libre.
- AC-3 : Étant donné le site, quand on lit `site/projet/compagnon.md`, alors la limite sur le registre modifiable depuis un projet atelier n'y est plus, et la garde d'écriture y est décrite comme protégeant le registre dans tous les modes.
- AC-4 : Étant donné Envo, après `/atelier:init` en compagnon, alors `atelier status --json` rend `mode: companion` avec le compagnon comme `atelierRoot`, et `git status` d'Envo est vide.
- AC-5 : Étant donné le bug n° 444 d'Envo mené dans le compagnon jusqu'à `done` (spec signée, tests, build, revue, bilan), alors ni la branche, ni les commits, ni la PR d'Envo ne citent atelier, le compagnon ou l'identifiant du chantier, sauf ce que portent les conventions déclarées pour Envo.
- AC-6 : Étant donné le compagnon d'Envo, quand on lance `atelier next-id FIX` alors qu'Envo porte des identifiants ou des branches étrangers à atelier, alors le compteur ne suit que le compagnon ; FIX-18/F1 est fermée comme faite, avec ce constat.
- AC-7 : Étant donné la fin de l'essai, alors chaque friction rencontrée a une entrée datée dans le `decisions.md` de TEC-64, avec son traitement, et chaque friction non corrigée est une suite Fn du bilan.
- AC-8 : Étant donné l'ADR 0011, alors un ADR proposé ou une entrée datée de `decisions.md` tranche ce qu'il devient pour Envo (formats du registre, de la configuration du compagnon et de `reviewed_companion_commit`).

## 6. Retour arrière
Retirer l'entrée d'Envo de `companions.json` et les lignes ajoutées par `init` dans `info/exclude` et `.claude/settings.local.json` d'Envo : atelier redevient muet sur Envo, dont l'historique n'a rien reçu d'atelier. La correction de la garde se retire par un revert.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
