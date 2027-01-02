---
id: FIX-118
type: FIX
title: Faire renvoyer les messages ADR de la CLI à la recette de création
status: done
branch: fix/FIX-118-messages-adr-renvoient-recette
created_at: 2026-12-13
source: FIX-113 bilan, suite F1 (RD5 de la revue 1)
rel_origin: FIX-113/F1
signed_by: Opack
signed_at: 2026-12-13
tests_commit: 320903a
slice: 1
reviewed_commit: a248d2602e51c7b91f4674e8c1695b09fead21ce
done_at: 2026-12-13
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
Réécrire les trois messages pour qu'ils renvoient à la recette de `/atelier:plan` §5 étape 4 **et** la résument en trois temps : récupérer le remote, `atelier adr new`, commiter l'ADR seul puis le pousser pour réserver son numéro (SD3). Le résumé est nécessaire : la garde parle souvent à un agent hors de toute skill, qu'un renvoi seul laisserait lancer `atelier adr new` sans fetch. Le reste de leur contenu est inchangé (`/atelier:adr`, ligne de portée, « ou retire la portée projet », `remplace : NNNN`). Le message de `close-check` renvoie en plus à la renumérotation de `/atelier:close` (recréation par les étapes 1 à 3 de la recette, suppression de l'ancien fichier, ligne de portée de `decisions.md`, commit `renumber`), seule marche complète pour un numéro en double (SD4).

Le renvoi et son résumé s'écrivent une seule fois, dans une constante de `lib/adr.mjs`, que `lib/write-guard.mjs` et `lib/cli/close.mjs` importent déjà (SD2). Un test vérifie que l'étape 4 du §5 de `plugins/atelier/skills/plan/SKILL.md` porte bien la recette de création d'un ADR, pour qu'une restructuration de la skill fasse échouer un test au lieu de rendre le renvoi faux en silence (SD2).

Termes (SD5) : `ADR` vient de `VOCABULARY`, `adr` de `FIXED_NAMES` ; `/atelier:plan` et `/atelier:close` s'écrivent en clair, comme `/atelier:review` dans `lib/cli/close.mjs` (`FIXED_NAMES` est une liste fermée, ADR 0015).

Fichiers touchés : `plugins/atelier/lib/adr.mjs`, `plugins/atelier/lib/cli/close.mjs`, `plugins/atelier/lib/write-guard.mjs` ; tests dans `plugins/atelier/test/close-adr.test.mjs`, `plugins/atelier/test/write-guard-adr.test.mjs` et, pour AC-4 et AC-5, le fichier de test du domaine `adr` ou d'architecture que le plan retiendra.

Aucune donnée à réparer.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
Dans ces critères, « la recette » désigne un texte qui renvoie à `/atelier:plan` §5 étape 4 et la résume en trois temps : récupération du remote, `atelier adr new`, commit de l'ADR seul et push pour réserver son numéro.

- [ ] AC-1 : Étant donné un chantier dont la clôture n'est bloquée que par un ADR proposé au numéro en double, quand `atelier close-check` échoue, alors son message de fin donne la recette pour recréer l'ADR et renvoie à la renumérotation de `/atelier:close`, et ne conseille plus `atelier adr new <slug> <titre>` sans elles.
- [ ] AC-2 : Étant donné une entrée de `decisions.md` à portée projet sans numéro d'ADR, quand la clôture la contrôle, alors le problème rendu donne la recette pour créer l'ADR, et nomme toujours l'entrée, la ligne de portée à compléter, `/atelier:adr` et l'option « ou retire la portée projet ».
- [ ] AC-3 : Étant donné l'écriture par l'agent d'un ADR figé, quand la garde la refuse, alors la raison donne la recette pour créer le nouvel ADR, et garde les consignes sur `/atelier:adr` et `remplace : NNNN`.
- [ ] AC-4 : Étant donné les sources de `plugins/atelier/lib/`, quand un test y relève chaque texte qui contient `${FIXED_NAMES.adr} new` (texte d'usage `USAGE` de `lib/cli/adr.mjs` excepté), alors chacun contient la recette ; le test échoue aujourd'hui sur les trois messages du §1 (SD1).
- [ ] AC-5 : Étant donné `plugins/atelier/skills/plan/SKILL.md`, quand un test lit l'étape 4 de sa section `## 5.`, alors elle porte la recette de création d'un ADR ; une restructuration qui la déplace fait échouer ce test (SD2).

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- `atelier set-status done` affiche le même message que `close-check` (même fonction `formatCloseProblems`) : il est corrigé de fait.
- Hors périmètre :
  - faire faire le fetch et la réservation par `atelier adr new` (écarté par l'ADR 0026 et le bilan de FIX-113) ;
  - le texte d'usage de `atelier adr` (`lib/cli/adr.mjs:17`), qui décrit la syntaxe et non une marche à suivre ;
  - le conseil « recrée l'ADR proposé du chantier » de `close-check` quand le numéro en double ne concerne que des ADR d'autres chantiers ou déjà acceptés : défaut antérieur, à traiter à part ;
  - le refus de `atelier adr accept` sur un numéro déjà porté (`lib/cli/adr.mjs:207`), qui ne donne pas de marche à suivre : `/atelier:adr` y supplée ;
  - rappeler dans la garde qu'il faut un chantier actif : `atelier adr new` le refuse déjà avec son propre message.
- Les skills suivent déjà la recette (FIX-113, AC-1) ; seul le texte de la CLI est en retard.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
