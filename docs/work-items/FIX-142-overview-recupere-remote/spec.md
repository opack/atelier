---
id: FIX-142
type: FIX
title: /atelier:overview récupère le remote avant d'écrire la page
status: done
branch: fix/FIX-142-overview-recupere-remote
created_at: 2026-12-24
source: constaté en session cloud le 2026-12-24
rel_parent: EPIC-73
signed_by: Opack
signed_at: 2026-12-24
spec_reviewed_at: 2026-12-24
tests_reviewed_at: 2026-12-24
tests_commit: 33b08d4
slice: 1
overfit_checked_at: 2026-12-24
reviewed_commit: 330fa1876352d9b4b71db21fe9f632ad98378378
done_at: 2026-12-24
---

# FIX-142 /atelier:overview récupère le remote avant d'écrire la page

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : dans un clone qui ne connaît que `main` et la branche de la session, `/atelier:overview` écrit une page fausse sans rien signaler. Aucun chantier en cours mené sur sa propre branche n'y figure, « Prêts et bloqués » est vide, et des EPIC sont annoncés « enfants clos : à clôturer » alors qu'ils ont des enfants ouverts.
- Attendu : `atelier overview` récupère le remote avant de lire les refs. Si la récupération échoue, la page est écrite quand même et dit qu'elle est peut-être incomplète.
- Impact : systématique dans une session cloud neuve ; ailleurs, la page est en retard de tout ce qui a été poussé depuis le dernier fetch. L'utilisateur peut prendre une mauvaise décision (clore un EPIC, croire qu'aucun chantier n'est prêt).
- Source : session cloud sur ce dépôt, plugin 0.45.0, 2026-12-24.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit : oui, sur ce dépôt.
1. Partir d'un clone qui ne connaît que `origin/main` et la branche de la session.
2. Lancer `atelier overview --open` : sept chantiers ouverts, tous des EPIC ; aucun prêt, aucun bloqué.
3. Lancer `git fetch --all --prune`, puis `atelier list` et `atelier list --ready`, qui lisent le même index : 35 chantiers ouverts, 16 prêts, 5 bloqués.

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance : forte. Ni la skill `overview` ni `commandOverview` (`lib/cli/overview.mjs`) ne récupèrent le remote : l'index est lu dans les seules refs déjà connues du clone. La skill `list` le récupère avant d'appeler la CLI (`skills/list/SKILL.md`, §1). Preuve : le seul fetch de l'étape 3 suffit à faire apparaître les chantiers.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Corriger la cause, dans la CLI :
- `commandOverview` appelle `fetchRemote` (`lib/cli/remote.mjs`), déjà utilisée par `use` et `move`, une fois, avant le calcul de `generatedAt` et toute lecture des refs (SD7), dans les trois modes (`--json`, `--html`, `--open`). Remote de la branche par défaut (ADR 0028), sans invite, 60 s au plus.
- Sans élagage, contrairement à `/atelier:list` : les refs distantes servent de preuve à `/atelier:branches` (ADR 0029, même borne que l'ADR 0052). En compagnon, seul le dépôt du projet est récupéré (ADR 0018).
- Le modèle gagne la clé `fetch: { outcome }`, avec les codes que rend déjà `fetchRemote` : `done`, `failed`, `timeout`, `no-remote`, `remote-unchosen` (ADR 0024, SD2). C'est un ajout : `schemaVersion` reste à 1. Le type est déclaré dans `types/overview.d.ts`, et le test qui fige les clés de premier niveau (`TOP_LEVEL_KEYS`, `overview-command.test.mjs`) est mis à jour.
- La page affiche l'avertissement dans son en-tête, à partir de ce seul modèle, pour `failed`, `timeout` et `remote-unchosen`, avec un seul texte valable en projet comme en compagnon (SD3) : « Le remote n'a pas été récupéré : cette page est peut-être incomplète. » La cause donnée par git va sur la sortie d'erreur, pas dans le modèle.
- Skill `overview` : dire que la commande récupère le remote et relayer l'avertissement. Site (SD5) : `reference/commandes.md` (`/atelier:overview`, `atelier overview` et la clé `fetch`, « Commits lus », qui dit « sans `git fetch` ») et `reference/limites.md` (une entrée sur cette récupération et ses limites, listées au §6).
- Les dépôts de test qui lancent `overview` ne vont jamais sur le réseau : une adresse `https://` y est redirigée en local par `insteadOf`, comme dans `helpers-pointer-companion.mjs` (SD4).

L'ADR 0052 ne s'applique qu'à `use` et `move`, qui ne récupèrent que sur le chemin introuvable. Ici la récupération est systématique : la vue d'ensemble ne peut pas savoir qu'un chantier lui manque.

L'ADR 0026 a écarté l'idée de confier à la CLI les commandes git qui agissent, parce qu'elles suivent un accord de l'utilisateur. Ce fetch n'en attend aucun : il ne touche que les refs distantes, comme celui de `use` et `move` (SD1, voir `decisions.md`).

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné un clone dont le remote porte une branche de chantier que le clone ne connaît pas, quand `atelier overview` est lancée avec `--json`, `--html` ou `--open`, alors ce chantier figure dans le modèle ou la page, avec son étape et sa branche.
- [ ] AC-2 : Étant donné un remote injoignable, ou plusieurs remotes sans choix possible selon la règle du remote (SD6), quand `atelier overview --html` ou `--open` est lancée, alors la page est écrite avec les refs connues, le code de sortie est 0, l'en-tête de la page porte l'avertissement du §4, et la sortie d'erreur donne la cause.
- [ ] AC-3 : Étant donné un remote injoignable, quand `atelier overview --json` est lancée, alors la sortie standard reste un JSON valide avec `schemaVersion: 1` et `fetch.outcome` à `failed`, sans le message de git, et la sortie d'erreur donne la cause.
- [ ] AC-4 : Étant donné un dépôt sans remote, ou une récupération réussie, quand `atelier overview` est lancée, alors ni la page ni la sortie d'erreur ne portent d'avertissement de récupération.
- [ ] AC-5 : Étant donné une ref distante dont la branche a été supprimée du remote, quand `atelier overview` est lancée, alors cette ref existe toujours dans le clone.
- [ ] AC-6 : Étant donné un projet suivi par un compagnon qui a lui aussi un remote, quand `atelier overview` est lancée, alors le remote du projet est récupéré, jamais celui du compagnon (ADR 0018).

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Contournement en attendant : lancer `git fetch --all` avant `/atelier:overview`.
- Conséquences acceptées : `--json` et `--html` dépendent désormais du réseau (60 s d'attente au plus) ; une branche supprimée du remote reste visible tant que le clone n'est pas élagué ; un clone limité à une branche (`--single-branch`) reste incomplet sans avertissement, puisque le fetch y réussit sans ramener les autres ; seul le remote de la règle est récupéré, alors que `/atelier:list` les récupère tous.
- Hors périmètre : la récupération de `/atelier:list` et `/atelier:follow-ups`, qui reste à la skill, avec élagage (suite FEAT-100/F1) ; l'approfondissement d'un clone superficiel.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
