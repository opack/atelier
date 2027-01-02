---
id: FEAT-43
type: FEAT
title: Le gel accepte un test seulement déplacé
status: done
created_at: 2026-11-29
signed_by: Opack
signed_at: 2026-11-29
rel_parent: EPIC-17
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: ad57d9d045af976f708eb62cefb1ffccb3617b35
last_slice: 2
reviewed_commit: 3286b9b64dc640a6ce2ef8b365a5b6622347ee1c
done_at: 2026-11-30
---

# FEAT-43 Le gel accepte un test seulement déplacé

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 4 d'EPIC-17, qui couvre son AC-5. À partir de la tranche 2, en phase « tests d'abord », `atelier freeze-tests` refuse le gel dès qu'une ligne d'un test d'une tranche précédente est retirée, même quand elle n'a fait que changer de place : déplacer un test vers le fichier de son domaine, ou scinder un fichier de tests au-delà de 400 lignes, exige une réouverture (`/atelier:write-tests <raison>`), tracée dans la spec comme une correction de test. Réorganiser coûte, empiler non : c'est l'une des causes du fichier de tests fourre-tout qu'EPIC-17 a dû ranger.

Le lot 3 (règles de rangement, en parallèle) demande désormais de ranger chaque test dans le fichier de son domaine et de scinder un fichier au-delà de 400 lignes : sans ce chantier, le process le demande et le gel le punit.

Le reviewer, de son côté, doit signaler toute modification d'un test d'une tranche précédente (`agents/reviewer.md`) : sans consigne, un déplacement accepté par le gel lui paraîtrait une modification.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Déplacement.** Entre le début de la tranche (`slice_base`) et `HEAD`, dans les fichiers de tests touchés par le chantier, une ligne retirée est **déplacée** quand elle réapparaît ajoutée dans le même diff, espaces ignorés (indentation comprise) : dans le même fichier, dans un autre fichier de tests (existant ou nouveau), y compris quand le fichier d'origine est supprimé. Le décompte se fait à l'occurrence : chaque ligne retirée consomme une ligne ajoutée identique, qui ne sert qu'une fois ; une ligne retirée deux fois et ajoutée une fois laisse une ligne non retrouvée. Les lignes vides (vides une fois les espaces retirés) sont ignorées, retirées comme ajoutées : un fichier de tests vide, ou fait seulement de lignes vides, supprimé passe donc le gel.

**Gel.** `atelier freeze-tests` accepte le gel sans réouverture quand toutes les lignes retirées sont déplacées ; il n'écrit alors aucune entrée dans les amendements. Dès qu'une ligne retirée n'est pas retrouvée (test modifié, renommé ou supprimé, ou ligne partie dans un fichier qui n'est pas un fichier de tests), il refuse comme aujourd'hui, en listant seulement les fichiers qui ont perdu une telle ligne, chacun avec ses trois premières lignes non retrouvées (suivies de « `…` » s'il y en a d'autres) ; le message dit qu'on ne fait qu'ajouter ou déplacer des tests. Le reste ne change pas : réouverture puis regel, `slice_base` qui n'est plus un ancêtre, tranche « TDD : non », fichier binaire supprimé ou modifié (toujours refusé).

**Revue.** Le reviewer ne signale pas un test seulement déplacé comme une modification. Le contrôle du gel se fait ligne à ligne, sans voir les tests : il accepte toute ligne retirée qui a un double ajouté ailleurs, même sans déplacement réel. Une assertion supprimée d'un ancien test passe le gel dès qu'une ligne identique apparaît dans un nouveau test (`assert.equal(status, 0, output)`). Le reviewer vérifie donc, pour chaque ligne retirée d'un test d'une tranche précédente, qu'elle se retrouve dans ce même test, déplacé en entier ; il signale tout le reste : assertion supprimée dont une copie existe dans un autre test, ligne passée d'un test à un autre, ordre des lignes changé à l'intérieur d'un test, test déplacé hors du fichier de son domaine. Sa consigne actuelle (« que le contrôle par lignes du gel n'aurait pas vue ») est réécrite en ce sens : le gel ne garantit plus qu'aucune ligne n'a été retirée.

**Documentation.** Les consignes qui disent qu'on ne modifie pas les tests existants admettent le déplacement à l'identique : `/atelier:write-tests` (tests des tranches précédentes et tests du projet antérieurs au chantier, étape de gel) et `/atelier:build` (tranche « TDD : non », où l'implementer ne s'arrête pas pour un test seulement déplacé). Le site (`site/cycle/tests.md`, `site/reference/commandes.md`) décrit la règle.

**Hors périmètre** :
- `atelier tests-changed`, la garde d'écriture et le contrôle de fin, qui protègent les tests après le gel (phase « implémentation ») : un déplacement après le gel reste une modification.
- La détection de renommages par git (`--find-renames`) : la comparaison par lignes la rend inutile.
- Un déplacement vers un fichier hors des chemins de tests (`testPaths`) : refusé, il se fait par réouverture.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/tdd.mjs` : une fonction pure qui, à partir du diff texte (`--ignore-all-space`), rend les fichiers dont une ligne retirée non vide n'est pas retrouvée parmi les lignes ajoutées de tout le diff (multiensemble, lignes comparées par `withoutSpaces`). Elle rend pour chaque fichier ses lignes non retrouvées. Elle remplace `removedTestLines`, qui n'aurait plus d'appelant : la fonction part avec son test (`test/tdd.test.mjs`, « removedTestLines… »).
- Tests existants contredits par cette spec, retirés au premier commit de tests de la tranche 1 et consignés dans `decisions.md` : « en tranche 2, un fichier de test renommé compte comme supprimé [FEAT-7 AC-7] » (`test/tdd.test.mjs`), qui attend un refus après un `git mv` que AC-2 accepte, et le test de `removedTestLines`. Les nouveaux tests vont dans un nouveau fichier, `test/tdd-freeze.test.mjs` : `test/tdd.test.mjs` fait déjà 387 lignes.
- `lib/cli/tdd.mjs`, `testFilesWithRemovedLines` : le diff est déjà limité aux fichiers de tests touchés par le chantier (`workItemTestFiles`), fichiers nouveaux compris. Les fichiers supprimés n'y sont plus comptés d'office : leurs lignes figurent dans le diff texte et passent par la même règle. Les fichiers binaires restent comptés.
- `agents/reviewer.md` : seul fichier partagé avec le lot 3 (fil parallèle) ; celui des deux qui fusionne en second fusionne `main` avant sa revue.
- `skills/write-tests/SKILL.md` (§ tests des tranches précédentes, étape de gel), `skills/build/SKILL.md` (§ sans TDD), `lib/tdd.mjs` (`freezeTestsRefusal`, texte du refus), `site/cycle/tests.md`, `site/reference/commandes.md`.
- Version : montée mineure de `plugin.json` dans la dernière tranche.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun testable automatiquement. Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné une tranche 2 en phase « tests d'abord » dont un test de la tranche 1 a été déplacé plus bas dans le même fichier, avec une indentation différente, et un nouveau test commité, quand on lance `atelier freeze-tests`, alors le gel réussit, `tests_commit` est écrit et aucune entrée n'est ajoutée aux amendements.
- [ ] AC-2 : Étant donné une tranche 2 en phase « tests d'abord » dont un test de la tranche 1 a été déplacé vers un autre fichier de tests, nouveau ou existant, ou dont le fichier a été renommé (`git mv`), quand on lance `atelier freeze-tests`, alors le gel réussit sans réouverture.
- [ ] AC-3 : Étant donné une tranche 2 en phase « tests d'abord » où un fichier de tests de la tranche 1 a été supprimé et toutes ses lignes non vides réparties dans d'autres fichiers de tests, quand on lance `atelier freeze-tests`, alors le gel réussit sans réouverture.
- [ ] AC-4 : Étant donné une tranche 2 en phase « tests d'abord » où une ligne d'un test de la tranche 1 a été modifiée ou supprimée, ou n'a été recopiée que dans un fichier hors des chemins de tests, tandis qu'un autre fichier de tests ne contient que des déplacements, quand on lance `atelier freeze-tests`, alors le gel est refusé sans écrire `tests_commit`, et le message liste le fichier qui a perdu la ligne, avec cette ligne, et pas celui qui ne contient que des déplacements ; il dit qu'on ne fait qu'ajouter ou déplacer des tests. Quand un fichier a perdu plus de trois lignes, seules les trois premières sont citées, suivies de « `…` ».
- [ ] AC-5 : Étant donné un diff où une même ligne non vide est retirée deux fois et ajoutée une seule fois, quand la fonction de comparaison le lit, alors elle signale le fichier de la ligne non retrouvée ; étant donné un diff où seules des lignes vides, ou faites seulement d'espaces, sont retirées sans réapparaître, alors elle ne signale rien.
- [ ] AC-6 : Étant donné `agents/reviewer.md`, quand on le lit, alors il dit qu'un test seulement déplacé n'est pas une modification à signaler ; que le gel accepte une ligne retirée dès qu'un double est ajouté ailleurs ; qu'il faut vérifier que chaque ligne retirée d'un test d'une tranche précédente se retrouve dans ce même test, déplacé en entier ; et qu'il faut signaler sinon (assertion supprimée dont une copie existe ailleurs, ligne passée d'un test à un autre, ordre changé dans un test).
- [ ] AC-7 : Étant donné `skills/write-tests/SKILL.md`, `site/cycle/tests.md` et `site/reference/commandes.md`, quand on les lit, alors ils disent que `atelier freeze-tests` accepte sans réouverture les lignes de tests d'une tranche précédente seulement déplacées, y compris vers un autre fichier ; `skills/write-tests/SKILL.md` admet aussi le déplacement à l'identique des tests du projet antérieurs au chantier, et `skills/build/SKILL.md` celui des tests des tranches précédentes en tranche « TDD : non ».

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la règle élargit ce que le gel laisse passer, sans réouverture tracée ; la parade est la revue, qui vérifie chaque ligne retirée d'un ancien test (AC-6). Aucune option pour passer outre n'est ajoutée.
- Performance : un seul diff, déjà calculé aujourd'hui ; comparaison en temps linéaire sur ses lignes. Volume réaliste : quelques milliers de lignes de diff (scission d'un fichier de tests).
- Accessibilité : N/A, sortie texte de la CLI ; seul le message de refus du gel s'enrichit des lignes non retrouvées.
- Données personnelles : N/A, aucune donnée lue ou écrite en plus.
- Compatibilité : Node ≥ 20, aucune dépendance ; git déjà requis (même commande `git diff`).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts jetables construits par les utilitaires existants (`atSliceTwo`, `commitFiles`, `test/helpers.mjs`), et diffs écrits à la main pour la fonction pure.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
