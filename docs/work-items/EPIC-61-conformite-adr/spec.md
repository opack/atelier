---
id: EPIC-61
type: EPIC
title: Conformité aux ADR
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-61-conformite-adr
integration_branch:  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-03
signed_by:
signed_at:
rel_origin: TEC-51/F2, TEC-51/F3, TEC-51/F4, TEC-51/F5, TEC-51/F6, TEC-51/F7, TEC-51/F8
---

# EPIC-61 Conformité aux ADR

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-61` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
Le rattrapage des ADR (TEC-51) a relevé des écarts entre le code et les décisions prises, trop nombreux pour un seul chantier :
- ADR 0002 (règles portées par la CLI) : base de travail et branches d'intégration (TEC-51/F2), préalables et plans refusés par les commandes (TEC-51/F3), calculs rendus par la CLI au lieu d'être refaits dans les skills (TEC-51/F4) ;
- ADR 0004 : spec signée modifiée par le shell sans amendement (TEC-51/F5) ;
- ADR 0003 et 0013 : `signed_by` faux en session cloud (TEC-51/F6) ;
- ADR 0008 : version du plugin en session cloud (TEC-51/F7) ;
- ADR 0009, 0010, 0011 : petites conformités (TEC-51/F8).

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->