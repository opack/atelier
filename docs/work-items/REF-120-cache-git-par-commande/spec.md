---
id: REF-120
type: REF
title: Moins de git par commande de la CLI
status: abandoned
branch: ref/REF-120-cache-git-par-commande
created_at: 2026-12-15
rel_parent: EPIC-55
rel_origin: TEC-75/F1
signed_by:
signed_at:
spec_reviewed_at: 2026-12-23
---

# REF-120 Moins de git par commande de la CLI

<!-- Règle d'or : le comportement ne change pas. S'il change, c'est un FEAT ou un FIX. -->

## 1. Périmètre
<!-- Modules, fichiers, couches concernés. Hors périmètre explicite. -->
- Les relectures de `git` dans une même commande de la CLI, supprimées en passant la valeur déjà lue à la fonction qui la relit :
  - la branche courante, lue par `activeWorkItem` puis de nouveau par `readWorkItemIndex` (`lib/cli/relations.mjs`), dont le paramètre `current` existe déjà ;
  - l'existence de la référence de base, vérifiée par `defaultBaseRef` (`lib/cli/identifiers.mjs`) puis de nouveau par `refsToExclude` (`lib/cli/slices.mjs`) ;
  - l'état de l'arbre (`status --porcelain`), lu jusqu'à trois fois par `set-reviewed` (`lib/cli/review.mjs`, `lib/cli/tdd.mjs`) et deux fois par `closeCheckProblems` (`lib/cli/close.mjs`) et par `gate` (`lib/cli/stop-hook.mjs`).
- Les utilitaires de test `writeWorkItem` et `pointTo` (`test/helpers.mjs`), qui lancent `git` pour connaître la branche courante et le dossier git (suite `TEC-75/F1`).
- `scripts/measure-tests.mjs` et son préchargement, pour qu'ils comptent de nouveau à part les `git` de la CLI.
- Hors périmètre :
  - un cache des lectures git et un module unique pour lancer `git` (écartés : voir `decisions.md`) ;
  - les relectures de `use` et de `move` (environ 670 sur la suite) : ces commandes refont leur décision, parfois après un `fetch`, et doivent relire ;
  - les autres relectures, trop rares pour justifier un paramètre de plus (l'existence d'un commit dans `resumedSliceFact` et `reviewFacts`, par exemple) ;
  - les autres `git` des utilitaires de test (`add`, `commit`, `switch`) ;
  - le choix des tests lancés en fin de tour (EPIC-97).

## 2. Pourquoi maintenant
<!-- La douleur, si possible mesurable : bugs récurrents, temps perdu, duplication, feature bloquée.
Question si manquant : quel bénéfice concret, et pour quand ? -->
Sous Windows, chaque processus `git` coûte des dizaines de millisecondes. Mesures de l'utilisateur sur son poste, le 2026-12-15 : 181 s pour la suite complète, contre 83 s en cloud (Linux, 4 cœurs, `ebdc3ce`). C'est le lot 8 du plan d'EPIC-55, le dernier avant sa clôture.

L'urgence a baissé depuis : EPIC-97 a ramené la fin de tour de 90 s à 2 à 13 s quand un seul domaine change (mesuré sous Linux). La suite complète reste lancée à la revue, à la clôture et en CI, et elle grossit : 2 237 tests le 2026-12-15, 2 841 le 2026-12-23. Le chantier reste donc petit : il retire des lancements inutiles, sans mécanisme nouveau.

## 3. État actuel → état cible
<!-- Ce qui existe, ce qu'on veut obtenir. -->
**Aujourd'hui** (2026-12-23, `b864350`, Linux, 4 cœurs, Node 22.24.0 ; chaque `git` lancé par `spawnSync` ou `execFileSync` pendant `npm test`, attribué à la CLI ou aux tests par sa pile d'appels) :
- 51 095 `git` sur la suite : 27 308 par la CLI, 23 787 par les tests.
- 2 820 lancements de la CLI (5,5 % du total) relisent dans la même commande une valeur déjà lue, sans écriture git ni contrôle entre les deux. Le périmètre du §1 en couvre 1 613 : 591 pour la référence de base, 563 pour la branche courante, 459 pour l'état de l'arbre.
- Les tests lancent 4 354 fois `rev-parse --abbrev-ref HEAD` et 931 fois `rev-parse --git-common-dir`, surtout par `writeWorkItem` et `pointTo`.
- `npm run measure:tests` ne sépare plus les `git` de la CLI de ceux des tests : il repère la CLI à son processus `bin/atelier`, que les tests ne lancent presque plus depuis TEC-83.

**Cible :**
- Les relectures du §1 ont disparu : chaque valeur est lue une fois, par la même commande `git` qu'aujourd'hui, puis transmise.
- `writeWorkItem` et `pointTo` lisent les fichiers de `.git` au lieu de lancer `git`.
- `npm run measure:tests` compte de nouveau à part les `git` de la CLI.
- Environ 13 % de `git` en moins sur la suite (estimation : 1 613 pour la CLI et jusqu'à 5 285 pour les tests, sur 51 095).
- Le comportement de chaque commande est inchangé, et aucune valeur n'est moins exacte ni gardée après une écriture qui la changerait.

## 4. Preuve de non-régression
<!-- Tests existants qui couvrent la zone ; tests de caractérisation à ajouter AVANT de toucher au code ; vérifications manuelles restantes.
Question si manquant : les tests actuels détecteraient-ils une régression ici ? -->
- La suite actuelle (2 841 tests) couvre toutes les commandes touchées, en projet et en compagnon. Ses attentes ne changent pas.
- À ajouter avant le code : des tests qui comptent les lancements de `git` d'une commande (AC-1 à AC-3). Ils restent dans la suite : ne pas relire est un comportement durable (ADR 0058).
- La fraîcheur des valeurs (AC-4) se relit ligne à ligne : la suite ne voit pas une valeur transmise au-delà d'une écriture si aucun test ne change le dépôt à cet endroit.

## 5. Stratégie
<!-- Étapes petites et réversibles, chacune fusionnable seule.
Question si manquant : peut-on découper pour que chaque étape soit fusionnable seule ? -->
Chaque étape est fusionnable seule.
1. Réparer `measure:tests`, puis consigner la référence dans `decisions.md`.
2. Supprimer les relectures de la CLI, une valeur à la fois : branche courante, référence de base, état de l'arbre.
3. Faire lire les fichiers de `.git` par `writeWorkItem` et `pointTo`.
4. Mesurer de nouveau et consigner le gain au bilan.

## 6. Risques
<!-- Ce qui peut casser, impact données, performance, migration. Optionnel. -->
- Valeur périmée : une valeur transmise au-delà d'une écriture du dépôt ou de l'arbre serait fausse. Parade : ne transmettre qu'entre deux lectures que rien ne sépare de tel dans la commande (AC-4), et ne toucher ni à `use` ni à `move`.
- Confusion des dépôts en compagnon : le code et les documents y vivent dans deux dépôts, qui ont chacun leur branche et leur état. Parade : une valeur ne se transmet que pour le même dépôt (AC-3).
- `.git` lu à la main par les utilitaires de test : dans un worktree, `.git` est un fichier ; HEAD peut être détachée, ou la branche sans commit. Parade : rendre la même valeur que `git` dans ces cas, ou y garder l'appel à `git` (AC-5).
- Conflits : une quinzaine de branches distantes touchent `test/helpers.mjs` ou les modules du §1. Parade : signatures exportées compatibles, diff court.
- AC-9 d'EPIC-55 (au plus 18 500 `git` sur la suite) : hors d'atteinte, avec ou sans ce chantier. EPIC-55 est à amender avant sa clôture.

## 7. Critère de fin
<!-- Quand s'arrête-t-on ? Qu'est-ce qui est volontairement laissé en l'état ?
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné un chantier signé enfant d'un EPIC, en projet, quand `status`, `hook-session-start`, `set-reviewed` ou `close-check` s'exécute, alors `git rev-parse --abbrev-ref HEAD` n'est lancé qu'une fois.
- AC-2 : Étant donné un chantier en tranches, en projet, quand `set-reviewed`, `close-check` ou `hook-gate` s'exécute sans lancer de contrôle, alors `git status --porcelain` n'est lancé qu'une fois ; et quand `set-reviewed` cherche les fichiers livrés, alors l'existence de la référence de base n'est vérifiée qu'une fois.
- AC-3 : Étant donné un compagnon dont la branche et les fichiers modifiés diffèrent de ceux du projet, quand `status`, `set-reviewed`, `close-check` ou `hook-gate` s'exécute, alors chaque dépôt est lu, et le résultat est le même qu'avant le chantier.
- AC-4 : Étant donné chaque valeur transmise au lieu d'être relue, quand on lit le code entre la lecture et sa réutilisation, alors rien n'y modifie ce que la valeur décrit (ni commande `git` qui écrit, ni fichier écrit dans l'arbre pour l'état de l'arbre, ni contrôle lancé), et la valeur vient de la même commande `git` qu'avant ; vérifié en revue, valeur par valeur.
- AC-5 : Étant donné un dépôt simple, un worktree, une HEAD détachée et une branche sans commit, quand `writeWorkItem` et `pointTo` cherchent la branche courante et le dossier git, alors ils obtiennent les mêmes valeurs que par `git` ; dans un dépôt simple, ils ne lancent aucun `git`.
- AC-6 : Étant donné `npm run measure:tests`, quand il s'exécute, alors il compte à part les `git` lancés par la CLI, dans le processus du test ou par le binaire, et ceux lancés par les tests.
- AC-7 : Étant donné la suite, quand le chantier est livré, alors `npm test` passe sans qu'aucune attente d'un test existant ait été modifiée ; vérifié en CI (Linux et Windows) et en revue.
- AC-8 : Étant donné les mêmes tests, mesurés avec le script réparé avant et après les étapes 2 et 3 de la stratégie, quand le chantier est livré, alors la suite lance au moins 10 % de `git` en moins, et les chiffres et leurs conditions sont consignés au bilan ; vérifié par la mesure.

Laissé en l'état : les relectures hors périmètre (§1), les lectures distinctes de chaque commande et les autres `git` des utilitaires de test.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
