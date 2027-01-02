---
id: FIX-130
type: FIX
title: La fermeture d'une suite ne compte pas comme un livrable
status: done
branch: claude/festive-pascal-168pam
created_at: 2026-12-22
source:
signed_by: Opack
signed_at: 2026-12-23
rel_origin: FIX-129/F1
spec_reviewed_at: 2026-12-23
tests_reviewed_at: 2026-12-23
tests_commit: 06a3f3c
slice: 1
overfit_checked_at: 2026-12-23
reviewed_commit: fdee3dd324b007f9cd550794d4822a6047a064cb
done_at: 2026-12-23
---

# FIX-130 La fermeture d'une suite ne compte pas comme un livrable

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : sur une branche qui porte la fermeture d'une suite d'un autre chantier (une ligne ajoutée à son `report.md`), `atelier status --json` rend `codeCommitted: true` et `nextCommand: /atelier:review` alors que rien n'est implémenté. `atelier set-reviewed` accepte de même une tranche qui ne porte que cette fermeture, au lieu de la refuser comme « tranche vide ».
- Même défaut, trouvé au cadrage : l'inscription d'un enfant dans un lot (`atelier epic-lot`) modifie le `plan.md` de son EPIC, commité avec le brouillon de spec. Une fois sa spec signée, un enfant sans TDD est envoyé en revue avant tout code, à tranche unique (FIX, TEC) comme en tranche 1 d'un plan à plusieurs tranches (SD2).
- Attendu : tant que la tranche n'a rien livré, la prochaine étape est `/atelier:build` et, dans un plan à plusieurs tranches, `set-reviewed` refuse la tranche vide.
- Impact : `/atelier:autopilot` lancerait la revue d'un chantier vide ; à la main, l'étape proposée est fausse. Dans un plan à plusieurs tranches, le garde-fou « tranche vide » ne joue plus : une tranche peut être validée sans implémentation.
- Source : FIX-129/F1, constaté sur FIX-129 avec la fermeture de FEAT-126/F1. Version 0.40.3.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en local : oui, dans les dépôts jetables des tests (`makeSlicedRepository`), le 2026-12-22.

| Situation | Commit ajouté | `status` avant | `status` après | `set-reviewed` |
|---|---|---|---|---|
| FIX signé, tranche unique, sans TDD | `docs(work-items): [FEAT-9] close FEAT-9/F1` sur le `report.md` de FEAT-9 | `false`, `/atelier:build` | `true`, `/atelier:review` | sans objet : pas de contrôle à tranche unique (SD1) |
| FIX signé, tranche unique, sans TDD | `docs(work-items): [FIX-20] spec draft` sur le `plan.md` d'un EPIC | `false`, `/atelier:build` | `true`, `/atelier:review` | sans objet : pas de contrôle à tranche unique (SD1) |
| FEAT en tranche 2 sur 3, sans TDD | l'un ou l'autre de ces commits | `false`, `/atelier:build` | `true`, `/atelier:review` | accepté (sortie 0), passe à la tranche 3 |

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance : forte (reproduit).
- `deliveredFiles` (`plugins/atelier/lib/slices.mjs`) n'écarte que le dossier du chantier actif, `.atelier/**` et, en TDD, les tests. Le bilan ou le plan d'un autre chantier compte donc comme livré.
- `sliceDeliveredFiles` (`plugins/atelier/lib/cli/slices.mjs`) l'appelle pour les deux usages : `codeCommittedFact` (`lib/cli/next-step.mjs`), dont se sert la prochaine étape, et le refus « tranche vide » de `set-reviewed` (`lib/cli/review.mjs`).
- Compter les documents des autres chantiers est un choix de FIX-48 (AC-1), pas un oubli : FEAT-45 avait une tranche qui migrait 34 bilans, refusée à tort comme vide. Ce choix n'a pas prévu les écritures de gestion qu'atelier fait lui-même dans le dossier d'un autre chantier.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Correction de la cause : deux écritures de gestion d'atelier dans le dossier d'un autre chantier ne comptent plus comme livrées, la fermeture d'une suite et l'inscription dans un lot (SD5). Tout le reste compte comme avant, et FIX-48 AC-1 reste vrai.

1. **Fermeture d'une suite** : dans un commit dont le sujet est celui d'une fermeture (`close <ID>/Fn`, construit selon `commitFormat`), le `report.md` du chantier `<ID>` nommé par le sujet ne compte pas. Son annulation par `git revert` (`Revert "<sujet>"`), que `/atelier:follow-ups` propose, est traitée de même. Le filtre s'applique commit par commit : un autre fichier du même commit compte, et le même bilan modifié par un autre commit compte aussi.
2. **Plan de l'EPIC parent** : le `plan.md` de l'EPIC déclaré par `rel_parent` ne compte jamais, quel que soit le commit. Après son écriture, l'ADR 0030 n'y laisse changer que la colonne « Chantier » et les lots ajoutés : ce n'est jamais le livrable d'un enfant.

La règle vaut avec ou sans TDD, et pour une tranche déclarée « — sans livrable de code ». `status` est corrigé à tranche unique comme à plusieurs tranches ; `set-reviewed` seulement à plusieurs tranches, parce qu'il ne contrôle pas la « tranche vide » à tranche unique (SD1).

**Reconnaître une fermeture** (SD3) : une fonction distincte de `lib/conventions.mjs` rend l'identifiant du chantier dont le sujet ferme une suite, ou annule la fermeture. Elle lit `<ID>/Fn` dans le sujet, reconstruit le sujet attendu et compare. `closesFollowUp`, utilisée par `check-commits`, ne suffit pas : elle exige un `commitFormat` qui contient `<ID>` et ne reconnaît pas une annulation. Elle reste inchangée, donc `check-commits` aussi.
- Sans convention (`commitFormat` à `null`, `commit-docs` écrit alors `close FEAT-9/F1` seul) ou avec un modèle sans `<ID>`, la fermeture est reconnue.
- Avec un `commitFormat` refusé, aucune fermeture n'est reconnue et tout le reste compte comme avant : `codeCommitted` ne devient pas `null` pour cette raison (SD4).

**Message de refus** (SD7) : « tranche vide : rien n’a été commité hors du dossier du chantier depuis le début de la tranche. La fermeture d’une suite et le plan de l’EPIC parent ne comptent pas. », suivi, comme aujourd'hui, de la mention des tests en TDD et du renvoi à `/atelier:build`. La variante d'une tranche déclarée « — sans livrable de code » ne change pas.

**Mode compagnon** : `workItemFolder` y vaut `null`, et les bilans et les plans d'EPIC vivent dans le compagnon, dont l'historique n'est pas lu ici. Le défaut n'y existe pas. Les deux exclusions ne s'y appliquent donc pas : un `docs/work-items/` présent dans le dépôt du client est un fichier du client, et compte.

Fichiers touchés :
- `lib/slices.mjs` et `lib/cli/slices.mjs` : la règle (pure) et la lecture du sujet de chaque commit ;
- `lib/conventions.mjs` : reconnaissance d'une fermeture ;
- `lib/review.mjs` : message du refus « tranche vide » ;
- `site/cycle/revue.md`, `site/reference/commandes.md`, `skills/review/SKILL.md` : définition de la « tranche vide » et de `codeCommitted` ;
- tests du domaine, et version par `npm run version:patch`.

Écarté :
- Exclure tous les documents des autres chantiers : plus simple, mais cela annule FIX-48 AC-1 et refuse de nouveau une tranche de migration de bilans, un cas réel.
- N'exclure que les commits portant l'identifiant d'un autre chantier : une migration légitime ou du code commité sous un autre identifiant serait ignoré, et le plan de l'EPIC, commité sous l'identifiant de l'enfant, passerait encore.
- Compter depuis la signature de la spec : une fermeture faite après la signature déclencherait le même défaut.

Aucune donnée à réparer.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné un chantier signé dont la tranche en cours n'a pour seul commit hors de son dossier que la fermeture d'une suite d'un autre chantier (son `report.md`), quand on lance `atelier status --json`, alors `codeCommitted` vaut `false` et `nextCommand` vaut `/atelier:build`, dans chacun de ces cas : tranche unique sans TDD, tranche 2 sans TDD, tranche en TDD avec une fermeture commitée après le gel des tests.
- [ ] AC-2 : Étant donné un chantier en tranche 2 dont le seul commit hors de son dossier depuis `slice_base` est une telle fermeture, quand on lance `atelier set-reviewed`, alors la commande refuse avec « tranche vide », sortie 2, spec inchangée. Même résultat pour une tranche déclarée « — sans livrable de code ».
- [ ] AC-3 : Étant donné un enfant d'EPIC sans TDD dont le seul fichier commité hors de son dossier est le `plan.md` de l'EPIC de son `rel_parent`, quand on lance `atelier status --json`, alors `codeCommitted` vaut `false` et `nextCommand` vaut `/atelier:build`, à tranche unique comme en tranche 1 d'un plan à plusieurs tranches (sans `slice_base`, compté depuis la base de fusion). Dans ce second cas, `atelier set-reviewed` refuse avec « tranche vide » (SD2).
- [ ] AC-4 : Étant donné une fermeture suivie de son annulation par `git revert`, quand on lance `atelier status --json`, alors `codeCommitted` vaut `false`.
- [ ] AC-5 : Étant donné un projet dont `commitFormat` vaut `null` ou ne contient pas `<ID>`, quand la branche ne porte qu'une fermeture commitée par `atelier commit-docs`, alors `codeCommitted` vaut `false`. Étant donné un `commitFormat` refusé et du code commité dans la tranche, alors `codeCommitted` vaut `true` (SD4, garde-fou : ce second cas passe déjà avant la correction).
- [ ] AC-6 : Étant donné une tranche qui a commité l'un de ces fichiers, quand on lance `atelier status --json` et `atelier set-reviewed`, alors `codeCommitted` vaut `true` et la tranche n'est pas dite vide : du code, `README.md`, `CLAUDE.md`, une page du site, un ADR de `docs/adr/`, le `report.md` d'un autre chantier dans un commit qui n'est pas une fermeture (FIX-48 AC-1), un fichier de code dans le même commit qu'une fermeture, le `plan.md` d'un EPIC qui n'est pas le parent. (Garde-fou : ce critère passe déjà avant la correction.)
- [ ] AC-7 : Étant donné un projet en mode compagnon, quand le dépôt du client commite un fichier sous son propre `docs/work-items/`, même avec un sujet de fermeture, alors ce fichier compte comme livré ; quand une suite est fermée dans le compagnon, `codeCommitted` reste `false`. (Garde-fou : ce critère passe déjà avant la correction.)
- [ ] AC-8 : Étant donné la PR du chantier, quand on la relit, alors `site/cycle/revue.md`, `site/reference/commandes.md` et la skill `review` décrivent la « tranche vide » avec ces deux exceptions. (Vérifié à la revue.)
- [ ] AC-9 : Étant donné une tranche vide non déclarée « — sans livrable de code », quand `set-reviewed` refuse, alors le message dit que rien n'a été commité hors du dossier du chantier, et que la fermeture d'une suite et le plan de l'EPIC parent ne comptent pas (SD7).
- [ ] AC-10 : Étant donné une branche qui porte la fermeture d'une suite d'un autre chantier, quand on lance `atelier check-commits`, alors ce commit n'est pas signalé ; son annulation par `git revert` l'est, comme aujourd'hui (SD3). (Garde-fou : ce critère passe déjà avant la correction.)

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Contournement : ignorer l'étape proposée et lancer `/atelier:build`.
- Limite assumée : la fermeture se reconnaît au sujet du commit. Une fermeture commitée à la main sous un autre sujet, ou regroupée par un squash avant la fin de la tranche, compte encore comme livrée. De même (SD6) pour un conflit de fusion résolu dans un bilan (sujet « Merge branch … ») et pour l'annulation d'une annulation (`Reapply "…"`).
- Limite assumée (SD5) : les autres documents d'un second chantier mené sur la même branche comptent toujours, y compris `spec.md` et `decisions.md` de l'EPIC parent quand il est ouvert sur la branche de son enfant.
- Limite connue, laissée telle quelle : un ADR accepté avant tout code passe dans `docs/adr/` et compte comme livré, donc `status` propose aussi la revue. Un ADR peut être le livrable d'une tranche ; distinguer les deux cas demanderait une autre règle.
- Hors périmètre, suite possible (SD1) : `set-reviewed` ne contrôle pas la « tranche vide » d'un chantier à tranche unique.
- Hors périmètre, suite possible (SD3) : `check-commits` signale l'annulation d'une fermeture, que `/atelier:follow-ups` propose pourtant.
- Hors périmètre : FEAT-109/F1 et FIX-48/F1 (repris par FIX-58), autres écarts entre `codeCommitted` et `set-reviewed` ; l'obsolescence de la revue (`reviewCodeFiles`), qui ignore déjà tous les documents de chantier.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-23 : tests rouverts (gel quitté : 18ea995) (Claude) : OD1, OD3 : tests ajoutés (AC-1, AC-5), casse du dossier des chantiers et modèles de commit où la description ne finit pas le sujet
- 2026-12-23 : tests regelés : 06a3f3c
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
