# Bilan : FEAT-47 Conventions de branche et de commit déclarées

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
<!-- 3 lignes : ce qui a été fait, pour qui, état final. -->
atelier n'impose plus ses conventions de branche et de commit : `.claude/atelier.json` peut déclarer `branchFormat` et `commitFormat` (absentes : la convention d'atelier, `null` : aucune), que la CLI valide, construit (`atelier conventions`) et vérifie (`atelier check-commits`), et que les skills, le reviewer, `next-id`, `set-reviewed` et la section Process appliquent. Lot 2 d'EPIC-14, socle du lot 3 (dépôt compagnon). Livré en 5 tranches, revue du chantier validée, version 0.18.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `test/conventions.test.mjs` |
| AC-2 | livré | `test/conventions.test.mjs` |
| AC-3 | livré | `test/conventions.test.mjs`, `test/conventions-commits.test.mjs`, `test/review.test.mjs`, `test/docs-process.test.mjs` |
| AC-4 | livré | `test/conventions.test.mjs` |
| AC-5 | livré | `test/conventions.test.mjs` |
| AC-6 | livré | `test/conventions.test.mjs` |
| AC-7 | livré | `test/conventions-commits.test.mjs` |
| AC-8 | livré | `test/conventions-commits.test.mjs` |
| AC-9 | livré | `test/conventions-commits.test.mjs` |
| AC-10 | livré | `test/conventions-commits.test.mjs` |
| AC-11 | livré | `test/identifiers.test.mjs` |
| AC-12 | livré | `test/review.test.mjs` |
| AC-13 | livré | `test/docs-process.test.mjs` |
| AC-14 | livré | `test/integration.test.mjs` |
| AC-15 | livré | hors test : vérifié en revue (tranche 5, revues 1 et 2 du chantier) |
| AC-16 | livré | hors test : build du site réussi le 2026-12-02 (RD22) et vérifié en revue |
| AC-17 | livré | `test/conventions.test.mjs` |
| AC-18 | livré | `test/conventions-commits.test.mjs` |

Écarts par rapport à la spec :
- Deux amendements : `<` ou `>` isolé refusé dans `commitFormat` (RD5) ; dispense des commits de fermeture de suite d'un autre chantier dans `check-commits` (AC-18, introduits par FEAT-45 fusionné entre-temps).
- `atelier template process` valide aussi les conventions (RD10, consigné dans `decisions.md` et documenté).
- `lib/identifiers.mjs` n'est pas touché, contrairement au plan : la lecture d'un identifiant selon le format (`subjectIdentifier`) vit dans `lib/conventions.mjs` (décision de la tranche 3).
- Version : 0.18.0 au lieu de 0.16.0 prévu, FEAT-45 (0.16.0) et FEAT-49 (0.17.0) ayant fusionné avant.

## 3. Choix techniques
<!-- Les décisions structurantes, une ligne chacune. -->
- Les skills appellent `atelier conventions branch|commit|reserves-id` au lieu de substituer les variables : construction testée et réutilisable au lot 3.
- Un sujet est vérifié par une expression régulière construite depuis le modèle (texte littéral échappé, `<ID>` exact, autres variables non vides sur une ligne), avec tolérance `Revert "…"` et `fixup! …`.
- `check-commits` lit le premier parent depuis la base de la revue, à partir du commit qui a ajouté la spec, fusions exclues, et accepte l'identifiant de tout chantier dont `branch:` porte la branche courante (pas de code « vérification impossible » sur une branche partagée).
- La validation des conventions n'a lieu que dans les commandes qui les utilisent, jamais dans les hooks d'écriture et de fin.
- Les sujets passent à git par `git commit -F -`, jamais par une chaîne du shell ; les fusions par `git merge --no-edit`, non vérifiées.
- `FIXED_NAMES.commitScope` scindé en prefix `docs` et scope `work-items`.
- La section Process est rendue par une fonction pure (`renderProcessSection`) depuis un template qui garde les valeurs par défaut en clair ; les formulations du cas `null` sont dans `VOCABULARY`.

## 4. Éléments de code principaux
<!-- Points d'entrée, modules / composants / fonctions créés ou modifiés, avec leur rôle. Ce qu'un nouveau venu doit lire en premier. -->
- `plugins/atelier/lib/conventions.mjs` : valeurs par défaut, validation des modèles et des valeurs, construction d'une branche ou d'un sujet, `subjectConforms`, `subjectIdentifier`, `closesFollowUp`. À lire en premier.
- `plugins/atelier/lib/cli/conventions.mjs` : commandes `conventions` et `check-commits` (choix des commits, codes 0, 1, 2).
- `plugins/atelier/lib/docs.mjs` (`renderProcessSection`) et `lib/cli/docs.mjs` : `template process`, `check-process`.
- `plugins/atelier/lib/cli/identifiers.mjs` : `next-id` lit les sujets au format déclaré.
- `plugins/atelier/lib/review.mjs` : indication de commit de `set-reviewed`.
- Skills `new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`, `init` et `agents/reviewer.md` ; site (`reference/configuration.md`, `reference/limites.md`, `reference/commandes.md`, pages du cycle) et `README.md`.

## 5. Pistes écartées
<!-- Ce qui a été envisagé ou essayé puis abandonné, et pourquoi. -->
- Substitution des variables par l'agent à partir de `status --json` : non testable, erreurs vues trop tard.
- Code de sortie 3 « vérification impossible » sur une branche partagée : remplacé par l'acceptation des chantiers déclarant la branche, plus simple et valable au lot 3.
- Messages de fusion `[<ID>] merge <branche>` vérifiés : abandonnés, le message par défaut de git suffit et commitlint l'ignore.
- Titre de PR selon `commitFormat` même sans clé déclarée : il aurait changé tous les projets existants.
- Variable `<ticket>` pour un identifiant externe : hors périmètre.

## 6. Dette assumée
<!-- Limites et raccourcis acceptés : rien à faire. Le ménage ponctuel (branche à supprimer, montée de version) se fait avant la clôture : ni dette ni suite. -->
- `subjectIdentifier` recompile l'expression à chaque sujet et ne lit que le premier `<ID>` d'un modèle qui en a deux (RD9).
- Le rendu de la section Process repère les lignes du template par des textes en dur ; les tests d'AC-13 cassent à toute dérive (RD11).
- Une erreur de `buildCommitSubject` est avalée dans `set-reviewed` et le rendu, cas inatteignable (RD14).
- Le `Revert` ou le `fixup!` d'un commit de fermeture de suite d'un autre chantier est signalé par `check-commits` et se traite en exception de revue (RD23).
- Sans `<ID>` ni dans la branche ni dans le format de commit, le push du brouillon ne réserve pas l'identifiant ; `/atelier:new` le dit (documenté dans `limites.md`).

## 7. Suites
<!-- Travail ou vérification à faire plus tard : une puce `- F1 : …` par suite, numérotées F1, F2… sans trou. « Aucune. » s'il n'y en a pas.
- F1 : description de la suite.
- F2 : une suite déjà traitée.
  - faite le AAAA-MM-JJ : par quoi (chantier, commit).
- F3 : une suite écartée.
  - écartée le AAAA-MM-JJ : pourquoi.
Une suite se ferme par un sous-élément `faite le` ou `écartée le`, ou automatiquement quand un chantier done déclare `rel_origin: <ID>/Fn`. Après la clôture, une suite n'est ni renumérotée ni supprimée : on la ferme par un sous-élément daté, dans un commit de documents au nom du chantier d'origine, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` avec la convention par défaut), sur la branche où l'on travaille. -->
- F1 : factoriser la règle « modèle refusé → message et code 1 » écrite dans quatre commandes (`requireTemplate` dans `lib/cli/common.mjs`) au prochain passage dans ces modules (RD21).
- F2 : retirer les imports morts de `test/docs.test.mjs` et replacer le second import `node:fs` de `test/review.test.mjs` à la prochaine réouverture de ces tests (RD13).
  - écartée le 2026-12-02 : cosmétique dans les tests, sans effet.
- F3 : faire détecter par `test/architecture-names.test.mjs` les valeurs `docs` et `work-items` écrites seules dans `lib/` (idée OD9 de la tranche 3).
- F4 : lot 3 d'EPIC-14 : `/atelier:init` en mode compagnon écrit `branchFormat` et `commitFormat` explicitement (conventions du client ou `null`), sans quoi la convention d'atelier laisserait `[<ID>]` dans le dépôt du client ; décider du format des commits du compagnon.

## 8. Verdict de revue
<!-- Repris de review.md : revues de tranche et du chantier, puis un point par identifiant (RB1, RD1…) avec son traitement final, exceptions acceptées comprises. -->
Revues : tranche 1 (1 revue), tranche 2 (1), tranche 3 (2), tranche 4 (1), tranche 5 (2), chantier (2, la dernière sans point).

| Point | Traitement |
|---|---|
| RB1 | corrigé (b11659f) |
| RD1 | corrigé (bb50738), reporté de la tranche 2 |
| RD2 | corrigé (bb50738), reporté de la tranche 2 |
| RD3 | corrigé (7ebf9b3) |
| RD4 | exception acceptée (Didier) |
| RD5 | spec amendée (04756ef) |
| RD6 | exception acceptée (Didier) |
| RD7 | exception acceptée (Didier) |
| RD8 | corrigé (2e73710), tests regelés (4cecc93) |
| RD9 | exception acceptée (Didier) |
| RD10 | corrigé (d3abebf) |
| RD11 | exception acceptée (Didier) |
| RD12 | corrigé (e14982b), reporté de la tranche 4 |
| RD13 | exception acceptée (Didier) ; nettoyage en suite F2 |
| RD14 | exception acceptée (Didier) |
| RD15 | corrigé (b11659f) |
| RD16 | corrigé (b11659f) |
| RD17 | corrigé (b11659f) |
| RD18 | corrigé (b418ce7) |
| RD19 | corrigé (030f884) |
| RD20 | corrigé (e3298d2) |
| RD21 | exception acceptée (Didier) ; factorisation en suite F1 |
| RD22 | corrigé (build du site réussi le 2026-12-02) |
| RD23 | exception acceptée (Didier) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-02
