---
id: EPIC-61
type: EPIC
title: Conformité aux ADR
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-61-conformite-adr
integration_branch: no  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-03
signed_by:
signed_at:
rel_origin: TEC-51/F2, TEC-51/F3, TEC-51/F4, TEC-51/F5, TEC-51/F6, TEC-51/F7
---

# EPIC-61 Conformité aux ADR

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-61` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
Atelier respecte ses propres ADR. Les skills et les agents n'enchaînent que des valeurs et des états que la CLI leur donne : ils ne déduisent plus rien de git ni ne recalculent une étape (ADR 0002). Une commande refuse d'elle-même ce que son préalable interdit, au lieu de compter sur la skill qui l'appelle. Une spec signée modifiée hors amendement est signalée (ADR 0004 et 0012). Le signataire d'une spec ou d'un ADR est la personne qui signe, en session cloud aussi (ADR 0003 et 0013). Une session qui tourne sur une version du plugin plus ancienne que la branche par défaut le dit au démarrage (ADR 0008).

On reconnaît que c'est fini quand les suites TEC-51/F2 à F7 sont fermées par les chantiers enfants, et que l'inventaire des recettes git des skills et des agents (livré par TEC-95) n'a plus d'entrée laissée en prose sans raison acceptée.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
Le rattrapage des ADR (TEC-51) a relevé des écarts entre le code et les décisions prises, trop nombreux pour un seul chantier :
- ADR 0002 (règles portées par la CLI) : base de travail et branches d'intégration (TEC-51/F2), préalables et plans refusés par les commandes (TEC-51/F3), calculs rendus par la CLI au lieu d'être refaits dans les skills (TEC-51/F4) ;
- ADR 0004 : spec signée modifiée par le shell sans amendement (TEC-51/F5) ;
- ADR 0003 et 0013 : `signed_by` faux en session cloud (TEC-51/F6) ;
- ADR 0008 : version du plugin en session cloud (TEC-51/F7) ;

Si on ne fait rien, chaque règle laissée en prose se relit sans jamais s'exécuter. FEAT-74 a enchaîné huit points de revue sur une seule recette git sans pouvoir l'éprouver. Les modes `light` et `minimal` et l'autopilote (EPIC-55, EPIC-68) vont s'appuyer sur ces valeurs sans relecture humaine. Un ensemble plutôt qu'un chantier : les écarts touchent des commandes, des hooks, des skills et le site sans lien entre eux. Réunis, ils feraient un diff trop gros pour une revue utile.

La suite TEC-51/F8 (ADR 0009, 0010, 0011) a été soldée par TEC-78 (EPIC-55) et ne relève plus de cet EPIC.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné `plugins/atelier/skills/*/SKILL.md` et `plugins/atelier/agents/*.md` à la clôture de l'EPIC, quand on les compare à l'inventaire de TEC-95, alors chaque entrée qui déduit une valeur de git (remote, branche par défaut, base de la revue, EPIC à branche d'intégration ouverts, nature d'un diff de spec, mesures du reviewer, tests nouveaux) est remplacée par l'appel à une commande de la CLI, ou laissée en prose avec une raison consignée dans le `decisions.md` de l'enfant qui la traite ; l'ADR qui remplace la phrase « Le déroulé (…) reste dans les skills » de l'ADR 0002 est accepté par l'utilisateur. Vérifié en revue.
- AC-2 : Étant donné `/atelier:sign`, `atelier review-ids` et `atelier status --json`, quand on les appelle, alors `sign` affiche le `nextStep` de la CLI sans recalculer l'étape, `review-ids` liste les points reportés vers la tranche en cours et numérote les requalifications et les relances, et `status --json` donne les AC de la tranche en cours et, pour un SPIKE sans TDD, la prochaine tranche (TEC-51/F4).
- AC-3 : Étant donné un préalable non tenu, quand on lance la commande concernée, alors elle refuse avec un motif : `check-plan` refuse une spec non signée, contrôle le plan d'un EPIC et la numérotation des tranches par rapport au plan commité ; une commande tient le préalable de `/atelier:amend` (spec signée et commitée) ; `set-reviewed` refuse une tranche qui laisse un point reporté vers elle ; `set-reviewed` et `close-check` refusent une branche d'intégration divergée de son remote, quelle que soit la portée de la revue (TEC-51/F2 et F3).
- AC-4 : Étant donné une spec signée dont le corps a été modifié sans nouvelle entrée d'amendement, quel que soit l'outil qui l'a modifiée (shell compris), quand le hook de fin de tour s'exécute, alors il le signale (TEC-51/F5).
- AC-5 : Étant donné une session cloud où `git config user.name` est le nom de l'agent, quand l'utilisateur signe une spec ou accepte un ADR, alors `signed_by` porte le nom de l'utilisateur, sans édition à la main (TEC-51/F6).
- AC-6 : Étant donné une session dont le plugin installé est plus ancien que celui de la branche par défaut du dépôt, quand elle démarre, alors atelier le signale ; et `site/projet/installation.md` et `/atelier:init` décrivent le script d'installation réel (`marketplace update`, réinstallation du plugin), sans promettre « la dernière version » (TEC-51/F7).
- AC-7 : Étant donné l'EPIC clos, quand on lance `atelier follow-ups`, alors aucune des suites TEC-51/F2 à F7 n'est ouverte : chacune est fermée par un enfant (`rel_origin`) ou par l'EPIC lui-même.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
**Pas de branche d'intégration.** Chaque enfant apporte une conformité utile seule : il part de la branche par défaut et y est fusionné directement. TEC-95 est déjà engagé sur ce choix.

**Déduire une valeur de git** (définition de TEC-95, reprise par tous les enfants) : choisir, à partir d'une sortie de git, une valeur (ref, hash, remote, branche, liste de fichiers ou de tests, nombre) qui conditionne une commande ou une décision suivante. Afficher une sortie de git à l'utilisateur, ou lancer une commande git qui agit (commit, push, fetch, switch, merge), n'en est pas : ces commandes restent dans les skills. Ce qui demande un jugement (traitement des points de revue, questions et accords de l'utilisateur) reste en prose.

**L'ADR de référence.** TEC-95 propose l'ADR qui remplace la phrase « Le déroulé (…) reste dans les skills » de l'ADR 0002 : une skill ou un agent enchaîne des commandes git avec des valeurs que la CLI lui donne et ne les déduit jamais lui-même. Les enfants suivants s'appuient sur lui, même encore proposé ; l'utilisateur l'accepte au plus tard à la clôture de TEC-95.

**Revue renforcée, prose contre code.** Tout enfant qui remplace une règle écrite en prose par du code fait comparer, dans `review.md`, la prose supprimée et le code qui la remplace, règle par règle : chaque cas, chaque « sinon » et chaque repli a son équivalent dans le code avec le test qui le couvre, ou un renvoi à l'entrée de `decisions.md` qui consigne l'écart décidé.

**Écarts du code et doctrine des ADR.** Un ADR énonce la règle voulue ; un écart que trouve un enfant hors de son périmètre devient une suite de son bilan, jamais un élargissement silencieux ni un contenu d'ADR.

**Suites des bilans.** Un enfant ne cite en `rel_origin` qu'une suite qu'il traite entièrement. TEC-51/F2 est partagée : TEC-96 rend les valeurs git (base, branche par défaut, remote, EPIC à branche d'intégration ouverts), TEC-102 tient le refus d'une branche d'intégration divergée ; aucun des deux ne la cite, l'EPIC la ferme à sa clôture. TEC-51/F3 va à TEC-102, F4 à TEC-101, F5 à FEAT-103, F6 à FIX-104, F7 à TEC-105.

**Site.** Toute évolution d'une commande, d'un hook ou d'une skill met le site à jour dans la même PR (page de référence des commandes, installation).

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- La suite TEC-51/F8 : soldée par TEC-78 (EPIC-55).
- Les écarts aux ADR acceptés après TEC-51 (ADR 0014 et suivants) : suites de leurs chantiers, ouvertes à part.
- Refuser ou signaler l'ouverture d'un enfant sous un EPIC dont la spec n'est pas signée : constat du 2026-12-08 (TEC-95 et TEC-96 ouverts avant la signature de l'EPIC), chantier à part.
- Les commandes git qui agissent (commit, push, fetch, switch, merge) : elles restent lancées par les skills.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->