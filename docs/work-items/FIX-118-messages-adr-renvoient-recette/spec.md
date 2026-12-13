---
id: FIX-118
type: FIX
title: Faire renvoyer les messages ADR de la CLI à la recette de création
status: draft
tdd: yes
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/epic-ride-jav8sk
created_at: 2026-12-13
source: FIX-113 bilan, suite F1 (RD5 de la revue 1)
rel_origin: FIX-113/F1
signed_by:
signed_at:
---

# FIX-118 Faire renvoyer les messages ADR de la CLI à la recette de création

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : FIX-113 (ADR 0047) impose de créer un ADR par la recette de `/atelier:plan` §5 étape 4 : récupération du remote, `atelier adr new`, réservation du numéro par un commit de l'ADR seul et un push. Les skills la suivent, mais trois messages de la CLI conseillent encore `atelier adr new <slug> <titre>` seul, sans fetch ni réservation :
  - `atelier close-check` (`plugins/atelier/lib/cli/close.mjs:106`), quand seuls des ADR bloquent : « pour un ADR en double ou un nom de fichier non reconnu, recrée l'ADR proposé du chantier par atelier adr new <slug> <titre> » ;
  - la règle de portée de `adrCloseProblems` (`plugins/atelier/lib/adr.mjs:298`), pour une entrée « Portée : projet » sans numéro : « crée l'ADR avec atelier adr new <slug> <titre> » ;
  - la garde d'écriture (`plugins/atelier/lib/write-guard.mjs:137`), sur un ADR figé : « crée un nouvel ADR (atelier adr new <slug> <titre>) ».
- Attendu : ces messages renvoient à la recette de `/atelier:plan` §5 étape 4, seule référence (ADR 0047), au lieu de nommer `atelier adr new` seul.
- Impact : un agent qui suit le message plutôt que la skill numérote sans avoir récupéré le remote et ne réserve rien : la collision de numéros que FIX-113 a corrigée peut revenir, précisément au moment de la clôture, où le message de `close-check` traite un numéro déjà en double. Gravité faible à moyenne : `close-check` détecte toujours la collision, mais la correction proposée peut en créer une autre.
- Source : bilan de FIX-113, suite F1 (RD5 de sa revue 1).

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en local : oui, par lecture du texte des messages.
1. Chantier dont le dossier `adr/` contient un ADR proposé dont le numéro est déjà pris dans `docs/adr/` ; `atelier close-check` : le message de fin conseille `atelier adr new <slug> <titre>` sans la recette.
2. `decisions.md` avec une entrée `- Portée : projet` sans numéro ; `atelier close-check` : le problème conseille `atelier adr new <slug> <titre>`.
3. Écriture par l'agent d'un ADR accepté de `docs/adr/` : la garde refuse et conseille `atelier adr new <slug> <titre>`.

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance forte. FIX-113 n'a changé que des skills et le site (bilan §4) ; les textes des trois messages, écrits avant l'ADR 0047, n'ont pas été repris (lignes citées au §1). La revue 1 de FIX-113 n'a relevé que celui de `close-check` (RD5) ; les deux autres sont apparus au cadrage de ce chantier (`grep "new <slug>" plugins/atelier/lib`).

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Réécrire les trois messages pour qu'ils renvoient à la recette de `/atelier:plan` §5 étape 4 (récupération du remote, numéro par `atelier adr new`, réservation par push), le reste de leur contenu inchangé (`/atelier:adr`, ligne de portée, `remplace : NNNN`). Pour `close-check`, le renvoi vise aussi la procédure de renumérotation de `/atelier:close` (recréation par les étapes 1 à 3 de la recette, commit `renumber`).

Fichiers touchés : `plugins/atelier/lib/cli/close.mjs`, `plugins/atelier/lib/adr.mjs`, `plugins/atelier/lib/write-guard.mjs`, les tests de leurs domaines (`close-adr`, `write-guard`). Les termes (`ADR`, noms de commandes) restent tirés de `VOCABULARY` et `FIXED_NAMES`.

Aucune donnée à réparer.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné un chantier dont la clôture n'est bloquée que par un ADR proposé au numéro en double, quand `atelier close-check` échoue, alors son message de fin renvoie à la recette de `/atelier:plan` §5 étape 4 pour recréer l'ADR et ne conseille plus `atelier adr new <slug> <titre>` sans cette recette.
- [ ] AC-2 : Étant donné une entrée de `decisions.md` à portée projet sans numéro d'ADR, quand la clôture la contrôle, alors le problème rendu renvoie à la recette de `/atelier:plan` §5 étape 4 pour créer l'ADR, et nomme toujours l'entrée, la ligne de portée à compléter et `/atelier:adr`.
- [ ] AC-3 : Étant donné l'écriture par l'agent d'un ADR figé, quand la garde la refuse, alors la raison renvoie à la recette de `/atelier:plan` §5 étape 4 pour créer le nouvel ADR, et garde les consignes sur `/atelier:adr` et `remplace : NNNN`.
- [ ] AC-4 : Étant donné le code de `plugins/atelier/lib/`, quand on y cherche un conseil de créer ou recréer un ADR, alors aucun ne nomme `atelier adr new` sans renvoyer à la recette (vérifié par revue, recherche `adr new` et `new <slug>` dans `lib/`).

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Hors périmètre : faire faire le fetch et la réservation par `atelier adr new` (écarté par l'ADR 0026 et le bilan de FIX-113) ; le texte d'usage de `atelier adr` (`lib/cli/adr.mjs:17`), qui décrit la syntaxe et non une marche à suivre.
- Les skills suivent déjà la recette (FIX-113, AC-1) ; seul le texte de la CLI est en retard.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
